"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

export default function VercelAnalytics() {
  return (
    <Analytics
      beforeSend={(event: BeforeSendEvent) => {
        try {
          const url = new URL(event.url);

          // Secret share tokens ko redact karo
          if (url.pathname.startsWith("/share/")) {
            url.pathname = "/share/[token]";
          }

          // Search queries (?q=...) jaisa private data strip karo
          url.search = "";

          return { ...event, url: url.toString() };
        } catch {
          return event;
        }
      }}
    />
  );
}
