import { cn } from '@/lib/utils';

/**
 * The filter chips on results pages — areas, rental types, sizes. Round,
 * compact pills; the selected one is filled with the brand colour.
 */
export function chipClass(selected: boolean, className?: string) {
  return cn(
    'inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-semibold transition-colors',
    selected ? 'border-ink bg-ink text-white' : 'border-ink/10 bg-white text-slate-700 hover:border-ink/25',
    className,
  );
}
