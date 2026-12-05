import { supabase } from "./supabase";

export async function getProductBySlug(slug: string) {
  const { data: product, error: productError } =
    await supabase
      .from("products")
      .select("*")
      .eq("slug", slug)
      .single();

  if (productError || !product) {
    return null;
  }

  const { data: pricing } = await supabase
    .from("product_price_summary")
    .select("*")
    .eq("product_id", product.id)
    .single();

  return {
    ...product,
    pricing,
  };
}