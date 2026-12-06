import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function addToWatchlist(
  email: string,
  productId: string
) {
  const { error } = await supabase
    .from("watches")
    .insert({
      email,
      product_id: productId,
    });

  if (error) {
    throw error;
  }
}