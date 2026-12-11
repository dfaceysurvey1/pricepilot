"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function WatchlistPage() {
  const router = useRouter();

  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWatchlist();
  }, []);

  async function loadWatchlist() {
    try {
      const email = localStorage.getItem("email");

      if (!email) {
        router.push("/login");
        return;
      }

      const { data: watches, error: watchError } =
        await supabase
          .from("watches")
          .select("*")
          .eq("email", email);

      if (watchError) throw watchError;

      if (!watches?.length) {
        setItems([]);
        setLoading(false);
        return;
      }

      const productIds = watches.map(
        (w) => w.product_id
      );

      const { data: products, error: productError } =
        await supabase
          .from("products")
          .select("*")
          .in("id", productIds);

      if (productError) throw productError;

      const { data: pricing } = await supabase
        .from("product_price_summary")
        .select("*")
        .in("product_id", productIds);

      const combined = (products || []).map(
        (product) => {
          const watch = watches.find(
            (w) => w.product_id === product.id
          );

          const price = pricing?.find(
            (p) => p.product_id === product.id
          );

          return {
            ...product,
            watch,
            pricing: price,
          };
        }
      );

      setItems(combined);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: "24px" }}>
      <h1>My Watchlist</h1>

      {loading && <p>Loading...</p>}

      {!loading && items.length === 0 && (
        <p>No watched products yet.</p>
      )}

      {items.map((product) => (
        <div
          key={product.id}
          style={{
            border: "1px solid #ddd",
            padding: "16px",
            marginBottom: "16px",
            borderRadius: "8px",
          }}
        >
          <h3>{product.title}</h3>

          <p>
            {product.brand} {product.model}
          </p>

          {product.watch?.target_price_cents && (
            <>
              <p>
                Target Price: A$
                {(
                  product.watch
                    .target_price_cents / 100
                ).toFixed(0)}
              </p>

              <p>
                Notifications:{" "}
                {product.watch
                  .notifications_enabled
                  ? "✅ Enabled"
                  : "❌ Disabled"}
              </p>
            </>
          )}

          {product.pricing?.current_price_cents &&
            product.watch
              ?.target_price_cents && (
              <>
                <p>
                  Current Price: A$
                  {(
                    product.pricing
                      .current_price_cents / 100
                  ).toFixed(0)}
                </p>

                <p>
                  Difference: A$
                  {(
                    (
                      product.pricing
                        .current_price_cents -
                      product.watch
                        .target_price_cents
                    ) / 100
                  ).toFixed(0)}
                </p>

                <p>
                  {product.pricing
                    .current_price_cents <=
                  product.watch
                    .target_price_cents
                    ? "🟢 Target Reached"
                    : "🔴 Waiting for Price Drop"}
                </p>
              </>
            )}

          {product.image_url && (
            <img
              src={product.image_url}
              alt={product.title}
              width={150}
            />
          )}
        </div>
      ))}
    </div>
  );
}
