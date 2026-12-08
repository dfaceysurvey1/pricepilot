import Link from "next/link"; 
 
export default function CategoryCard({ 
  title, 
  slug, 
}: { 
  title: string; 
  slug: string; 
}) { 
  return ( 
    <Link href={`/category/${slug}`}> 
      <div style={{padding:"16px",border:"1px solid #ddd",borderRadius:"12px"}}> 
        <h3>{title}</h3> 
        <p>Browse category</p> 
      </div> 
    </Link> 
  ); 
}