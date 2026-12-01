"use client";
import Link from "next/link";
import { useData } from "@/lib/fetcher";
import { Btn, Card, Chip, ErrorBox, Initials, Loading, PageHead, ago, type ChipKind } from "@/components/coach/ui";

type Overview = {
  kpis: { activeClients: number; newThisMonth: number; checkinsToReview: number; overdue: number; formChecksWaiting: number; sessionsDone: number; sessionsPlanned: number };
  attention: { id: string; name: string; status: { label: string; kind: ChipKind }; detail: string }[];
  byDay: { label: string; done: number; planned: number; isToday: boolean }[];
  latestCheckins: { id: string; clientId: string; name: string; weekNo: number; weightKg: number | null; energy: number | null; submittedAt: string; replied: boolean }[];
};

function greeting() { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; }

export default function Overview() {
  const { data, error, reload } = useData<Overview>("/api/coach/overview", 30000);
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const k = data.kpis;
  const max = Math.max(1, ...data.byDay.map((d) => d.planned));
  const tiles: [string, number, string, ChipKind, string][] = [
    ["Active clients", k.activeClients, k.newThisMonth ? `${k.newThisMonth} new this week` : "All settled in", "teal", "/coach/clients"],
    ["Check-ins to review", k.checkinsToReview, k.overdue ? `${k.overdue} overdue` : "None overdue", k.overdue ? "orange" : "grey", "/coach/check-ins"],
    ["Form checks waiting", k.formChecksWaiting, k.formChecksWaiting ? "Clients are waiting" : "Queue is clear", k.formChecksWaiting ? "sky" : "grey", "/coach/form-checks"],
    ["Sessions done this week", k.sessionsDone, `of ${k.sessionsPlanned} planned`, "grey", "/coach/clients"],
  ];
  return (
    <>
      <PageHead title={`${greeting()}, Ryan`} sub={new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
        actions={<><Link href="/coach/programmes"><Btn kind="outline">Programmes</Btn></Link><Link href="/coach/messages"><Btn>Open messages</Btn></Link></>} />
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        {tiles.map(([l, v, s, kind, href]) => (
          <Link key={l} href={href}><Card className="h-full hover:ring-2 hover:ring-ember/40 transition">
            <p className="text-[13px] text-muted font-bold">{l}</p>
            <p className="font-display text-4xl my-2 tabular-nums">{v}</p>
            <Chip kind={kind}>{s}</Chip>
          </Card></Link>
        ))}
      </div>
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(360px,1fr))]">
        <Card>
          <div className="flex justify-between items-center mb-1.5"><h2 className="font-extrabold">Needs attention</h2><Link href="/coach/clients" className="text-[13px] font-extrabold text-ember-dark">All clients</Link></div>
          {data.attention.length === 0 ? <p className="text-muted py-6">Everyone is on track this week.</p> : data.attention.map((a, i) => (
            <Link key={a.id} href={`/coach/clients/${a.id}`} className={`flex items-center gap-3 py-3 ${i ? "border-t border-line" : ""}`}>
              <Initials name={a.name} />
              <span className="flex-1 min-w-0"><span className="block font-extrabold text-sm">{a.name}</span><span className="block text-[13px] text-muted truncate">{a.detail}</span></span>
              <Chip kind={a.status.kind}>{a.status.label}</Chip>
            </Link>
          ))}
        </Card>
        <Card>
          <div className="flex justify-between items-center">
            <h2 className="font-extrabold">Sessions this week</h2>
            <span className="flex gap-3.5 text-xs font-bold text-muted"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-[3px] bg-ember" />Done</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-[3px] bg-line" />Planned</span></span>
          </div>
          <div className="mt-4 h-52 flex items-end gap-3" role="img" aria-label="Sessions completed versus planned per day this week">
            {data.byDay.map((d) => (
              <div key={d.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-xs font-extrabold tabular-nums">{d.done}/{d.planned}</span>
                <div className="w-full max-w-10 rounded-lg bg-line relative" style={{ height: `${(d.planned / max) * 150 + 4}px` }}>
                  <div className="absolute bottom-0 left-0 right-0 rounded-lg bg-ember" style={{ height: `${d.planned ? (d.done / d.planned) * 100 : 0}%` }} />
                </div>
                <span className={`text-xs font-bold ${d.isToday ? "text-ink" : "text-muted"}`}>{d.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card>
        <div className="flex justify-between items-center mb-2"><h2 className="font-extrabold">Latest check-ins</h2><Link href="/coach/check-ins" className="text-[13px] font-extrabold text-ember-dark">Open inbox</Link></div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead><tr className="text-left text-xs font-extrabold text-muted tracking-wide">{["CLIENT", "WEEK", "WEIGHT", "ENERGY", "SENT", "STATUS"].map((h) => <th key={h} className="px-3 py-2.5 whitespace-nowrap">{h}</th>)}</tr></thead>
            <tbody>{data.latestCheckins.map((c) => (
              <tr key={c.id} className="border-t border-line">
                <td className="px-3 py-3 whitespace-nowrap"><Link href={`/coach/clients/${c.clientId}`} className="font-extrabold">{c.name}</Link></td>
                <td className="px-3 py-3 whitespace-nowrap">Week {c.weekNo}</td>
                <td className="px-3 py-3 tabular-nums whitespace-nowrap">{c.weightKg ?? "—"} kg</td>
                <td className="px-3 py-3 tabular-nums whitespace-nowrap">{c.energy ?? "—"} / 5</td>
                <td className="px-3 py-3 whitespace-nowrap">{ago(c.submittedAt)}</td>
                <td className="px-3 py-3"><Chip kind={c.replied ? "teal" : "orange"}>{c.replied ? "Replied" : "Needs reply"}</Chip></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
