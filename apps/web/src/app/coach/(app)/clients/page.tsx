"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useData } from "@/lib/fetcher";
import { Card, Chip, ErrorBox, Initials, Loading, PageHead, ago, type ChipKind } from "@/components/coach/ui";
import { Icon } from "@/components/coach/Icon";

type Client = { id: string; name: string; email: string; plan: string; programme: { name: string; week: number; weeks: number } | null; adherence: number; lastWorkout: string | null; checkin: string; status: { label: string; kind: ChipKind }; needsAttention: boolean };

export default function Clients() {
  const { data, error, reload } = useData<{ clients: Client[] }>("/api/coach/clients");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "ok" | "attention">("all");
  const [prog, setProg] = useState("all");
  const list = useMemo(() => (data?.clients ?? []).filter((c) =>
    (filter === "all" || (filter === "ok" ? !c.needsAttention : c.needsAttention)) && (prog === "all" || c.programme?.name === prog) &&
    (!q || c.name.toLowerCase().includes(q.toLowerCase()) || c.email.includes(q.toLowerCase()))), [data, q, filter, prog]);
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const all = data.clients;
  const programmes = [...new Set(all.map((c) => c.programme?.name).filter(Boolean))] as string[];
  const att = all.filter((c) => c.needsAttention).length;

  return (
    <>
      <PageHead title="Clients" sub={`${all.length} active · ${att} need attention`} />
      <div className="flex flex-wrap gap-2.5 items-center">
        {([["all", `All · ${all.length}`], ["ok", `On track · ${all.length - att}`], ["attention", `Needs attention · ${att}`]] as const).map(([v, l]) => (
          <button key={v} onClick={() => setFilter(v)} aria-pressed={filter === v} className={`h-10 px-3.5 rounded-xl font-extrabold text-sm ${filter === v ? "bg-ink text-white" : "bg-white border-[1.5px] border-line"}`}>{l}</button>
        ))}
        <span className="flex-1" />
        <label className="flex items-center gap-2 h-10 rounded-xl bg-white border-[1.5px] border-line px-3 text-muted"><Icon name="search" size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clients" aria-label="Search clients" className="outline-none text-sm text-ink w-44" /></label>
        <label className="flex items-center gap-2 text-[13px] font-bold text-muted">Programme
          <select value={prog} onChange={(e) => setProg(e.target.value)} className="h-10 rounded-xl border-[1.5px] border-line px-2.5 text-sm font-bold bg-white text-ink">
            <option value="all">All programmes</option>{programmes.map((p) => <option key={p}>{p}</option>)}
          </select></label>
      </div>
      <Card className="!px-3 !py-2">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead><tr className="text-left text-xs font-extrabold text-muted tracking-wide">{["CLIENT", "PROGRAMME", "WEEK", "ADHERENCE", "LAST WORKOUT", "CHECK-IN", "STATUS"].map((h) => <th key={h} className="px-3 py-2.5 whitespace-nowrap">{h}</th>)}</tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} className="border-t border-line hover:bg-cloud/60">
                  <td className="px-3 py-3 whitespace-nowrap"><Link href={`/coach/clients/${c.id}`} className="flex items-center gap-2.5"><Initials name={c.name} size={36} /><span><span className="block font-extrabold">{c.name}</span><span className="block text-xs text-muted">{c.email}</span></span></Link></td>
                  <td className="px-3 py-3 whitespace-nowrap">{c.programme?.name ?? "—"}</td>
                  <td className="px-3 py-3 whitespace-nowrap tabular-nums">{c.programme ? `${c.programme.week} / ${c.programme.weeks}` : "—"}</td>
                  <td className="px-3 py-3 whitespace-nowrap"><span className="flex items-center gap-2"><span className="w-20 h-2 rounded-full bg-cloud overflow-hidden block"><span className="block h-2" style={{ width: `${c.adherence}%`, background: c.adherence >= 80 ? "#14B8A6" : c.adherence >= 65 ? "#FF5A1F" : "#EF4444" }} /></span><span className="font-bold tabular-nums">{c.adherence}%</span></span></td>
                  <td className="px-3 py-3 whitespace-nowrap">{ago(c.lastWorkout)}</td>
                  <td className="px-3 py-3 whitespace-nowrap">{c.checkin}</td>
                  <td className="px-3 py-3"><Chip kind={c.status.kind}>{c.status.label}</Chip></td>
                </tr>
              ))}
              {!list.length ? <tr><td colSpan={7} className="px-3 py-10 text-center text-muted">No clients match these filters.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
