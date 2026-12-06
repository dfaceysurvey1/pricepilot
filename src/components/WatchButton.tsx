"use client";

import { supabase } from "@/lib/supabase";
import { addToWatchlist } from "@/lib/watchlist";

export default function WatchButton({
  productId,
}: {
  productId: string;
}) {
  async function handleClick() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      alert("Please sign in first");
      return;
    }

    try {
      await addToWatchlist(user.email!, productId);

      alert("Added to watchlist!");
} catch (error: any) {
  console.error(error);
  alert(error.message);
}
}

  return (
    <button
      onClick={handleClick}
      style={{
        padding: "12px 20px",
        background: "#2563eb",
        color: "white",
        border: "none",
        borderRadius: "8px",
        cursor: "pointer",
      }}
    >
      WATCH PRICE
    </button>
  );
}