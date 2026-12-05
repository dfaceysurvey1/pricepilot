import Link from "next/link";
import { supabase } from "../lib/supabase";

function dollars(cents: number | null) {
  if (cents == null) return "-";
  return `A$${(cents / 100).toFixed(0)}`;
}

export default async function Home() {
  const { data: products, error } = await supabase
    .from("product_price_summary")
    .select("*")
    .order("title");

  return (
    <main style={{ padding: "24px", maxWidth: "900px" }}>
      <h1>PricePilot</h1>

      <p>SSD demonstration catalogue.</p>

      {error && (
        <pre>{JSON.stringify(error, null, 2)}</pre>
      )}

      <div
        style={{
          display: "grid",
          gap: "16px",
        }}
      >
        {products?.map((product) => {
          const slug = product.title
            .toLowerCase()
            .replaceAll(" ", "-");

          return (
            <Link
              key={product.product_id}
              href={`/product/${slug}`}
              style={{
                textDecoration: "none",
                color: "inherit",
              }}
            >
              <div
                style={{
                  border: "1px solid #ddd",
                  borderRadius: "8px",
                  padding: "16px",
                  cursor: "pointer",
                }}
              >
                <h3>{product.title}</h3>

                <p>
                  Current: {dollars(product.current_price_cents)}
                  <br />
                  Low: {dollars(product.lowest_price_cents)}
                  <br />
                  High: {dollars(product.highest_price_cents)}
                </p>

                {product.demonstration_data_only && (
                  <p>
                    <em>
                      Demonstration pricing data only.
                    </em>
                  </p>
                )}

                <button>
                  WATCH PRICE
                </button>
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}