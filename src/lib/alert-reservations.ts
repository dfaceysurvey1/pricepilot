import type { SupabaseClient } from "@supabase/supabase-js";

export type AlertReservationInput = {
  watchId: string;
  targetPriceCents: number;
  currentPriceCents: number;
  recipientEmail: string;
};

export type AlertReservationResult =
  | {
      reserved: true;
      notificationId: string;
    }
  | {
      reserved: false;
      reason: "duplicate";
    };

export async function reservePriceAlert(
  supabase: SupabaseClient,
  input: AlertReservationInput
): Promise<AlertReservationResult> {
  const {
    watchId,
    targetPriceCents,
    currentPriceCents,
    recipientEmail,
  } = input;

  if (
    !watchId ||
    !recipientEmail.trim() ||
    !Number.isSafeInteger(targetPriceCents) ||
    !Number.isSafeInteger(currentPriceCents) ||
    targetPriceCents <= 0 ||
    currentPriceCents < 0 ||
    currentPriceCents > targetPriceCents
  ) {
    throw new Error("Invalid alert reservation input.");
  }

  // The database unique index makes this insertion atomic.
  // Only one request can reserve a watch-and-target pair.

  const { data, error } = await supabase
    .from("notification_history")
    .insert({
      watch_id: watchId,
      target_price_cents: targetPriceCents,
      current_price_cents: currentPriceCents,
      recipient_email: recipientEmail.trim().toLowerCase(),
      status: "pending",
    })
    .select("id")
    .single();

  if (error) {
    // PostgreSQL unique constraint violation.
    if (error.code === "23505") {
      return {
        reserved: false,
        reason: "duplicate",
      };
    }

    // Other errors must not be treated as successful claims.
    throw new Error(
      `Alert reservation failed: ${error.message}`
    );
  }

  if (!data?.id) {
    throw new Error(
      "Alert reservation did not return a notification ID."
    );
  }

  return {
    reserved: true,
    notificationId: data.id,
  };
}