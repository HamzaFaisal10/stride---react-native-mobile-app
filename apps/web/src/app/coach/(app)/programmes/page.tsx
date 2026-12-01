"use client";
import Link from "next/link";
import { useData } from "@/lib/fetcher";
import { Card, Chip, ErrorBox, Loading, PageHead } from "@/components/coach/ui";

type P = { id: string; name: string; description: string; goal: string; equipment: string; level: string; weeks: number; daysPerWeek: number; sessionLength: number; clients: number };
const EQ: Record<string, string> = { gym: "Full gym", home: "No equipment", dumbbells: "Dumbbells" };

export default function Programmes() {
  const { data, error, reload } = useData<{ programmes: P[] }>("/api/coach/programmes");
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return (
    <>
      <PageHead title="Programmes" sub="Open a programme to edit any week, day and exercise" />
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))]">
        {data.programmes.map((p) => (
          <Link key={p.id} href={`/coach/programmes/${p.id}`}>
            <Card className="h-full flex flex-col gap-2 hover:ring-2 hover:ring-ember/40 transition">
              <div className="flex justify-between items-start gap-2"><h2 className="font-display text-xl uppercase leading-tight">{p.name}</h2>{p.clients ? <Chip kind="orange">{p.clients} {p.clients === 1 ? "client" : "clients"}</Chip> : null}</div>
              <p className="text-sm text-muted flex-1">{p.description}</p>
              <div className="flex flex-wrap gap-1.5"><Chip>{p.weeks} weeks</Chip><Chip>{p.daysPerWeek} days / week</Chip><Chip>{p.sessionLength} min</Chip><Chip>{EQ[p.equipment] ?? p.equipment}</Chip></div>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
