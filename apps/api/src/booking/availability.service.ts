import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  BookedNight, BookedNightDocument, ExternalBlock, ExternalBlockDocument, StayDay, StayDayDocument,
} from '@rent-ghar/db/schemas/booking.schema';
import { addDays, isWeekendNight, nightsOf } from './stay.util';

/** Why a night cannot be booked. */
export type NightState = 'free' | 'booked' | 'closed' | 'external';

export interface StayQuote {
  nights: string[];
  /** Price of each night. */
  nightly: number[];
  nightsTotal: number;
  cleaningFee: number;
  total: number;
  /** Every night free. */
  available: boolean;
  /** The first night that is not, and why. */
  blockedOn?: { date: string; state: NightState };
  minNights: number;
  minNightsOk: boolean;
}

const oid = (v: unknown) => new Types.ObjectId(String(v));

/**
 * A guest house is one unit, so a night is either free or not:
 *   booked    — held by a booking (BookedNight row)
 *   closed    — the owner closed it in the calendar
 *   external  — taken on another site (iCal import)
 * Prices: the calendar's price for that night, else the weekend price on
 * Friday and Saturday nights, else the listing's nightly price.
 */
@Injectable()
export class AvailabilityService {
  constructor(
    @InjectModel(BookedNight.name) private readonly locks: Model<BookedNightDocument>,
    @InjectModel(StayDay.name) private readonly days: Model<StayDayDocument>,
    @InjectModel(ExternalBlock.name) private readonly external: Model<ExternalBlockDocument>,
  ) {}

  /** date → state and price for [from, to), for one listing. */
  async nights(property: { _id: unknown; price?: number; weekendPrice?: number }, from: string, to: string, opts: { exceptBooking?: unknown } = {}) {
    const pid = oid(property._id);
    const [locks, days, blocks] = await Promise.all([
      this.locks
        .find({ property: pid, date: { $gte: from, $lt: to }, ...(opts.exceptBooking ? { booking: { $ne: oid(opts.exceptBooking) } } : {}) }, { date: 1, booking: 1 })
        .lean()
        .exec(),
      this.days.find({ property: pid, date: { $gte: from, $lt: to } }, { date: 1, closed: 1, price: 1 }).lean().exec(),
      this.external.find({ property: pid, start: { $lt: to }, end: { $gt: from } }, { start: 1, end: 1 }).lean().exec(),
    ]);
    const booked = new Map(locks.map((l: any) => [l.date, String(l.booking)]));
    const byDate = new Map(days.map((d: any) => [d.date, d]));
    const ext = new Set<string>();
    for (const b of blocks as any[]) for (let d = b.start < from ? from : b.start; d < b.end && d < to; d = addDays(d, 1)) ext.add(d);

    const base = Math.max(0, Number(property.price) || 0);
    const weekend = Math.max(0, Number(property.weekendPrice) || 0);
    const out = new Map<string, { state: NightState; price: number; booking?: string }>();
    for (const d of nightsOf(from, to)) {
      const day: any = byDate.get(d);
      const price = day?.price > 0 ? day.price : weekend > 0 && isWeekendNight(d) ? weekend : base;
      const state: NightState = booked.has(d) ? 'booked' : day?.closed ? 'closed' : ext.has(d) ? 'external' : 'free';
      out.set(d, { state, price: Math.round(price), ...(booked.has(d) ? { booking: booked.get(d) } : {}) });
    }
    return out;
  }

  /** The price of a stay and whether every night is free. */
  async quote(
    property: { _id: unknown; price?: number; weekendPrice?: number; cleaningFee?: number; minNights?: number },
    checkIn: string,
    checkOut: string,
    opts: { exceptBooking?: unknown } = {},
  ): Promise<StayQuote> {
    const map = await this.nights(property, checkIn, checkOut, opts);
    const nights = nightsOf(checkIn, checkOut);
    const nightly = nights.map((d) => map.get(d)?.price ?? 0);
    const nightsTotal = nightly.reduce((a, b) => a + b, 0);
    const cleaningFee = Math.max(0, Math.round(Number(property.cleaningFee) || 0));
    const firstBlocked = nights.find((d) => map.get(d)?.state !== 'free');
    const minNights = Math.max(1, Number(property.minNights) || 1);
    return {
      nights,
      nightly,
      nightsTotal,
      cleaningFee,
      total: nightsTotal + cleaningFee,
      available: !firstBlocked,
      ...(firstBlocked ? { blockedOn: { date: firstBlocked, state: map.get(firstBlocked)!.state } } : {}),
      minNights,
      minNightsOk: nights.length >= minNights,
    };
  }

  /**
   * Holds the nights for a booking. All or nothing: if any night is already
   * held (another guest got there first), nothing is held and false comes back.
   */
  async hold(propertyId: unknown, bookingId: unknown, nights: string[]): Promise<boolean> {
    const property = oid(propertyId);
    const booking = oid(bookingId);
    try {
      await this.locks.insertMany(nights.map((date) => ({ property, date, booking })), { ordered: true });
      return true;
    } catch (e: any) {
      // Undo whatever part went in before the clash.
      await this.locks.deleteMany({ booking });
      if (e?.code === 11000 || e?.writeErrors?.some?.((w: any) => w.code === 11000)) return false;
      throw e;
    }
  }

  /** Gives a booking's nights back. */
  async release(bookingId: unknown) {
    await this.locks.deleteMany({ booking: oid(bookingId) });
  }

  /**
   * Moves a booking to new dates: holds the new nights first, then lets the
   * old ones go. False when a new night is taken (the old ones stay held).
   */
  async move(propertyId: unknown, bookingId: unknown, nights: string[]): Promise<boolean> {
    const property = oid(propertyId);
    const booking = oid(bookingId);
    const current = new Set((await this.locks.find({ booking }, { date: 1 }).lean().exec()).map((l: any) => l.date));
    const add = nights.filter((d) => !current.has(d));
    if (add.length) {
      try {
        await this.locks.insertMany(add.map((date) => ({ property, date, booking })), { ordered: true });
      } catch (e: any) {
        await this.locks.deleteMany({ booking, date: { $in: add } });
        if (e?.code === 11000 || e?.writeErrors?.some?.((w: any) => w.code === 11000)) return false;
        throw e;
      }
    }
    await this.locks.deleteMany({ booking, date: { $nin: nights } });
    return true;
  }
}
