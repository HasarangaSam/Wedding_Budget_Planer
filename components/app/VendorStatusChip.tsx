import type { VendorStatus } from "@/lib/data/vendors";
import { VENDOR_STATUS_LABEL } from "@/lib/validation/vendor";

const TONE: Record<VendorStatus, string> = {
  booked: "bg-green-soft text-green-ink",
  considering: "bg-gold-soft text-gold-ink",
  done: "bg-ivory text-muted-ink",
};

export function VendorStatusChip({ status }: { status: VendorStatus }) {
  return <span className={`flex-none rounded-full px-3 py-1 text-xs font-extrabold ${TONE[status]}`}>{VENDOR_STATUS_LABEL[status]}</span>;
}
