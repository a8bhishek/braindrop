"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function PendingIngestPoller({
  hasPending,
}: {
  hasPending: boolean;
}) {
  const router = useRouter();

  useEffect(() => {
    if (!hasPending) return;

    let ticks = 0;
    const interval = setInterval(() => {
      ticks += 1;
      router.refresh();
      if (ticks >= 15) {
        clearInterval(interval);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [hasPending, router]);

  return null;
}
