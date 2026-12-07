import Link from "next/link"; 
import { supabase } from "@/lib/supabase"; 
 
export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
 const { slug } = await params;
  const { data: products } = await supabase 
    .from("products") 
    .select("*") 
    .eq("category", slug) 
    .order("title"); 
 
  return <main>{products?.length}</main>; 
}