"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SearchBar() {
  const [q, setQ] = useState("");
  const router = useRouter();

  function search() {
    const term = q.trim();

    if (!term) return;

    router.push(`/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <input
      value={q}
      onChange={(e) => setQ(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          search();
        }
      }}
      placeholder="Search products..."
      style={{
        width: "100%",
        padding: "12px",
      }}
    />
  );
}