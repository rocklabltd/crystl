"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const VISITOR_STORAGE_KEY = "supplement_lab_visitor_key";

function normaliseHost(value: string) {
  return value.replace(/^www\./i, "").toLowerCase();
}

function classifySource(utmSource: string | null, referrerHost: string | null) {
  if (utmSource) {
    return utmSource;
  }

  if (!referrerHost) {
    return "Direct";
  }

  const host = normaliseHost(referrerHost);

  if (host.includes("google.")) return "Google";
  if (host.includes("bing.com")) return "Bing";
  if (host.includes("facebook.com")) return "Facebook";
  if (host.includes("instagram.com")) return "Instagram";
  if (host.includes("linkedin.com")) return "LinkedIn";
  if (host.includes("x.com") || host.includes("twitter.com")) return "X";
  if (host.includes("chat.openai.com") || host.includes("chatgpt.com")) return "ChatGPT";
  if (host.includes("supplementlab.uk")) return "Internal";

  return referrerHost;
}

function getVisitorKey() {
  const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY)?.trim();
  if (existing) {
    return existing;
  }

  const created = window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  window.localStorage.setItem(VISITOR_STORAGE_KEY, created);
  return created;
}

export function PublicVisitTracker({ workspaceId }: { workspaceId: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    try {
      const visitorKey = getVisitorKey();
      const referrerUrl = document.referrer?.trim() || null;
      const referrerHost = referrerUrl ? new URL(referrerUrl).host : null;
      const utmSource = searchParams.get("utm_source")?.trim() || null;

      void fetch("/api/public-visit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          workspaceId,
          visitorKey,
          pagePath: pathname || "/",
          sourceLabel: classifySource(utmSource, referrerHost),
          referrerUrl,
          referrerHost,
        }),
        keepalive: true,
      });
    } catch (error) {
      console.error("Public visit tracker client error:", error);
    }
  }, [workspaceId, pathname, searchParams]);

  return null;
}
