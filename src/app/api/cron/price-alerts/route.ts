import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";
import { reservePriceAlert } from "@/lib/alert-reservations";
import { inspectAlertQueue } from "@/lib/alert-processor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PAGE_SIZE = 100;

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;

  if (!secret || secret.length < 16) {
    return false;
  }

  const actual = Buffer.from(
    request.headers.get("authorization") ?? ""
  );

  const expected = Buffer.from(`Bearer ${secret}`);

  return (
    actual.length === expected.length &&
    timingSafeEqual(actual, expected)
  );
}

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error("Supabase configuration incomplete.");
  }

  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

type Supabase = ReturnType<typeof getSupabase>;

type TriggeredWatch = {
  id: string;
  user_id: string;
  product_id: string;
  target_price_cents: number;
  current_price_cents: number;
};

async function getTriggeredWatches(
  supabase: Supabase
) {
  const allWatches: {
    id: string;
    user_id: string;
    product_id: string;
    target_price_cents: number;
  }[] = [];

  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("watches")
      .select(
        "id,user_id,product_id,target_price_cents"
      )
      .eq("notifications_enabled", true)
      .not("user_id", "is", null)
      .gt("target_price_cents", 0)
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      throw new Error(
        `Watch retrieval failed: ${error.message}`
      );
    }

    const page = data ?? [];

    allWatches.push(...page);

    if (page.length < PAGE_SIZE) {
      break;
    }

    offset += PAGE_SIZE;
  }

  const triggered: TriggeredWatch[] = [];

  for (
    let index = 0;
    index < allWatches.length;
    index += PAGE_SIZE
  ) {
    const batch = allWatches.slice(
      index,
      index + PAGE_SIZE
    );

    const productIds = [
      ...new Set(batch.map((w) => w.product_id)),
    ];

    const { data: pricing, error } = await supabase
      .from("product_price_summary")
      .select("product_id,current_price_cents")
      .in("product_id", productIds);

    if (error) {
      throw new Error(
        `Price retrieval failed: ${error.message}`
      );
    }

    const priceMap = new Map(
      (pricing ?? []).map((item) => [
        item.product_id,
        item.current_price_cents,
      ])
    );

    for (const watch of batch) {
      const current = priceMap.get(watch.product_id);
      const target = watch.target_price_cents;

      if (
        typeof current !== "number" ||
        !Number.isSafeInteger(current) ||
        current < 0 ||
        !Number.isSafeInteger(target) ||
        target <= 0 ||
        current > target
      ) {
        continue;
      }

      triggered.push({
        ...watch,
        current_price_cents: current,
      });
    }
  }

  return {
    watchesChecked: allWatches.length,
    triggered,
  };
}

async function countAlreadyRecorded(
  supabase: Supabase,
  triggered: TriggeredWatch[]
): Promise<number> {
  let recorded = 0;

  for (
    let index = 0;
    index < triggered.length;
    index += PAGE_SIZE
  ) {
    const batch = triggered.slice(
      index,
      index + PAGE_SIZE
    );

    const watchIds = batch.map((w) => w.id);

    const { data, error } = await supabase
      .from("notification_history")
      .select("watch_id,target_price_cents")
      .in("watch_id", watchIds);

    if (error) {
      throw new Error(
        `History lookup failed: ${error.message}`
      );
    }

    const existing = new Set(
      (data ?? []).map(
        (item) =>
          `${item.watch_id}:${item.target_price_cents}`
      )
    );

    recorded += batch.filter((watch) =>
      existing.has(
        `${watch.id}:${watch.target_price_cents}`
      )
    ).length;
  }

  return recorded;
}

// Read-only cron inspection.
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  if (
    process.env.EMAIL_ALERTS_ENABLED !== "false" ||
    process.env.PRICEPILOT_PRODUCTION_EMAILS_APPROVED !==
      "false"
  ) {
    return NextResponse.json(
      {
        error:
          "Read-only mode requires production emails disabled.",
      },
      { status: 503 }
    );
  }

  try {
    const supabase = getSupabase();

    const { watchesChecked, triggered } =
      await getTriggeredWatches(supabase);

    const queue = await inspectAlertQueue(supabase);

    const alreadyRecorded =
      await countAlreadyRecorded(supabase, triggered);

    return NextResponse.json({
      mode: "dry-run",
      queue,
      watchesChecked,
      triggeredAlerts: triggered.length,
      alreadyRecorded,
      newNotifications:
        triggered.length - alreadyRecorded,
      emailsSent: 0,
      message:
        "Read-only inspection complete. No emails sent.",
    });
  } catch (error) {
    console.error("PricePilot cron error:", error);

    return NextResponse.json(
      { error: "Notification processing failed." },
      { status: 500 }
    );
  }
}

// Development-only reservation test.
// No emails are sent.
export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "Not available" },
      { status: 404 }
    );
  }

  if (!isAuthorized(request)) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  if (
    process.env.EMAIL_ALERTS_ENABLED !== "false" ||
    process.env.PRICEPILOT_PRODUCTION_EMAILS_APPROVED !==
      "false" ||
    process.env.PRICEPILOT_TEST_SEND_ENABLED !== "false" ||
    process.env.PRICEPILOT_RESERVATIONS_TEST_ENABLED !==
      "true"
  ) {
    return NextResponse.json({
      mode: "disabled",
      reservationsCreated: 0,
      emailsSent: 0,
      message: "Reservation testing is disabled.",
    });
  }

  const testEmail = process.env.RESEND_TEST_TO_EMAIL
    ?.trim()
    .toLowerCase();

  if (!testEmail) {
    return NextResponse.json(
      { error: "Test recipient not configured." },
      { status: 500 }
    );
  }

  try {
    const supabase = getSupabase();

    const { triggered } =
      await getTriggeredWatches(supabase);

    for (const watch of triggered) {
      const { data: userData, error: userError } =
        await supabase.auth.admin.getUserById(
          watch.user_id
        );

      if (userError) throw userError;

      const user = userData?.user;

      if (
        !user?.email ||
        !user.email_confirmed_at ||
        user.email.trim().toLowerCase() !== testEmail
      ) {
        continue;
      }

      const result = await reservePriceAlert(
        supabase,
        {
          watchId: watch.id,
          targetPriceCents: watch.target_price_cents,
          currentPriceCents: watch.current_price_cents,
          recipientEmail: user.email,
        }
      );

      return NextResponse.json({
        mode: "reservation-test",
        reserved: result.reserved,
        reservationsCreated: result.reserved ? 1 : 0,
        emailsSent: 0,
        message: result.reserved
          ? "Notification reserved. No email sent."
          : "Notification already recorded.",
      });
    }

    return NextResponse.json({
      mode: "reservation-test",
      reservationsCreated: 0,
      emailsSent: 0,
      message: "No eligible test recipient found.",
    });
  } catch (error) {
    console.error(
      "PricePilot reservation test error:",
      error
    );

    return NextResponse.json(
      { error: "Reservation test failed." },
      { status: 500 }
    );
  }
}