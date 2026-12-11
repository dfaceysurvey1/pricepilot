import Link from "next/link";
import { supabase } from "../lib/supabase";
import CategoryCard from "@/components/CategoryCard";
import ProductCard from "@/components/ProductCard";
import SearchBar from "@/components/SearchBar";

export default async function Home() {
  const { data: products, error } = await supabase
    .from("products")
    .select("id,title,slug,category,brand")
    .order("title");

  const categories = [
    ...new Set(products?.map((p) => p.category) ?? []),
  ];

  return (
    <main
      style={{
        padding: "24px",
        maxWidth: "1200px",
        margin: "0 auto",
      }}
    >
      <h1>PricePilot</h1>

      <p>
        Compare prices, track products, and receive
        price alerts.
      </p>

      <div style={{ marginBottom: "24px" }}>
        <SearchBar />
      </div>

      <p>
        <Link href="/watchlist">
          My Watchlist
        </Link>
      </p>

      <h2>Browse Categories</h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit,minmax(220px,1fr))",
          gap: "16px",
          marginBottom: "32px",
        }}
      >
        {categories.map((category) => (
          <CategoryCard
            key={category}
            title={
              category.charAt(0).toUpperCase() +
              category.slice(1)
            }
            slug={category}
          />
        ))}
      </div>

      <h2>Featured Products</h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit,minmax(280px,1fr))",
          gap: "16px",
        }}
      >
        {products?.slice(0, 6).map((product) => (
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