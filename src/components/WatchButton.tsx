"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase-client";
import { addToWatchlist } from "@/lib/watchlist";

export default function WatchButton({
  productId,
}: {
  productId: string;
}) {
  const [targetPrice, setTargetPrice] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleClick() {
    if (saving) return;

    setSaving(true);

    try {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error) throw error;

      if (!user?.email) {
        alert("Please sign in first.");
        return;
      }

      let targetPriceCents: number | null = null;

      const input = targetPrice.trim();

      if (input !== "") {
        if (!/^\d+(\.\d{1,2})?$/.test(input)) {
          alert("Enter a valid price with up to two decimals.");
          return;
        }

        targetPriceCents = Math.round(Number(input) * 100);

        if (
          !Number.isSafeInteger(targetPriceCents) ||
          targetPriceCents <= 0 ||
          targetPriceCents > 2147483647
        ) {
          alert("Enter a valid positive target price.");
          return;
        }
      }

      await addToWatchlist(
        user.email,
        productId,
        targetPriceCents
      );

      alert("Watchlist updated successfully!");
    } catch (error: unknown) {
      console.error(error);

      alert(
        error instanceof Error
          ? error.message
          : "Failed to update watchlist."
      );
    } finally {
      setSaving(false);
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
      <label htmlFor={`watch-target-${productId}`}>
        Target Price (AUD)
      </label>

      <input
        id={`watch-target-${productId}`}
        type="number"
        min="0.01"
        max="21474836.47"
        step="0.01"
        placeholder="Enter target price"
        value={targetPrice}
        onChange={(e) => setTargetPrice(e.target.value)}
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
        Get notified when the price falls to your target.
      </p>

      <button
        type="button"
        onClick={handleClick}
        disabled={saving}
        style={{
          padding: "12px 20px",
          background: "#2563eb",
          color: "white",
          border: "none",
          borderRadius: "8px",
          cursor: saving ? "wait" : "pointer",
        }}
      >
        {saving ? "SAVING..." : "WATCH PRICE"}
      </button>
    </div>
  );
}