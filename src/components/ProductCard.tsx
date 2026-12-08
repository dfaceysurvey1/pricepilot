import Link from "next/link"; 
 
export default function ProductCard({ product }: { product: any }) { 
  return ( 
    <div style={{padding:"16px",border:"1px solid #ddd",borderRadius:"12px"}}> 
      <h3>{product.title}</h3> 
      <p>{product.category}</p> 
      <Link href={`/product/${product.slug}`}>View Product</Link> 
    </div> 
  ); 
}