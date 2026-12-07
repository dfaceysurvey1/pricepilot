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
 
  return ( 
    <main style={{ padding: "24px", maxWidth: "900px" }}> 
      <h1>{slug}</h1> 
 
      <p> 
        Products found: {products?.length ?? 0} 
      </p> 
 
      {products?.map((product) => ( 
        <div key={product.id}> 
          <Link href={`/product/${product.slug}`}> 
            {product.title} 
          </Link> 
        </div> 
      ))} 
    </main> 
  ); 
}