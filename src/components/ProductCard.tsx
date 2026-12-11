import Link from "next/link";

export default function ProductCard({
  product,
}: {
  product: any;
}) {
  return (
    <Link
      href={`/product/${product.slug}`}
      style={{
        textDecoration: "none",
        color: "inherit",
      }}
    >
      <div
        style={{
          padding: "16px",
          border: "1px solid #ddd",
          borderRadius: "12px",
          height: "100%",
          backgroundColor: "#fff",
          transition: "all 0.2s ease",
        }}
      >
        {product.image_url && (
          <img
            src={product.image_url}
            alt={product.title}
            style={{
              width: "100%",
              height: "180px",
              objectFit: "contain",
              marginBottom: "12px",
            }}
          />
        )}

        <h3
          style={{
            margin: "0 0 8px 0",
          }}
        >
          {product.title}
        </h3>

        <p
          style={{
            color: "#666",
            margin: "0 0 4px 0",
          }}
        >
          Brand: {product.brand}
        </p>

        <p
          style={{
            color: "#666",
            margin: "0 0 16px 0",
          }}
        >
          Category: {product.category}
        </p>

        <div
          style={{
            marginTop: "auto",
            fontWeight: "bold",
            color: "#0070f3",
          }}
        >
          View Product →
        </div>
      </div>
    </Link>
  );
}
