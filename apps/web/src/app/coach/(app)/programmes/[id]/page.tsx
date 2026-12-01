"use client";
import Link from "next/link";
import { use, useMemo, useState, type DragEvent } from "react";
import { call, useData } from "@/lib/fetcher";
import { Btn, Chip, ErrorBox, Loading, PageHead } from "@/components/coach/ui";
import { Icon } from "@/components/coach/Icon";

type Ex = { id: string; exerciseId: string; name: string; timed: boolean; sets: number; reps: number; weightKg: number | null; restSec: number };
type Week = { programme: { id: string; name: string; weeks: number; daysPerWeek: number; sessionLength: number }; week: number; assigned: { id: string; name: string }[]; days: { id: string; dayIndex: number; title: string; focus: string; exercises: Ex[] }[] };
type Lib = { exercises: { id: string; name: string; muscleGroup: string; equipment: string }[] };

function Num({ value, onSave, label, step = 1, suffix }: { value: number | null; onSave: (v: number | null) => void; label: string; step?: number; suffix?: string }) {
  const [v, setV] = useState(value == null ? "" : String(value));
  return (
    <label className="flex items-center gap-1 text-xs font-bold text-muted">
      <span className="sr-only">{label}</span>
      <input value={v} onChange={(e) => setV(e.target.value)} onBlur={() => { const n = v === "" ? null : Number(v); if (n !== value && (n == null || isFinite(n))) onSave(n); }}
        inputMode="decimal" step={step} aria-label={label} className="w-12 h-8 rounded-lg border-[1.5px] border-line text-center text-ink font-extrabold text-[13px] outline-none focus:border-ember bg-white" />
      {suffix}
    </label>
  );
}

export default function Builder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [week, setWeek] = useState(1);
  const { data, error, reload } = useData<Week>(`/api/coach/programmes/${id}?week=${week}`);
  const lib = useData<Lib>("/api/coach/exercises");
  const [q, setQ] = useState("");
  const [over, setOver] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const filtered = useMemo(() => (lib.data?.exercises ?? []).filter((e) => !q || e.name.toLowerCase().includes(q.toLowerCase()) || e.muscleGroup.toLowerCase().includes(q.toLowerCase())).slice(0, 40), [lib.data, q]);
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2200); };
  const patch = async (exId: string, body: object) => { await call(`/api/coach/day-exercises/${exId}`, { method: "PATCH", body }); await reload(); flash("Saved"); };
  const add = async (dayId: string, exerciseId: string) => { await call(`/api/coach/days/${dayId}`, { body: { exerciseId } }); await reload(); flash("Exercise added"); };
  const drop = (dayId: string) => (e: DragEvent) => { e.preventDefault(); setOver(null); const exId = e.dataTransfer.getData("text/exercise"); if (exId) add(dayId, exId); };

  return (
    <>
      <Link href="/coach/programmes" className="flex items-center gap-1.5 text-sm font-extrabold text-muted w-fit"><Icon name="back" size={16} />All programmes</Link>
      <PageHead title={data.programme.name} sub={`Week ${data.week} of ${data.programme.weeks} · drag exercises from the library into a day, then set sets, reps, weight and rest`}
        actions={<Btn kind="outline" disabled={data.week >= data.programme.weeks} onClick={async () => { await call(`/api/coach/programmes/${id}`, { body: { copyWeek: data.week } }); flash(`Copied to week ${data.week + 1}`); }}><Icon name="copy" size={16} />Copy to week {Math.min(data.week + 1, data.programme.weeks)}</Btn>} />
      <div className="flex flex-wrap items-center gap-2">
        {Array.from({ length: data.programme.weeks }, (_, i) => i + 1).map((w) => (
          <button key={w} onClick={() => setWeek(w)} aria-pressed={w === data.week} className={`min-w-11 h-10 rounded-xl font-extrabold text-[13px] ${w === data.week ? "bg-ink text-white" : "bg-white border-[1.5px] border-line"}`}>W{w}</button>
        ))}
        <span className="flex-1" />
        <span className="text-sm text-muted font-semibold">Assigned to:</span>
        {data.assigned.length ? data.assigned.map((a) => <Link key={a.id} href={`/coach/clients/${a.id}`}><Chip kind="orange">{a.name}</Chip></Link>) : <Chip>No clients yet</Chip>}
      </div>
      <div className="flex flex-wrap gap-4 items-start">
        <aside className="flex-[1_1_240px] max-w-[280px] bg-white rounded-[20px] p-4 flex flex-col gap-2 lg:sticky lg:top-4">
          <h2 className="font-extrabold">Exercise library</h2>
          <label className="flex items-center gap-2 h-10 rounded-xl bg-cloud px-3 text-muted"><Icon name="search" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${lib.data?.exercises.length ?? ""} exercises`} aria-label="Search exercise library" className="bg-transparent outline-none text-sm text-ink flex-1" /></label>
          <div className="flex flex-col gap-1.5 max-h-[60vh] overflow-y-auto pr-1">
            {filtered.map((e) => (
              <div key={e.id} draggable onDragStart={(ev) => ev.dataTransfer.setData("text/exercise", e.id)} className="flex items-center gap-2.5 p-2.5 rounded-xl border-[1.5px] border-line cursor-grab bg-white hover:border-ember">
                <Icon name="grip" size={18} stroke={3} className="text-muted" />
                <span className="flex-1"><span className="block font-extrabold text-[13px]">{e.name}</span><span className="block text-xs text-muted">{e.muscleGroup} · {e.equipment}</span></span>
              </div>
            ))}
          </div>
        </aside>
        <div className="flex-[999_1_600px] min-w-0 grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(250px,1fr))]">
          {data.days.map((d) => (
            <section key={d.id} onDragOver={(e) => { e.preventDefault(); setOver(d.id); }} onDragLeave={() => setOver(null)} onDrop={drop(d.id)}
              className={`rounded-[18px] p-3.5 flex flex-col gap-2.5 min-w-0 transition ${over === d.id ? "bg-[#FFE4D6] ring-2 ring-ember" : "bg-[#E9ECF0]"}`}>
              <div>
                <p className="text-xs font-extrabold tracking-widest text-ember-dark">DAY {d.dayIndex + 1}</p>
                <input defaultValue={d.title} aria-label={`Day ${d.dayIndex + 1} name`} onBlur={(e) => { if (e.target.value !== d.title) call(`/api/coach/days/${d.id}`, { method: "PATCH", body: { title: e.target.value } }).then(() => flash("Renamed")); }}
                  className="mt-1 w-full bg-transparent font-extrabold outline-none focus:bg-white rounded-md px-1 -mx-1" />
              </div>
              {d.exercises.map((x, i) => (
                <div key={x.id} className="bg-white rounded-[14px] p-3 flex flex-col gap-2 border-[1.5px] border-line">
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-[13px] flex-1">{x.name}</span>
                    <button aria-label="Move up" disabled={i === 0} onClick={() => patch(x.id, { move: -1 })} className="h-7 w-7 grid place-items-center rounded-md hover:bg-cloud disabled:opacity-30"><Icon name="up" size={16} /></button>
                    <button aria-label="Move down" disabled={i === d.exercises.length - 1} onClick={() => patch(x.id, { move: 1 })} className="h-7 w-7 grid place-items-center rounded-md hover:bg-cloud disabled:opacity-30"><Icon name="down" size={16} /></button>
                    <button aria-label={`Remove ${x.name}`} onClick={async () => { await call(`/api/coach/day-exercises/${x.id}`, { method: "DELETE" }); reload(); flash("Removed"); }} className="h-7 w-7 grid place-items-center rounded-md hover:bg-[#FEE2E2] text-muted hover:text-[#B91C1C]"><Icon name="trash" size={16} /></button>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5" key={`${x.id}-${x.sets}-${x.reps}-${x.weightKg}-${x.restSec}`}>
                    <Num label="Sets" value={x.sets} onSave={(v) => patch(x.id, { sets: v ?? 1 })} suffix="×" />
                    <Num label={x.timed ? "Seconds" : "Reps"} value={x.reps} onSave={(v) => patch(x.id, { reps: v ?? 1 })} suffix={x.timed ? "s" : "reps"} />
                    {!x.timed ? <Num label="Weight" value={x.weightKg} onSave={(v) => patch(x.id, { weightKg: v })} step={2.5} suffix="kg" /> : null}
                    <Num label="Rest" value={x.restSec} onSave={(v) => patch(x.id, { restSec: v ?? 0 })} step={15} suffix="s rest" />
                  </div>
                </div>
              ))}
              <div className="h-11 rounded-xl border-2 border-dashed border-[#B9BFC8] text-muted font-extrabold text-[13px] grid place-items-center">Drop exercise here</div>
            </section>
          ))}
        </div>
      </div>
      {toast ? <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-ink text-white font-extrabold text-sm px-4 h-11 rounded-xl flex items-center gap-2 shadow-lg"><Icon name="check" size={16} />{toast}</div> : null}
    </>
  );
}
