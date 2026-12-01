"use client";
import { useEffect, useRef, useState } from "react";
import { call, useData } from "@/lib/fetcher";
import { Btn, Card, Chip, ErrorBox, Initials, Loading, PageHead, ago } from "@/components/coach/ui";

type FC = { id: string; clientId: string; name: string; exercise: string; videoUrl: string | null; question: string; status: string; coachFeedback: string | null; createdAt: string };
const ST: Record<string, ["grey" | "sky" | "teal", string]> = { submitted: ["grey", "Submitted"], in_review: ["sky", "In review"], feedback_ready: ["teal", "Feedback sent"] };

export default function FormChecks() {
  const { data, error, reload } = useData<{ queue: FC[]; done: FC[] }>("/api/coach/form-checks");
  const [sel, setSel] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [notes, setNotes] = useState<{ at: string; text: string }[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const all = [...(data?.queue ?? []), ...(data?.done ?? [])];
  const cur = all.find((f) => f.id === sel) ?? data?.queue[0] ?? data?.done[0] ?? null;

  useEffect(() => {
    if (!cur) return;
    setFeedback(cur.coachFeedback ?? ""); setNotes([]); setErr(null);
    if (cur.status === "submitted") call(`/api/coach/form-checks/${cur.id}`, { body: { action: "open" } }).then(reload).catch(() => {});
  }, [cur?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const stamp = () => {
    const t = video.current?.currentTime ?? 0;
    if (!note.trim()) return;
    setNotes([...notes, { at: `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`, text: note.trim() }]); setNote("");
  };
  const send = async () => {
    if (!cur) return;
    setBusy(true); setErr(null);
    const text = [feedback.trim(), ...notes.map((n) => `${n.at} – ${n.text}`)].filter(Boolean).join("\n");
    try { await call(`/api/coach/form-checks/${cur.id}`, { body: { action: "feedback", feedback: text, notes } }); setSel(null); await reload(); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not send."); }
    finally { setBusy(false); }
  };

  return (
    <>
      <PageHead title="Form-check queue" sub={`${data.queue.length} waiting · clients see your reply in the app as Feedback ready`} />
      <div className="flex flex-wrap gap-4 items-start">
        <aside className="flex-[1_1_260px] max-w-[340px] bg-white rounded-[20px] p-3 flex flex-col gap-1">
          <h2 className="font-extrabold px-2 py-1.5">Queue · {data.queue.length}</h2>
          {data.queue.length === 0 ? <p className="text-sm text-muted px-2 pb-2">Nothing waiting.</p> : null}
          {[...data.queue, ...data.done].map((f, i) => (
            <div key={f.id}>
              {i === data.queue.length && data.done.length ? <h3 className="font-extrabold text-sm px-2 pt-3 pb-1 text-muted">Reviewed</h3> : null}
              <button onClick={() => setSel(f.id)} aria-pressed={cur?.id === f.id} className={`w-full text-left flex items-center gap-3 p-3 rounded-xl ${cur?.id === f.id ? "bg-[#FFE4D6]" : "hover:bg-cloud"}`}>
                <Initials name={f.name} />
                <span className="flex-1 min-w-0"><span className="block font-extrabold text-sm">{f.name}</span><span className="block text-[13px] text-[#3B414B] truncate">{f.exercise} · {ago(f.createdAt)}</span></span>
                <Chip kind={ST[f.status][0]}>{ST[f.status][1]}</Chip>
              </button>
            </div>
          ))}
        </aside>
        {cur ? (
          <div className="flex-[999_1_520px] min-w-0 flex flex-col gap-4">
            <section className="bg-ink rounded-[20px] overflow-hidden">
              {cur.videoUrl ? <video ref={video} src={cur.videoUrl} controls loop playsInline className="w-full aspect-video bg-ink-2" /> : <div className="aspect-video grid place-items-center text-[#A3A9B5]">No video attached</div>}
            </section>
            <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(300px,1fr))]">
              <Card className="flex flex-col gap-3">
                <div className="flex items-center gap-2.5"><Initials name={cur.name} /><span><b className="block text-sm">{cur.name} · {cur.exercise}</b><span className="text-xs text-muted">Sent {ago(cur.createdAt).toLowerCase()}</span></span></div>
                <p className="bg-cloud rounded-xl px-3.5 py-3 text-sm">{cur.question}</p>
                <h3 className="text-[13px] font-extrabold text-muted mt-1">TIMESTAMP NOTES</h3>
                {notes.map((n, i) => <p key={i} className="text-sm flex gap-2.5"><b className="text-ember-dark tabular-nums">{n.at}</b>{n.text}</p>)}
                {cur.status !== "feedback_ready" ? (
                  <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); stamp(); }}>
                    <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Pause the video, add a note" aria-label="Timestamp note" className="flex-1 h-10 rounded-xl border-[1.5px] border-line px-3 text-sm outline-none focus:border-ember" />
                    <Btn type="submit" kind="outline" disabled={!note.trim()}>Add</Btn>
                  </form>
                ) : null}
              </Card>
              <Card className="flex flex-col gap-3">
                <label htmlFor="fb" className="font-extrabold">Your feedback</label>
                <textarea id="fb" value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={7} disabled={cur.status === "feedback_ready"} placeholder="What looks good, what to fix, and what to change next session." className="rounded-xl border-[1.5px] border-line p-3 text-sm outline-none focus:border-ember disabled:bg-cloud" />
                {err ? <p className="text-sm text-[#B91C1C] font-semibold">{err}</p> : null}
                {cur.status !== "feedback_ready" ? <div><Btn onClick={send} disabled={!feedback.trim() || busy}>{busy ? "Sending…" : "Send feedback & mark complete"}</Btn></div> : <Chip kind="teal">Feedback sent to {cur.name.split(" ")[0]}</Chip>}
              </Card>
            </div>
          </div>
        ) : <Card className="flex-1"><p className="text-muted">No form checks yet.</p></Card>}
      </div>
    </>
  );
}
