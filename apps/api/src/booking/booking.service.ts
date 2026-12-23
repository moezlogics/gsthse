import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Property } from '@rent-ghar/db/schemas/property.schema';
import { User } from '@rent-ghar/db/schemas/user.schema';
import { Booking, BookingDocument, BookingStatus, HOLDING_STATUSES, StayDay, StayDayDocument } from '@rent-ghar/db/schemas/booking.schema';
import { SubscriptionService } from '../subscription/subscription.service';
import { PushService } from '../push/push.service';
import { DiscordService, DISCORD_COLORS } from '../notify/discord.service';
import { RevalidateService } from '../revalidate/revalidate.service';
import { AvailabilityService } from './availability.service';
import {
  addDays, clampInt, diffDays, isDate, isPkMobile, newBookingRef, newToken, nightsOf, normalizePhone, parseStay, todayPk,
} from './stay.util';

export interface Actor {
  userId: string;
  role?: string;
}

const isAdmin = (a?: Actor) => a?.role === 'ADMIN';
const oid = (v: unknown) => new Types.ObjectId(String(v));
const pkr = (n: number) => `Rs ${Math.round(n).toLocaleString('en-PK')}`;
const fmt = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** What an owner (or admin) may do next, by status. */
const NEXT: Record<string, BookingStatus[]> = {
  pending: ['confirmed', 'declined'],
  confirmed: ['checked_in', 'completed', 'no_show', 'cancelled'],
  checked_in: ['completed'],
};

/** The next steps that make sense today: no "arrived" / "did not come" before the day of arrival, no "completed" before check-out. */
function nextFor(b: { status: string; checkIn: string; checkOut: string }): BookingStatus[] {
  const today = todayPk();
  return (NEXT[b.status] ?? []).filter((s) => {
    if ((s === 'checked_in' || s === 'no_show') && b.checkIn > today) return false;
    if (s === 'completed' && b.checkOut > today) return false;
    return true;
  });
}

/** The guest's view and the owner's view share these fields. */
const PUBLIC_FIELDS =
  'ref property propertyTitle propertySlug cityName areaName coverImage guestName guestPhone guestEmail guestCountry guestForeign checkIn checkOut nights guests children nightly nightsTotal cleaningFee total status paymentMode advanceAmount advanceStatus advanceProofUrl advanceMethod advanceNote arrivalTime specialRequests purpose source expiresAt cancelReason dispute reviewed history createdAt';

@Injectable()
export class BookingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BookingService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    @InjectModel(Booking.name) private readonly bookings: Model<BookingDocument>,
    @InjectModel(Property.name) private readonly properties: Model<any>,
    @InjectModel(User.name) private readonly users: Model<any>,
    @InjectModel(StayDay.name) private readonly days: Model<StayDayDocument>,
    private readonly availability: AvailabilityService,
    private readonly subscriptions: SubscriptionService,
    private readonly push: PushService,
    private readonly discord: DiscordService,
    private readonly revalidate: RevalidateService,
  ) {}

  onModuleInit() {
    const tick = () => void this.housekeeping().catch((e) => this.logger.warn(`housekeeping: ${e?.message}`));
    setTimeout(tick, 30_000).unref?.();
    this.timer = setInterval(tick, 5 * 60_000);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  /* ───────────────────────── shared ───────────────────────── */

  /** A listing guests may book: approved, online booking on. */
  private async bookable(propertyId: unknown) {
    if (!Types.ObjectId.isValid(String(propertyId))) throw new NotFoundException('Guest house not found.');
    const p: any = await this.properties.findById(propertyId).populate({ path: 'area', select: 'name areaSlug city', populate: { path: 'city', select: 'name' } }).lean().exec();
    if (!p || p.status !== 'approved') throw new NotFoundException('This guest house is not taking bookings.');
    if (p.bookingEnabled === false) throw new BadRequestException('This guest house is not taking online bookings right now.');
    // Commission long overdue pauses the owner's online bookings until it is paid.
    const owner: any = p.owner ? await this.users.findById(p.owner).select('billingHold').lean().exec() : null;
    if (owner?.billingHold) throw new BadRequestException('This guest house is not taking online bookings right now. Please try another one.');
    return p;
  }

  /** The owner's plan terms: commission and instant booking. The admin's own listings pay nothing. */
  private async terms(ownerId: unknown): Promise<{ commissionPercent: number; instantBook: boolean; ownerIsAdmin: boolean }> {
    const owner: any = ownerId ? await this.users.findById(ownerId).select('role').lean().exec() : null;
    if (!owner || owner.role === 'ADMIN') return { commissionPercent: 0, instantBook: true, ownerIsAdmin: true };
    const plan = await this.subscriptions.getEffectivePlan(String(ownerId)).catch(() => null);
    return {
      commissionPercent: plan ? plan.perks.commissionPercent : 10,
      instantBook: !!plan?.perks.instantBook,
      ownerIsAdmin: false,
    };
  }

  private cityOf(p: any) {
    return String(p?.area?.city?.name ?? p?.city ?? '');
  }

  /** Public calendar: each night's price and whether it is free, for the booking widget. */
  async calendar(propertyId: string, from?: string, months = 12) {
    const p = await this.bookable(propertyId);
    const start = isDate(from) && from >= todayPk() ? from : todayPk();
    const end = addDays(start, Math.min(400, Math.max(28, months * 31)));
    const map = await this.availability.nights(p, start, end);
    return {
      from: start,
      to: end,
      price: p.price,
      minNights: Math.max(1, Number(p.minNights) || 1),
      maxGuests: Number(p.maxGuests) || 0,
      cleaningFee: Number(p.cleaningFee) || 0,
      instantBook: !!p.instantBook,
      advanceMode: p.advanceMode || 'none',
      advancePercent: Number(p.advancePercent) || 25,
      // [date, price, free] — compact for a year of nights.
      days: [...map.entries()].map(([d, v]) => [d, v.price, v.state === 'free' ? 1 : 0]),
    };
  }

  async quote(propertyId: string, checkIn: string, checkOut: string) {
    const p = await this.bookable(propertyId);
    const stay = parseStay(checkIn, checkOut);
    const q = await this.availability.quote(p, stay.checkIn, stay.checkOut);
    const advanceMode = p.advanceMode || 'none';
    return {
      ...q,
      checkIn: stay.checkIn,
      checkOut: stay.checkOut,
      instantBook: !!p.instantBook,
      advanceMode,
      advanceAmount: advanceMode === 'none' ? 0 : Math.round((q.total * (Number(p.advancePercent) || 25)) / 100),
    };
  }

  /* ───────────────────────── guest ───────────────────────── */

  /** A guest's request (or instant booking). An account is required — the controller guards it. */
  async create(dto: any, user: { userId: string }) {
    const p = await this.bookable(dto.propertyId);
    const stay = parseStay(dto.checkIn, dto.checkOut);

    const guestName = String(dto.guestName ?? '').trim().replace(/\s+/g, ' ').slice(0, 80);
    if (guestName.length < 3) throw new BadRequestException('Please enter your full name.');
    const guestPhone = normalizePhone(dto.guestPhone);
    if (!guestPhone) throw new BadRequestException('Please enter a valid mobile number — 0300 1234567, or with your country code, e.g. +44 7911 123456.');
    let guestEmail = String(dto.guestEmail ?? '').trim().toLowerCase().slice(0, 120);
    if (guestEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) throw new BadRequestException('Please check your email address.');
    const account: any = Types.ObjectId.isValid(user?.userId) ? await this.users.findById(user.userId).select('email phone').lean().exec() : null;
    if (!account) throw new ForbiddenException('Please sign in to book.');
    if (!guestEmail) guestEmail = String(account.email ?? '').toLowerCase();
    if (!isPkMobile(guestPhone) && !guestEmail) throw new BadRequestException('Please add an email address — with a number from outside Pakistan, the owner reaches you by email and WhatsApp.');

    const guests = clampInt(dto.guests, 1, 50, 1);
    const children = clampInt(dto.children, 0, 20, 0);
    const maxGuests = Number(p.maxGuests) || 0;
    if (maxGuests && guests + children > maxGuests) throw new BadRequestException(`This guest house sleeps up to ${maxGuests} guests.`);

    if (String(p.owner) === String(user.userId)) throw new BadRequestException('This is your own guest house — add the stay from Dashboard → Calendar instead.');

    // Too many open requests from one number is how fake bookings look.
    const open = await this.bookings.countDocuments({ guestPhone, status: 'pending' });
    if (open >= 3) throw new BadRequestException('You already have 3 requests waiting. Wait for the owners to reply, or cancel one.');
    const noShows = await this.bookings.countDocuments({ guestPhone, status: 'no_show', createdAt: { $gte: new Date(Date.now() - 180 * 86_400_000) } });

    const q = await this.availability.quote(p, stay.checkIn, stay.checkOut);
    if (!q.minNightsOk) throw new BadRequestException(`This guest house takes stays of at least ${q.minNights} nights.`);
    if (!q.available) throw new BadRequestException(`${fmt(q.blockedOn!.date)} is not available. Please choose other dates.`);
    if (q.total <= 0) throw new BadRequestException('This guest house has no price yet. Please contact us.');

    const terms = await this.terms(p.owner);
    const advanceMode = p.advanceMode || 'none';
    const payAdvance = advanceMode === 'required' || (advanceMode === 'optional' && dto.paymentMode === 'advance');
    const advanceAmount = payAdvance ? Math.round((q.total * (Number(p.advancePercent) || 25)) / 100) : 0;
    const instant = !!(p.instantBook && terms.instantBook && !payAdvance && noShows === 0);
    const status: BookingStatus = instant ? 'confirmed' : 'pending';
    const responseMs = Math.max(1, Math.min(48, Number(p.responseHours) || 12)) * 3_600_000;
    // Never let a request wait past noon on the day of arrival.
    const latest = Date.parse(stay.checkIn + 'T12:00:00+05:00');
    const expiresAt = new Date(Math.max(Date.now() + 2 * 3_600_000, Math.min(Date.now() + responseMs, latest)));

    const token = newToken();
    const ownerToken = newToken();
    let doc: BookingDocument | null = null;
    for (let i = 0; i < 5 && !doc; i++) {
      try {
        doc = await this.bookings.create({
          ref: newBookingRef(),
          token,
          ownerToken,
          property: p._id,
          propertyTitle: p.title,
          propertySlug: p.slug,
          cityName: this.cityOf(p),
          areaName: p.area?.areaSlug === 'other-areas' ? '' : String(p.area?.name ?? ''),
          coverImage: p.mainPhotoUrl || '',
          owner: p.owner,
          user: oid(user.userId),
          guestName,
          guestPhone,
          guestEmail,
          guestCountry: /^[A-Z]{2}$/.test(String(dto.guestCountry ?? '').toUpperCase()) ? String(dto.guestCountry).toUpperCase() : 'PK',
          guestForeign: dto.guestForeign === true,
          checkIn: stay.checkIn,
          checkOut: stay.checkOut,
          nights: q.nights.length,
          guests,
          children,
          nightly: q.nightly,
          nightsTotal: q.nightsTotal,
          cleaningFee: q.cleaningFee,
          total: q.total,
          status,
          paymentMode: payAdvance ? 'advance' : 'pay_on_arrival',
          advanceAmount,
          arrivalTime: String(dto.arrivalTime ?? '').slice(0, 20),
          specialRequests: String(dto.specialRequests ?? '').slice(0, 1000),
          purpose: String(dto.purpose ?? '').slice(0, 20),
          source: 'web',
          commissionPercent: terms.ownerIsAdmin ? 0 : terms.commissionPercent,
          expiresAt: status === 'pending' ? expiresAt : undefined,
          history: [{ status, at: new Date(), by: 'guest', note: instant ? 'Instant booking' : '' }],
        });
      } catch (e: any) {
        if (e?.code !== 11000) throw e; // reference clash: try another
      }
    }
    if (!doc) throw new BadRequestException('Please try again.');

    // The double-booking guard: every night is held by one booking at most.
    if (!(await this.availability.hold(p._id, doc._id, q.nights))) {
      await this.bookings.deleteOne({ _id: doc._id });
      throw new BadRequestException('Someone booked these dates a moment ago. Please choose other dates.');
    }

    await this.properties.updateOne({ _id: p._id }, { $inc: { bookingsCount: 1 } }).exec();
    if (!account.phone) await this.users.updateOne({ _id: account._id }, { $set: { phone: guestPhone } }).exec();
    this.announce(doc, 'new', noShows);
    return { ref: doc.ref, token, status: doc.status, total: doc.total, advanceAmount, paymentMode: doc.paymentMode };
  }

  /** The guest's booking page (secret link, or their account). */
  async byRef(ref: string, token: string, userId?: string) {
    const b: any = await this.bookings.findOne({ ref: String(ref).toUpperCase() }).select(`${PUBLIC_FIELDS} +token owner user`).lean().exec();
    if (!b) throw new NotFoundException('Booking not found.');
    const mine = userId && b.user && String(b.user) === String(userId);
    if (!mine && (!token || token !== b.token)) throw new NotFoundException('Booking not found.');
    return this.guestView(b);
  }

  /** What the guest sees: the owner's number and payout accounts only once the stay is confirmed. */
  private async guestView(b: any) {
    const p: any = await this.properties
      .findById(b.property)
      .select('title slug contactNumber whatsappNumber location latitude longitude checkInTime checkOutTime payoutAccounts advancePercent mainPhotoUrl owner')
      .lean()
      .exec();
    const confirmed = ['confirmed', 'checked_in', 'completed'].includes(b.status);
    const advanceDue = b.paymentMode === 'advance' && b.advanceStatus !== 'verified' && ['pending', 'confirmed'].includes(b.status);
    const { token: _t, owner: _o, user: _u, ...rest } = b;
    return {
      ...rest,
      canCancel: b.status === 'pending',
      canDispute: ['no_show', 'cancelled'].includes(b.status) && !b.dispute && b.history?.some((h: any) => h.by === 'owner'),
      contact: confirmed && p
        ? { phone: p.contactNumber || '', whatsapp: p.whatsappNumber || p.contactNumber || '', address: p.location || '', lat: p.latitude, lng: p.longitude }
        : null,
      checkInTime: p?.checkInTime || '',
      checkOutTime: p?.checkOutTime || '',
      payTo: advanceDue ? (p?.payoutAccounts ?? []) : [],
    };
  }

  async mine(userId: string) {
    const rows = await this.bookings.find({ user: oid(userId) }).select(PUBLIC_FIELDS + ' +token').sort({ checkIn: -1 }).limit(100).lean().exec();
    return rows.map((b: any) => ({ ...b, link: `/booking/${b.ref}?t=${b.token}`, token: undefined }));
  }

  async cancelByGuest(ref: string, token: string, reason: string, userId?: string) {
    const b = await this.loadForGuest(ref, token, userId);
    if (b.status !== 'pending') throw new BadRequestException('The owner has already confirmed this stay. Call or WhatsApp them to change or cancel it.');
    await this.move(b, 'cancelled', 'guest', String(reason ?? '').slice(0, 300) || 'Cancelled by the guest');
    return { ok: true };
  }

  /** The advance screenshot (uploaded first through /upload). */
  async submitAdvance(ref: string, token: string, dto: any, userId?: string) {
    const b = await this.loadForGuest(ref, token, userId);
    if (b.paymentMode !== 'advance' || !['pending', 'confirmed'].includes(b.status)) throw new BadRequestException('No advance is due on this booking.');
    const url = String(dto.proofUrl ?? '');
    if (!/^(https?:\/\/|\/)/.test(url)) throw new BadRequestException('Please attach the payment screenshot.');
    b.advanceProofUrl = url;
    b.advanceMethod = String(dto.method ?? '').slice(0, 40);
    b.advanceNote = String(dto.note ?? '').slice(0, 200);
    b.advanceStatus = 'submitted';
    b.history.push({ status: b.status, at: new Date(), by: 'guest', note: 'Advance payment proof sent' });
    await b.save();
    this.notifyOwner(b, 'booking_advance', { guest: b.guestName, amount: pkr(b.advanceAmount) });
    return { ok: true };
  }

  /** "I did stay" — after the owner marked the stay no-show or cancelled it. The admin decides. */
  async disputeStay(ref: string, token: string, note: string, userId?: string) {
    const b = await this.loadForGuest(ref, token, userId);
    if (!['no_show', 'cancelled'].includes(b.status) || b.dispute) throw new BadRequestException('Nothing to dispute on this booking.');
    b.dispute = 'open';
    b.disputeNote = String(note ?? '').slice(0, 500);
    b.history.push({ status: b.status, at: new Date(), by: 'guest', note: 'Guest says they stayed' });
    await b.save();
    this.discord.send({ title: `⚠️ Stay disputed · ${b.propertyTitle}`, description: `${b.ref} · ${b.guestName}: ${b.disputeNote || '—'}`, url: '/dashboard/bookings?tab=disputes', color: DISCORD_COLORS.report, category: 'Bookings' } as any);
    return { ok: true };
  }

  private async loadForGuest(ref: string, token: string, userId?: string) {
    const b = await this.bookings.findOne({ ref: String(ref).toUpperCase() }).select('+token').exec();
    const mine = b && userId && b.user && String(b.user) === String(userId);
    if (!b || (!mine && (!token || token !== (b as any).token))) throw new NotFoundException('Booking not found.');
    return b;
  }

  /* ─────────────── owner: the no-login link (push / WhatsApp) ─────────────── */

  /** The owner's view through the secret link: everything they need to decide. */
  async byOwnerLink(ref: string, token: string) {
    const b: any = await this.bookings.findOne({ ref: String(ref).toUpperCase() }).select(`${PUBLIC_FIELDS} +ownerToken ownerNote`).lean().exec();
    if (!b || !token || token !== b.ownerToken) throw new NotFoundException('Booking not found.');
    const { ownerToken: _t, ...rest } = b;
    return { ...rest, next: nextFor(b) };
  }

  async ownerLinkAction(ref: string, token: string, dto: any) {
    const b = await this.bookings.findOne({ ref: String(ref).toUpperCase() }).select('+ownerToken').exec();
    if (!b || !token || token !== (b as any).ownerToken) throw new NotFoundException('Booking not found.');
    const to = String(dto.status ?? '') as BookingStatus;
    if (!(NEXT[b.status] ?? []).includes(to)) throw new BadRequestException('This booking has already been answered.');
    await this.move(b, to, 'owner', String(dto.note ?? '').slice(0, 300));
    return this.byOwnerLink(ref, token);
  }

  /* ───────────────────────── owner & admin ───────────────────────── */

  /** The listings this person manages (all, for an admin). */
  private async managedIds(actor: Actor, propertyId?: string): Promise<Types.ObjectId[] | null> {
    if (propertyId) {
      await this.assertManages(actor, propertyId);
      return [oid(propertyId)];
    }
    if (isAdmin(actor)) return null;
    const rows = await this.properties.find({ owner: { $in: [oid(actor.userId), actor.userId] } }, { _id: 1 }).lean().exec();
    return rows.map((r: any) => r._id);
  }

  async assertManages(actor: Actor, propertyId: string) {
    if (!Types.ObjectId.isValid(propertyId)) throw new NotFoundException('Guest house not found.');
    const p: any = await this.properties.findById(propertyId).select('owner title price weekendPrice cleaningFee minNights slug status').lean().exec();
    if (!p) throw new NotFoundException('Guest house not found.');
    if (!isAdmin(actor) && String(p.owner) !== String(actor.userId)) throw new ForbiddenException('This is not your guest house.');
    return p;
  }

  async list(actor: Actor, q: Record<string, any>) {
    const ids = await this.managedIds(actor, q.propertyId);
    const filter: any = ids ? { property: { $in: ids } } : {};
    const tab = String(q.tab ?? 'upcoming');
    const today = todayPk();
    if (tab === 'requests') filter.status = 'pending';
    else if (tab === 'upcoming') Object.assign(filter, { status: { $in: ['confirmed', 'checked_in'] }, checkOut: { $gte: today } });
    else if (tab === 'past') filter.status = { $in: ['completed', 'no_show'] };
    else if (tab === 'cancelled') filter.status = { $in: ['cancelled', 'declined', 'expired'] };
    else if (tab === 'disputes' && isAdmin(actor)) filter.dispute = 'open';
    if (q.q) {
      const s = String(q.q).trim().slice(0, 40).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [{ ref: new RegExp(s, 'i') }, { guestName: new RegExp(s, 'i') }, { guestPhone: new RegExp(s.replace(/\D/g, '') || s, 'i') }, { propertyTitle: new RegExp(s, 'i') }];
    }
    const page = clampInt(q.page, 1, 500, 1);
    const sort: any = tab === 'upcoming' ? { checkIn: 1 } : tab === 'requests' ? { expiresAt: 1 } : { checkIn: -1 };
    const [items, total] = await Promise.all([
      this.bookings.find(filter).select(`${PUBLIC_FIELDS} ownerNote disputeNote owner commissionPercent commissionAmount +ownerToken`).sort(sort).skip((page - 1) * 30).limit(30).lean().exec(),
      this.bookings.countDocuments(filter),
    ]);
    return {
      items: items.map((b: any) => ({ ...b, ownerLink: isAdmin(actor) ? `/owner/booking/${b.ref}?t=${b.ownerToken}` : undefined, ownerToken: undefined, next: nextFor(b) })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / 30)),
    };
  }

  /** Counts for the dashboard's tabs and home cards. */
  async stats(actor: Actor, propertyId?: string) {
    const ids = await this.managedIds(actor, propertyId);
    const base: any = ids ? { property: { $in: ids } } : {};
    const today = todayPk();
    const monthStart = today.slice(0, 7) + '-01';
    const [requests, arrivals, staying, upcoming, month, disputes] = await Promise.all([
      this.bookings.countDocuments({ ...base, status: 'pending' }),
      this.bookings.countDocuments({ ...base, status: 'confirmed', checkIn: today }),
      this.bookings.countDocuments({ ...base, status: 'checked_in' }),
      this.bookings.countDocuments({ ...base, status: { $in: ['confirmed', 'checked_in'] }, checkOut: { $gte: today } }),
      this.bookings
        .aggregate([{ $match: { ...base, status: { $in: ['confirmed', 'checked_in', 'completed'] }, checkIn: { $gte: monthStart } } }, { $group: { _id: null, n: { $sum: 1 }, nights: { $sum: '$nights' }, revenue: { $sum: '$total' } } }])
        .exec(),
      isAdmin(actor) ? this.bookings.countDocuments({ dispute: 'open' }) : Promise.resolve(0),
    ]);
    return { requests, arrivals, staying, upcoming, disputes, month: month[0] ?? { n: 0, nights: 0, revenue: 0 } };
  }

  private async loadManaged(actor: Actor, id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Booking not found.');
    const b = await this.bookings.findById(id).exec();
    if (!b) throw new NotFoundException('Booking not found.');
    if (!isAdmin(actor) && String(b.owner) !== String(actor.userId)) {
      // The listing may have changed hands since: its current owner manages it.
      const p: any = await this.properties.findById(b.property).select('owner').lean().exec();
      if (!p || String(p.owner) !== String(actor.userId)) throw new ForbiddenException('This is not your booking.');
    }
    return b;
  }

  async setStatus(actor: Actor, id: string, dto: any) {
    const b = await this.loadManaged(actor, id);
    const to = String(dto.status ?? '') as BookingStatus;
    if (!(NEXT[b.status] ?? []).includes(to)) throw new BadRequestException(`A ${b.status.replace('_', ' ')} booking cannot become ${to.replace('_', ' ')}.`);
    if (to === 'no_show' && b.checkIn > todayPk()) throw new BadRequestException('A no-show can be marked from the day of arrival.');
    if (to === 'checked_in' && b.checkIn > todayPk()) throw new BadRequestException('Check-in can be marked from the day of arrival.');
    await this.move(b, to, isAdmin(actor) ? 'admin' : 'owner', String(dto.note ?? '').slice(0, 300));
    return { ok: true, status: to };
  }

  async setAdvance(actor: Actor, id: string, dto: any) {
    const b = await this.loadManaged(actor, id);
    const v = String(dto.advanceStatus ?? '');
    if (!['verified', 'rejected'].includes(v) || b.advanceStatus !== 'submitted') throw new BadRequestException('Nothing to check.');
    b.advanceStatus = v;
    b.history.push({ status: b.status, at: new Date(), by: isAdmin(actor) ? 'admin' : 'owner', note: v === 'verified' ? 'Advance received' : `Advance not received${dto.note ? `: ${String(dto.note).slice(0, 200)}` : ''}` });
    await b.save();
    return { ok: true };
  }

  async setNote(actor: Actor, id: string, dto: any) {
    const b = await this.loadManaged(actor, id);
    b.ownerNote = String(dto.note ?? '').slice(0, 1000);
    await b.save();
    return { ok: true };
  }

  /** New dates for a confirmed or pending stay (the guest asked by phone). Prices are worked out again. */
  async setDates(actor: Actor, id: string, dto: any) {
    const b = await this.loadManaged(actor, id);
    if (!HOLDING_STATUSES.includes(b.status)) throw new BadRequestException('Only an active booking can move.');
    if (!isDate(dto.checkIn) || !isDate(dto.checkOut) || diffDays(dto.checkIn, dto.checkOut) < 1 || diffDays(dto.checkIn, dto.checkOut) > 60) throw new BadRequestException('Please choose valid dates.');
    const p: any = await this.properties.findById(b.property).lean().exec();
    const q = await this.availability.quote(p, dto.checkIn, dto.checkOut, { exceptBooking: b._id });
    if (!q.available) throw new BadRequestException(`${fmt(q.blockedOn!.date)} is not free.`);
    if (!(await this.availability.move(b.property, b._id, q.nights))) throw new BadRequestException('Those dates were just taken.');
    const keepOwnTotal = b.source === 'owner' && dto.total !== undefined;
    Object.assign(b, {
      checkIn: dto.checkIn,
      checkOut: dto.checkOut,
      nights: q.nights.length,
      nightly: q.nightly,
      nightsTotal: q.nightsTotal,
      total: keepOwnTotal ? Math.max(0, Math.round(Number(dto.total) || 0)) : q.total,
    });
    b.history.push({ status: b.status, at: new Date(), by: isAdmin(actor) ? 'admin' : 'owner', note: `Dates changed to ${fmt(dto.checkIn)} – ${fmt(dto.checkOut)}` });
    await b.save();
    return { ok: true };
  }

  /**
   * A stay the owner took elsewhere — a phone call, a walk-in. It holds the
   * nights like any booking, is confirmed, and carries no commission.
   */
  async createManual(actor: Actor, dto: any) {
    const p: any = await this.assertManages(actor, String(dto.propertyId ?? ''));
    if (!isDate(dto.checkIn) || !isDate(dto.checkOut) || diffDays(dto.checkIn, dto.checkOut) < 1 || diffDays(dto.checkIn, dto.checkOut) > 90) throw new BadRequestException('Please choose check-in and check-out dates.');
    const full: any = await this.properties.findById(p._id).populate({ path: 'area', select: 'name areaSlug city', populate: { path: 'city', select: 'name' } }).lean().exec();
    const q = await this.availability.quote(full, dto.checkIn, dto.checkOut);
    if (!q.available) throw new BadRequestException(`${fmt(q.blockedOn!.date)} is not free.`);
    const total = dto.total !== undefined && dto.total !== '' ? Math.max(0, Math.round(Number(dto.total) || 0)) : q.total;
    const doc = await this.bookings.create({
      ref: newBookingRef(),
      token: newToken(),
      ownerToken: newToken(),
      property: full._id,
      propertyTitle: full.title,
      propertySlug: full.slug,
      cityName: this.cityOf(full),
      areaName: full.area?.areaSlug === 'other-areas' ? '' : String(full.area?.name ?? ''),
      coverImage: full.mainPhotoUrl || '',
      owner: full.owner,
      guestName: String(dto.guestName ?? '').trim().slice(0, 80) || 'Guest',
      guestPhone: normalizePhone(dto.guestPhone) || String(dto.guestPhone ?? '').slice(0, 20) || '—',
      checkIn: dto.checkIn,
      checkOut: dto.checkOut,
      nights: q.nights.length,
      guests: clampInt(dto.guests, 1, 50, 1),
      nightly: q.nightly,
      nightsTotal: q.nightsTotal,
      cleaningFee: q.cleaningFee,
      total,
      status: 'confirmed',
      source: 'owner',
      specialRequests: String(dto.note ?? '').slice(0, 500),
      commissionPercent: 0,
      history: [{ status: 'confirmed', at: new Date(), by: isAdmin(actor) ? 'admin' : 'owner', note: 'Added by the owner' }],
    });
    if (!(await this.availability.hold(full._id, doc._id, q.nights))) {
      await this.bookings.deleteOne({ _id: doc._id });
      throw new BadRequestException('Those dates were just booked.');
    }
    return { ok: true, ref: doc.ref, id: String(doc._id) };
  }

  /* ───────────────────────── owner calendar ───────────────────────── */

  /** One listing's nights for a stretch of months: state, price and the booking on each. */
  async ownerCalendar(actor: Actor, propertyId: string, from?: string, months = 3) {
    const p: any = await this.assertManages(actor, propertyId);
    const start = isDate(from) ? from.slice(0, 8) + '01' : todayPk().slice(0, 8) + '01';
    const end = addDays(start, Math.min(400, Math.max(28, months * 31)));
    const map = await this.availability.nights(p, start, end);
    const ids = [...new Set([...map.values()].map((v) => v.booking).filter(Boolean))] as string[];
    const rows = ids.length
      ? await this.bookings.find({ _id: { $in: ids.map(oid) } }).select('ref guestName guestPhone checkIn checkOut status source total').lean().exec()
      : [];
    return {
      property: { _id: p._id, title: p.title, price: p.price, weekendPrice: p.weekendPrice || 0, minNights: p.minNights || 1 },
      from: start,
      to: end,
      days: [...map.entries()].map(([date, v]) => ({ date, ...v })),
      bookings: rows,
    };
  }

  /** Close / open nights, or price them, in one go. `price: 0` puts back the listing's own price. */
  async setDays(actor: Actor, propertyId: string, dto: any) {
    await this.assertManages(actor, propertyId);
    const dates: string[] = (Array.isArray(dto.dates) ? dto.dates : []).filter(isDate).slice(0, 400);
    if (!dates.length) throw new BadRequestException('Choose at least one night.');
    const set: any = {};
    if (typeof dto.closed === 'boolean') set.closed = dto.closed;
    if (dto.price !== undefined && dto.price !== null && dto.price !== '') set.price = Math.max(0, Math.min(10_000_000, Math.round(Number(dto.price) || 0)));
    if (!Object.keys(set).length) throw new BadRequestException('Nothing to change.');
    const pid = oid(propertyId);
    await this.days.bulkWrite(dates.map((date) => ({ updateOne: { filter: { property: pid, date }, update: { $set: set }, upsert: true } })));
    // Rows that now say nothing are removed, so the calendar stays small.
    await this.days.deleteMany({ property: pid, closed: false, price: 0 });
    return { ok: true, changed: dates.length };
  }

  /* ───────────────────────── status changes ───────────────────────── */

  private async move(b: BookingDocument, to: BookingStatus, by: string, note = '') {
    const from = b.status;
    b.status = to;
    if (to !== 'pending') b.expiresAt = undefined;
    if (to === 'cancelled' || to === 'declined') b.cancelReason = note;
    if (to === 'completed' && b.source === 'web' && b.commissionPercent > 0) {
      b.commissionAmount = Math.round((b.total * b.commissionPercent) / 100);
    }
    if (to === 'no_show' || to === 'cancelled' || to === 'declined' || to === 'expired') b.commissionAmount = 0;
    b.history.push({ status: to, at: new Date(), by, note });
    await b.save();
    if (!HOLDING_STATUSES.includes(to)) await this.availability.release(b._id);
    if (from !== to) this.announce(b, to);
  }

  /**
   * Every 5 minutes: requests nobody answered expire (their nights free up);
   * stays whose check-out has passed are completed — a confirmed stay two days
   * after check-out, a checked-in one the day after.
   */
  async housekeeping() {
    const now = new Date();
    for (const b of await this.bookings.find({ status: 'pending', expiresAt: { $lt: now } }).limit(200).exec()) {
      await this.move(b, 'expired', 'system', 'The owner did not answer in time.');
    }
    const today = todayPk();
    const done = await this.bookings
      .find({ $or: [{ status: 'checked_in', checkOut: { $lt: today } }, { status: 'confirmed', checkOut: { $lt: addDays(today, -2) } }] })
      .limit(500)
      .exec();
    for (const b of done) await this.move(b, 'completed', 'system');
  }

  /* ───────────────────────── notifications ───────────────────────── */

  private notifyOwner(b: any, type: string, vars: Record<string, unknown>) {
    this.bookings
      .findById(b._id)
      .select('+ownerToken')
      .lean()
      .exec()
      .then((row: any) => {
        if (!row) return;
        this.push.later(row.owner, { type, vars: { ...vars, listing: row.propertyTitle }, url: `/owner/booking/${row.ref}?t=${row.ownerToken}`, tag: `booking-${row.ref}`, icon: row.coverImage || null });
      })
      .catch(() => undefined);
  }

  private announce(b: any, what: BookingStatus | 'new', noShows = 0) {
    const dates = `${fmt(b.checkIn)} – ${fmt(b.checkOut)} (${b.nights} night${b.nights === 1 ? '' : 's'})`;
    if (what === 'new') {
      this.notifyOwner(b, b.status === 'confirmed' ? 'booking_instant' : 'booking_request', { guest: b.guestName, dates, total: pkr(b.total) });
      this.discord.send({
        title: `${b.status === 'confirmed' ? '✅ Instant booking' : '🛎️ Booking request'} · ${b.propertyTitle}`,
        description: `${b.ref} · ${b.guestName} · ${b.guestPhone}\n${dates} · ${b.guests} guest${b.guests === 1 ? '' : 's'} · ${pkr(b.total)}${noShows ? `\n⚠️ ${noShows} no-show(s) in the last 6 months` : ''}`,
        url: `/dashboard/bookings?q=${b.ref}`,
        color: DISCORD_COLORS.booking,
        category: 'Bookings',
      } as any);
      return;
    }
    const guestTypes: Partial<Record<BookingStatus, string>> = { confirmed: 'booking_confirmed', declined: 'booking_declined', expired: 'booking_declined' };
    const type = guestTypes[what];
    if (type && b.user) {
      this.bookings
        .findById(b._id)
        .select('+token')
        .lean()
        .exec()
        .then((row: any) => row && this.push.later(row.user, { type, vars: { listing: row.propertyTitle, dates }, url: `/booking/${row.ref}?t=${row.token}`, tag: `booking-${row.ref}`, icon: row.coverImage || null }))
        .catch(() => undefined);
    }
    if (what === 'cancelled' && b.history?.[b.history.length - 1]?.by === 'guest') this.notifyOwner(b, 'booking_cancelled', { guest: b.guestName, dates });
    if (['cancelled', 'declined', 'expired', 'no_show'].includes(what)) {
      this.discord.send({ title: `Booking ${what.replace('_', ' ')} · ${b.propertyTitle}`, description: `${b.ref} · ${b.guestName} · ${dates}`, url: `/dashboard/bookings?q=${b.ref}`, color: DISCORD_COLORS.info, category: 'Bookings' } as any);
    }
    void this.revalidate;
  }
}
