"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase-client";
import TriggeredAlerts from "@/components/TriggeredAlerts";

import {
  removeFromWatchlist,
  updateWatchTarget,
} from "@/lib/watchlist";

type Watch = {
  id: string;
  user_id: string;
  product_id: string;
  target_price_cents: number | null;
  notifications_enabled: boolean | null;
};

type Pricing = {
  product_id: string;
  current_price_cents: number | null;
};

type WatchlistItem = {
  id: string;
  slug?: string | null;
  title: string;
  brand: string | null;
  model: string | null;
  image_url: string | null;
  watch: Watch;
  pricing: Pricing | null;
};

export default function WatchlistPage() {
  const router = useRouter();

  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [targetInputs, setTargetInputs] = useState<
    Record<string, string>
  >({});

  const [messages, setMessages] = useState<
    Record<string, string>
  >({});

  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    loadWatchlist();
  }, []);

  async function loadWatchlist() {
    setLoading(true);
    setErrorMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        router.push("/login");
        return;
      }

      const { data: watches, error: watchError } =
        await supabase
          .from("watches")
          .select("*")
          .eq("user_id", user.id);

      if (watchError) throw watchError;

      if (!watches?.length) {
        setItems([]);
        setTargetInputs({});
        return;
      }

      const productIds = watches.map(
        (watch: Watch) => watch.product_id
      );

      const { data: products, error: productError } =
        await supabase
          .from("products")
          .select("*")
          .in("id", productIds);

      if (productError) throw productError;

      const { data: pricing, error: pricingError } =
        await supabase
          .from("product_price_summary")
          .select("*")
          .in("product_id", productIds);

      if (pricingError) throw pricingError;

      const combined: WatchlistItem[] = (products || [])
        .map((product) => {
          const watch = watches.find(
            (w: Watch) => w.product_id === product.id
          );

          const price = pricing?.find(
            (p: Pricing) => p.product_id === product.id
          );

          return {
            ...product,
            watch,
            pricing: price ?? null,
          };
        })
        .filter((product) => product.watch);

      const inputs: Record<string, string> = {};

      combined.forEach((product) => {
        const cents = product.watch.target_price_cents;

        inputs[product.id] =
          cents !== null
            ? (cents / 100).toFixed(2)
            : "";
      });

      setItems(combined);
      setTargetInputs(inputs);
    } catch (error) {
      console.error(error);
      setErrorMessage("Failed to load watchlist.");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateTarget(productId: string) {
    if (busyId) return;

    const input = (targetInputs[productId] ?? "").trim();

    if (!/^\d+(\.\d{1,2})?$/.test(input)) {
      setMessages((current) => ({
        ...current,
        [productId]: "Enter a valid price with up to 2 decimals.",
      }));
      return;
    }

    const cents = Math.round(Number(input) * 100);

    if (
      !Number.isSafeInteger(cents) ||
      cents <= 0 ||
      cents > 2147483647
    ) {
      setMessages((current) => ({
        ...current,
        [productId]: "Enter a valid positive price.",
      }));
      return;
    }

    setBusyId(productId);

    try {
      await updateWatchTarget(productId, cents);

      setItems((current) =>
        current.map((product) =>
          product.id === productId
            ? {
                ...product,
                watch: {
                  ...product.watch,
                  target_price_cents: cents,
                },
              }
            : product
        )
      );

      setTargetInputs((current) => ({
        ...current,
        [productId]: (cents / 100).toFixed(2),
      }));

      setMessages((current) => ({
        ...current,
        [productId]: "Target price updated successfully.",
      }));
    } catch (error) {
      console.error(error);

      setMessages((current) => ({
        ...current,
        [productId]: "Failed to update target price.",
      }));
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(productId: string) {
    if (busyId) return;

    setBusyId(productId);

    try {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error) throw error;

      if (!user?.email) {
        router.push("/login");
        return;
      }

      await removeFromWatchlist(user.email, productId);

      setItems((current) =>
        current.filter((product) => product.id !== productId)
      );
    } catch (error) {
      console.error(error);
      alert("Failed to remove watch.");
    } finally {
      setBusyId(null);
    }
  }

  const targetsReached = items.filter((product) => {
    const current = product.pricing?.current_price_cents;
    const target = product.watch.target_price_cents;

    return (
      typeof current === "number" &&
      typeof target === "number" &&
      target > 0 &&
      current <= target
    );
  }).length;

  return (
    <div style={{ padding: "24px" }}>
      <h1>My Watchlist</h1>

      {!loading && (
        <div
          style={{
            display: "flex",
            gap: "24px",
            marginBottom: "24px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <strong>{items.length}</strong>
            <div>Tracked Products</div>
          </div>

          <div>
            <strong>{targetsReached}</strong>
            <div>Targets Reached</div>
          </div>
        </div>
      )}

      {loading && <p>Loading...</p>}

      {errorMessage && (
        <p style={{ color: "#dc2626" }}>
          {errorMessage}
        </p>
      )}

      {!loading &&
        !errorMessage &&
        items.length === 0 && (
          <p>No watched products yet.</p>
        )}

      {!loading && !errorMessage && (
        <TriggeredAlerts items={items} />
      )}

      {items.map((product) => {
        const target = product.watch.target_price_cents;
        const current = product.pricing?.current_price_cents;

        const hasTarget =
          typeof target === "number" && target > 0;

        const hasCurrent =
          typeof current === "number";

        const reached =
          hasTarget && hasCurrent && current <= target;

        const difference =
          hasTarget && hasCurrent
            ? (current - target) / 100
            : null;

        return (
          <div
            key={product.id}
            style={{
              border: "1px solid #ddd",
              borderRadius: "12px",
              padding: "20px",
              marginBottom: "16px",
              background: "#ffffff",
              color: "#111827",
              boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
            }}
          >
            <h3>{product.title}</h3>

            <p>
              {product.brand} {product.model}
            </p>

            <p>
              Target Price:{" "}
              {hasTarget
                ? `A$${(target / 100).toFixed(2)}`
                : "Not configured"}
            </p>

            <p>
              Notifications:{" "}
              {product.watch.notifications_enabled
                ? "Enabled"
                : "Disabled"}
            </p>

            {hasCurrent && (
              <p>
                Current Price: A${(current / 100).toFixed(2)}
              </p>
            )}

            {difference !== null && (
              <p>
                Difference: A${difference.toFixed(2)}
              </p>
            )}

            {hasTarget && hasCurrent && (
              <div
                style={{
                  marginTop: "12px",
                  padding: "12px",
                  borderRadius: "8px",
                  background: reached ? "#dcfce7" : "#fee2e2",
                  border: reached
                    ? "1px solid #22c55e"
                    : "1px solid #ef4444",
                }}
              >
                <strong>
                  {reached
                    ? "Target Reached"
                    : "Waiting for Price Drop"}
                </strong>
              </div>
            )}

            {!hasCurrent && (
              <p>Current pricing unavailable.</p>
            )}

            <div
              style={{
                marginTop: "20px",
                padding: "16px",
                background: "#f3f4f6",
                borderRadius: "8px",
              }}
            >
              <strong>Edit Target Price</strong>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "10px",
                  marginTop: "12px",
                  alignItems: "center",
                }}
              >
                <label htmlFor={`target-${product.id}`}>
                  A$
                </label>

                <input
                  id={`target-${product.id}`}
                  type="number"
                  min="0.01"
                  max="21474836.47"
                  step="0.01"
                  placeholder="Enter target price"
                  value={targetInputs[product.id] ?? ""}
                  onChange={(event) => {
                    setTargetInputs((current) => ({
                      ...current,
                      [product.id]: event.target.value,
                    }));

                    setMessages((current) => ({
                      ...current,
                      [product.id]: "",
                    }));
                  }}
                  style={{
                    padding: "8px",
                    border: "1px solid #ccc",
                    borderRadius: "6px",
                    maxWidth: "180px",
                  }}
                />

                <button
                  type="button"
                  onClick={() => handleUpdateTarget(product.id)}
                  disabled={busyId !== null}
                  style={{
                    padding: "8px 14px",
                    background: "#2563eb",
                    color: "white",
                    border: "none",
                    borderRadius: "8px",
                    cursor: "pointer",
                  }}
                >
                  {busyId === product.id
                    ? "Working..."
                    : "Update Target"}
                </button>
              </div>

              {messages[product.id] && (
                <p role="status" style={{ marginTop: "10px" }}>
                  {messages[product.id]}
                </p>
              )}
            </div>

            {product.image_url && (
              <img
                src={product.image_url}
                alt={product.title}
                width={150}
                style={{ marginTop: "16px" }}
              />
            )}

            <div>
              <button
                type="button"
                onClick={() => handleRemove(product.id)}
                disabled={busyId !== null}
                style={{
                  marginTop: "16px",
                  padding: "8px 12px",
                  background: "#dc2626",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                }}
              >
                Remove Watch
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}