import api from '@/lib/api';

/* Online booking: types, calls and date helpers shared by the guest pages and the dashboard. */

export type BookingStatus = 'pending' | 'confirmed' | 'checked_in' | 'completed' | 'declined' | 'cancelled' | 'no_show' | 'expired';

export interface PublicCalendar {
  from: string;
  to: string;
  price: number;
  minNights: number;
  maxGuests: number;
  cleaningFee: number;
  instantBook: boolean;
  advanceMode: 'none' | 'optional' | 'required';
  advancePercent: number;
  /** [date, price, free (1/0)] */
  days: [string, number, number][];
}

export interface Quote {
  checkIn: string;
  checkOut: string;
  nights: string[];
  nightly: number[];
  nightsTotal: number;
  cleaningFee: number;
  total: number;
  available: boolean;
  blockedOn?: { date: string; state: string };
  minNights: number;
  minNightsOk: boolean;
  instantBook: boolean;
  advanceMode: string;
  advanceAmount: number;
}

export interface Booking {
  _id?: string;
  ref: string;
  property: string;
  propertyTitle: string;
  propertySlug: string;
  cityName: string;
  areaName: string;
  coverImage: string;
  guestName: string;
  guestPhone: string;
  guestEmail?: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  children?: number;
  nightly: number[];
  nightsTotal: number;
  cleaningFee: number;
  total: number;
  status: BookingStatus;
  paymentMode: 'pay_on_arrival' | 'advance';
  advanceAmount: number;
  advanceStatus: 'none' | 'submitted' | 'verified' | 'rejected';
  advanceProofUrl?: string;
  arrivalTime?: string;
  specialRequests?: string;
  purpose?: string;
  source: 'web' | 'owner';
  expiresAt?: string;
  cancelReason?: string;
  dispute?: string;
  ownerNote?: string;
  commissionPercent?: number;
  commissionAmount?: number;
  history: { status: string; at: string; by: string; note?: string }[];
  createdAt: string;
  /** Guest view */
  canCancel?: boolean;
  canDispute?: boolean;
  contact?: { phone: string; whatsapp: string; address: string; lat?: number; lng?: number } | null;
  checkInTime?: string;
  checkOutTime?: string;
  payTo?: { kind: string; title: string; number: string; bank?: string }[];
  link?: string;
  /** Owner / admin view */
  next?: BookingStatus[];
  ownerLink?: string;
}

export const bookingApi = {
  calendar: (propertyId: string) => api.get<PublicCalendar>(`/bookings/calendar/${propertyId}`).then((r) => r.data),
  quote: (propertyId: string, checkIn: string, checkOut: string) => api.get<Quote>(`/bookings/quote/${propertyId}`, { params: { checkIn, checkOut } }).then((r) => r.data),
  create: (dto: Record<string, unknown>) => api.post<{ ref: string; token: string; status: BookingStatus }>('/bookings', dto).then((r) => r.data),
  byRef: (ref: string, t: string) => api.get<Booking>(`/bookings/ref/${encodeURIComponent(ref)}`, { params: { t } }).then((r) => r.data),
  mine: () => api.get<Booking[]>('/bookings/my').then((r) => r.data),
  cancel: (ref: string, t: string, reason?: string) => api.post(`/bookings/ref/${encodeURIComponent(ref)}/cancel`, { t, reason }).then((r) => r.data),
  stayed: (ref: string, t: string, note?: string) => api.post(`/bookings/ref/${encodeURIComponent(ref)}/stayed`, { t, note }).then((r) => r.data),
  uploadProof: (ref: string, t: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post<{ url: string }>(`/bookings/ref/${encodeURIComponent(ref)}/upload`, fd, { params: { t }, headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
  },
  advance: (ref: string, t: string, dto: { proofUrl: string; method?: string; note?: string }) => api.post(`/bookings/ref/${encodeURIComponent(ref)}/advance`, { t, ...dto }).then((r) => r.data),
  ownerLink: (ref: string, t: string) => api.get<Booking>(`/bookings/owner-link/${encodeURIComponent(ref)}`, { params: { t } }).then((r) => r.data),
  ownerLinkAction: (ref: string, t: string, status: BookingStatus, note?: string) => api.post<Booking>(`/bookings/owner-link/${encodeURIComponent(ref)}`, { t, status, note }).then((r) => r.data),

  /* owner / admin */
  list: (params: Record<string, unknown>) => api.get<{ items: Booking[]; total: number; page: number; pages: number }>('/bookings/manage', { params }).then((r) => r.data),
  stats: (propertyId?: string) => api.get<{ requests: number; arrivals: number; staying: number; upcoming: number; disputes: number; month: { n: number; nights: number; revenue: number } }>('/bookings/manage/stats', { params: { propertyId } }).then((r) => r.data),
  listings: () => api.get<{ plan: { name: string; commissionPercent: number; instantBook: boolean }; items: ManagedListing[] }>('/bookings/manage/listings').then((r) => r.data),
  setStatus: (id: string, status: BookingStatus, note?: string) => api.patch(`/bookings/${id}/status`, { status, note }).then((r) => r.data),
  setAdvance: (id: string, advanceStatus: 'verified' | 'rejected', note?: string) => api.patch(`/bookings/${id}/advance`, { advanceStatus, note }).then((r) => r.data),
  setNote: (id: string, note: string) => api.patch(`/bookings/${id}/note`, { note }).then((r) => r.data),
  setDates: (id: string, dto: { checkIn: string; checkOut: string; total?: number }) => api.patch(`/bookings/${id}/dates`, dto).then((r) => r.data),
  manual: (dto: Record<string, unknown>) => api.post<{ ref: string; id: string }>('/bookings/manage', dto).then((r) => r.data),
  ownerCalendar: (propertyId: string, from?: string, months = 3) => api.get<OwnerCalendar>(`/bookings/manage/calendar/${propertyId}`, { params: { from, months } }).then((r) => r.data),
  setDays: (propertyId: string, dto: { dates: string[]; closed?: boolean; price?: number }) => api.patch(`/bookings/manage/calendar/${propertyId}`, dto).then((r) => r.data),
  settings: (propertyId: string) => api.get<BookingSettings>(`/bookings/manage/settings/${propertyId}`).then((r) => r.data),
  saveSettings: (propertyId: string, dto: Partial<BookingSettings>) => api.patch<BookingSettings>(`/bookings/manage/settings/${propertyId}`, dto).then((r) => r.data),
  addFeed: (propertyId: string, url: string, label?: string) => api.post<CalendarSync>(`/bookings/manage/ical/${propertyId}`, { url, label }).then((r) => r.data),
  removeFeed: (propertyId: string, feedId: string) => api.delete<CalendarSync>(`/bookings/manage/ical/${propertyId}/${feedId}`).then((r) => r.data),
  syncFeeds: (propertyId: string) => api.post<CalendarSync>(`/bookings/manage/ical/${propertyId}/sync`).then((r) => r.data),
  resetExport: (propertyId: string) => api.post<CalendarSync>(`/bookings/manage/ical/${propertyId}/reset`).then((r) => r.data),
};

export interface ManagedListing {
  _id: string;
  title: string;
  slug: string;
  status: string;
  price: number;
  instantBook: boolean;
  mainPhotoUrl: string;
  calendars: number;
  pending: number;
  upcoming: number;
}

export interface OwnerCalendar {
  property: { _id: string; title: string; price: number; weekendPrice: number; minNights: number };
  from: string;
  to: string;
  days: { date: string; state: 'free' | 'booked' | 'closed' | 'external'; price: number; booking?: string }[];
  bookings: { _id: string; ref: string; guestName: string; guestPhone: string; checkIn: string; checkOut: string; status: BookingStatus; source: string; total: number }[];
}

export interface CalendarSync {
  exportUrl: string;
  feeds: { _id: string; label: string; url: string; lastSyncAt: string | null; lastError: string; events: number }[];
}

export interface BookingSettings {
  _id: string;
  title: string;
  slug: string;
  status: string;
  price: number;
  weekendPrice: number;
  cleaningFee: number;
  minNights: number;
  maxGuests: number;
  checkInTime: string;
  checkOutTime: string;
  instantBook: boolean;
  bookingEnabled: boolean;
  advanceMode: 'none' | 'optional' | 'required';
  advancePercent: number;
  payoutAccounts: { kind: string; title: string; number: string; bank?: string }[];
  responseHours: number;
  plan: { name: string; commissionPercent: number; instantBook: boolean };
  calendars: CalendarSync;
}

/* ── dates (YYYY-MM-DD, Pakistan time) ── */

export const todayPk = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
export const addDays = (d: string, n: number) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86_400_000).toISOString().slice(0, 10);
export const diffDays = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86_400_000);
export const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
export const fmtDay = (d: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' });
export const fmtLong = (d: string) => fmtDay(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const rs = (n: number) => `Rs ${Math.round(n || 0).toLocaleString('en-PK')}`;
/** 5000 → "5k", 12500 → "12.5k" — prices under calendar days. */
export const kPrice = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n % 1000 ? 1 : 0).replace(/\.0$/, '')}k` : String(n));

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: 'Waiting for the owner',
  confirmed: 'Confirmed',
  checked_in: 'Checked in',
  completed: 'Completed',
  declined: 'Declined',
  cancelled: 'Cancelled',
  no_show: 'No-show',
  expired: 'Expired',
};

/** Tailwind classes for a status pill. */
export const STATUS_TONE: Record<BookingStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 ring-amber-200',
  confirmed: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  checked_in: 'bg-sky-50 text-sky-800 ring-sky-200',
  completed: 'bg-slate-100 text-slate-700 ring-slate-200',
  declined: 'bg-rose-50 text-rose-700 ring-rose-200',
  cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
  no_show: 'bg-rose-50 text-rose-700 ring-rose-200',
  expired: 'bg-slate-100 text-slate-600 ring-slate-200',
};

/** The owner's buttons, in the words an owner uses. */
export const ACTION_LABEL: Partial<Record<BookingStatus, string>> = {
  confirmed: 'Confirm',
  declined: 'Decline',
  checked_in: 'Guest arrived',
  completed: 'Stay completed',
  no_show: 'Did not come',
  cancelled: 'Cancel booking',
};

/** "Request expires in 3 h" */
export function timeLeft(iso?: string): string {
  if (!iso) return '';
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return 'expired';
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

export const apiError = (e: any, fallback = 'Something went wrong. Please try again.') => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(' ') : m || fallback;
};

/** wa.me link with a message. */
export const waLink = (phone: string, text: string) => {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = '92' + d.slice(1);
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
};
