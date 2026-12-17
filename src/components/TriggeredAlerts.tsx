import Link from "next/link";

type AlertProduct = {
  id: string;
  slug?: string | null;
  title: string;
  watch: {
    target_price_cents: number | null;
    notifications_enabled: boolean | null;
  };
  pricing: {
    current_price_cents: number | null;
  } | null;
};

export default function TriggeredAlerts({
  items,
}: {
  items: AlertProduct[];
}) {
  const alerts = items.filter((product) => {
    const current = product.pricing?.current_price_cents;
    const target = product.watch.target_price_cents;

    return (
      typeof current === "number" &&
      typeof target === "number" &&
      target > 0 &&
      current <= target
    );
  });

  const formatPrice = (cents: number) =>
    `A$${(cents / 100).toFixed(2)}`;

  return (
    <section
      style={{
        marginBottom: "28px",
        padding: "20px",
        border: "1px solid #86efac",
        borderRadius: "12px",
        background: "#f0fdf4",
        color: "#14532d",
      }}
    >
      <h2 style={{ marginTop: 0 }}>
        🔔 Triggered Price Alerts
      </h2>

      <p>
        <strong>{alerts.length}</strong>{" "}
        {alerts.length === 1
          ? "product has"
          : "products have"}{" "}
        reached your target price.
      </p>

      {alerts.length === 0 ? (
        <p style={{ marginBottom: 0 }}>
          No price alerts have been triggered yet.
          We'll highlight opportunities here when
          a tracked product reaches your target.
        </p>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
            gap: "16px",
          }}
        >
          {alerts.map((product) => {
            const current =
              product.pricing!.current_price_cents!;

            const target =
              product.watch.target_price_cents!;

            const difference = target - current;

            return (
              <article
                key={product.id}
                style={{
                  padding: "18px",
                  background: "#ffffff",
                  border: "1px solid #22c55e",
                  borderRadius: "10px",
                  color: "#111827",
                }}
              >
                <h3 style={{ marginTop: 0 }}>
                  {product.title}
                </h3>

                <p>
                  Current Price:{" "}
                  <strong>
                    {formatPrice(current)}
                  </strong>
                </p>

                <p>
                  Target Price:{" "}
                  {formatPrice(target)}
                </p>

                <p>
                  Below Target:{" "}
                  <strong>
                    {formatPrice(difference)}
                  </strong>
                </p>

                <div
                  style={{
                    padding: "10px",
                    marginBottom: "14px",
                    borderRadius: "8px",
                    background: "#dcfce7",
                    color: "#166534",
                    fontWeight: "bold",
                  }}
                >
                  🟢 Buy Opportunity Detected
                </div>

                <p style={{ fontSize: "13px" }}>
                  Email notifications:{" "}
                  {product.watch.notifications_enabled
                    ? "Enabled"
                    : "Disabled"}
                </p>

                {product.slug && (
                  <Link
                    href={`/product/${product.slug}`}
                    style={{
                      display: "inline-block",
                      marginTop: "6px",
                      padding: "10px 14px",
                      background: "#166534",
                      color: "#ffffff",
                      borderRadius: "8px",
                      textDecoration: "none",
                    }}
                  >
                    View Product
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}