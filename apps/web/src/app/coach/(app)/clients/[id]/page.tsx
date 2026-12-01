"use client";
import Link from "next/link";
import { use, useState } from "react";
import { call, useData } from "@/lib/fetcher";
import { Btn, Card, Chip, ErrorBox, Initials, Loading, fmtDate, type ChipKind } from "@/components/coach/ui";
import { Icon } from "@/components/coach/Icon";

type Detail = {
  client: { id: string; name: string; email: string; plan: string; joined: string };
  profile: { goal: string; experience: string; equipment: string; calories: number; proteinG: number; startWeightKg: number } | null;
  summary: { programme: { id: string; name: string; week: number; weeks: number } | null; adherence: number; sessionsDone: number; status: { label: string; kind: ChipKind } };
  workouts: { id: string; title: string; date: string; durationMin: number; volumeKg: number; setsCount: number; feeling: number | null }[];
  weights: { date: string; weightKg: number }[];
  prs: { name: string; weightKg: number; reps: number; at: string }[];
  checkins: { id: string; weekNo: number; weightKg: number; energy: number; sleep: string; soreness: string; notes: string | null; coachReply: string | null; submittedAt: string }[];
  schedule: { id: string; date: string; label: string; title: string; status: string }[];
  programmes: { id: string; name: string }[];
};
const GOAL: Record<string, string> = { strength: "Build strength", fat_loss: "Lose fat", general: "General fitness", running: "Run better" };
const ST: Record<string, ChipKind> = { done: "teal", missed: "red", today: "orange", planned: "grey" };

export default function ClientDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, reload } = useData<Detail>(`/api/coach/clients/${id}`);
  const [assign, setAssign] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const { client: c, summary: s } = data;
  const w = data.weights;
  const lo = Math.min(...w.map((x) => x.weightKg)) - 0.5, hi = Math.max(...w.map((x) => x.weightKg)) + 0.5;
  const pts = w.map((x, i) => `${10 + (i * 580) / Math.max(1, w.length - 1)},${10 + ((hi - x.weightKg) / (hi - lo || 1)) * 120}`).join(" ");

  const doAssign = async () => {
    if (!assign) return;
    setBusy(true); setMsg(null);
    try { await call(`/api/coach/clients/${id}/assign`, { body: { programmeId: assign } }); setMsg("Programme assigned. New sessions start today."); reload(); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Could not assign."); }
    finally { setBusy(false); }
  };

  return (
    <>
      <Link href="/coach/clients" className="flex items-center gap-1.5 text-sm font-extrabold text-muted w-fit"><Icon name="back" size={16} />All clients</Link>
      <div className="flex flex-wrap items-center gap-4">
        <Initials name={c.name} size={64} dark />
        <div className="flex-1 min-w-[220px]">
          <h1 className="font-display text-3xl uppercase">{c.name}</h1>
          <p className="text-muted text-sm font-semibold mt-1">{c.email} · client since {fmtDate(c.joined)} · {c.plan[0].toUpperCase() + c.plan.slice(1)} plan</p>
        </div>
        <Chip kind={s.status.kind}>{s.status.label}</Chip>
        <Link href="/coach/messages"><Btn>Message</Btn></Link>
      </div>
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]">
        {[["Programme", s.programme ? s.programme.name : "None"], ["Week", s.programme ? `${s.programme.week} of ${s.programme.weeks}` : "—"], ["Adherence", `${s.adherence}%`], ["Sessions done", String(s.sessionsDone)], ["Goal", data.profile ? GOAL[data.profile.goal] ?? data.profile.goal : "—"], ["Daily target", data.profile ? `${data.profile.calories} kcal · ${data.profile.proteinG} g protein` : "—"]].map(([k, v]) => (
          <Card key={k} className="!p-4"><p className="text-xs font-bold text-muted">{k}</p><p className="font-extrabold mt-1">{v}</p></Card>
        ))}
      </div>
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(380px,1fr))]">
        <Card>
          <h2 className="font-extrabold mb-3">This fortnight</h2>
          <div className="flex flex-col">
            {data.schedule.map((x, i) => (
              <div key={x.id} className={`flex items-center gap-3 py-2.5 ${i ? "border-t border-line" : ""}`}>
                <span className="w-16 text-xs font-extrabold text-muted">{x.label}</span><span className="flex-1 font-bold text-sm">{x.title}</span>
                <Chip kind={ST[x.status]}>{x.status === "planned" ? "Upcoming" : x.status[0].toUpperCase() + x.status.slice(1)}</Chip>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-line flex flex-wrap gap-2 items-center">
            <label className="sr-only" htmlFor="prog">Assign programme</label>
            <select id="prog" value={assign} onChange={(e) => setAssign(e.target.value)} className="h-11 rounded-xl border-[1.5px] border-line px-3 font-bold text-sm flex-1 min-w-[180px]">
              <option value="">Switch programme…</option>{data.programmes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <Btn kind="dark" onClick={doAssign} disabled={!assign || busy}>{busy ? "Assigning…" : "Assign"}</Btn>
          </div>
          {msg ? <p className="text-sm font-semibold mt-2 text-[#0F766E]">{msg}</p> : null}
        </Card>
        <Card>
          <div className="flex justify-between items-start"><div><p className="text-[13px] text-muted font-bold">Body weight</p><p className="font-display text-2xl mt-1">{w.length ? `${w[w.length - 1].weightKg} kg` : "—"}</p></div>
            {w.length > 1 ? <Chip kind="sky">{`${(w[w.length - 1].weightKg - w[0].weightKg) > 0 ? "+" : ""}${(w[w.length - 1].weightKg - w[0].weightKg).toFixed(1)} kg since start`}</Chip> : null}</div>
          {w.length > 1 ? <svg role="img" aria-label="Body weight trend" viewBox="0 0 600 140" className="w-full h-36 mt-3"><polyline points={pts} fill="none" stroke="#15171C" strokeWidth={3} strokeLinejoin="round" /><circle cx={pts.split(" ").pop()!.split(",")[0]} cy={pts.split(" ").pop()!.split(",")[1]} r={6} fill="#FF5A1F" /></svg> : <p className="text-muted mt-4">No weigh-ins yet.</p>}
          <h3 className="font-extrabold mt-4 mb-1">Personal records</h3>
          {data.prs.length ? data.prs.map((p, i) => <div key={i} className="flex justify-between py-2 border-t border-line text-sm"><span className="font-bold">{p.name}</span><span className="font-extrabold tabular-nums">{p.weightKg} kg × {p.reps} <span className="text-muted font-semibold">· {fmtDate(p.at)}</span></span></div>) : <p className="text-muted text-sm">None yet.</p>}
        </Card>
      </div>
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(380px,1fr))]">
        <Card>
          <h2 className="font-extrabold mb-2">Workout log</h2>
          <div className="overflow-x-auto"><table className="w-full text-sm border-collapse">
            <thead><tr className="text-left text-xs font-extrabold text-muted">{["DATE", "SESSION", "TIME", "VOLUME", "FEEL"].map((h) => <th key={h} className="px-2 py-2">{h}</th>)}</tr></thead>
            <tbody>{data.workouts.map((x) => <tr key={x.id} className="border-t border-line"><td className="px-2 py-2.5 whitespace-nowrap">{fmtDate(x.date)}</td><td className="px-2 py-2.5 font-bold whitespace-nowrap">{x.title}</td><td className="px-2 py-2.5 tabular-nums">{x.durationMin} min</td><td className="px-2 py-2.5 tabular-nums whitespace-nowrap">{x.volumeKg.toLocaleString()} kg</td><td className="px-2 py-2.5">{x.feeling ? `${x.feeling}/5` : "—"}</td></tr>)}</tbody>
          </table></div>
        </Card>
        <Card>
          <h2 className="font-extrabold mb-2">Check-in history</h2>
          {data.checkins.length ? data.checkins.map((x, i) => (
            <div key={x.id} className={`py-3 ${i ? "border-t border-line" : ""}`}>
              <div className="flex justify-between text-sm"><span className="font-extrabold">Week {x.weekNo}</span><span className="text-muted font-bold">{x.weightKg} kg · energy {x.energy}/5 · sleep {x.sleep} · soreness {x.soreness}</span></div>
              {x.notes ? <p className="text-sm text-muted mt-1">“{x.notes}”</p> : null}
              {x.coachReply ? <p className="text-sm mt-1.5 bg-cloud rounded-xl px-3 py-2"><b>You:</b> {x.coachReply}</p> : <Link href="/coach/check-ins" className="text-sm font-extrabold text-ember-dark mt-1 inline-block">Reply in inbox</Link>}
            </div>
          )) : <p className="text-muted text-sm">No check-ins yet.</p>}
        </Card>
      </div>
    </>
  );
}
