"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { addToWatchlist } from "@/lib/watchlist";

export default function WatchButton({
  productId,
}: {
  productId: string;
}) {
  const [targetPrice, setTargetPrice] =
    useState("");

  async function handleClick() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      alert("Please sign in first");
      return;
    }

    try {
      const targetPriceCents =
        targetPrice.trim() === ""
          ? null
          : Math.round(
              Number(targetPrice) * 100
            );

      await addToWatchlist(
        user.email!,
        productId,
        targetPriceCents
      );

      alert("Added to watchlist!");
    } catch (error: any) {
      console.error(error);
      alert(error.message);
    }
  }

  return (
    <div
      style={{
        marginTop: "24px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        maxWidth: "320px",
      }}
    >
      <label>
        Target Price (AUD)
      </label>

      <input
        type="number"
        placeholder="Enter target price"
        value={targetPrice}
        onChange={(e) =>
          setTargetPrice(e.target.value)
        }
        style={{
          padding: "10px",
          border: "1px solid #ddd",
          borderRadius: "8px",
        }}
      />

      <p
        style={{
          fontSize: "12px",
          color: "#666",
          margin: 0,
        }}
      >
        Get notified when the price falls to
        your target.
      </p>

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
    </div>
  );
}
