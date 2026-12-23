import type { SupabaseClient } from "@supabase/supabase-js";
import { Resend } from "resend";

export type DeliveryResult =
  | { status: "disabled" }
  | { status: "already_processed" }
  | { status: "ineligible" }
  | { status: "sent"; resendEmailId: string }
  | { status: "uncertain" };

function formatPrice(cents: number): string {
  return `A$${(cents / 100).toFixed(2)}`;
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function sendingEnabled(): boolean {
  return (
    process.env.NODE_ENV === "production" &&
    process.env.EMAIL_ALERTS_ENABLED === "true" &&
    process.env.PRICEPILOT_PRODUCTION_EMAILS_APPROVED ===
      "true"
  );
}

function validSender(sender: string): boolean {
  const address = sender.match(
    /(?:^|<)([^<>\s]+@[^<>\s]+)>?$/
  )?.[1];

  if (!address) return false;

  const domain = address.split("@")[1]?.toLowerCase();

  return Boolean(
    domain &&
    domain !== "resend.dev" &&
    domain.endsWith(".resend.dev") === false
  );
}

export async function deliverReservedAlert(
  supabase: SupabaseClient,
  notificationId: string,
  productTitle: string
): Promise<DeliveryResult> {
  // No delivery unless production sending is approved.
  if (!sendingEnabled()) {
    return { status: "disabled" };
  }

  const resendKey = process.env.RESEND_API_KEY;
  const sender = process.env.RESEND_FROM_EMAIL;

  if (
    !resendKey ||
    !sender ||
    !validSender(sender)
  ) {
    return { status: "disabled" };
  }

  if (!notificationId.trim()) {
    throw new Error("Notification ID is required.");
  }

  // 1. Retrieve the existing reservation.
  const { data: notification, error: lookupError } =
    await supabase
      .from("notification_history")
      .select(
        "id,watch_id,target_price_cents,current_price_cents,recipient_email,status"
      )
      .eq("id", notificationId)
      .single();

  if (lookupError || !notification) {
    throw new Error("Notification lookup failed.");
  }

  if (notification.status !== "pending") {
    return { status: "already_processed" };
  }

  // 2. Verify that the watch is still eligible.
  const { data: watch, error: watchError } =
    await supabase
      .from("watches")
      .select(
        "id,user_id,product_id,target_price_cents,notifications_enabled"
      )
      .eq("id", notification.watch_id)
      .single();

  if (watchError) {
    throw new Error("Watch verification failed.");
  }

  if (
    !watch ||
    !watch.user_id ||
    !watch.notifications_enabled ||
    watch.target_price_cents !==
      notification.target_price_cents
  ) {
    return { status: "ineligible" };
  }

  // 3. Verify the authenticated account and recipient.
  const { data: userData, error: userError } =
    await supabase.auth.admin.getUserById(
      watch.user_id
    );

  if (userError) {
    throw new Error("Recipient verification failed.");
  }

  const user = userData?.user;

  if (
    !user ||
    !user.email ||
    !user.email_confirmed_at ||
    normalizeEmail(user.email) !==
      normalizeEmail(notification.recipient_email)
  ) {
    return { status: "ineligible" };
  }

  // 4. Confirm the current price still meets the target.
  const { data: pricing, error: priceError } =
    await supabase
      .from("product_price_summary")
      .select("current_price_cents")
      .eq("product_id", watch.product_id)
      .single();

  if (priceError) {
    throw new Error("Price verification failed.");
  }

  const currentPrice = pricing?.current_price_cents;

  if (
    !Number.isSafeInteger(currentPrice) ||
    currentPrice < 0 ||
    !Number.isSafeInteger(watch.target_price_cents) ||
    watch.target_price_cents <= 0 ||
    currentPrice > watch.target_price_cents
  ) {
    return { status: "ineligible" };
  }

  // 5. Atomically claim the pending notification.
  const { data: claimed, error: claimError } =
    await supabase
      .from("notification_history")
      .update({
        status: "processing",
        current_price_cents: currentPrice,
      })
      .eq("id", notificationId)
      .eq("status", "pending")
      .select("id");

  if (claimError) {
    throw new Error(
      `Notification claim failed: ${claimError.message}`
    );
  }

  if (!claimed || claimed.length !== 1) {
    return { status: "already_processed" };
  }

  // Only the successful claimant reaches this point.
  const resend = new Resend(resendKey);

  const message = [
    "PricePilot Price Alert",
    "",
    productTitle || "Tracked product",
    "",
    `Current Price: ${formatPrice(currentPrice)}`,
    `Your Target: ${formatPrice(
      watch.target_price_cents
    )}`,
    "",
    "Your target price has been reached!",
    "",
    "Please verify retailer pricing and",
    "availability before purchasing.",
  ].join("\n");

  try {
    // 6. Send using a stable idempotency key.
    const { data, error } = await resend.emails.send(
      {
        from: sender,
        to: [user.email],
        subject: "PricePilot: Target Price Reached",
        text: message,
      },
      {
        idempotencyKey: `price-alert/${notification.id}`,
      }
    );

    if (error || !data?.id) {
      throw new Error(
        "Resend did not confirm email acceptance."
      );
    }

    // 7. Record the accepted email.
    const { data: updated, error: historyError } =
      await supabase
        .from("notification_history")
        .update({
          status: "sent",
          resend_email_id: data.id,
          sent_at: new Date().toISOString(),
        })
        .eq("id", notificationId)
        .eq("status", "processing")
        .select("id");

    if (
      historyError ||
      !updated ||
      updated.length !== 1
    ) {
      throw new Error(
        "Email accepted, but notification history update failed."
      );
    }

    return {
      status: "sent",
      resendEmailId: data.id,
    };
  } catch (error) {
    console.error(
      "PricePilot delivery requires manual review:",
      error
    );

    // Leave status as processing.
    // Resend may have accepted the email.
    // Never automatically resend an uncertain delivery.
    return { status: "uncertain" };
  }
}