import ProductCard from "@/components/ProductCard";
import { supabase } from "@/lib/supabase";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;

  let query = supabase
    .from("products")
    .select("*")
    .order("title");

  if (q) {
    query = query.or(
      `title.ilike.%${q}%,brand.ilike.%${q}%,model.ilike.%${q}%`
    );
  }

  const { data: products, error } = await query;

  return (
    <main
      style={{
        padding: "24px",
        maxWidth: "1200px",
        margin: "0 auto",
      }}
    >
      <h1>Search Results</h1>

      <p>
        {products?.length ?? 0} result(s) for "{q}"
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit,minmax(280px,1fr))",
          gap: "16px",
        }}
      >
        {products?.map((product) => (
          <ProductCard
            key={product.slug}
            product={product}
          />
        ))}
      </div>

      {error && (
        <pre>
          {JSON.stringify(error, null, 2)}
        </pre>
      )}
    </main>
  );
}