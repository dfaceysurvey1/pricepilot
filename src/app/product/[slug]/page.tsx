import { getProductBySlug } from "@/lib/products";
import WatchButton from "@/components/WatchButton";

function dollars(cents: number | null) {
  if (cents == null) return "-";
  return `A$${(cents / 100).toFixed(0)}`;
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

Product ID: {product.id}

      <WatchButton productId={product.id} />
    </main>
  );
}