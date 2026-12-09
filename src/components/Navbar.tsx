"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase-client";

export default function Navbar() {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadUser();
    });

    return () => subscription.unsubscribe();
  }, []);

  async function loadUser() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    setEmail(user?.email ?? null);
  }

async function signOut() {
  localStorage.removeItem("email");
  await supabase.auth.signOut();
  window.location.href = "/";
}

  return (
    <nav
      style={{
        display: "flex",
        justifyContent: "space-between",
        padding: "16px 24px",
        borderBottom: "1px solid #eee",
      }}
    >
      <Link href="/">PricePilot</Link>

      <div
        style={{
          display: "flex",
          gap: "16px",
          alignItems: "center",
        }}
      >
        <Link href="/">Home</Link>

        {email ? (
          <>
            <Link href="/watchlist">Watchlist</Link>

            <span>{email}</span>

            <button onClick={signOut}>
              Sign Out
            </button>
          </>
        ) : (
          <Link href="/login">
            Sign In
          </Link>
        )}
      </div>
    </nav>
  );
}