/** Small 16px line icons for metadata rows. Decorative: the text beside each one always says the same thing. */
const PATHS = {
  calendar: "M5 5h14v15H5zM5 10h14M9 3v4M15 3v4",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  place: "M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  seats: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.5 3-5.500 6.500-5.500s6.500 2 6.500 5.500M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.700c2 .6 3.500 2.300 3.500 5.300",
  deadline: "M5 21V4M5 4h12l-2 4 2 4H5",
  fee: "M7 5h10M7 9h10M7 5c5 0 5 8 0 8h-.500L14 20",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}><path d={PATHS[name]} /></svg>;
}
