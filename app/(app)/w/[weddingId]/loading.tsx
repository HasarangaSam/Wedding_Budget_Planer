/** Sandal skeleton cards while a wedding page loads (no spinners on full pages). */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex animate-pulse flex-col gap-5">
      <div className="h-11 w-2/3 max-w-[420px] rounded-2xl bg-sandal" />
      <div className="flex flex-wrap gap-5">
        <div className="h-[260px] min-w-0 flex-[1_1_340px] rounded-[28px] bg-sandal" />
        <div className="h-[260px] min-w-0 flex-[1_1_380px] rounded-[28px] bg-sandal" />
      </div>
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-[170px] rounded-[26px] bg-sandal" />
        ))}
      </div>
    </div>
  );
}
