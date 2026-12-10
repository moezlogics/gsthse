import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Property } from '@rent-ghar/db/schemas/property.schema';
import { Booking, BookingDocument } from '@rent-ghar/db/schemas/booking.schema';
import { SubscriptionService } from '../subscription/subscription.service';
import { RevalidateService } from '../revalidate/revalidate.service';
import { Actor, BookingService } from './booking.service';
import { IcalService } from './ical.service';
import { todayPk } from './stay.util';

const FIELDS = 'title slug status price weekendPrice cleaningFee minNights maxGuests checkInTime checkOutTime instantBook bookingEnabled advanceMode advancePercent payoutAccounts responseHours icalFeeds mainPhotoUrl owner';
const KINDS = ['bank', 'jazzcash', 'easypaisa', 'raast'];
const num = (v: unknown, min: number, max: number, dflt: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
};
const time = (v: unknown) => String(v ?? '').trim().slice(0, 12);

/**
 * Everything about how one guest house takes bookings, on one screen:
 * price, weekend price, cleaning fee, minimum stay, guests, check-in times,
 * instant booking, advance and the accounts guests pay it into.
 */
@Injectable()
export class BookingSettingsService {
  constructor(
    @InjectModel(Property.name) private readonly properties: Model<any>,
    @InjectModel(Booking.name) private readonly bookings: Model<BookingDocument>,
    private readonly bookingService: BookingService,
    private readonly subscriptions: SubscriptionService,
    private readonly ical: IcalService,
    private readonly revalidate: RevalidateService,
  ) {}

  /** The plan's booking terms for the person, so the screen can explain them. */
  private async plan(actor: Actor) {
    if (actor.role === 'ADMIN') return { name: 'Admin', commissionPercent: 0, instantBook: true };
    const p = await this.subscriptions.getEffectivePlan(actor.userId).catch(() => null);
    return { name: p?.name ?? 'Free', commissionPercent: p?.perks.commissionPercent ?? 10, instantBook: !!p?.perks.instantBook };
  }

  /** The person's guest houses with what needs attention on each. */
  async listings(actor: Actor) {
    const filter = actor.role === 'ADMIN' ? { status: { $in: ['approved', 'pending'] } } : { owner: { $in: [new Types.ObjectId(actor.userId), actor.userId] } };
    const rows = await this.properties.find(filter).select('title slug status price instantBook mainPhotoUrl icalFeeds bookingsCount').sort({ createdAt: -1 }).limit(actor.role === 'ADMIN' ? 500 : 100).lean().exec();
    const ids = rows.map((r: any) => r._id);
    const today = todayPk();
    const [pending, upcoming] = await Promise.all([
      this.bookings.aggregate([{ $match: { property: { $in: ids }, status: 'pending' } }, { $group: { _id: '$property', n: { $sum: 1 } } }]).exec(),
      this.bookings.aggregate([{ $match: { property: { $in: ids }, status: { $in: ['confirmed', 'checked_in'] }, checkOut: { $gte: today } } }, { $group: { _id: '$property', n: { $sum: 1 } } }]).exec(),
    ]);
    const p = new Map(pending.map((x: any) => [String(x._id), x.n]));
    const u = new Map(upcoming.map((x: any) => [String(x._id), x.n]));
    return {
      plan: await this.plan(actor),
      items: rows.map((r: any) => ({
        _id: String(r._id),
        title: r.title,
        slug: r.slug,
        status: r.status,
        price: r.price,
        instantBook: !!r.instantBook,
        mainPhotoUrl: r.mainPhotoUrl || '',
        calendars: (r.icalFeeds ?? []).length,
        pending: p.get(String(r._id)) ?? 0,
        upcoming: u.get(String(r._id)) ?? 0,
      })),
    };
  }

  async get(actor: Actor, id: string) {
    await this.bookingService.assertManages(actor, id);
    const p: any = await this.properties.findById(id).select(FIELDS).lean().exec();
    return { ...p, plan: await this.plan(actor), calendars: await this.ical.feeds(id) };
  }

  async save(actor: Actor, id: string, dto: any) {
    await this.bookingService.assertManages(actor, id);
    const plan = await this.plan(actor);
    const set: Record<string, unknown> = {};
    if (dto.price !== undefined) {
      const price = num(dto.price, 0, 10_000_000, 0);
      if (price < 500) throw new BadRequestException('Please set a nightly price of at least Rs 500.');
      set.price = price;
    }
    if (dto.weekendPrice !== undefined) set.weekendPrice = num(dto.weekendPrice, 0, 10_000_000, 0);
    if (dto.cleaningFee !== undefined) set.cleaningFee = num(dto.cleaningFee, 0, 1_000_000, 0);
    if (dto.minNights !== undefined) set.minNights = num(dto.minNights, 1, 30, 1);
    if (dto.maxGuests !== undefined) set.maxGuests = num(dto.maxGuests, 0, 100, 0);
    if (dto.checkInTime !== undefined) set.checkInTime = time(dto.checkInTime);
    if (dto.checkOutTime !== undefined) set.checkOutTime = time(dto.checkOutTime);
    if (dto.responseHours !== undefined) set.responseHours = num(dto.responseHours, 2, 48, 12);
    if (dto.instantBook !== undefined) {
      if (dto.instantBook && !plan.instantBook) throw new BadRequestException('Instant booking comes with a paid plan. Upgrade from Dashboard → My plan.');
      set.instantBook = !!dto.instantBook;
    }
    if (dto.advanceMode !== undefined) {
      const mode = ['none', 'optional', 'required'].includes(dto.advanceMode) ? dto.advanceMode : 'none';
      set.advanceMode = mode;
    }
    if (dto.advancePercent !== undefined) set.advancePercent = num(dto.advancePercent, 10, 100, 25);
    if (dto.payoutAccounts !== undefined) {
      const list = (Array.isArray(dto.payoutAccounts) ? dto.payoutAccounts : [])
        .map((a: any) => ({
          kind: KINDS.includes(a?.kind) ? a.kind : 'bank',
          title: String(a?.title ?? '').trim().slice(0, 80),
          number: String(a?.number ?? '').trim().slice(0, 40),
          bank: String(a?.bank ?? '').trim().slice(0, 60),
        }))
        .filter((a: any) => a.title && a.number)
        .slice(0, 4);
      set.payoutAccounts = list;
    }
    if (actor.role === 'ADMIN' && dto.bookingEnabled !== undefined) set.bookingEnabled = !!dto.bookingEnabled;
    const mode = (set.advanceMode as string) ?? (await this.properties.findById(id).select('advanceMode payoutAccounts').lean().exec() as any)?.advanceMode;
    const accounts = (set.payoutAccounts as any[]) ?? ((await this.properties.findById(id).select('payoutAccounts').lean().exec()) as any)?.payoutAccounts ?? [];
    if (mode && mode !== 'none' && !accounts.length) throw new BadRequestException('Add at least one bank, JazzCash or Easypaisa account for guests to send the advance to.');
    await this.properties.updateOne({ _id: new Types.ObjectId(id) }, { $set: set }).exec();
    const p: any = await this.properties.findById(id).select('slug').lean().exec();
    void this.revalidate.revalidate({ tags: ['properties', `property:${id}`], paths: p?.slug ? [`/guest-house/${p.slug}`] : [] });
    return this.get(actor, id);
  }
}
