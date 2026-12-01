"use client";
import { useState } from "react";
import { call, useData } from "@/lib/fetcher";
import { Btn, Card, ErrorBox, Loading, PageHead } from "@/components/coach/ui";

type Plan = { id: string; slug: string; name: string; priceMonthly: number; priceYearly: number; features: string[] };

function PlanCard({ p, onSaved }: { p: Plan; onSaved: () => void }) {
  const [m, setM] = useState(String(p.priceMonthly / 100));
  const [y, setY] = useState(String(p.priceYearly / 100));
  const [f, setF] = useState(p.features.join("\n"));
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const save = async () => {
    setBusy(true);
    await call(`/api/coach/plans/${p.id}`, { method: "PATCH", body: { priceMonthly: Number(m), priceYearly: Number(y), features: f.split("\n") } });
    setBusy(false); setSaved(true); onSaved(); setTimeout(() => setSaved(false), 2000);
  };
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="font-display text-xl uppercase">{p.name}</h2>
      <div className="flex gap-3">
        <label className="flex-1 flex flex-col gap-1.5 text-[13px] font-bold text-muted">Monthly price (USD)<input value={m} onChange={(e) => setM(e.target.value)} inputMode="decimal" className="h-11 rounded-xl border-[1.5px] border-line px-3 text-ink font-extrabold outline-none focus:border-ember" /></label>
        <label className="flex-1 flex flex-col gap-1.5 text-[13px] font-bold text-muted">Per month, yearly<input value={y} onChange={(e) => setY(e.target.value)} inputMode="decimal" className="h-11 rounded-xl border-[1.5px] border-line px-3 text-ink font-extrabold outline-none focus:border-ember" /></label>
      </div>
      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-muted">Features, one per line<textarea value={f} onChange={(e) => setF(e.target.value)} rows={5} className="rounded-xl border-[1.5px] border-line p-3 text-sm text-ink font-medium outline-none focus:border-ember" /></label>
      <div className="flex items-center gap-3"><Btn onClick={save} disabled={busy}>{busy ? "Saving…" : "Save plan"}</Btn>{saved ? <span className="text-sm font-extrabold text-[#0F766E]">Saved · clients see the new price</span> : null}</div>
    </Card>
  );
}

export default function Settings() {
  const { data, error, reload } = useData<{ plans: Plan[] }>("/api/coach/plans");
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return (
    <>
      <PageHead title="Plans & settings" sub="Tiers and prices shown on the Plans screen in the app" />
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(320px,1fr))]">{data.plans.map((p) => <PlanCard key={p.id} p={p} onSaved={reload} />)}</div>
    </>
  );
}
