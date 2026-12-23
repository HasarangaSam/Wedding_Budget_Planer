import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/marketing/LegalPage";

export const metadata: Metadata = { title: "Privacy", description: "What MangalaMate keeps, who can see your receipts, and how long things are kept." };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      updated="23 December 2026"
      intro="Your wedding budget and your receipts are personal. Here's, in plain words, what we keep, who can see it and how to remove it."
    >
      <h2>The short version</h2>
      <ul>
        <li>We keep only what you put in, plus what we need to sign you in and send your reminders.</li>
        <li>Receipts and bank slips are private files. Only people in your wedding can open them.</li>
        <li>No ads, no tracking cookies, and we never sell or share your details with vendors.</li>
        <li>The owner can download everything as a spreadsheet, or delete the whole wedding, at any time.</li>
      </ul>

      <h2>What we keep</h2>
      <ul>
        <li>
          <b>Your account:</b> first and last name, email address and password. The password is stored only as a secure hash, so nobody can read it.
        </li>
        <li>
          <b>Your wedding:</b> names, dates, events, budget, categories, vendors (and any phone numbers or emails you add for them), payments,
          notes and who is paying.
        </li>
        <li>
          <b>Receipts and proof:</b> the photos, screenshots and PDFs you upload, with their file name and size.
        </li>
        <li>
          <b>Who did what:</b> a short activity feed in your wedding (for example &quot;Kasun marked the photographer paid&quot;).
        </li>
        <li>
          <b>Emails we sent:</b> which reminder went to whom and when, so nobody gets the same email twice.
        </li>
      </ul>

      <h2>Who can see it</h2>
      <p>
        Only the people in your wedding: the owner and anyone they invite. &quot;Can view&quot; people can see the budget, payments and receipts
        but can&apos;t change anything. The owner can remove anyone at any time. Email addresses of people in the wedding are shown only to
        the owner.
      </p>
      <p>
        Receipt files are not public: a plain link to one doesn&apos;t work. Each time a receipt is opened, we first check that you&apos;re part of
        that wedding. File addresses are never put in emails.
      </p>

      <h2>Who helps us run it</h2>
      <p>These services store or handle your data for us, and only for running MangalaMate:</p>
      <ul>
        <li>
          <b>Vercel</b> hosts the website (servers in Mumbai, India).
        </li>
        <li>
          <b>MongoDB Atlas</b> stores your account and wedding data.
        </li>
        <li>
          <b>Cloudinary</b> stores receipt files, as private files.
        </li>
        <li>
          <b>Gmail</b> sends our emails. Emails contain your names, amounts and vendor names, never receipt files.
        </li>
      </ul>

      <h2>Cookies</h2>
      <p>
        One cookie keeps you signed in (for up to 30 days). If you press &ldquo;Start with this budget&rdquo; on the home page, a second cookie remembers
        that budget and wedding style for up to an hour, so you don&apos;t have to type them again when you set up your wedding. It&apos;s removed
        once your wedding is created. There are no advertising or analytics cookies.
      </p>

      <h2>Emails</h2>
      <p>
        You get reminder emails only for weddings you&apos;re part of, at most one a day, in the morning. Every email has links to change what you
        get or stop them all, and you can do the same in Settings → Your emails.
      </p>

      <h2>How long we keep things</h2>
      <ul>
        <li>Your wedding, payments and receipts stay until you remove them. Deleting a receipt removes the file straight away.</li>
        <li>
          When the owner deletes the wedding, everything in it is removed at once: payments, vendors, events, people&apos;s access and every
          receipt file.
        </li>
        <li>The record of emails sent is removed after 180 days. The activity feed is removed after 2 years.</li>
        <li>Invite links stop working after 7 days.</li>
      </ul>

      <h2>Your choices</h2>
      <ul>
        <li>Download your expenses as a spreadsheet (owner: Settings → Your data).</li>
        <li>Delete a wedding (owner: Settings → Your data → Delete this wedding).</li>
        <li>To delete your account itself, reply to any MangalaMate email and ask. We&apos;ll remove it and tell you when it&apos;s done.</li>
      </ul>

      <h2>Changes</h2>
      <p>If this page changes in a way that matters, we&apos;ll say so in the app. The date at the top shows the latest version.</p>
      <p>
        See also the <Link href="/terms">terms</Link>.
      </p>
    </LegalPage>
  );
}
