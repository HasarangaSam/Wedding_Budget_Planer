/* eslint-disable @next/next/no-img-element -- images come from the member-checked /api/files redirect */
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { PlainPayment } from "@/lib/budget";
import { getReceipts, type ReceiptFile } from "@/lib/data/receipts";
import { formatDate } from "@/lib/dates";
import { FILE_KINDS, KIND_LABEL, type FileKind } from "@/lib/files";
import { formatLKR } from "@/lib/money";
import { requireMember } from "@/lib/permissions";
import { canEdit } from "@/lib/roles";
import { FileActions, ReceiptsUploader } from "./ReceiptTools";

export const metadata: Metadata = { title: "Receipts & proof" };

const FILTERS: { kind?: FileKind; label: string }[] = [
  { label: "All" },
  { kind: "bank-transfer", label: "Bank transfers" },
  { kind: "receipt", label: "Receipts" },
  { kind: "contract", label: "Contracts" },
];

export default async function ReceiptsPage(props: PageProps<"/w/[weddingId]/receipts">) {
  const { weddingId } = await props.params;
  const sp = await props.searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const kind = FILE_KINDS.find((k) => k === one(sp.kind));
  const { member } = await requireMember(weddingId);
  const r = await getReceipts(weddingId);
  if (!r) notFound();
  const editor = canEdit(member.role);
  const { data, files } = r;
  const base = `/w/${weddingId}/receipts`;
  const withKind = (extra = "") => `${base}?${kind ? `kind=${kind}&` : ""}${extra}`.replace(/[?&]$/, "");

  const payerLabel = new Map(data.wedding.payers.map((p) => [p.key, p.label]));
  payerLabel.set("shared", "Shared");
  const categoryName = new Map(data.categories.map((c) => [c.id, c.name]));
  const vendorName = new Map(data.payments.filter((p) => p.vendorId).map((p) => [p.vendorId!, p.vendorName ?? ""]));
  const paymentById = new Map(data.payments.map((p) => [p.id, p]));
  const titleOf = (p: PlainPayment) => p.vendorName ?? categoryName.get(p.categoryId) ?? "Payment";
  const describe = (p: PlainPayment) => `${titleOf(p)} · ${p.label} · ${formatLKR(p.amountCents)}`;

  // "Add proof" for one payment (from the vendor page, Payments, or the missing-proof list)
  const addFor = editor ? paymentById.get(one(sp.add) ?? "") : undefined;
  // A file to show: ?file=…, or the first file of ?payment=…
  const paymentParam = one(sp.payment);
  const selected =
    files.find((f) => f.id === one(sp.file)) ?? (paymentParam ? files.find((f) => f.paymentId === paymentParam) : undefined);

  const missing = data.payments
    .filter((p) => p.status === "paid" && !p.attachmentCount)
    .sort((a, b) => b.paidAt!.getTime() - a.paidAt!.getTime());
  const shown = kind ? files.filter((f) => f.kind === kind) : files;
  const count = (k?: FileKind) => (k ? files.filter((f) => f.kind === k).length : files.length);
  const paymentOptions = [...data.payments]
    .sort((a, b) => (a.status === b.status ? 0 : a.status === "paid" ? -1 : 1))
    .map((p) => ({ id: p.id, label: describe(p) }));

  const card = "rounded-card border border-gold-line bg-white p-4 shadow-gold sm:p-5";
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const fileTitle = (f: ReceiptFile) => {
    const p = f.paymentId ? paymentById.get(f.paymentId) : undefined;
    if (p) return { title: titleOf(p), sub: `${p.label} · ${formatLKR(p.amountCents)}` };
    if (f.vendorId) return { title: vendorName.get(f.vendorId) || "Vendor", sub: KIND_LABEL[f.kind] };
    return { title: "Not linked yet", sub: f.name };
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[34px] leading-tight sm:text-[40px]">Receipts &amp; proof</h1>
          <span className="flex flex-wrap items-center gap-2 text-[15px] text-muted-ink">
            {plural(files.length, "file")} saved
            <span className="inline-flex items-center gap-1 rounded-full bg-green-soft px-2.5 py-0.5 text-xs font-bold text-green-ink">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              Private to your wedding
            </span>
          </span>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          {editor && (
            <section aria-label="Upload" className={`${card} flex flex-col gap-3 ${addFor ? "border-2 border-gold-deep" : ""}`}>
              {addFor ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-col">
                      <h2 className="font-display text-[22px] font-bold text-kandyan-red">Add proof</h2>
                      <span className="text-sm text-muted-ink">
                        For <b className="text-ink">{titleOf(addFor)}</b> · {addFor.label} · {formatLKR(addFor.amountCents)}
                      </span>
                    </div>
                    <Link href={withKind()} className="inline-flex min-h-11 items-center px-2 text-sm font-bold text-muted-ink underline">
                      Done
                    </Link>
                  </div>
                  <ReceiptsUploader weddingId={weddingId} paymentId={addFor.id} />
                  {addFor.attachmentCount ? (
                    <span role="status" className="text-sm font-bold text-green-ink">
                      ✓ {plural(addFor.attachmentCount, "file")} saved for this payment.
                    </span>
                  ) : null}
                </>
              ) : (
                <>
                  <div className="flex flex-col">
                    <h2 className="font-display text-[22px] font-bold">Add receipts</h2>
                    <span className="text-sm text-muted-ink">A photo of a receipt or a bank app screenshot. Link it to a payment after.</span>
                  </div>
                  <ReceiptsUploader weddingId={weddingId} />
                </>
              )}
            </section>
          )}

          {missing.length > 0 && (
            <details className={`${card} group`} open={!addFor && !selected}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3">
                <span className="font-display text-xl font-bold">
                  {plural(missing.length, "paid payment")} {missing.length === 1 ? "has" : "have"} no proof yet
                </span>
                <span className="text-sm font-bold text-muted-ink group-open:hidden">Show</span>
                <span className="hidden text-sm font-bold text-muted-ink group-open:inline">Hide</span>
              </summary>
              <ul className="mt-2 flex flex-col divide-y divide-gold-line">
                {missing.slice(0, 5).map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                    <div className="flex min-w-0 flex-[1_1_180px] flex-col">
                      <b className="truncate">{titleOf(p)}</b>
                      <span className="text-[13px] text-muted-ink">
                        {p.label} · paid {formatDate(p.paidAt!)} · {payerLabel.get(p.payerKey) ?? p.payerKey}
                      </span>
                    </div>
                    <b className="num">{formatLKR(p.amountCents)}</b>
                    {editor && (
                      <Link
                        href={withKind(`add=${p.id}`)}
                        className="inline-flex min-h-11 items-center rounded-full border-2 border-dashed border-gold-deep px-4 text-sm font-bold text-kandyan-red"
                      >
                        Add proof
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
              {missing.length > 5 && <p className="pt-2 text-sm text-muted-ink">And {missing.length - 5} more.</p>}
            </details>
          )}

          <nav aria-label="Filter files" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {FILTERS.map((f) => {
              const on = f.kind === kind;
              return (
                <Link
                  key={f.label}
                  href={f.kind ? `${base}?kind=${f.kind}` : base}
                  aria-current={on ? "page" : undefined}
                  className={`inline-flex min-h-11 flex-none items-center gap-1.5 rounded-full px-4 text-sm font-bold ${
                    on ? "bg-kandyan-red text-white" : "border border-gold-line bg-white text-ink"
                  }`}
                >
                  {f.label}
                  <span className={`text-xs ${on ? "text-white/80" : "text-muted-ink"}`}>{count(f.kind)}</span>
                </Link>
              );
            })}
          </nav>

          {shown.length ? (
            <ul className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {shown.map((f) => {
                const t = fileTitle(f);
                const on = selected?.id === f.id;
                return (
                  <li key={f.id}>
                    <Link
                      href={withKind(`file=${f.id}`)}
                      aria-current={on ? "true" : undefined}
                      className={`lift flex h-full flex-col overflow-hidden rounded-[20px] border bg-white shadow-gold ${on ? "border-2 border-kandyan-red" : "border-gold-line"}`}
                    >
                      <span className="relative block aspect-[3/4] bg-sandal">
                        <img src={`/api/files/${f.id}?v=thumb`} alt="" loading="lazy" className="size-full object-cover" />
                        <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-extrabold text-ink">
                          {f.isPdf ? "PDF · " : ""}
                          {KIND_LABEL[f.kind]}
                        </span>
                      </span>
                      <span className="flex flex-col gap-0.5 p-2.5">
                        <b className="truncate text-sm">{t.title}</b>
                        <span className="truncate text-xs text-muted-ink">{t.sub}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className={`${card} flex flex-col items-center gap-3 text-center`}>
              <Image src="/images/mate-receipts.webp" alt="" width={160} height={160} className="mate h-auto w-32" />
              <p className="max-w-sm text-muted-ink">
                {files.length
                  ? "No files of this kind yet."
                  : "No receipts yet. Snap a photo of each receipt or bank transfer, so you always have proof of what you paid."}
              </p>
            </div>
          )}
        </div>

        {selected && renderViewer(selected)}
      </div>
    </>
  );

  function renderViewer(f: ReceiptFile) {
    const p = f.paymentId ? paymentById.get(f.paymentId) : undefined;
    const t = fileTitle(f);
    const row = (k: string, v: React.ReactNode) => (
      <div className="flex justify-between gap-3 py-2">
        <dt className="text-muted-ink">{k}</dt>
        <dd className="text-right font-bold">{v}</dd>
      </div>
    );
    const btn = "inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-4 text-sm font-bold";
    return (
      <aside aria-label="Selected file" className={`${card} [animation:pop-in_360ms_var(--ease-out-soft)_both] order-first flex flex-col gap-4 lg:sticky lg:top-4 lg:order-none`}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col">
            <h2 className="truncate font-display text-[22px] font-bold">{t.title}</h2>
            <span className="truncate text-sm text-muted-ink">{f.name}</span>
          </div>
          <Link href={withKind()} aria-label="Close" className="flex size-11 flex-none items-center justify-center rounded-full bg-ivory text-muted-ink">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </Link>
        </div>
        <a href={`/api/files/${f.id}?v=full`} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-2xl bg-sandal">
          <img src={`/api/files/${f.id}?v=full`} alt={`${KIND_LABEL[f.kind]}: ${f.name}`} className="max-h-[420px] w-full object-contain" />
        </a>
        <dl className="divide-y divide-gold-line text-sm">
          {p ? (
            <>
              {row("Payment", `${titleOf(p)} · ${p.label}`)}
              {row("Amount", <span className="num">{formatLKR(p.amountCents)}</span>)}
              {p.status === "paid" ? row("Paid on", formatDate(p.paidAt!)) : row("Due", formatDate(p.dueDate!))}
              {row("Paid by", payerLabel.get(p.payerKey) ?? p.payerKey)}
            </>
          ) : (
            row("Payment", "Not linked yet")
          )}
          {row("Uploaded by", `${f.uploadedBy} · ${formatDate(f.uploadedAt)}`)}
        </dl>
        <div className="flex gap-2">
          <a href={`/api/files/${f.id}?v=full`} target="_blank" rel="noreferrer" className={`${btn} border-2 border-gold-line-strong bg-white`}>
            Open full size
          </a>
          <a href={`/api/files/${f.id}?v=download`} className={`${btn} bg-kandyan-red text-white`}>
            Download
          </a>
        </div>
        {editor && (
          <FileActions
            key={f.id}
            weddingId={weddingId}
            fileId={f.id}
            kind={f.kind}
            paymentId={f.paymentId}
            payments={paymentOptions}
            closeHref={withKind()}
          />
        )}
      </aside>
    );
  }
}
