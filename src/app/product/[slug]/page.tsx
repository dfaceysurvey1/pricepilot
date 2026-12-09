import { getProductBySlug } from "@/lib/products";
import WatchButton from "@/components/WatchButton";

function dollars(cents: number | null) {
  if (cents == null) return "-";
  return `A$${(cents / 100).toFixed(0)}`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-AU");
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = await getProductBySlug(slug);

  if (!product) {
    return <h1>Product not found</h1>;
  }

  return (
    <main
      style={{
        padding: "24px",
        maxWidth: "900px",
      }}
    >
      <h1>{product.title}</h1>

      <p>
        {product.brand} {product.model}
      </p>

      <p>
        Capacity: {product.capacity_gb} GB
      </p>

      <h2>Pricing</h2>

      <p>
        Current:{" "}
        {dollars(
          product.pricing?.current_price_cents
        )}
      </p>

      <p>
        Lowest:{" "}
        {dollars(
          product.pricing?.lowest_price_cents
        )}
      </p>

      <p>
        Highest:{" "}
        {dollars(
          product.pricing?.highest_price_cents
        )}
      </p>

      <p>
        Median:{" "}
        {dollars(
          product.pricing?.median_price_cents
        )}
      </p>

      <h2>Price History</h2>

      {product.priceHistory?.length ? (
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            marginBottom: "24px",
          }}
        >
          <thead>
            <tr>
              <th
                style={{
                  textAlign: "left",
                  padding: "8px",
                  borderBottom: "1px solid #ddd",
                }}
              >
                Date
              </th>

              <th
                style={{
                  textAlign: "right",
                  padding: "8px",
                  borderBottom: "1px solid #ddd",
                }}
              >
                Price
              </th>
            </tr>
          </thead>

          <tbody>
            {product.priceHistory.map(
              (
                row: {
                  effective_price_cents: number;
                  observed_at: string;
                },
                index: number
              ) => (
                <tr key={index}>
                  <td
                    style={{
                      padding: "8px",
                      borderBottom:
                        "1px solid #f0f0f0",
                    }}
                  >
                    {formatDate(row.observed_at)}
                  </td>

                  <td
                    style={{
                      padding: "8px",
                      borderBottom:
                        "1px solid #f0f0f0",
                      textAlign: "right",
                    }}
                  >
                    {dollars(
                      row.effective_price_cents
                    )}
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      ) : (
        <p>No price history available.</p>
      )}

      <p>Product ID: {product.id}</p>

      <WatchButton productId={product.id} />
    </main>
  );
}