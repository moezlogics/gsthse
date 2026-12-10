import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { Property } from '@rent-ghar/db/schemas/property.schema';
import { User } from '@rent-ghar/db/schemas/user.schema';
import { Booking, BookingDocument } from '@rent-ghar/db/schemas/booking.schema';
import { BoostPlan, BoostPlanDocument, BOOST_PLACEMENTS } from '@rent-ghar/db/schemas/boost-plan.schema';
import { BillingInvoice, BillingInvoiceDocument, InvoiceLine } from '@rent-ghar/db/schemas/billing-invoice.schema';
import { Subscription, SubscriptionDocument } from '@rent-ghar/db/schemas/subscription.schema';
import { SubscriptionService } from '../subscription/subscription.service';
import { DiscordService, DISCORD_COLORS } from '../notify/discord.service';
import { PushService } from '../push/push.service';
import { RevalidateService } from '../revalidate/revalidate.service';
import type { Actor } from '../booking/booking.service';

const DAY = 86_400_000;
const todayPk = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
const nextMonth = (p: string) => {
  const [y, m] = p.split('-').map(Number) as [number, number];
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
};
const prevMonth = (p: string) => {
  const [y, m] = p.split('-').map(Number) as [number, number];
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
};
export const monthName = (p: string) => {
  const [y, m] = p.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
};
const fmtDay = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const rs = (n: number) => `Rs ${Math.round(n || 0).toLocaleString('en-PK')}`;
const shortDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** Starting prices; the admin changes them in Dashboard → Billing → Boost prices. */
const DEFAULT_BOOSTS = [
  { name: 'Top of city · 7 days', placement: 'top', days: 7, price: 799, highlight: false, order: 1 },
  { name: 'Top of city · 30 days', placement: 'top', days: 30, price: 2499, highlight: true, order: 2 },
  { name: 'Homepage · 7 days', placement: 'home', days: 7, price: 1499, highlight: false, order: 3 },
  { name: 'Homepage · 30 days', placement: 'home', days: 30, price: 3999, highlight: false, order: 4 },
] as const;

/**
 * What owners owe besides their plan:
 *  - boosts for one guest house (top of its city, or the homepage);
 *  - commission on last month's completed online stays, at the rate of the
 *    owner's plan when each was booked — one invoice per owner per month,
 *    issued on the 3rd (confirmed stays complete two days after check-out).
 * No gateway: the invoice lists the admin's accounts, the owner uploads the
 * transfer screenshot, an admin verifies it. Commission unpaid 15 days past
 * its due date pauses online booking on the owner's guest houses until paid.
 */
@Injectable()
export class BillingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('Billing');
  private timer?: NodeJS.Timeout;

  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(Property.name) private readonly properties: Model<any>,
    @InjectModel(User.name) private readonly users: Model<any>,
    @InjectModel(Booking.name) private readonly bookings: Model<BookingDocument>,
    @InjectModel(BoostPlan.name) private readonly boostPlans: Model<BoostPlanDocument>,
    @InjectModel(BillingInvoice.name) private readonly invoices: Model<BillingInvoiceDocument>,
    @InjectModel(Subscription.name) private readonly subscriptions: Model<SubscriptionDocument>,
    private readonly subscriptionService: SubscriptionService,
    private readonly discord: DiscordService,
    private readonly push: PushService,
    private readonly revalidate: RevalidateService,
  ) {}

  onModuleInit() {
    const tick = () => void this.housekeeping().catch((e) => this.logger.warn(`housekeeping: ${e?.message}`));
    setTimeout(tick, 45_000).unref?.();
    this.timer = setInterval(tick, 60 * 60_000);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  /** Hourly: seed boost prices once, end boosts that ran out, bill last month from the 3rd, pause long-overdue owners. */
  async housekeeping() {
    if (!(await this.boostPlans.estimatedDocumentCount())) await this.boostPlans.insertMany(DEFAULT_BOOSTS as any);
    const now = new Date();
    const ended = await this.properties.find({ featuredBy: 'boost', boostTopUntil: { $lt: now } }, { _id: 1 }).lean().exec();
    if (ended.length) {
      await this.properties.updateMany({ _id: { $in: ended.map((p: any) => p._id) } }, { $set: { isFeatured: false }, $unset: { featuredBy: 1, featuredAt: 1 } }).exec();
      void this.revalidate.revalidate({ tags: ['properties'], paths: ['/'] });
    }
    const today = todayPk();
    if (Number(today.slice(8, 10)) >= 3) await this.generate(prevMonth(today.slice(0, 7)), 'system');
    await this.refreshHolds();
  }

  private async terms() {
    const s: any = (await this.connection.collection('site_settings').findOne({})) ?? {};
    return {
      dueDays: Number(s.billingDueDays) || 10,
      holdDays: Number(s.billingHoldDays ?? 15),
      whatsapp: String(s.billingWhatsapp || s.contactWhatsapp || s.contactPhone || ''),
      note: String(s.billingNote || ''),
    };
  }

  private paymentMethods() {
    return this.connection.collection('paymentmethods').find({ isActive: true }).sort({ order: 1, createdAt: 1 }).toArray();
  }

  private async nextNumber(): Promise<string> {
    for (let i = 0; i < 6; i++) {
      const n = `GB-${Date.now().toString(36).toUpperCase().slice(-6)}${Math.floor(10 + Math.random() * 89)}`;
      if (!(await this.invoices.exists({ number: n }))) return n;
    }
    return `GB-${Date.now()}`;
  }

  private forOwner(inv: any) {
    if (!inv) return inv;
    const { adminNote: _a, reviewedBy: _r, ...rest } = inv.toObject ? inv.toObject() : inv;
    return { ...rest, overdue: ['unpaid', 'rejected'].includes(rest.status) && new Date(rest.dueDate).getTime() < Date.now() };
  }

  /* ───────────────────────── owner ───────────────────────── */

  /** Dashboard → Billing: rate, this month so far, boosts per guest house, invoices, where to pay. */
  async overview(actor: Actor) {
    const owner = new Types.ObjectId(actor.userId);
    const plan = await this.subscriptionService.getEffectivePlan(actor.userId).catch(() => null);
    const [running, upcoming, invoices, boostPlans, methods, terms, listings, me] = await Promise.all([
      this.bookings
        .find({ owner, source: 'web', status: 'completed', commissionPercent: { $gt: 0 }, invoice: { $exists: false } }, { ref: 1, total: 1, commissionPercent: 1, checkIn: 1, checkOut: 1, guestName: 1, propertyTitle: 1 })
        .sort({ checkOut: 1 })
        .lean()
        .exec(),
      this.bookings.countDocuments({ owner, source: 'web', status: { $in: ['confirmed', 'checked_in'] }, commissionPercent: { $gt: 0 } }),
      this.invoices.find({ owner }).sort({ createdAt: -1 }).limit(36).lean().exec(),
      this.boostPlans.find({ isActive: true }).sort({ order: 1, price: 1 }).lean().exec(),
      this.paymentMethods(),
      this.terms(),
      this.properties.find({ owner: { $in: [owner, actor.userId] } }, { title: 1, slug: 1, status: 1, boostTopUntil: 1, boostHomeUntil: 1 }).sort({ createdAt: -1 }).lean().exec(),
      this.users.findById(owner).select('billingHold').lean().exec(),
    ]);
    const due = (invoices as any[]).filter((i) => ['unpaid', 'rejected', 'submitted'].includes(i.status));
    const now = Date.now();
    const live = (d: any) => (d && new Date(d).getTime() > now ? d : null);
    return {
      plan: plan?.name ?? 'Free',
      commissionPercent: plan?.perks.commissionPercent ?? 10,
      billingHold: !!(me as any)?.billingHold,
      thisMonth: {
        bookings: running.length,
        amount: running.reduce((a: number, b: any) => a + Math.round((b.total * b.commissionPercent) / 100), 0),
        upcoming,
        items: running.slice(-50).map((b: any) => ({ ref: b.ref, guestName: b.guestName, listing: b.propertyTitle, dates: `${fmtDay(b.checkIn)} – ${fmtDay(b.checkOut)}`, total: b.total, percent: b.commissionPercent, amount: Math.round((b.total * b.commissionPercent) / 100) })),
      },
      listings: (listings as any[]).map((p) => ({ _id: String(p._id), title: p.title, slug: p.slug, status: p.status, top: live(p.boostTopUntil), home: live(p.boostHomeUntil) })),
      boostPlans,
      balance: due.filter((i) => i.status !== 'submitted').reduce((a, i) => a + i.amount, 0),
      invoices: (invoices as any[]).map((i) => this.forOwner(i)),
      methods,
      terms,
    };
  }

  /** Buy a boost for one guest house: an invoice now; the boost starts when the payment is verified. */
  async buyBoost(actor: Actor, planId: string, propertyId: string) {
    if (!Types.ObjectId.isValid(propertyId) || !Types.ObjectId.isValid(planId)) throw new NotFoundException('Not found.');
    const p: any = await this.properties.findById(propertyId).select('title owner status').lean().exec();
    if (!p || (actor.role !== 'ADMIN' && String(p.owner) !== String(actor.userId))) throw new ForbiddenException('This is not your guest house.');
    if (p.status !== 'approved') throw new BadRequestException('The guest house must be live before it can be boosted.');
    const plan: any = await this.boostPlans.findOne({ _id: planId, isActive: true }).lean().exec();
    if (!plan) throw new NotFoundException('This boost is no longer offered.');
    const open = await this.invoices.findOne({ property: p._id, kind: 'boost', boostPlan: plan._id, status: { $in: ['unpaid', 'rejected', 'submitted'] } }).exec();
    if (open) return this.forOwner(open);
    const owner: any = await this.users.findById(p.owner).select('name').lean().exec();
    const inv = await this.invoices.create({
      number: await this.nextNumber(),
      kind: 'boost',
      owner: p.owner,
      property: p._id,
      ownerName: owner?.name ?? '',
      propertyTitle: p.title,
      lines: [{ label: `${plan.name} · ${p.title}`, amount: plan.price }],
      amount: plan.price,
      dueDate: new Date(Date.now() + 3 * DAY),
      boostPlan: plan._id,
      boostPlacement: plan.placement,
      boostDays: plan.days,
    });
    if (plan.price <= 0) return this.forOwner(await this.markPaid(inv));
    return this.forOwner(inv);
  }

  async invoiceFor(actor: Actor, id: string) {
    const inv = await this.load(id);
    this.assertOwner(actor, inv);
    const [methods, terms] = await Promise.all([this.paymentMethods(), this.terms()]);
    return { invoice: actor.role === 'ADMIN' ? inv.toObject() : this.forOwner(inv), methods, terms };
  }

  async submitProof(actor: Actor, id: string, dto: { proofUrl?: string; method?: string; note?: string }) {
    const inv = await this.load(id);
    this.assertOwner(actor, inv);
    if (inv.status === 'paid') throw new BadRequestException('This invoice is already paid.');
    if (inv.status === 'void') throw new BadRequestException('This invoice was cancelled.');
    const proof = String(dto.proofUrl ?? '').trim();
    if (!proof) throw new BadRequestException('Please upload the payment screenshot.');
    inv.proofUrl = proof.slice(0, 500);
    inv.paymentMethod = String(dto.method ?? '').slice(0, 80);
    inv.paymentNote = String(dto.note ?? '').trim().slice(0, 300);
    inv.status = 'submitted';
    inv.submittedAt = new Date();
    inv.rejectionReason = '';
    await inv.save();
    this.discord.send({
      title: '🧾 Owner payment to verify',
      description: `${inv.number} · ${inv.ownerName || 'Owner'} · ${inv.kind === 'boost' ? `Boost · ${inv.propertyTitle}` : `Commission ${monthName(inv.period)}`} · ${rs(inv.amount)}`,
      url: '/dashboard/billing',
      color: DISCORD_COLORS.money,
      category: 'Payments',
      image: proof,
    } as any);
    return this.forOwner(inv);
  }

  /* ───────────────────────── admin ───────────────────────── */

  async summary() {
    await this.refreshHolds().catch(() => undefined);
    const now = new Date();
    const soon = new Date(Date.now() + 3 * DAY);
    const monthStart = new Date(todayPk().slice(0, 7) + '-01T00:00:00+05:00');
    const sum = async (match: any) => (await this.invoices.aggregate([{ $match: match }, { $group: { _id: null, n: { $sum: 1 }, amount: { $sum: '$amount' } } }]))[0] ?? { n: 0, amount: 0 };
    const [verify, overdue, dueSoon, outstanding, collected, disputes, holds] = await Promise.all([
      sum({ status: 'submitted' }),
      sum({ status: { $in: ['unpaid', 'rejected'] }, dueDate: { $lt: now } }),
      sum({ status: { $in: ['unpaid', 'rejected'] }, dueDate: { $gte: now, $lte: soon } }),
      sum({ status: { $in: ['unpaid', 'rejected', 'submitted'] } }),
      sum({ status: 'paid', paidAt: { $gte: monthStart } }),
      this.bookings.countDocuments({ dispute: 'open' }),
      this.users.countDocuments({ billingHold: true }),
    ]);
    return { verify, overdue, dueSoon, outstanding, collected, disputes, holds };
  }

  async list(q: { status?: string; kind?: string; q?: string; page?: number }) {
    const filter: any = {};
    const now = new Date();
    if (q.status === 'overdue') Object.assign(filter, { status: { $in: ['unpaid', 'rejected'] }, dueDate: { $lt: now } });
    else if (q.status === 'open') filter.status = { $in: ['unpaid', 'rejected'] };
    else if (q.status && q.status !== 'all') filter.status = q.status;
    if (q.kind === 'boost' || q.kind === 'commission') filter.kind = q.kind;
    if (q.q) {
      const rx = new RegExp(String(q.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 60), 'i');
      filter.$or = [{ number: rx }, { ownerName: rx }, { propertyTitle: rx }];
    }
    const page = Math.max(1, Number(q.page) || 1);
    const [items, total] = await Promise.all([
      this.invoices
        .find(filter)
        .sort(q.status === 'submitted' ? { submittedAt: 1 } : q.status === 'overdue' || q.status === 'open' ? { dueDate: 1 } : { createdAt: -1 })
        .skip((page - 1) * 30)
        .limit(30)
        .populate('owner', 'name email phone whatsappNumber billingHold')
        .lean()
        .exec(),
      this.invoices.countDocuments(filter),
    ]);
    return { items: (items as any[]).map((i) => ({ ...i, overdue: ['unpaid', 'rejected'].includes(i.status) && new Date(i.dueDate) < now })), total, page, pages: Math.ceil(total / 30) };
  }

  /** "Who do I chase today?" — overdue / nearly due invoices, plans ending, and stays disputed by guests. */
  async followUps() {
    const now = Date.now();
    const out: any[] = [];
    const contact = (u: any) => ({ ownerName: u?.name || '', phone: u?.phone || '', whatsapp: u?.whatsappNumber || u?.phone || '', email: u?.email || '' });
    const unpaid = await this.invoices
      .find({ status: { $in: ['unpaid', 'rejected'] }, dueDate: { $lte: new Date(now + 3 * DAY) } })
      .sort({ dueDate: 1 })
      .limit(200)
      .populate('owner', 'name email phone whatsappNumber')
      .lean()
      .exec();
    for (const i of unpaid as any[]) {
      const late = Math.floor((now - new Date(i.dueDate).getTime()) / DAY);
      out.push({
        kind: late >= 0 ? 'overdue' : 'due_soon',
        id: String(i._id),
        title: `${i.kind === 'boost' ? `Boost · ${i.propertyTitle}` : `Commission · ${monthName(i.period)}`} · ${i.number}`,
        ...contact(i.owner),
        amount: i.amount,
        date: i.dueDate,
        days: late,
        reminders: i.reminders || 0,
        adminNote: i.adminNote || '',
        message: `Assalam-o-Alaikum${i.owner?.name ? ` ${String(i.owner.name).split(' ')[0]}` : ''}, GuestHouse.com.pk invoice ${i.number} (${rs(i.amount)}) ${late > 0 ? `was due ${late} day${late === 1 ? '' : 's'} ago` : late === 0 ? 'is due today' : `is due on ${shortDate(new Date(i.dueDate))}`}. Please pay from Dashboard → Billing and upload the screenshot. Shukriya!`,
      });
    }
    const subs = await this.subscriptions
      .find({ status: { $in: ['active', 'expired'] }, amount: { $gt: 0 }, endDate: { $gte: new Date(now - 30 * DAY), $lte: new Date(now + 7 * DAY) } })
      .sort({ endDate: 1 })
      .limit(200)
      .populate('userId', 'name email phone whatsappNumber')
      .lean()
      .exec();
    const renewed = new Set((await this.subscriptions.find({ status: 'active', endDate: { $gt: new Date(now + 7 * DAY) } }, { userId: 1 }).lean().exec()).map((s: any) => String(s.userId)));
    for (const s of subs as any[]) {
      if (renewed.has(String(s.userId?._id ?? s.userId))) continue;
      const left = Math.ceil((new Date(s.endDate).getTime() - now) / DAY);
      out.push({
        kind: left < 0 ? 'plan_ended' : 'plan_ending',
        id: String(s._id),
        title: `${s.planName || 'Plan'} plan ${left < 0 ? 'ended' : `ends in ${left} day${left === 1 ? '' : 's'}`}`,
        ...contact(s.userId),
        amount: s.amount,
        date: s.endDate,
        days: -left,
        message: `Assalam-o-Alaikum${s.userId?.name ? ` ${String(s.userId.name).split(' ')[0]}` : ''}, your GuestHouse.com.pk ${s.planName || ''} plan ${left < 0 ? 'has ended' : `ends on ${shortDate(new Date(s.endDate))}`}. Renew from Dashboard → My plan to keep a low commission. Shukriya!`,
      });
    }
    const disputes = await this.bookings
      .find({ dispute: 'open' }, { ref: 1, propertyTitle: 1, guestName: 1, guestPhone: 1, checkIn: 1, checkOut: 1, total: 1, status: 1, disputeNote: 1, commissionPercent: 1, cancelReason: 1 })
      .sort({ updatedAt: 1 })
      .limit(100)
      .lean()
      .exec();
    for (const b of disputes as any[]) {
      out.push({
        kind: 'dispute',
        id: String(b._id),
        title: `${b.ref} · ${b.propertyTitle}: owner marked ${String(b.status).replace('_', '-')}, guest says they stayed`,
        ownerName: b.guestName,
        phone: b.guestPhone,
        whatsapp: b.guestPhone,
        email: '',
        amount: Math.round((b.total * (b.commissionPercent || 0)) / 100),
        date: b.checkIn,
        days: 0,
        note: b.disputeNote,
        ownerReason: b.cancelReason || '',
        dates: `${fmtDay(b.checkIn)} – ${fmtDay(b.checkOut)}`,
        message: `Assalam-o-Alaikum ${String(b.guestName).split(' ')[0]}, this is GuestHouse.com.pk about your booking ${b.ref} at ${b.propertyTitle}. Could you confirm you stayed on ${fmtDay(b.checkIn)}? Shukriya!`,
      });
    }
    const order: Record<string, number> = { dispute: 0, overdue: 1, plan_ended: 2, due_soon: 3, plan_ending: 4 };
    return out.sort((a, b) => (order[a.kind] ?? 9) - (order[b.kind] ?? 9) || b.days - a.days);
  }

  async approve(id: string, adminId: string) {
    const inv = await this.load(id);
    if (inv.status === 'paid') return inv;
    if (inv.status === 'void') throw new BadRequestException('This invoice was cancelled.');
    return this.markPaid(inv, adminId);
  }

  private async markPaid(inv: BillingInvoiceDocument, adminId?: string) {
    inv.status = 'paid';
    inv.paidAt = new Date();
    inv.rejectionReason = '';
    if (adminId && Types.ObjectId.isValid(adminId)) inv.reviewedBy = new Types.ObjectId(adminId);
    if (inv.kind === 'boost' && inv.property && BOOST_PLACEMENTS.includes(inv.boostPlacement as any)) {
      const p: any = await this.properties.findById(inv.property).select('slug boostTopUntil boostHomeUntil featuredBy isFeatured').lean().exec();
      if (p) {
        // A boost bought while one is running adds its days on the end.
        const field = inv.boostPlacement === 'top' ? 'boostTopUntil' : 'boostHomeUntil';
        const start = new Date(Math.max(Date.now(), p[field] ? new Date(p[field]).getTime() : 0));
        const end = new Date(start.getTime() + inv.boostDays * DAY);
        inv.boostStart = start;
        inv.boostEnd = end;
        const set: any = { [field]: end };
        // "Top of city" is the Featured sort; an admin's or a plan's feature is left as it is.
        if (field === 'boostTopUntil' && (!p.isFeatured || p.featuredBy === 'boost')) Object.assign(set, { isFeatured: true, featuredBy: 'boost', featuredAt: new Date() });
        await this.properties.updateOne({ _id: inv.property }, { $set: set }).exec();
        void this.revalidate.revalidate({ tags: ['properties', `property:${inv.property}`], paths: ['/', `/guest-house/${p.slug}`] });
      }
    }
    await inv.save();
    await this.refreshHolds(inv.owner);
    if (adminId) {
      this.push.later(inv.owner, {
        type: 'billing_paid',
        vars: { number: inv.number, what: inv.boostEnd ? `Your boost runs until ${shortDate(inv.boostEnd)}.` : `Invoice ${inv.number} is paid.` },
        url: '/dashboard/billing',
      });
    }
    return inv;
  }

  async reject(id: string, reason: string, adminId: string) {
    const inv = await this.load(id);
    if (inv.status === 'paid' || inv.status === 'void') throw new BadRequestException(`This invoice is ${inv.status}.`);
    inv.status = 'rejected';
    inv.rejectionReason = String(reason || '').trim().slice(0, 300) || 'We could not find this payment. Please check the amount and upload the screenshot again.';
    if (Types.ObjectId.isValid(adminId)) inv.reviewedBy = new Types.ObjectId(adminId);
    await inv.save();
    this.push.later(inv.owner, { type: 'billing_rejected', vars: { number: inv.number, reason: inv.rejectionReason }, url: '/dashboard/billing' });
    return inv;
  }

  async void(id: string, note: string) {
    const inv = await this.load(id);
    if (inv.status === 'paid') throw new BadRequestException('A paid invoice cannot be cancelled.');
    inv.status = 'void';
    if (note) inv.adminNote = [inv.adminNote, `Cancelled: ${String(note).slice(0, 200)}`].filter(Boolean).join('\n');
    await inv.save();
    if (inv.kind === 'commission') await this.bookings.updateMany({ invoice: inv._id }, { $unset: { invoice: 1 } });
    await this.refreshHolds(inv.owner);
    return inv;
  }

  async followUp(id: string, dto: { reminded?: boolean; adminNote?: string }) {
    const inv = await this.load(id);
    if (dto.reminded) {
      inv.lastReminderAt = new Date();
      inv.reminders = (inv.reminders || 0) + 1;
    }
    if (typeof dto.adminNote === 'string') inv.adminNote = dto.adminNote.slice(0, 1000);
    await inv.save();
    return inv;
  }

  /**
   * Commission for a month: every completed online stay with a rate that
   * checked out by the end of the month and is not billed yet — one invoice
   * per owner, never changed once issued (a late completion goes on the next).
   */
  async generate(period: string, by: 'system' | 'admin' = 'admin') {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new BadRequestException('Which month?');
    if (period >= todayPk().slice(0, 7)) throw new BadRequestException('A month can be billed once it is over.');
    const end = `${nextMonth(period)}-01`;
    const rows = await this.bookings.find({ source: 'web', status: 'completed', commissionPercent: { $gt: 0 }, invoice: { $exists: false }, checkOut: { $lte: end } }).lean().exec();
    if (!rows.length) return { created: 0, amount: 0 };
    const byOwner = new Map<string, any[]>();
    for (const b of rows as any[]) {
      const k = String(b.owner);
      if (!byOwner.has(k)) byOwner.set(k, []);
      byOwner.get(k)!.push(b);
    }
    const { dueDays } = await this.terms();
    let created = 0;
    let amount = 0;
    for (const [ownerId, list] of byOwner) {
      if (!Types.ObjectId.isValid(ownerId)) continue;
      if (await this.invoices.exists({ owner: ownerId, kind: 'commission', period })) continue;
      const owner: any = await this.users.findById(ownerId).select('name role').lean().exec();
      if (!owner || owner.role === 'ADMIN') continue;
      const lines: InvoiceLine[] = list
        .sort((a, b) => a.checkOut.localeCompare(b.checkOut))
        .map((b) => ({ label: `${b.guestName} · ${b.propertyTitle}`, ref: b.ref, dates: `${fmtDay(b.checkIn)} – ${fmtDay(b.checkOut)}`, base: b.total, percent: b.commissionPercent, amount: Math.round((b.total * b.commissionPercent) / 100) }));
      const total = lines.reduce((a, l) => a + l.amount, 0);
      if (total <= 0) continue;
      let inv: BillingInvoiceDocument;
      try {
        inv = await this.invoices.create({ number: await this.nextNumber(), kind: 'commission', owner: owner._id, ownerName: owner.name ?? '', period, lines, amount: total, dueDate: new Date(Date.now() + dueDays * DAY) });
      } catch (e: any) {
        if (e?.code === 11000) continue;
        throw e;
      }
      for (const b of list) await this.bookings.updateOne({ _id: b._id }, { $set: { invoice: inv._id, commissionAmount: Math.round((b.total * b.commissionPercent) / 100) } });
      created++;
      amount += total;
      this.push.later(owner._id, { type: 'billing_invoice', vars: { number: inv.number, amount: total.toLocaleString('en-PK'), due: shortDate(inv.dueDate) }, url: '/dashboard/billing' });
    }
    if (created) {
      this.discord.send({ title: `🧾 ${created} commission invoice${created === 1 ? '' : 's'} issued`, description: `${monthName(period)} · ${rs(amount)} in total${by === 'system' ? ' (automatic)' : ''}`, url: '/dashboard/billing', color: DISCORD_COLORS.money, category: 'Payments' } as any);
    }
    return { created, amount };
  }

  /** Pause online booking for owners with commission this long overdue; lift it when paid. */
  async refreshHolds(onlyOwner?: unknown) {
    const { holdDays } = await this.terms();
    const scope = onlyOwner ? { owner: onlyOwner } : {};
    const late = holdDays > 0
      ? (await this.invoices.distinct('owner', { ...scope, kind: 'commission', status: { $in: ['unpaid', 'rejected'] }, dueDate: { $lt: new Date(Date.now() - holdDays * DAY) } })).map(String)
      : [];
    const users = this.users.collection;
    const held = await users.find({ ...(onlyOwner ? { _id: new Types.ObjectId(String(onlyOwner)) } : {}), billingHold: true }, { projection: { _id: 1 } }).toArray();
    for (const u of held) if (!late.includes(String(u._id))) await users.updateOne({ _id: u._id }, { $set: { billingHold: false } });
    if (late.length) {
      const res = await users.updateMany({ _id: { $in: late.map((id) => new Types.ObjectId(id)) }, billingHold: { $ne: true } }, { $set: { billingHold: true } });
      if (res.modifiedCount) this.discord.send({ title: '⏸️ Online booking paused for unpaid commission', description: `${res.modifiedCount} owner(s)`, url: '/dashboard/billing', color: DISCORD_COLORS.report, category: 'Payments' } as any);
    }
  }

  /* ── boost prices (admin) ── */

  listBoostPlans() {
    return this.boostPlans.find().sort({ order: 1, price: 1 }).lean().exec();
  }

  async saveBoostPlan(id: string | null, dto: any) {
    const d: any = {
      name: String(dto.name ?? '').trim().slice(0, 80),
      placement: BOOST_PLACEMENTS.includes(dto.placement) ? dto.placement : 'top',
      days: Math.max(1, Math.min(365, Math.round(Number(dto.days) || 7))),
      price: Math.max(0, Math.round(Number(dto.price) || 0)),
      highlight: !!dto.highlight,
      isActive: dto.isActive !== false,
      order: Math.round(Number(dto.order) || 0),
    };
    if (!d.name) throw new BadRequestException('Please name the boost.');
    if (!id) return this.boostPlans.create(d);
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException();
    const doc = await this.boostPlans.findByIdAndUpdate(id, d, { new: true }).exec();
    if (!doc) throw new NotFoundException();
    return doc;
  }

  async deleteBoostPlan(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException();
    if (await this.invoices.exists({ boostPlan: id })) return this.boostPlans.findByIdAndUpdate(id, { isActive: false }, { new: true }).exec();
    await this.boostPlans.deleteOne({ _id: id });
    return { ok: true };
  }

  /** The admin decides a guest's "I did stay": upheld → completed, and billable. */
  async decideDispute(bookingId: string, decision: string) {
    if (!Types.ObjectId.isValid(bookingId)) throw new NotFoundException();
    const b = await this.bookings.findById(bookingId).exec();
    if (!b || b.dispute !== 'open') throw new NotFoundException('No open dispute on this booking.');
    if (decision === 'upheld') {
      b.dispute = 'upheld';
      b.status = 'completed';
      if (b.source === 'web' && b.commissionPercent > 0) b.commissionAmount = Math.round((b.total * b.commissionPercent) / 100);
      b.history.push({ status: 'completed', at: new Date(), by: 'admin', note: 'Guest confirmed the stay' });
    } else {
      b.dispute = 'rejected';
      b.history.push({ status: b.status, at: new Date(), by: 'admin', note: 'Stay claim not upheld' });
    }
    await b.save();
    return { ok: true, status: b.status };
  }

  private async load(id: string): Promise<BillingInvoiceDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Invoice not found.');
    const inv = await this.invoices.findById(id).exec();
    if (!inv) throw new NotFoundException('Invoice not found.');
    return inv;
  }

  private assertOwner(actor: Actor, inv: BillingInvoiceDocument) {
    if (actor.role === 'ADMIN') return;
    if (String(inv.owner) === String(actor.userId)) return;
    throw new ForbiddenException('This invoice belongs to another account.');
  }
}
