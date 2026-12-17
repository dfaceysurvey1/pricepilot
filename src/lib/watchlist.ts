import { supabase } from "@/lib/supabase-client";

async function getAuthenticatedUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) throw error;

  if (!user || !user.email) {
    throw new Error("Please sign in first.");
  }

  return user;
}

export async function addToWatchlist(
  email: string,
  productId: string,
  targetPriceCents: number | null
) {
  const user = await getAuthenticatedUser();

  if (email.toLowerCase() !== user.email!.toLowerCase()) {
    throw new Error("Authenticated user does not match.");
  }

  if (
    targetPriceCents !== null &&
    (
      !Number.isSafeInteger(targetPriceCents) ||
      targetPriceCents <= 0 ||
      targetPriceCents > 2147483647
    )
  ) {
    throw new Error("Invalid target price.");
  }

  const { data: existing, error: lookupError } =
    await supabase
      .from("watches")
      .select("id")
      .eq("user_id", user.id)
      .eq("product_id", productId)
      .limit(1);

  if (lookupError) throw lookupError;

  if (existing && existing.length > 0) {
    const { data, error } = await supabase
      .from("watches")
      .update({
        target_price_cents: targetPriceCents,
        notifications_enabled: true,
      })
      .eq("id", existing[0].id)
      .eq("user_id", user.id)
      .select("id");

    if (error) throw error;

    if (!data?.length) {
      throw new Error("Watch could not be updated.");
    }

    return;
  }

  const { error } = await supabase
    .from("watches")
    .insert({
      user_id: user.id,
      email: user.email,
      product_id: productId,
      target_price_cents: targetPriceCents,
      notifications_enabled: true,
    });

  if (error) throw error;
}

export async function updateWatchTarget(
  productId: string,
  targetPriceCents: number
) {
  const user = await getAuthenticatedUser();

  if (
    !Number.isSafeInteger(targetPriceCents) ||
    targetPriceCents <= 0 ||
    targetPriceCents > 2147483647
  ) {
    throw new Error("Invalid target price.");
  }

  const { data, error } = await supabase
    .from("watches")
    .update({
      target_price_cents: targetPriceCents,
    })
    .eq("user_id", user.id)
    .eq("product_id", productId)
    .select("id");

  if (error) throw error;

  if (!data || data.length !== 1) {
    throw new Error("Target price was not updated.");
  }
}

export async function removeFromWatchlist(
  email: string,
  productId: string
) {
  const user = await getAuthenticatedUser();

  if (email.toLowerCase() !== user.email!.toLowerCase()) {
    throw new Error("Authenticated user does not match.");
  }

  const { data, error } = await supabase
    .from("watches")
    .delete()
    .eq("user_id", user.id)
    .eq("product_id", productId)
    .select("id");

  if (error) throw error;

  if (!data?.length) {
    throw new Error("Watch was not deleted.");
  }
}
