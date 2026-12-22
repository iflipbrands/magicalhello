import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { AdminLogin, SignOutButton } from "@/components/admin/admin-login";
import { AdminDesk } from "@/components/admin/admin-desk";
import { CostDashboard } from "@/components/admin/cost-dashboard";
import { adminCookieName, sessionTokenValid } from "@/lib/admin-session";
import { productConfig } from "@/lib/config";
import { santaAvatarPrompt, santaSceneOptions } from "@/lib/lemonslice/personality";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

const checks = [
  ["LemonSlice API key", Boolean(process.env.LEMONSLICE_API_KEY)],
  ["Traditional Santa", Boolean(process.env.LEMONSLICE_AGENT_ID)],
  ["Black Santa", Boolean(process.env.LEMONSLICE_AGENT_ID_BLACK)],
  ["Stripe secret key", Boolean(process.env.STRIPE_SECRET_KEY)],
  ["Stripe webhook secret", Boolean(process.env.STRIPE_WEBHOOK_SECRET)],
  ["Supabase URL", Boolean(process.env.SUPABASE_URL)],
  ["Supabase service role", Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)],
  ["Transactional email", Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_FROM)],
] as const;

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="wrap py-20 text-center text-ink-soft">Opening staff tools…</p>}>
      <AdminGate />
    </Suspense>
  );
}

async function AdminGate() {
  await connection();
  const jar = await cookies();
  if (!sessionTokenValid(jar.get(adminCookieName())?.value)) {
    return <AdminLogin />;
  }

  return (
    <section className="wrap max-w-6xl py-8 sm:py-14">
      <div className="flex items-end justify-between gap-4">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-red">Internal</p>
        <SignOutButton />
      </div>
      <h1 className="mt-3 text-4xl text-balance sm:text-5xl">Santa operations</h1>
      <p className="mt-4 max-w-2xl leading-7 text-ink-soft">
        Signed in. Live rooms, payments, codes, gift cards, problems, testimonials, costs, and Santa’s setup are in the
        sections below.
      </p>
      <AdminDesk
        costs={<CostDashboard />}
        santa={
          <>
            <section className="rounded-[1.6rem] bg-paper p-6 ring-1 ring-ink/10">
              <h2 className="text-3xl">Santa&apos;s personality</h2>
              <p className="mt-3 leading-7 text-ink-soft">
                Put this on the Santa avatar in LemonSlice, along with the chosen voice. Creating a hosted room sends
                only the agent id.
              </p>
              <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-2xl bg-cream-deep p-4 text-sm leading-6 text-ink">
                {santaAvatarPrompt}
              </pre>
            </section>
            <section className="mt-4 rounded-[1.6rem] bg-paper p-6 ring-1 ring-ink/10">
              <h2 className="text-3xl">Backgrounds</h2>
              <ul className="mt-4 grid gap-3">
                {santaSceneOptions.map((scene) => (
                  <li key={scene.id}>
                    <span className="font-semibold">{scene.label}.</span>{" "}
                    <span className="text-ink-soft">{scene.imagine}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm leading-6 text-ink-soft">
                Family visits are {productConfig.session.durationSeconds / 60} minutes.
              </p>
            </section>
          </>
        }
        setup={
          <section className="rounded-[1.6rem] bg-paper p-6 ring-1 ring-ink/10">
            <h2 className="text-3xl">What is ready</h2>
            <ul className="mt-4 grid gap-2">
              {checks.map(([label, ready]) => (
                <li key={label} className="flex items-center justify-between gap-4 border-b border-ink/10 py-2">
                  <span>{label}</span>
                  <span className={ready ? "font-semibold text-pine" : "text-ink-soft"}>{ready ? "Set" : "Needed"}</span>
                </li>
              ))}
            </ul>
          </section>
        }
      />
    </section>
  );
}
