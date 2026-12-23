import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";

import { reservePriceAlert } from "@/lib/alert-reservations";
import { deliverReservedAlert } from "@/lib/alert-delivery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BATCH_SIZE = 25;

function authorized(request: NextRequest): boolean {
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

function deliveryEnabled(): boolean {
  return (
    process.env.NODE_ENV === "production" &&
    process.env.EMAIL_ALERTS_ENABLED === "true" &&
    process.env.PRICEPILOT_PRODUCTION_EMAILS_APPROVED ===
      "true"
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

export async function POST(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  // No database writes or email delivery unless
  // production sending is explicitly approved.
  if (!deliveryEnabled()) {
    return NextResponse.json({
      mode: "disabled",
      watchesChecked: 0,
      reservationsCreated: 0,
      emailsSent: 0,
      message: "Production email delivery is disabled.",
    });
  }

  try {
    const supabase = getSupabase();

    const results = {
      mode: "delivery",
      watchesChecked: 0,
      triggeredAlerts: 0,
      reservationsCreated: 0,
      duplicatesPrevented: 0,
      ineligible: 0,
      emailsSent: 0,
      uncertain: 0,
    };

    // Retrieve only watches without an existing
    // reservation for their current target.
    const { data: watches, error: watchError } =
      await supabase.rpc(
        "pricepilot_get_unreserved_watches",
        { p_limit: BATCH_SIZE }
      );

    if (watchError) {
      throw new Error(
        `Watch selection failed: ${watchError.message}`
      );
    }

    for (const watch of watches ?? []) {
      results.watchesChecked++;

      // Verify the authenticated user.
      const { data: userData, error: userError } =
        await supabase.auth.admin.getUserById(
          watch.user_id
        );

      if (userError) {
        throw new Error(
          `User verification failed: ${userError.message}`
        );
      }

      const user = userData?.user;

      if (!user?.email || !user.email_confirmed_at) {
        results.ineligible++;
        continue;
      }

      // Retrieve current pricing.
      const { data: pricing, error: priceError } =
        await supabase
          .from("product_price_summary")
          .select("current_price_cents")
          .eq("product_id", watch.product_id)
          .maybeSingle();

      if (priceError) {
        throw new Error(
          `Price lookup failed: ${priceError.message}`
        );
      }

      const currentPrice =
        pricing?.current_price_cents;

      if (
        !Number.isSafeInteger(currentPrice) ||
        currentPrice < 0 ||
        currentPrice > watch.target_price_cents
      ) {
        continue;
      }

      results.triggeredAlerts++;

      // Existing unique index prevents duplicate
      // reservations across concurrent executions.
      const reservation = await reservePriceAlert(
        supabase,
        {
          watchId: watch.id,
          targetPriceCents: watch.target_price_cents,
          currentPriceCents: currentPrice,
          recipientEmail: user.email,
        }
      );

      if (!reservation.reserved) {
        results.duplicatesPrevented++;
        continue;
      }

      results.reservationsCreated++;

      // Product title is presentation-only.
      const { data: product, error: productError } =
        await supabase
          .from("products")
          .select("title")
          .eq("id", watch.product_id)
          .maybeSingle();

      if (productError) {
        console.error(
          "Product title lookup failed:",
          productError.message
        );
      }

      const title =
        product?.title || "Tracked product";

      // Existing delivery module performs another
      // eligibility check before claiming.
      const delivery = await deliverReservedAlert(
        supabase,
        reservation.notificationId,
        title
      );

      switch (delivery.status) {
        case "sent":
          results.emailsSent++;
          break;

        case "uncertain":
          results.uncertain++;
          break;

        case "ineligible":
          results.ineligible++;
          break;

        case "already_processed":
          results.duplicatesPrevented++;
          break;

        case "disabled":
          throw new Error(
            "Delivery became disabled during processing."
          );
      }
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error(
      "PricePilot production delivery error:",
      error
    );

    return NextResponse.json(
      { error: "Delivery processing failed." },
      { status: 500 }
    );
  }
}