import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function addToWatchlist(
  userId: string,
  productId: string

) {
  const { error } = await supabase
    .from("watchlists")
    .insert({
      user_id: userId,
      product_id: productId,
    });

  if (error) {
    throw error;
  }
}