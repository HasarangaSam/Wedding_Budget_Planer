import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/marketing/LegalPage";

export const metadata: Metadata = { title: "Terms", description: "The simple rules for using MangalaMate." };

export default function TermsPage() {
  return (
    <LegalPage title="Terms" updated="23 December 2026" intro="MangalaMate is a free helper for planning your wedding budget. By using it, you agree to these simple rules.">
      <h2>Using MangalaMate</h2>
      <ul>
        <li>It&apos;s free for couples and their families. You need to be 18 or older to create an account.</li>
        <li>Keep your password to yourself. You&apos;re responsible for what happens in your account.</li>
        <li>Only invite people you trust with your budget and receipts. The owner decides who&apos;s in and what they can do.</li>
        <li>Please don&apos;t upload anything that isn&apos;t yours to share, or anything unlawful.</li>
      </ul>

      <h2>Your data is yours</h2>
      <p>
        Everything you add stays yours. We use it only to run MangalaMate for you, as described in the <Link href="/privacy">privacy page</Link>
        . You can download it or delete it at any time.
      </p>

      <h2>Reminders are a helping hand</h2>
      <p>
        We do our best to send reminders on time, but emails can be late, land in spam, or not arrive. Please keep your own eye on important
        payments too. MangalaMate doesn&apos;t move money: &quot;Mark as paid&quot; only updates your budget.
      </p>

      <h2>Amounts and advice</h2>
      <p>
        The starting budget split is a suggestion, not financial advice. The numbers in your budget are only as right as what&apos;s typed in, so
        double-check amounts with your vendors.
      </p>

      <h2>If things change</h2>
      <p>
        MangalaMate is provided as it is. We may change or improve it. If we ever need to close it, we&apos;ll give you notice and time to download
        your data first.
      </p>

      <h2>The law</h2>
      <p>These terms are governed by the laws of Sri Lanka.</p>
    </LegalPage>
  );
}
