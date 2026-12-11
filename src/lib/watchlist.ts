import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function addToWatchlist(
  email: string,
  productId: string,
  targetPriceCents: number | null
) {
  const { data: existing } = await supabase
    .from("watches")
    .select("id")
    .eq("email", email)
    .eq("product_id", productId)
    .limit(1);

  if (existing && existing.length > 0) {
    const { error } = await supabase
      .from("watches")
      .update({
        target_price_cents: targetPriceCents,
        notifications_enabled: true,
      })
      .eq("email", email)
      .eq("product_id", productId);

    if (error) {
      throw error;
    }

    return;
  }

  const { error } = await supabase
    .from("watches")
    .insert({
      email,
      product_id: productId,
      target_price_cents: targetPriceCents,
      notifications_enabled: true,
    });

  if (error) {
    throw error;
  }
}
export async function removeFromWatchlist(
  email: string,
  productId: string
) {
  const { error } = await supabase
    .from("watches")
    .delete()
    .eq("email", email)
    .eq("product_id", productId);

  console.log("Delete watch result", {
    email,
    productId,
    error,
  });

  if (error) {
    throw error;
  }
}