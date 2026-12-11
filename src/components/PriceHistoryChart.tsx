export default function PriceHistoryChart({
  history,
}: {
  history: {
    effective_price_cents: number;
    observed_at: string;
  }[];
}) {
  if (!history?.length) {
    return null;
  }

  const prices = history.map(
    (h) => h.effective_price_cents / 100
  );

  const max = Math.max(...prices);
  const min = Math.min(...prices);

  const width = 700;
  const height = 250;
  const padding = 30;

  const points = prices.map((price, index) => {
    const x =
      padding +
      (index *
        (width - padding * 2)) /
        (prices.length - 1);

    const y =
      height -
      padding -
      ((price - min) / (max - min || 1)) *
        (height - padding * 2);

    return `${x},${y}`;
  });

  return (
    <div
      style={{
        marginBottom: "32px",
        overflowX: "auto",
      }}
    >
      <svg
        width={width}
        height={height}
        style={{
          border: "1px solid #ddd",
          borderRadius: "8px",
          background: "#fff",
        }}
      >
        <polyline
          fill="none"
          stroke="#0070f3"
          strokeWidth="3"
          points={points.join(" ")}
        />

        {points.map((point, index) => {
          const [cx, cy] = point
            .split(",")
            .map(Number);

          return (
            <circle
              key={index}
              cx={cx}
              cy={cy}
              r="4"
              fill="#0070f3"
            />
          );
        })}
      </svg>
    </div>
  );
}