import Link from "next/link"; 
import { supabase } from "../lib/supabase"; 
 
export default async function Home() { 
  const { data: products } = await supabase 
    .from("products") 
    .select("category"); 
 
  const categories = [...new Set(products?.map(p => p.category) ?? [])]; 
 
  return ( 
    <main> 
      <h1>PricePilot</h1> 
      <h2>Browse Categories</h2> 
    </main> 
  ); 
}