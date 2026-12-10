import { BadRequestException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { lookup } from 'dns/promises';
import { isIP } from 'net';
import { Property } from '@rent-ghar/db/schemas/property.schema';
import { BookedNight, BookedNightDocument, ExternalBlock, ExternalBlockDocument, StayDay, StayDayDocument } from '@rent-ghar/db/schemas/booking.schema';
import { addDays, newToken, todayPk } from './stay.util';

const SITE = (process.env.PUBLIC_SITE_URL || process.env.FRONTEND_URL || 'https://guesthouse.com.pk').replace(/\/$/, '');
const MAX_FEEDS = 5;
const MAX_BYTES = 2_000_000;

/** 20261215 or 20261215T140000Z → 2026-12-15 */
const icsDate = (v: string) => {
  const m = /^(\d{4})(\d{2})(\d{2})/.exec(v.trim());
  return m ? `${m[1]}-${m[2]}-${m[3]}` : '';
};
const icsStamp = (d: string) => d.replace(/-/g, '');
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/** Private, loopback and link-local addresses: an owner's link must not reach inside our network. */
function isPrivate(ip: string) {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split('.').map(Number) as [number, number];
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  const v = ip.toLowerCase();
  return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80') || v.startsWith('::ffff:127.') || v.startsWith('::ffff:10.') || v.startsWith('::ffff:192.168.');
}

/**
 * Calendar sync with other booking sites, the way Airbnb and Booking.com do
 * it between themselves:
 *
 *  export — every guest house has a private .ics link listing its booked and
 *           closed nights; the owner pastes it into Airbnb / Booking.com.
 *  import — the owner pastes those sites' .ics links here; every 30 minutes
 *           their bookings become blocked nights (ExternalBlock), so a guest
 *           cannot book a night that was sold elsewhere.
 * Imported nights are never exported back, so two calendars cannot echo.
 */
@Injectable()
export class IcalService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(IcalService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    @InjectModel(Property.name) private readonly properties: Model<any>,
    @InjectModel(BookedNight.name) private readonly locks: Model<BookedNightDocument>,
    @InjectModel(StayDay.name) private readonly days: Model<StayDayDocument>,
    @InjectModel(ExternalBlock.name) private readonly external: Model<ExternalBlockDocument>,
  ) {}

  onModuleInit() {
    const tick = () => void this.syncAll().catch((e) => this.logger.warn(`ical sync: ${e?.message}`));
    setTimeout(tick, 90_000).unref?.();
    this.timer = setInterval(tick, 30 * 60_000);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  /* ── export ── */

  /** The listing's private export link (made on first ask). */
  async exportUrl(propertyId: unknown): Promise<string> {
    const p: any = await this.properties.findById(propertyId).select('+icalToken').lean().exec();
    if (!p) throw new NotFoundException('Guest house not found.');
    let token = p.icalToken;
    if (!token) {
      token = newToken();
      await this.properties.updateOne({ _id: p._id }, { $set: { icalToken: token } }).exec();
    }
    return `${SITE}/api/ical/${token}.ics`;
  }

  /** A new link: the old one stops working (after it was shared by mistake). */
  async resetExport(propertyId: unknown): Promise<string> {
    await this.properties.updateOne({ _id: new Types.ObjectId(String(propertyId)) }, { $set: { icalToken: newToken() } }).exec();
    return this.exportUrl(propertyId);
  }

  async feed(token: string): Promise<string> {
    const clean = String(token).replace(/\.ics$/i, '');
    if (!/^[a-f0-9]{24,64}$/.test(clean)) throw new NotFoundException();
    const p: any = await this.properties.findOne({ icalToken: clean }).select('title slug').lean().exec();
    if (!p) throw new NotFoundException();
    const from = addDays(todayPk(), -30);
    const [locks, closed] = await Promise.all([
      this.locks.find({ property: p._id, date: { $gte: from } }, { date: 1, booking: 1 }).sort({ date: 1 }).lean().exec(),
      this.days.find({ property: p._id, closed: true, date: { $gte: from } }, { date: 1 }).sort({ date: 1 }).lean().exec(),
    ]);
    // Runs of consecutive nights become one event each.
    const runs: { start: string; end: string; uid: string; summary: string }[] = [];
    const push = (date: string, key: string, summary: string) => {
      const last = runs[runs.length - 1];
      if (last && last.uid.startsWith(key) && last.end === date) last.end = addDays(date, 1);
      else runs.push({ start: date, end: addDays(date, 1), uid: `${key}-${date}`, summary });
    };
    for (const l of locks as any[]) push(l.date, `b${String(l.booking)}`, 'Booked (GuestHouse.com.pk)');
    for (const d of closed as any[]) push(d.date, 'closed', 'Not available');
    const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//GuestHouse.com.pk//Calendar//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      `X-WR-CALNAME:${esc(p.title)}`,
      ...runs.flatMap((r) => [
        'BEGIN:VEVENT',
        `UID:${r.uid}@guesthouse.com.pk`,
        `DTSTAMP:${now}`,
        `DTSTART;VALUE=DATE:${icsStamp(r.start)}`,
        `DTEND;VALUE=DATE:${icsStamp(r.end)}`,
        `SUMMARY:${esc(r.summary)}`,
        'END:VEVENT',
      ]),
      'END:VCALENDAR',
    ];
    return lines.join('\r\n') + '\r\n';
  }

  /* ── import ── */

  async addFeed(propertyId: string, dto: { url?: string; label?: string }) {
    const url = String(dto.url ?? '').trim();
    if (!/^https:\/\/[^\s]+$/i.test(url) || url.length > 1000) throw new BadRequestException('Paste the calendar link that starts with https:// (Airbnb: Calendar → Availability → Connect calendars; Booking.com: Calendar → Sync calendars).');
    if (url.includes('/api/ical/')) throw new BadRequestException('That is this site’s own calendar link — paste it into Airbnb or Booking.com instead.');
    const p: any = await this.properties.findById(propertyId).select('icalFeeds').lean().exec();
    if (!p) throw new NotFoundException('Guest house not found.');
    if ((p.icalFeeds ?? []).length >= MAX_FEEDS) throw new BadRequestException(`Up to ${MAX_FEEDS} calendars per guest house.`);
    if ((p.icalFeeds ?? []).some((f: any) => f.url === url)) throw new BadRequestException('That calendar is already connected.');
    const label = String(dto.label ?? '').trim().slice(0, 40) || (/airbnb/i.test(url) ? 'Airbnb' : /booking\.com/i.test(url) ? 'Booking.com' : /agoda/i.test(url) ? 'Agoda' : /google/i.test(url) ? 'Google Calendar' : 'Other site');
    const feedId = new Types.ObjectId();
    await this.properties.updateOne({ _id: p._id }, { $push: { icalFeeds: { _id: feedId, label, url, events: 0 } } }).exec();
    await this.syncFeed(p._id, { _id: feedId, url });
    return this.feeds(propertyId);
  }

  async removeFeed(propertyId: string, feedId: string) {
    if (!Types.ObjectId.isValid(feedId)) throw new NotFoundException();
    await this.properties.updateOne({ _id: new Types.ObjectId(propertyId) }, { $pull: { icalFeeds: { _id: new Types.ObjectId(feedId) } } }).exec();
    await this.external.deleteMany({ property: new Types.ObjectId(propertyId), feed: feedId });
    return this.feeds(propertyId);
  }

  async feeds(propertyId: string) {
    const p: any = await this.properties.findById(propertyId).select('icalFeeds').lean().exec();
    return {
      exportUrl: await this.exportUrl(propertyId),
      feeds: (p?.icalFeeds ?? []).map((f: any) => ({ _id: String(f._id), label: f.label, url: f.url, lastSyncAt: f.lastSyncAt ?? null, lastError: f.lastError || '', events: f.events ?? 0 })),
    };
  }

  async syncNow(propertyId: string) {
    const p: any = await this.properties.findById(propertyId).select('icalFeeds').lean().exec();
    for (const f of p?.icalFeeds ?? []) await this.syncFeed(p._id, f);
    return this.feeds(propertyId);
  }

  async syncAll() {
    const rows = await this.properties.find({ 'icalFeeds.0': { $exists: true }, status: 'approved' }, { icalFeeds: 1 }).lean().exec();
    for (const p of rows as any[]) for (const f of p.icalFeeds ?? []) await this.syncFeed(p._id, f).catch(() => undefined);
  }

  private async syncFeed(propertyId: Types.ObjectId, feed: { _id: unknown; url: string }) {
    const feedId = String(feed._id);
    const setFeed = (set: Record<string, unknown>) =>
      this.properties.updateOne({ _id: propertyId, 'icalFeeds._id': new Types.ObjectId(feedId) }, { $set: Object.fromEntries(Object.entries(set).map(([k, v]) => [`icalFeeds.$.${k}`, v])) }).exec();
    try {
      const text = await this.fetchIcs(feed.url);
      const events = this.parse(text);
      const today = todayPk();
      const rows = events
        .filter((e) => e.end > today && e.start < addDays(today, 730))
        .map((e) => ({ property: propertyId, feed: feedId, uid: e.uid, start: e.start, end: e.end, summary: e.summary }));
      await this.external.deleteMany({ property: propertyId, feed: feedId });
      if (rows.length) await this.external.insertMany(rows);
      await setFeed({ lastSyncAt: new Date(), lastError: '', events: rows.length });
    } catch (e: any) {
      await setFeed({ lastSyncAt: new Date(), lastError: String(e?.message ?? 'Could not read the calendar').slice(0, 200) });
    }
  }

  private async fetchIcs(url: string): Promise<string> {
    const u = new URL(url);
    if (u.protocol !== 'https:') throw new Error('Only https links can be connected.');
    const addrs = await lookup(u.hostname, { all: true }).catch(() => []);
    if (!addrs.length) throw new Error('That address could not be found.');
    if (addrs.some((a) => isPrivate(a.address))) throw new Error('That address is not allowed.');
    const res = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(15_000), headers: { 'User-Agent': 'GuestHouse-Calendar-Sync/1.0', Accept: 'text/calendar, text/plain, */*' } });
    if (!res.ok) throw new Error(`The other site answered ${res.status}. Check the link.`);
    const len = Number(res.headers.get('content-length') || 0);
    if (len > MAX_BYTES) throw new Error('That calendar is too large.');
    const text = await res.text();
    if (text.length > MAX_BYTES) throw new Error('That calendar is too large.');
    if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error('That link is not a calendar (.ics) link.');
    return text;
  }

  /** VEVENTs as night ranges. All-day and timed events both block the nights they cover. */
  parse(text: string): { uid: string; start: string; end: string; summary: string }[] {
    // Unfold continuation lines (RFC 5545 §3.1).
    const lines = text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
    const out: { uid: string; start: string; end: string; summary: string }[] = [];
    let cur: Record<string, string> | null = null;
    for (const line of lines) {
      if (/^BEGIN:VEVENT/i.test(line)) cur = {};
      else if (/^END:VEVENT/i.test(line)) {
        if (cur) {
          const start = icsDate(cur.DTSTART ?? '');
          let end = icsDate(cur.DTEND ?? '');
          if (start && (!end || end <= start)) end = addDays(start, 1);
          const cancelled = /CANCELLED/i.test(cur.STATUS ?? '');
          if (start && end && !cancelled) out.push({ uid: (cur.UID ?? '').slice(0, 200), start, end, summary: (cur.SUMMARY ?? '').slice(0, 120) });
        }
        cur = null;
      } else if (cur) {
        const m = /^([A-Z-]+)(;[^:]*)?:(.*)$/i.exec(line);
        if (m) cur[m[1]!.toUpperCase()] = m[3]!;
      }
    }
    return out.slice(0, 2000);
  }
}
