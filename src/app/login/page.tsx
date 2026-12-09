"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Auth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import { supabase } from "../../lib/supabase-client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);

 useEffect(() => {
  async function checkUser() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const userEmail = user?.email ?? null;

    setEmail(userEmail);

    if (userEmail) {
      localStorage.setItem("email", userEmail);
      router.push("/");
    }
  }

  checkUser();

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    const userEmail = session?.user?.email ?? null;

    setEmail(userEmail);

    if (userEmail) {
      localStorage.setItem("email", userEmail);
      router.push("/");
    }
  });

  return () => subscription.unsubscribe();
}, [router]);

 if (email) {
  return null;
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
