import { useId } from "react";

/** Kandyan Liyawela vine band: gold vine on Kandyan red. Decorative only. */
export function LiyawelaBand({ height = 18, className = "" }: { height?: number; className?: string }) {
  const id = useId();
  const mid = height / 2;
  const curve = height * (7 / 18);
  return (
    <div aria-hidden="true" className={`overflow-hidden bg-kandyan-red ${className}`} style={{ height }}>
      <svg width="100%" height={height} aria-hidden="true">
        <defs>
          <pattern id={id} width="48" height={height} patternUnits="userSpaceOnUse">
            <path
              d={`M0 ${mid}c6-${curve} 18-${curve} 24 0s18 ${curve} 24 0`}
              fill="none"
              stroke="#C9962B"
              strokeWidth="1.5"
            />
            <path
              d={`M12 ${mid - 3.5}c1.5-2.5 4-2.5 5 0-1.5 1-3.5 1-5 0zM36 ${mid + 3.5}c1.5 2.5 4 2.5 5 0-1.5-1-3.5-1-5 0z`}
              fill="#C9962B"
            />
          </pattern>
        </defs>
        <rect width="100%" height={height} fill={`url(#${id})`} />
      </svg>
    </div>
  );
}
