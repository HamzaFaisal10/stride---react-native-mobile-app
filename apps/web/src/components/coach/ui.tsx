import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`bg-white rounded-[20px] p-5 min-w-0 ${className}`}>{children}</section>;
}

const CHIP = {
  grey: "bg-cloud text-muted", teal: "bg-[#CCFBF1] text-[#115E59]", orange: "bg-[#FFE4D6] text-[#9A3412]",
  red: "bg-[#FEE2E2] text-[#991B1B]", sky: "bg-[#E0F2FE] text-[#075985]", ink: "bg-ink text-white",
};
export type ChipKind = keyof typeof CHIP;
export function Chip({ children, kind = "grey" }: { children: ReactNode; kind?: ChipKind }) {
  return <span className={`inline-flex items-center h-[26px] px-2.5 rounded-full text-xs font-bold whitespace-nowrap ${CHIP[kind]}`}>{children}</span>;
}

export function Initials({ name, size = 38, dark = false }: { name: string; size?: number; dark?: boolean }) {
  const i = name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span aria-hidden className={`inline-flex items-center justify-center rounded-full font-extrabold shrink-0 ${dark ? "bg-ember text-ink" : "bg-cloud text-ink"}`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}>{i}</span>
  );
}

type BtnKind = "primary" | "dark" | "outline";
export function Btn({ children, onClick, kind = "primary", disabled, type = "button", className = "" }: { children: ReactNode; onClick?: () => void; kind?: BtnKind; disabled?: boolean; type?: "button" | "submit"; className?: string }) {
  const k = { primary: "bg-ember text-ink", dark: "bg-ink text-white", outline: "bg-white text-ink border-[1.5px] border-line" }[kind];
  return <button type={type} onClick={onClick} disabled={disabled} className={`inline-flex items-center justify-center gap-2 h-11 px-[18px] rounded-xl font-extrabold text-sm disabled:opacity-45 hover:opacity-90 transition ${k} ${className}`}>{children}</button>;
}

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-4">
      <div className="flex-1 min-w-[240px]">
        <h1 className="font-display text-3xl uppercase">{title}</h1>
        {sub ? <p className="mt-1.5 text-muted text-sm font-semibold">{sub}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Loading() {
  return <div className="flex-1 grid place-items-center py-24"><div className="h-8 w-8 rounded-full border-4 border-line border-t-ember animate-spin" aria-label="Loading" /></div>;
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <Card className="flex items-center gap-4"><p className="flex-1 text-muted">{message}</p><Btn kind="dark" onClick={onRetry}>Try again</Btn></Card>;
}

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
export const ago = (iso: string | null) => {
  if (!iso) return "—";
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? "Today" : d === 1 ? "Yesterday" : `${d} days ago`;
};
