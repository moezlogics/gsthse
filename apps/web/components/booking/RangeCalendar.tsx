'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, kPrice, todayPk } from '@/lib/booking';
import { cn } from '@/lib/utils';

const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** Monday-first grid of a month: null for the blanks before the 1st. */
function monthCells(ym: string): (string | null)[] {
  const first = new Date(ym + '-01T00:00:00Z');
  const lead = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${ym}-${String(i + 1).padStart(2, '0')}`)];
}
const nextYm = (ym: string, n = 1) => {
  const [y, m] = ym.split('-').map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};
const monthTitle = (ym: string) => new Date(ym + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * Picks a stay: tap the arrival day, then the departure day. A night is
 * either free or not (a guest house is one unit), so a range is valid only
 * when every night in it is free — the departure morning itself may be the
 * first night of someone else's stay. Each free day shows its price.
 *
 *  months   how many months side by side (2 on desktop); `stacked` scrolls them
 */
export default function RangeCalendar({
  free,
  prices,
  checkIn,
  checkOut,
  onChange,
  months = 1,
  stacked = false,
  maxDate,
}: {
  /** date → free night */
  free: Map<string, boolean>;
  prices?: Map<string, number>;
  checkIn: string;
  checkOut: string;
  onChange: (checkIn: string, checkOut: string) => void;
  months?: number;
  stacked?: boolean;
  maxDate?: string;
}) {
  const today = todayPk();
  const [start, setStart] = useState((checkIn || today).slice(0, 7));
  const [hover, setHover] = useState('');
  const shown = useMemo(() => Array.from({ length: stacked ? 12 : months }, (_, i) => nextYm(stacked ? today.slice(0, 7) : start, i)), [start, months, stacked, today]);

  /** The last day a stay starting on `ci` may end on: the first night that is not free. */
  const limit = useMemo(() => {
    if (!checkIn || checkOut) return '';
    for (let d = checkIn, i = 0; i < 60; i++, d = addDays(d, 1)) {
      if (!free.get(d)) return d;
    }
    return addDays(checkIn, 60);
  }, [checkIn, checkOut, free]);

  const pick = (d: string) => {
    if (!checkIn || checkOut || d <= checkIn) {
      if (free.get(d)) onChange(d, '');
      return;
    }
    if (limit && d > limit) {
      if (free.get(d)) onChange(d, '');
      return;
    }
    onChange(checkIn, d);
  };

  const canPrev = start > today.slice(0, 7);
  const end = checkOut || (checkIn && hover && hover > checkIn && (!limit || hover <= limit) ? hover : '');

  return (
    <div className="select-none">
      {!stacked && (
        <div className="mb-2 flex items-center justify-between">
          <button type="button" onClick={() => canPrev && setStart(nextYm(start, -1))} disabled={!canPrev} aria-label="Previous month" className="grid h-9 w-9 place-items-center rounded-full text-ink hover:bg-mist disabled:opacity-30">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => setStart(nextYm(start, 1))} aria-label="Next month" className="grid h-9 w-9 place-items-center rounded-full text-ink hover:bg-mist">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
      <div className={cn(stacked ? 'space-y-6' : months > 1 ? 'grid gap-6 sm:grid-cols-2' : '')}>
        {shown.map((ym) => (
          <div key={ym}>
            <p className={cn('mb-2 text-center text-[15px] font-semibold text-ink', !stacked && 'sm:-mt-11')}>{monthTitle(ym)}</p>
            <div className="grid grid-cols-7 text-center text-[11.5px] font-medium text-slate-400">
              {WEEK.map((w) => (
                <span key={w} className="py-1">{w}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-y-1" onMouseLeave={() => setHover('')}>
              {monthCells(ym).map((d, i) => {
                if (!d) return <span key={`b${i}`} />;
                const past = d < today || (maxDate ? d > maxDate : false);
                const isFree = !!free.get(d);
                // A departure day can be taken: it is the morning of the stay's end.
                const asCheckout = !!checkIn && !checkOut && d > checkIn && (!limit || d <= limit);
                const disabled = past || (!isFree && !asCheckout);
                const isStart = d === checkIn;
                const isEnd = d === end;
                const inRange = !!checkIn && !!end && d > checkIn && d < end;
                const price = prices?.get(d);
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={disabled}
                    onClick={() => pick(d)}
                    onMouseEnter={() => setHover(d)}
                    aria-label={`${d}${isFree ? '' : ' — not available'}`}
                    aria-pressed={isStart || isEnd}
                    className={cn(
                      'relative mx-auto flex h-12 w-full max-w-[52px] flex-col items-center justify-center rounded-xl text-[14px] transition-colors',
                      inRange && 'rounded-none bg-primary/10',
                      (isStart || isEnd) && 'bg-primary font-semibold text-white',
                      !disabled && !isStart && !isEnd && !inRange && 'hover:bg-mist',
                      disabled && 'cursor-not-allowed text-slate-300',
                      !past && !isFree && !asCheckout && 'line-through decoration-slate-300',
                    )}
                  >
                    <span className="leading-none">{Number(d.slice(8))}</span>
                    {price && isFree && !past ? (
                      <span className={cn('mt-0.5 text-[9.5px] leading-none', isStart || isEnd ? 'text-white/80' : 'text-slate-400')}>{kPrice(price)}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
