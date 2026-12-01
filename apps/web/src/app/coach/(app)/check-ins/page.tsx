"use client";
import Link from "next/link";
import { useState } from "react";
import { call, useData } from "@/lib/fetcher";
import { Btn, Card, Chip, ErrorBox, Initials, Loading, PageHead, ago } from "@/components/coach/ui";

type CI = { id: string; clientId: string; name: string; weekNo: number; weightKg: number; energy: number; sleep: string | null; soreness: string | null; notes: string | null; photos: string[] | null; coachReply: string | null; submittedAt: string };
const TEMPLATES = ["Great week. Keep the same weights next week and focus on clean reps.", "Energy is down, so we will drop the volume a little next week.", "Weight is moving the right way. Keep protein high on rest days too."];

function Item({ c, onDone }: { c: CI; onDone: () => void }) {
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const send = async () => {
    setBusy(true); setErr(null);
    try { await call(`/api/coach/checkins/${c.id}`, { body: { reply } }); onDone(); } catch (e) { setErr(e instanceof Error ? e.message : "Could not send."); setBusy(false); }
  };
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Initials name={c.name} />
        <div className="flex-1"><Link href={`/coach/clients/${c.clientId}`} className="font-extrabold">{c.name}</Link><p className="text-xs text-muted font-bold">Week {c.weekNo} · sent {ago(c.submittedAt).toLowerCase()}</p></div>
        <Chip kind="orange">Needs reply</Chip>
      </div>
      <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(120px,1fr))]">
        {[["Weight", `${c.weightKg} kg`], ["Energy", `${c.energy} / 5`], ["Sleep", c.sleep ?? "—"], ["Soreness", c.soreness ?? "—"]].map(([k, v]) => <div key={k} className="bg-cloud rounded-xl px-3 py-2"><p className="text-xs text-muted font-bold">{k}</p><p className="font-extrabold">{v}</p></div>)}
      </div>
      {c.notes ? <p className="text-sm bg-cloud rounded-xl px-3 py-2.5">“{c.notes}”</p> : null}
      {c.photos?.length ? <div className="flex gap-2">{c.photos.map((p) => <img key={p} src={p} alt="Progress photo" className="h-28 w-24 object-cover rounded-xl" />)}</div> : null}
      <div className="flex flex-wrap gap-2">{TEMPLATES.map((t) => <button key={t} onClick={() => setReply(t)} className="text-xs font-bold px-3 h-8 rounded-full bg-cloud hover:bg-line">{t.split(".")[0]}</button>)}</div>
      <label className="sr-only" htmlFor={`r-${c.id}`}>Reply</label>
      <textarea id={`r-${c.id}`} value={reply} onChange={(e) => setReply(e.target.value)} rows={3} placeholder={`Reply to ${c.name.split(" ")[0]}…`} className="rounded-xl border-[1.5px] border-line p-3 text-sm outline-none focus:border-ember" />
      {err ? <p className="text-sm text-[#B91C1C] font-semibold">{err}</p> : null}
      <div><Btn onClick={send} disabled={!reply.trim() || busy}>{busy ? "Sending…" : "Send reply"}</Btn></div>
    </Card>
  );
}

export default function CheckIns() {
  const { data, error, reload } = useData<{ pending: CI[]; replied: CI[] }>("/api/coach/checkins");
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return (
    <>
      <PageHead title="Check-ins" sub={`${data.pending.length} waiting for your reply · clients see replies in their app`} />
      {data.pending.length === 0 ? <Card><p className="text-muted">You're all caught up. New check-ins arrive on Sundays.</p></Card> : null}
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(380px,1fr))]">{data.pending.map((c) => <Item key={c.id} c={c} onDone={reload} />)}</div>
      {data.replied.length ? <h2 className="font-extrabold mt-2">Recently replied</h2> : null}
      <Card className="!py-2">{data.replied.map((c, i) => (
        <div key={c.id} className={`py-3 flex flex-wrap gap-x-4 gap-y-1 ${i ? "border-t border-line" : ""}`}>
          <span className="font-extrabold w-36">{c.name}</span><span className="text-sm text-muted w-28">Week {c.weekNo} · {c.weightKg} kg</span><span className="text-sm flex-1 min-w-[200px]">{c.coachReply}</span>
        </div>
      ))}</Card>
    </>
  );
}
