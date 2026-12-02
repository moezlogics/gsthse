import { cn } from '@/lib/utils';

/*
 * The nightly price on a photo: a saffron "lamp" pill with ink text, set in
 * the display face so prices read the same everywhere. `size="lg"` is the
 * listing page's; the default is the card's.
 */
export function RentTag({
  amount,
  size = 'md',
  muted,
  className,
}: {
  /** Already formatted, e.g. "3,500". */
  amount: string;
  size?: 'md' | 'lg';
  /** Closed / expired: ink instead of saffron. */
  muted?: boolean;
  className?: string;
}) {
  const lg = size === 'lg';
  return (
    <span
      className={cn(
        'pointer-events-none inline-flex items-baseline gap-1 rounded-full shadow-[0_8px_20px_-8px_rgba(22,32,74,0.6)]',
        muted ? 'bg-ink text-white' : 'bg-saffron text-ink',
        lg ? 'px-4 py-2' : 'px-2.5 py-1',
        className,
      )}
    >
      <span className={cn('font-semibold', lg ? 'text-[13px]' : 'text-[10.5px]')}>Rs</span>
      <span className={cn('font-display font-semibold leading-none tracking-tight', lg ? 'text-[22px] sm:text-[26px]' : 'text-[14px] sm:text-[15px]')}>{amount}</span>
      <span className={cn('font-medium opacity-75', lg ? 'text-[13px]' : 'text-[10.5px]')}>/night</span>
    </span>
  );
}
