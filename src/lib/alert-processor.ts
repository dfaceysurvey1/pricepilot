import type { SupabaseClient } from "@supabase/supabase-js";

export type AlertProcessorResult = {
  mode: "dry-run";
  pendingNotifications: number;
  processingNotifications: number;
  sentNotifications: number;
  failedNotifications: number;
  emailsSent: 0;
};

type NotificationStatus =
  | "pending"
  | "processing"
  | "sent"
  | "failed";

async function countNotifications(
  supabase: SupabaseClient,
  status: NotificationStatus
): Promise<number> {
  const { count, error } = await supabase
    .from("notification_history")
    .select("id", {
      count: "exact",
      head: true,
    })
    .eq("status", status);

  if (error) {
    throw new Error(
      `Failed to count ${status} notifications: ${error.message}`
    );
  }

  if (count === null) {
    throw new Error(
      `Notification count unavailable for status: ${status}`
    );
  }

  return count;
}

export async function inspectAlertQueue(
  supabase: SupabaseClient
): Promise<AlertProcessorResult> {
  const [
    pending,
    processing,
    sent,
    failed,
  ] = await Promise.all([
    countNotifications(supabase, "pending"),
    countNotifications(supabase, "processing"),
    countNotifications(supabase, "sent"),
    countNotifications(supabase, "failed"),
  ]);

  return {
    mode: "dry-run",
    pendingNotifications: pending,
    processingNotifications: processing,
    sentNotifications: sent,
    failedNotifications: failed,
    emailsSent: 0,
  };
}
