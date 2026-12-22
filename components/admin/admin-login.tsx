"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";

export function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    setBusy(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error || "That sign-in did not work.");
      return;
    }
    router.refresh();
  }

  return (
    <section className="wrap max-w-md py-16">
      <Image src="/images/logo-red.png" alt="" width={56} height={56} className="h-14 w-14" />
      <p className="mt-5 text-sm font-semibold uppercase tracking-[0.16em] text-red">Staff only</p>
      <h1 className="mt-3 text-4xl">Santa operations</h1>
      <p className="mt-3 leading-7 text-ink-soft">Sign in to see orders, licenses, and conversations.</p>
      <form className="mt-8 grid gap-5" onSubmit={(event) => void submit(event)}>
        <Field label="Email">
          <TextInput
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field label="Password" error={error}>
          <TextInput
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        <Button type="submit" disabled={busy}>
          {busy ? "Checking" : "Sign in"}
        </Button>
      </form>
    </section>
  );
}

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="text-sm font-semibold text-pine"
      onClick={() => {
        void fetch("/api/admin/logout", { method: "POST" }).then(() => {
          router.refresh();
        });
      }}
    >
      Sign out
    </button>
  );
}
