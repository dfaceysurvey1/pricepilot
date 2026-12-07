import Link from "next/link"; 
import { supabase } from "../lib/supabase"; 
 
export default async function Home() { 
  const { data: products, error } = await supabase 
    .from("products") 
    .select("category,title,slug") 
    .order("title"); 
 
  const categories = [...new Set(products?.map(p => p.category) ?? [])]; 
 
  return ( 
    <main style={{ padding: "24px", maxWidth: "900px", margin: "0 auto" }}> 
      <h1>PricePilot</h1> 
      <p>Compare prices, track products, and receive price alerts.</p> 
 
      <p><Link href="/watchlist">My Watchlist</Link></p> 
 
      <h2>Browse Categories</h2> 
 
      {categories.map(category => ( 
        <div key={category}> 
          <Link href={`/category/${category}`}>{category}</Link> 
        </div> 
      ))} 
 
      <h2>All Products</h2> 
 
      {products?.map(product => ( 
        <div key={product.slug}> 
          <Link href={`/product/${product.slug}`}> 
            {product.title} 
          </Link> 
        </div> 
      ))} 
 
      {error && <pre>{JSON.stringify(error,null,2)}</pre>} 
    </main> 
  ); 
}