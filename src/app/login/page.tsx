"use client";

import { useEffect, useState } from "react";
import { Auth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import { supabase } from "../../lib/supabase-client";

export default function LoginPage() {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
  supabase.auth.getUser().then(({ data }) => {
    const userEmail = data.user?.email ?? null;

    setEmail(userEmail);

    if (userEmail) {
      localStorage.setItem("email", userEmail);
    }
  });
}, []);

  if (email) {
    return (
      <main style={{ padding: "24px" }}>
        <h1>PricePilot</h1>
        <p>Signed in as: {email}</p>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: "420px", margin: "40px auto" }}>
      <h1>PricePilot Sign In</h1>

      <Auth
        supabaseClient={supabase}
        appearance={{ theme: ThemeSupa }}
        providers={[]}
      />
    </main>
  );
}
