"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, Copy, Link2, Loader2, Lock, RefreshCcw, Settings2, Trash2, Unlock, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DataCard, PageHeader } from "@/components/dashboard";
import {
  addDays, apiError, bookingApi, fmtDay, kPrice, rs, todayPk,
  type BookingSettings, type CalendarSync, type ManagedListing, type OwnerCalendar,
} from "@/lib/booking";
import { cn } from "@/lib/utils";

const input = "h-11 w-full rounded-xl border border-input bg-background px-3 text-[14px] outline-none focus:border-primary";
const WEEK = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const ymOf = (d: string) => d.slice(0, 7);
const nextYm = (ym: string, n: number) => {
  const [y, m] = ym.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};
function cells(ym: string): (string | null)[] {
  const first = new Date(ym + "-01T00:00:00Z");
  const lead = (first.getUTCDay() + 6) % 7;
  const n = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`)];
}

/**
 * One guest house's calendar, run from a phone: tap nights to close, open or
 * price them; booked nights show the guest. Booking settings and the sync
 * with Airbnb / Booking.com are the other two tabs.
 */
export default function CalendarPage() {
  const router = useRouter();
  const sp = useSearchParams();
  const [listings, setListings] = useState<ManagedListing[] | null>(null);
  const [plan, setPlan] = useState<{ name: string; commissionPercent: number; instantBook: boolean } | null>(null);
  const id = sp.get("id") || listings?.[0]?._id || "";
  const tab = sp.get("tab") || "calendar";

  useEffect(() => {
    bookingApi.listings().then((r) => { setListings(r.items); setPlan(r.plan); }).catch((e) => { toast.error(apiError(e)); setListings([]); });
  }, []);

  const go = (q: Record<string, string>) => {
    const p = new URLSearchParams(sp.toString());
    Object.entries(q).forEach(([k, v]) => p.set(k, v));
    router.replace(`/dashboard/calendar?${p.toString()}`);
  };

  if (!listings) return <div className="grid min-h-[40vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  if (!listings.length) {
    return (
      <div className="space-y-5">
        <PageHeader title="Calendar" />
        <DataCard>
          <div className="py-10 text-center">
            <p className="text-[16px] font-semibold">Add your guest house first</p>
            <p className="mt-1 text-[14px] text-muted-foreground">Once it is live, its calendar and booking settings appear here.</p>
            <Button asChild className="mt-4"><Link href="/dashboard/property/add-property">Add guest house</Link></Button>
          </div>
        </DataCard>
      </div>
    );
  }
  const current = listings.find((l) => l._id === id) ?? listings[0]!;

  return (
    <div className="space-y-5">
      <PageHeader title="Calendar" description="Close nights you can’t sell, set special prices, and keep every booking site in step." />
      {listings.length > 1 && (
        <select value={current._id} onChange={(e) => go({ id: e.target.value })} className={cn(input, "max-w-md")}>
          {listings.map((l) => <option key={l._id} value={l._id}>{l.title}{l.pending ? ` · ${l.pending} request${l.pending === 1 ? "" : "s"}` : ""}</option>)}
        </select>
      )}
      <div className="flex gap-1">
        {[
          ["calendar", "Calendar", CalendarDays],
          ["settings", "Booking settings", Settings2],
          ["sync", "Sync calendars", Link2],
        ].map(([k, label, Icon]: any) => (
          <button key={k} type="button" onClick={() => go({ tab: k, id: current._id })} className={cn("inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-semibold transition", tab === k ? "bg-primary text-white" : "bg-background ring-1 ring-border hover:ring-primary/40")}>
            <Icon className="h-4 w-4" /> <span className={k === "calendar" ? "" : "hidden sm:inline"}>{label}</span>
          </button>
        ))}
      </div>
      {tab === "settings" ? <SettingsTab id={current._id} /> : tab === "sync" ? <SyncTab id={current._id} /> : <CalendarTab id={current._id} plan={plan} />}
    </div>
  );
}

/* ───────────────────────── calendar ───────────────────────── */

function CalendarTab({ id }: { id: string; plan: unknown }) {
  const [from, setFrom] = useState(ymOf(todayPk()));
  const [cal, setCal] = useState<OwnerCalendar | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [anchor, setAnchor] = useState("");
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    bookingApi.ownerCalendar(id, `${from}-01`, 2).then(setCal).catch((e) => toast.error(apiError(e)));
  }, [id, from]);
  useEffect(() => { setSel([]); load(); }, [load]);

  const byDate = useMemo(() => new Map((cal?.days ?? []).map((d) => [d.date, d])), [cal]);
  const bookingOf = useMemo(() => new Map((cal?.bookings ?? []).map((b) => [b._id, b])), [cal]);
  const today = todayPk();

  const tap = (d: string, shift = false) => {
    const day = byDate.get(d);
    if (!day || d < today || day.state === "booked") return;
    // Tap one night, then another: everything between is selected (bookings skipped).
    if (anchor && !shift && sel.length === 1 && sel[0] === anchor && d !== anchor) {
      const [a, b] = anchor < d ? [anchor, d] : [d, anchor];
      const range: string[] = [];
      for (let x = a; x <= b; x = addDays(x, 1)) if (byDate.get(x)?.state !== "booked") range.push(x);
      setSel(range);
      setAnchor("");
      return;
    }
    if (sel.includes(d)) {
      setSel(sel.filter((x) => x !== d));
      return;
    }
    setSel(sel.length && !shift ? [d] : [...sel, d]);
    setAnchor(d);
  };

  const apply = async (dto: { closed?: boolean; price?: number }) => {
    setBusy(true);
    try {
      await bookingApi.setDays(id, { dates: sel, ...dto });
      toast.success(dto.closed === true ? "Closed — guests can’t book these nights." : dto.closed === false ? "Opened for bookings." : dto.price ? `Price set to ${rs(dto.price)}.` : "Back to your normal price.");
      setSel([]);
      setPrice("");
      load();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!cal) return <div className="grid min-h-[30vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  const months = [from, nextYm(from, 1)];
  const anyClosed = sel.some((d) => byDate.get(d)?.state === "closed");
  const anyOpen = sel.some((d) => byDate.get(d)?.state === "free");

  return (
    <div className="space-y-4 pb-28">
      <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-white ring-1 ring-border" /> Free</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-primary" /> Booked</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-slate-300" /> Closed by you</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-amber-300" /> Booked on another site</span>
        <span className="ml-auto">Normal price {rs(cal.property.price)}{cal.property.weekendPrice ? ` · Fri–Sat ${rs(cal.property.weekendPrice)}` : ""}</span>
      </div>
      <div className="flex items-center justify-between">
        <Button size="icon" variant="outline" disabled={from <= ymOf(today)} onClick={() => setFrom(nextYm(from, -1))} aria-label="Earlier"><ChevronLeft className="h-4 w-4" /></Button>
        <p className="text-[13px] text-muted-foreground">Tap a night, then another to select the nights between.</p>
        <Button size="icon" variant="outline" onClick={() => setFrom(nextYm(from, 1))} aria-label="Later"><ChevronRight className="h-4 w-4" /></Button>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {months.map((ym) => (
          <DataCard key={ym}>
            <p className="mb-2 text-center text-[15px] font-semibold">{new Date(ym + "-01T00:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</p>
            <div className="grid grid-cols-7 text-center text-[11.5px] font-medium text-muted-foreground">{WEEK.map((w) => <span key={w} className="py-1">{w}</span>)}</div>
            <div className="grid grid-cols-7 gap-1">
              {cells(ym).map((d, i) => {
                if (!d) return <span key={`b${i}`} />;
                const day = byDate.get(d);
                const past = d < today;
                const b = day?.booking ? bookingOf.get(day.booking) : undefined;
                const selected = sel.includes(d);
                const isStart = b && b.checkIn === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={(e) => tap(d, e.shiftKey)}
                    title={b ? `${b.guestName} · ${b.ref}` : undefined}
                    className={cn(
                      "relative flex h-14 flex-col items-start justify-between overflow-hidden rounded-lg p-1 text-left text-[12px] transition sm:h-16",
                      !day || past ? "cursor-default bg-muted/40 text-muted-foreground/50" : "",
                      day?.state === "free" && !past && "bg-white ring-1 ring-border hover:ring-primary",
                      day?.state === "closed" && !past && "bg-slate-200 text-slate-600",
                      day?.state === "external" && !past && "bg-amber-100 text-amber-900",
                      day?.state === "booked" && "bg-primary text-white",
                      selected && "ring-2 ring-offset-1 ring-ink",
                    )}
                  >
                    <span className="font-semibold leading-none">{Number(d.slice(8))}</span>
                    {day?.state === "booked" && b ? (
                      <span className="w-full truncate text-[10px] leading-tight opacity-90">{isStart ? b.guestName.split(" ")[0] : "·"}</span>
                    ) : day?.state === "closed" ? (
                      <Lock className="h-3 w-3" />
                    ) : day?.state === "external" ? (
                      <span className="text-[9.5px] leading-none">Other site</span>
                    ) : day && !past ? (
                      <span className={cn("text-[10px] leading-none", day.price !== cal.property.price ? "font-semibold text-primary" : "text-muted-foreground")}>{kPrice(day.price)}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </DataCard>
        ))}
      </div>

      {cal.bookings.length > 0 && (
        <DataCard>
          <p className="mb-2 text-[14px] font-semibold">Bookings in these months</p>
          <ul className="divide-y divide-border text-[14px]">
            {cal.bookings.sort((a, b) => a.checkIn.localeCompare(b.checkIn)).map((b) => (
              <li key={b._id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span><strong>{b.guestName}</strong> · {fmtDay(b.checkIn)} – {fmtDay(b.checkOut)} {b.source === "owner" && <span className="text-muted-foreground">(phone)</span>}</span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold">{rs(b.total)}</span>
                  <Link href={`/dashboard/bookings?q=${b.ref}`} className="text-[13px] font-semibold text-primary">{b.ref}</Link>
                </span>
              </li>
            ))}
          </ul>
        </DataCard>
      )}

      {sel.length > 0 && (
        <div className="fixed inset-x-3 bottom-4 z-[70] mx-auto max-w-2xl rounded-2xl bg-background p-3 shadow-2xl ring-1 ring-border md:left-[calc(var(--sidebar-width,16rem)+1rem)]">
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-auto text-[14px] font-semibold">{sel.length} night{sel.length === 1 ? "" : "s"} · {fmtDay([...sel].sort()[0]!)}{sel.length > 1 ? ` – ${fmtDay([...sel].sort().pop()!)}` : ""}</p>
            {anyOpen && <Button size="sm" variant="outline" disabled={busy} onClick={() => apply({ closed: true })}><Lock className="mr-1 h-3.5 w-3.5" /> Close</Button>}
            {anyClosed && <Button size="sm" variant="outline" disabled={busy} onClick={() => apply({ closed: false })}><Unlock className="mr-1 h-3.5 w-3.5" /> Open</Button>}
            <div className="flex items-center gap-1">
              <input value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} placeholder="Price" inputMode="numeric" className="h-9 w-24 rounded-lg border border-input px-2 text-[14px]" />
              <Button size="sm" disabled={busy || !price} onClick={() => apply({ price: Number(price) })}>Set</Button>
            </div>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => apply({ price: 0 })}>Normal price</Button>
            <Button size="sm" variant="ghost" onClick={() => setSel([])}>Clear</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── settings ───────────────────────── */

function SettingsTab({ id }: { id: string }) {
  const [s, setS] = useState<BookingSettings | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setS(null);
    bookingApi.settings(id).then(setS).catch((e) => toast.error(apiError(e)));
  }, [id]);
  if (!s) return <div className="grid min-h-[30vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  const set = (k: keyof BookingSettings, v: unknown) => setS({ ...s, [k]: v } as BookingSettings);
  const save = async () => {
    setSaving(true);
    try {
      const { plan: _p, calendars: _c, _id, title, slug, status, bookingEnabled, ...dto } = s;
      setS(await bookingApi.saveSettings(id, dto));
      toast.success("Saved — guests see it straight away.");
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setSaving(false);
    }
  };
  const num = (k: keyof BookingSettings, label: string, hint?: string) => (
    <label className="block text-[13.5px] font-semibold">
      {label}
      <input className={cn(input, "mt-1")} inputMode="numeric" value={String((s as any)[k] ?? "")} onChange={(e) => set(k, Number(e.target.value.replace(/\D/g, "")) || 0)} />
      {hint && <span className="mt-1 block text-[12px] font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
  return (
    <div className="space-y-4">
      <DataCard>
        <h3 className="text-[16px] font-bold">Price and stay</h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          {num("price", "Price per night (Rs)")}
          {num("weekendPrice", "Friday & Saturday night", "0 = same as normal")}
          {num("cleaningFee", "Cleaning fee per stay", "0 = none")}
          {num("minNights", "Minimum nights")}
          {num("maxGuests", "Most guests", "0 = not stated")}
          {num("responseHours", "Hours to answer a request", "2 to 48 — after that it lapses")}
          <label className="block text-[13.5px] font-semibold">Check-in from<input className={cn(input, "mt-1")} placeholder="2:00 PM" value={s.checkInTime} onChange={(e) => set("checkInTime", e.target.value)} /></label>
          <label className="block text-[13.5px] font-semibold">Check-out by<input className={cn(input, "mt-1")} placeholder="12:00 PM" value={s.checkOutTime} onChange={(e) => set("checkOutTime", e.target.value)} /></label>
        </div>
      </DataCard>

      <DataCard>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-1.5 text-[16px] font-bold"><Zap className="h-4 w-4 text-primary" /> Instant booking</h3>
            <p className="mt-0.5 text-[13.5px] text-muted-foreground">Guests are confirmed at once — no waiting, more bookings. Keep your calendar up to date.{!s.plan.instantBook && " Comes with a paid plan."}</p>
          </div>
          <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--primary)]" checked={s.instantBook} disabled={!s.plan.instantBook} onChange={(e) => set("instantBook", e.target.checked)} />
        </div>
        {!s.plan.instantBook && <Link href="/packages" className="mt-2 inline-block text-[13.5px] font-semibold text-primary">See plans →</Link>}
      </DataCard>

      <DataCard>
        <h3 className="text-[16px] font-bold">Advance payment</h3>
        <p className="mt-0.5 text-[13.5px] text-muted-foreground">Guests send it to your own account — we never hold your money. An advance cuts no-shows on busy dates.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="block text-[13.5px] font-semibold">
            Ask for an advance
            <select className={cn(input, "mt-1")} value={s.advanceMode} onChange={(e) => set("advanceMode", e.target.value)}>
              <option value="none">No — pay at the guest house</option>
              <option value="optional">Optional — the guest chooses</option>
              <option value="required">Required for every booking</option>
            </select>
          </label>
          {s.advanceMode !== "none" && num("advancePercent", "Advance (% of the total)", "10 to 100")}
        </div>
        {s.advanceMode !== "none" && (
          <div className="mt-4 space-y-2">
            <p className="text-[13.5px] font-semibold">Your accounts (up to 4)</p>
            {s.payoutAccounts.map((a, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[130px_1fr_1fr_1fr_auto]">
                <select className={input} value={a.kind} onChange={(e) => set("payoutAccounts", s.payoutAccounts.map((x, j) => (j === i ? { ...x, kind: e.target.value } : x)))}>
                  <option value="jazzcash">JazzCash</option>
                  <option value="easypaisa">Easypaisa</option>
                  <option value="bank">Bank</option>
                  <option value="raast">Raast</option>
                </select>
                <input className={input} placeholder="Account title" value={a.title} onChange={(e) => set("payoutAccounts", s.payoutAccounts.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                <input className={input} placeholder="Number / IBAN" value={a.number} onChange={(e) => set("payoutAccounts", s.payoutAccounts.map((x, j) => (j === i ? { ...x, number: e.target.value } : x)))} />
                <input className={input} placeholder="Bank (if bank)" value={a.bank || ""} onChange={(e) => set("payoutAccounts", s.payoutAccounts.map((x, j) => (j === i ? { ...x, bank: e.target.value } : x)))} />
                <Button variant="ghost" size="icon" aria-label="Remove" onClick={() => set("payoutAccounts", s.payoutAccounts.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
            {s.payoutAccounts.length < 4 && (
              <Button variant="outline" size="sm" onClick={() => set("payoutAccounts", [...s.payoutAccounts, { kind: "jazzcash", title: "", number: "", bank: "" }])}>Add account</Button>
            )}
          </div>
        )}
      </DataCard>

      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-muted-foreground">Plan: <strong>{s.plan.name}</strong> · {s.plan.commissionPercent ? `${s.plan.commissionPercent}% commission on completed online stays` : "no commission"}</p>
        <Button onClick={save} disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Save settings</Button>
      </div>
    </div>
  );
}

/* ───────────────────────── sync ───────────────────────── */

function SyncTab({ id }: { id: string }) {
  const [c, setC] = useState<CalendarSync | null>(null);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setC(null);
    bookingApi.settings(id).then((s) => setC(s.calendars)).catch((e) => toast.error(apiError(e)));
  }, [id]);
  const run = async (fn: () => Promise<CalendarSync>, ok: string) => {
    setBusy(true);
    try {
      setC(await fn());
      toast.success(ok);
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy(false);
    }
  };
  if (!c) return <div className="grid min-h-[30vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  return (
    <div className="space-y-4">
      <DataCard>
        <h3 className="text-[16px] font-bold">1. Send this calendar to Airbnb / Booking.com</h3>
        <p className="mt-0.5 text-[13.5px] text-muted-foreground">Paste this link in the other site so nights booked here are closed there. Airbnb: Calendar → Availability → Connect calendars → Import. Booking.com: Rates & availability → Sync calendars → Import.</p>
        <div className="mt-3 flex gap-2">
          <input readOnly value={c.exportUrl} className={cn(input, "font-mono text-[12.5px]")} onFocus={(e) => e.target.select()} />
          <Button variant="outline" onClick={() => { navigator.clipboard.writeText(c.exportUrl); toast.success("Link copied"); }}><Copy className="mr-1 h-4 w-4" /> Copy</Button>
        </div>
        <button type="button" disabled={busy} onClick={() => confirm("Make a new link? The old one stops working, so paste the new one in the other sites.") && run(() => bookingApi.resetExport(id), "New link made.")} className="mt-2 text-[12.5px] font-semibold text-muted-foreground hover:underline">Shared it by mistake? Make a new link</button>
      </DataCard>

      <DataCard>
        <h3 className="text-[16px] font-bold">2. Bring in their bookings</h3>
        <p className="mt-0.5 text-[13.5px] text-muted-foreground">Paste the other site’s calendar (.ics) link. Its bookings close those nights here — checked every 30 minutes. Airbnb: Connect calendars → Export. Booking.com: Sync calendars → Export.</p>
        <div className="mt-3 flex gap-2">
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.airbnb.com/calendar/ical/…" className={input} />
          <Button disabled={busy || !url.trim()} onClick={() => run(() => bookingApi.addFeed(id, url.trim()), "Connected — its bookings are now blocked here.").then(() => setUrl(""))}>Connect</Button>
        </div>
        {c.feeds.length > 0 && (
          <ul className="mt-4 divide-y divide-border">
            {c.feeds.map((f) => (
              <li key={f._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[14px]">
                <span className="min-w-0">
                  <strong>{f.label}</strong>{" "}
                  <span className={cn("text-[12.5px]", f.lastError ? "text-rose-600" : "text-muted-foreground")}>
                    {f.lastError ? f.lastError : `${f.events} booking${f.events === 1 ? "" : "s"}${f.lastSyncAt ? ` · checked ${new Date(f.lastSyncAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : ""}`}
                  </span>
                </span>
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => bookingApi.removeFeed(id, f._id), "Disconnected.")}><Trash2 className="h-4 w-4" /></Button>
              </li>
            ))}
          </ul>
        )}
        {c.feeds.length > 0 && (
          <Button className="mt-2" size="sm" variant="outline" disabled={busy} onClick={() => run(() => bookingApi.syncFeeds(id), "Checked just now.")}><RefreshCcw className="mr-1 h-3.5 w-3.5" /> Check now</Button>
        )}
      </DataCard>
    </div>
  );
}
