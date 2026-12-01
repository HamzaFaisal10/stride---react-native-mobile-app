"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { call, useData } from "@/lib/fetcher";
import { Icon } from "@/components/coach/Icon";
import { Initials } from "@/components/coach/ui";

type Me = { user: { name: string; role: string } };
type Counts = { kpis: { checkinsToReview: number; formChecksWaiting: number } };

const NAV = [
  { href: "/coach", label: "Overview", icon: "grid" },
  { href: "/coach/clients", label: "Clients", icon: "users" },
  { href: "/coach/programmes", label: "Programmes", icon: "list" },
  { href: "/coach/check-ins", label: "Check-ins", icon: "inbox", badge: "checkins" },
  { href: "/coach/form-checks", label: "Form checks", icon: "video", badge: "form" },
  { href: "/coach/messages", label: "Messages", icon: "chat", badge: "messages" },
  { href: "/coach/settings", label: "Plans & settings", icon: "settings" },
];

export default function CoachLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const counts = useData<Counts>(me ? "/api/coach/overview" : null, 30000);
  const threads = useData<{ threads: { unread: number }[] }>(me ? "/api/coach/threads" : null, 15000);
  const unread = threads.data?.threads.reduce((n, t) => n + t.unread, 0) ?? 0;

  useEffect(() => {
    call<Me>("/api/me").then((m) => {
      if (m.user.role !== "coach" && m.user.role !== "owner") router.replace("/coach/login");
      else setMe(m);
    }).catch(() => router.replace("/coach/login"));
  }, [router]);

  if (!me) return <div className="min-h-screen grid place-items-center"><div className="h-8 w-8 rounded-full border-4 border-line border-t-ember animate-spin" aria-label="Loading" /></div>;
  const badge = (k?: string) => k === "checkins" ? counts.data?.kpis.checkinsToReview : k === "form" ? counts.data?.kpis.formChecksWaiting : k === "messages" ? unread : 0;

  return (
    <div className="min-h-screen bg-cloud">
      <header className="bg-ink text-white flex flex-wrap items-center gap-4 px-6 py-3">
        <Link href="/coach" className="flex items-center gap-2.5 w-56">
          <span className="h-[30px] w-[30px] rounded-[9px] bg-ember grid place-items-center text-ink"><Icon name="flame" size={18} stroke={2.4} /></span>
          <span className="font-display text-[19px]">STRIDE</span><span className="text-xs text-[#A3A9B5] font-bold">Coach</span>
        </Link>
        <div className="ml-auto flex items-center gap-3">
          <Initials name={me.user.name} dark />
          <span className="hidden sm:flex flex-col leading-tight"><span className="font-extrabold text-sm">{me.user.name}</span><span className="text-xs text-[#A3A9B5]">Stride Performance</span></span>
          <button aria-label="Log out" title="Log out" onClick={async () => { await call("/api/auth/sign-out", { body: {} }).catch(() => {}); router.replace("/coach/login"); }} className="h-11 w-11 rounded-xl bg-ink-2 grid place-items-center hover:bg-[#2E333C]"><Icon name="logout" /></button>
        </div>
      </header>
      <div className="flex flex-wrap items-start">
        <nav aria-label="Coach" className="flex-[1_1_220px] max-w-[260px] bg-white min-h-[calc(100vh-64px)] p-3.5 flex flex-col gap-1 border-r border-line max-md:max-w-none max-md:min-h-0 max-md:flex-row max-md:overflow-x-auto max-md:border-r-0 max-md:border-b">
          {NAV.map((n) => {
            const on = n.href === "/coach" ? path === "/coach" : path.startsWith(n.href);
            const b = badge(n.badge);
            return (
              <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined}
                className={`flex items-center gap-3 h-11 px-3 rounded-xl text-sm whitespace-nowrap ${on ? "bg-[#FFE4D6] font-extrabold text-ink" : "font-semibold text-[#3B414B] hover:bg-cloud"}`}>
                <Icon name={n.icon} className={on ? "text-ember-dark" : "text-muted"} />
                <span className="flex-1">{n.label}</span>
                {b ? <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-ember text-ink text-xs font-extrabold grid place-items-center">{b}</span> : null}
              </Link>
            );
          })}
        </nav>
        <main className="flex-[999_1_560px] min-w-0 px-8 py-7 max-md:px-4 flex flex-col gap-5">{children}</main>
      </div>
    </div>
  );
}
