"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { acceptInvite } from "@/lib/actions/sharing";

export function AcceptInvite({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="rounded-2xl border border-amber-line bg-amber-soft px-4 py-3 font-bold text-amber-ink">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await acceptInvite(token);
            if (res.ok) router.push(`/w/${res.data.weddingId}`);
            else setError(res.error);
          })
        }
        className="min-h-12 rounded-full bg-kandyan-red px-6 text-[17px] font-bold text-white disabled:opacity-60"
      >
        {pending ? "Joining…" : "Join the wedding"}
      </button>
    </div>
  );
}
