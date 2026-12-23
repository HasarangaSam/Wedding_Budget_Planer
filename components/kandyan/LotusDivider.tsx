/** Gold lotus divider (160×20). Decorative only. */
export function LotusDivider({ className = "" }: { className?: string }) {
  return (
    <svg
      width="160"
      height="20"
      viewBox="0 0 160 20"
      fill="none"
      stroke="#C9962B"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M0 10h56M104 10h56" />
      <path d="M56 10c3-5 8-5 10 0-2 2.5-6 2-6-.5M104 10c-3-5-8-5-10 0 2 2.5 6 2 6-.5" />
      <path d="M80 2c-3.5 3.5-3.5 11 0 15 3.5-4 3.5-11.5 0-15z" fill="#C9962B" />
      <path d="M80 17c-5 0-10-3-12-8 5 0 9 3 12 8zM80 17c5 0 10-3 12-8-5 0-9 3-12 8z" />
      <circle cx="30" cy="10" r="2" fill="#C9962B" />
      <circle cx="130" cy="10" r="2" fill="#C9962B" />
    </svg>
  );
}
