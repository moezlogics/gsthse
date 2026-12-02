import { cn } from "@/lib/utils";
import { DEFAULT_SITE_NAME } from "@/lib/site-settings";

/**
 * The GuestHouse.com.pk mark: an arched doorway (a mehrab) cut from an ink
 * tile, with a saffron lamp hanging in it — "a door left open, a light on
 * for the guest". The tile carries its own colour, so it reads the same on
 * the white header and the ink footer.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className={cn("shrink-0", className)}>
      <rect x="2" y="2" width="96" height="96" rx="28" style={{ fill: "var(--ink, #16204a)" }} />
      {/* the doorway */}
      <path d="M28 84 V48 a22 22 0 0 1 44 0 V84 Z" fill="#ffffff" />
      {/* the inner arch, in lapis */}
      <path d="M38 84 V52 a12 12 0 0 1 24 0 V84 Z" className="fill-primary" />
      {/* the lamp */}
      <line x1="50" y1="30" x2="50" y2="40" stroke="var(--ink, #16204a)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="50" cy="45" r="6.5" style={{ fill: "var(--saffron, #f5a524)" }} />
    </svg>
  );
}

export function BrandLogo({
  className,
  markClassName,
  textClassName,
  name = DEFAULT_SITE_NAME,
}: {
  className?: string;
  markClassName?: string;
  textClassName?: string;
  /** The site name (Settings → Site name). A ".com.pk"-style ending is set lighter. */
  name?: string;
}) {
  // "GuestHouse.com.pk" → "GuestHouse" + ".com.pk"; a name with spaces keeps its last word apart.
  const dot = name.indexOf(".");
  const words = dot > 0 ? [name.slice(0, dot)] : name.trim().split(/\s+/);
  const last = dot > 0 ? name.slice(dot) : words.length > 1 ? words.pop()! : "";
  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <BrandMark className={cn("h-8 w-8", markClassName)} />
      <span
        className={cn(
          "font-display text-[18px] font-semibold leading-none tracking-tight text-ink",
          textClassName,
        )}
      >
        {words.join(" ")}
        {last && <span className="font-normal opacity-55">{dot > 0 ? last : ` ${last}`}</span>}
      </span>
    </span>
  );
}
