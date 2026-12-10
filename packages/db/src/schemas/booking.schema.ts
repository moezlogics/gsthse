import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

/*
 * One stay at one guest house. A guest house is one unit: a night belongs to
 * one booking at most — enforced by BookedNight (a unique row per listing and
 * night), not by counting.
 */

export type BookingDocument = Booking & Document;

export const BOOKING_STATUSES = [
  'pending', // waiting for the owner
  'confirmed', // owner accepted (or instant booking)
  'checked_in',
  'completed', // stayed and left
  'declined', // owner said no
  'cancelled', // by the guest, the owner or the admin
  'no_show',
  'expired', // owner did not answer in time
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** Statuses that hold the nights (their BookedNight rows exist). */
export const HOLDING_STATUSES: BookingStatus[] = ['pending', 'confirmed', 'checked_in'];

@Schema({ timestamps: true })
export class Booking {
  /** GH-7K2M4Q — what guests and owners quote. */
  @Prop({ required: true, unique: true })
  ref: string;

  /** The guest's secret for the booking page link. */
  @Prop({ required: true, select: false })
  token: string;

  /** The owner's secret: the no-login confirm / decline link. */
  @Prop({ required: true, select: false })
  ownerToken: string;

  @Prop({ type: Types.ObjectId, ref: 'Property', required: true, index: true })
  property: Types.ObjectId;

  @Prop({ default: '' }) propertyTitle: string;
  @Prop({ default: '' }) propertySlug: string;
  @Prop({ default: '' }) cityName: string;
  @Prop({ default: '' }) areaName: string;
  @Prop({ default: '' }) coverImage: string;

  /** The listing's owner at booking time — whose dashboard it is in. */
  @Prop({ type: Types.ObjectId, ref: 'User', index: true })
  owner: Types.ObjectId;

  /** The guest's account. */
  @Prop({ type: Types.ObjectId, ref: 'User', index: true, default: undefined })
  user?: Types.ObjectId;

  @Prop({ required: true, trim: true }) guestName: string;
  @Prop({ required: true, index: true }) guestPhone: string;
  @Prop({ default: '', lowercase: true, trim: true }) guestEmail: string;
  @Prop({ default: 'PK' }) guestCountry: string;
  @Prop({ default: false }) guestForeign: boolean;

  /** YYYY-MM-DD, Pakistan time. */
  @Prop({ required: true, index: true }) checkIn: string;
  @Prop({ required: true }) checkOut: string;
  @Prop({ required: true }) nights: number;
  @Prop({ default: 1 }) guests: number;
  @Prop({ default: 0 }) children: number;

  /** Price of each night, in order. */
  @Prop({ type: [Number], default: [] }) nightly: number[];
  @Prop({ default: 0 }) nightsTotal: number;
  @Prop({ default: 0 }) cleaningFee: number;
  @Prop({ required: true }) total: number;

  @Prop({ enum: BOOKING_STATUSES, default: 'pending', index: true })
  status: BookingStatus;

  /** 'pay_on_arrival' | 'advance' */
  @Prop({ default: 'pay_on_arrival' }) paymentMode: string;
  @Prop({ default: 0 }) advanceAmount: number;
  /** 'none' | 'submitted' | 'verified' | 'rejected' */
  @Prop({ default: 'none' }) advanceStatus: string;
  @Prop({ default: '' }) advanceProofUrl: string;
  @Prop({ default: '' }) advanceMethod: string;
  @Prop({ default: '' }) advanceNote: string;

  @Prop({ default: '' }) arrivalTime: string;
  @Prop({ default: '' }) specialRequests: string;
  @Prop({ default: '' }) purpose: string;

  /** 'web' (a guest), 'owner' (entered by the owner, e.g. a phone booking). */
  @Prop({ default: 'web' }) source: string;

  /** Commission rate fixed at booking time (the owner's plan then); billed on completed web stays. */
  @Prop({ default: 0 }) commissionPercent: number;
  @Prop({ default: 0 }) commissionAmount: number;
  /** The invoice that billed it. */
  @Prop({ type: Types.ObjectId, default: undefined }) invoice?: Types.ObjectId;

  /** A pending request lapses at this time. */
  @Prop({ type: Date, default: undefined, index: true }) expiresAt?: Date;

  @Prop({ default: '' }) ownerNote: string;
  @Prop({ default: '' }) cancelReason: string;

  /** The guest says they stayed after the owner marked no-show / cancelled ("I stayed"). */
  @Prop({ default: '' }) dispute: string;
  @Prop({ default: '' }) disputeNote: string;

  @Prop({ default: false }) reviewed: boolean;

  @Prop({
    type: [{ status: String, at: Date, by: String, note: String }],
    default: [],
  })
  history: { status: string; at: Date; by: string; note?: string }[];
}

export const BookingSchema = SchemaFactory.createForClass(Booking);
BookingSchema.index({ owner: 1, createdAt: -1 });
BookingSchema.index({ property: 1, checkIn: 1 });
BookingSchema.index({ status: 1, expiresAt: 1 });
BookingSchema.index({ user: 1, createdAt: -1 });

/**
 * One night of one guest house, held by one booking. The unique index is the
 * double-booking guard: two requests for the same night cannot both insert.
 * Rows are removed when the booking stops holding (declined, cancelled,
 * expired, no-show).
 */
@Schema({ timestamps: false, collection: 'booked_nights' })
export class BookedNight {
  @Prop({ type: Types.ObjectId, required: true }) property: Types.ObjectId;
  @Prop({ required: true }) date: string;
  @Prop({ type: Types.ObjectId, required: true, index: true }) booking: Types.ObjectId;
}
export type BookedNightDocument = BookedNight & Document;
export const BookedNightSchema = SchemaFactory.createForClass(BookedNight);
BookedNightSchema.index({ property: 1, date: 1 }, { unique: true });

/** The owner's calendar: a night closed, or priced differently from the listing. */
@Schema({ timestamps: true, collection: 'stay_days' })
export class StayDay {
  @Prop({ type: Types.ObjectId, required: true }) property: Types.ObjectId;
  @Prop({ required: true }) date: string;
  @Prop({ default: false }) closed: boolean;
  /** 0 = the listing's own price. */
  @Prop({ default: 0 }) price: number;
}
export type StayDayDocument = StayDay & Document;
export const StayDaySchema = SchemaFactory.createForClass(StayDay);
StayDaySchema.index({ property: 1, date: 1 }, { unique: true });

/**
 * Nights taken on another site (Airbnb, Booking.com…), read from the owner's
 * iCal link. Replaced as a whole on every sync of that feed.
 */
@Schema({ timestamps: true, collection: 'external_blocks' })
export class ExternalBlock {
  @Prop({ type: Types.ObjectId, required: true, index: true }) property: Types.ObjectId;
  /** The feed's id on the property. */
  @Prop({ required: true }) feed: string;
  @Prop({ default: '' }) uid: string;
  /** First night (inclusive) and the morning they leave (exclusive), YYYY-MM-DD. */
  @Prop({ required: true }) start: string;
  @Prop({ required: true }) end: string;
  @Prop({ default: '' }) summary: string;
}
export type ExternalBlockDocument = ExternalBlock & Document;
export const ExternalBlockSchema = SchemaFactory.createForClass(ExternalBlock);
ExternalBlockSchema.index({ property: 1, end: 1 });
