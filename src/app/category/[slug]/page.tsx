import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ProductCard from "@/components/ProductCard";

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
    <main
      style={{
        padding: "24px",
        maxWidth: "1200px",
        margin: "0 auto",
      }}
    >
      <p>
        <Link href="/">
          ← Back to Home
        </Link>
      </p>

      <h1>
        {slug.charAt(0).toUpperCase() +
          slug.slice(1)}
      </h1>

      <p>
        Products found:{" "}
        {products?.length ?? 0}
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit,minmax(280px,1fr))",
          gap: "16px",
          marginTop: "24px",
        }}
      >
        {products?.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
          />
        ))}
      </div>
    </main>
  );
}