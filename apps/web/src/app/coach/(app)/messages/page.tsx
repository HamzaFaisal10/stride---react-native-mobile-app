"use client";
import { useEffect, useRef, useState } from "react";
import { call, useData } from "@/lib/fetcher";
import { Btn, Chip, ErrorBox, Initials, Loading, PageHead, fmtDate, fmtTime } from "@/components/coach/ui";
import { Icon } from "@/components/coach/Icon";

type T = { id: string; clientId: string; name: string; last: string; lastAt: string | null; mine: boolean; unread: number };
type Msg = { id: string; mine: boolean; text: string | null; mediaUrl: string | null; mediaType: string | null; createdAt: string; formCheck: { name: string; status: string } | null };

export default function Messages() {
  const list = useData<{ threads: T[] }>("/api/coach/threads", 10000);
  const [sel, setSel] = useState<string | null>(null);
  const cur = sel ?? list.data?.threads[0]?.id ?? null;
  const thread = useData<{ client: { name: string }; messages: Msg[] }>(cur ? `/api/coach/threads/${cur}` : null, 6000);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [thread.data?.messages.length, cur]);

  if (list.error && !list.data) return <ErrorBox message={list.error} onRetry={list.reload} />;
  if (!list.data) return <Loading />;
  const send = async () => {
    if (!cur || !text.trim()) return;
    setBusy(true);
    try { await call(`/api/coach/threads/${cur}`, { body: { text } }); setText(""); await Promise.all([thread.reload(), list.reload()]); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHead title="Messages" sub="Chat with every client in one place" />
      <div className="flex flex-wrap gap-4 items-stretch">
        <aside className="flex-[1_1_260px] max-w-[340px] bg-white rounded-[20px] p-2 flex flex-col gap-0.5 max-h-[70vh] overflow-y-auto">
          {list.data.threads.map((t) => (
            <button key={t.id} onClick={() => setSel(t.id)} aria-pressed={cur === t.id} className={`text-left flex items-center gap-3 p-3 rounded-xl ${cur === t.id ? "bg-[#FFE4D6]" : "hover:bg-cloud"}`}>
              <Initials name={t.name} />
              <span className="flex-1 min-w-0"><span className="flex justify-between gap-2"><b className="text-sm">{t.name}</b><span className="text-xs text-muted">{t.lastAt ? fmtDate(t.lastAt) : ""}</span></span>
                <span className={`block text-[13px] truncate ${t.unread ? "font-extrabold text-ink" : "text-muted"}`}>{t.mine ? "You: " : ""}{t.last}</span></span>
              {t.unread ? <span className="min-w-5 h-5 px-1.5 rounded-full bg-ember text-ink text-xs font-extrabold grid place-items-center">{t.unread}</span> : null}
            </button>
          ))}
        </aside>
        <section className="flex-[999_1_480px] min-w-0 bg-white rounded-[20px] flex flex-col h-[70vh]">
          {thread.data ? <>
            <div className="flex items-center gap-3 px-5 py-4 border-b border-line"><Initials name={thread.data.client.name} /><b>{thread.data.client.name}</b></div>
            <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-2.5 bg-cloud/50">
              {thread.data.messages.map((m) => (
                <div key={m.id} className={`max-w-[75%] flex flex-col gap-1 ${m.mine ? "self-end items-end" : "self-start items-start"}`}>
                  {m.formCheck ? <a href="/coach/form-checks" className="rounded-2xl bg-ink text-white px-4 py-3 flex items-center gap-3"><Icon name="video" /><span className="text-sm font-extrabold">Form check · {m.formCheck.name}</span><Chip kind={m.formCheck.status === "feedback_ready" ? "teal" : "sky"}>{m.formCheck.status === "feedback_ready" ? "Reviewed" : "Review"}</Chip></a>
                    : m.mediaUrl ? <img src={m.mediaUrl} alt="Photo from client" className="w-56 h-56 object-cover rounded-2xl" />
                    : <p className={`rounded-2xl px-4 py-2.5 text-sm whitespace-pre-line ${m.mine ? "bg-ink text-white rounded-br-md" : "bg-white rounded-bl-md"}`}>{m.text}</p>}
                  <span className="text-[11px] text-muted font-bold">{fmtDate(m.createdAt)} · {fmtTime(m.createdAt)}</span>
                </div>
              ))}
              <div ref={end} />
            </div>
            <form className="flex gap-2 p-3 border-t border-line" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message ${thread.data.client.name.split(" ")[0]}`} aria-label="Message" className="flex-1 h-11 rounded-xl border-[1.5px] border-line px-3.5 text-sm outline-none focus:border-ember" />
              <Btn type="submit" disabled={!text.trim() || busy}><Icon name="send" size={18} />Send</Btn>
            </form>
          </> : <Loading />}
        </section>
      </div>
    </>
  );
}
