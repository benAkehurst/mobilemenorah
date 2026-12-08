"use client";

import { useToday } from "@/hooks/useToday";
import { getHanukkahStatus } from "@/lib/hanukkah";
import { describeStatus } from "@/lib/status";

/** Personalised "tonight" message, based on the visitor's local date. */
export default function HanukkahStatus() {
  const today = useToday();

  if (!today) {
    // Reserve the line's height so the layout doesn't jump after hydration.
    return <p className="min-h-14" aria-hidden="true" />;
  }

  return (
    <p className="flex min-h-14 items-start gap-3 text-base font-semibold text-night-ink sm:text-lg" role="status">
      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-flame shadow-flame" aria-hidden="true" />
      <span>{describeStatus(getHanukkahStatus(today))}</span>
    </p>
  );
}
