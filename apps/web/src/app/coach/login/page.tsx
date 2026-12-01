"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "@/lib/fetcher";

export default function CoachLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const go = async (e: string, p: string, key: string) => {
    setErr(null); setBusy(key);
    try {
      await call("/api/auth/sign-in/email", { body: { email: e.trim().toLowerCase(), password: p } });
      const me = await call<{ user: { role: string } }>("/api/me");
      if (me.user.role !== "coach" && me.user.role !== "owner") {
        await call("/api/auth/sign-out", { body: {} });
        throw new Error("This dashboard is for coaches. Clients use the Stride app.");
      }
      router.replace("/coach");
    } catch (x) { setErr(x instanceof Error ? x.message : "Could not sign in."); setBusy(null); }
  };

  return (
    <main className="min-h-screen bg-ink text-white grid place-items-center p-6">
      <div className="w-full max-w-md flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <span className="h-8 w-8 rounded-[9px] bg-ember" aria-hidden />
          <span className="font-display text-xl">STRIDE</span>
          <span className="text-xs font-bold text-[#A3A9B5]">Coach</span>
        </div>
        <h1 className="font-display text-4xl uppercase leading-none">Coach dashboard</h1>
        <p className="text-[#C9CDD4]">Manage clients, programmes, check-ins and form reviews.</p>
        <button onClick={() => go("ryan@strideperformance.co", "StrideCoach24", "quick")} className="flex items-center gap-4 p-4 rounded-2xl bg-ink-2 border border-[#3A3F49] text-left hover:border-ember transition">
          <span className="h-11 w-11 rounded-full bg-ember text-ink font-extrabold grid place-items-center">RH</span>
          <span className="flex-1"><span className="block font-extrabold">{busy === "quick" ? "Signing in…" : "Continue as Coach Ryan"}</span><span className="block text-sm text-[#A3A9B5]">Stride Performance · 8 clients</span></span>
        </button>
        <div className="flex items-center gap-3 text-sm text-[#A3A9B5]"><span className="flex-1 h-px bg-[#3A3F49]" />or use your email<span className="flex-1 h-px bg-[#3A3F49]" /></div>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); go(email, pw, "form"); }}>
          <label className="flex flex-col gap-2 text-sm font-bold text-[#C9CDD4]">Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" required className="h-12 rounded-xl bg-ink-2 border border-[#3A3F49] px-4 text-white font-semibold outline-none focus:border-ember" />
          </label>
          <label className="flex flex-col gap-2 text-sm font-bold text-[#C9CDD4]">Password
            <input value={pw} onChange={(e) => setPw(e.target.value)} type="password" autoComplete="current-password" required className="h-12 rounded-xl bg-ink-2 border border-[#3A3F49] px-4 text-white font-semibold outline-none focus:border-ember" />
          </label>
          {err ? <p className="text-[#FCA5A5] font-semibold text-sm">{err}</p> : null}
          <button type="submit" disabled={!!busy} className="h-12 rounded-xl bg-ember text-ink font-extrabold disabled:opacity-60">{busy === "form" ? "Signing in…" : "Log in"}</button>
        </form>
        <a href="/" className="text-sm text-[#A3A9B5] underline">Back to stride home</a>
      </div>
    </main>
  );
}
