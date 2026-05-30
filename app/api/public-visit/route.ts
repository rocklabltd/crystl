import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      workspaceId?: unknown;
      visitorKey?: unknown;
      pagePath?: unknown;
      sourceLabel?: unknown;
      referrerUrl?: unknown;
      referrerHost?: unknown;
    };

    const workspaceId =
      typeof body.workspaceId === "string" ? body.workspaceId.trim() : "";
    const visitorKey =
      typeof body.visitorKey === "string" ? body.visitorKey.trim() : "";
    const pagePath =
      typeof body.pagePath === "string" && body.pagePath.trim().startsWith("/")
        ? body.pagePath.trim()
        : "/";
    const sourceLabel =
      typeof body.sourceLabel === "string" && body.sourceLabel.trim()
        ? body.sourceLabel.trim().slice(0, 120)
        : "Direct";
    const referrerUrl =
      typeof body.referrerUrl === "string" && body.referrerUrl.trim()
        ? body.referrerUrl.trim().slice(0, 500)
        : null;
    const referrerHost =
      typeof body.referrerHost === "string" && body.referrerHost.trim()
        ? body.referrerHost.trim().slice(0, 255)
        : null;

    if (!workspaceId || !visitorKey) {
      return NextResponse.json({ ok: false, error: "Missing visit payload." }, { status: 400 });
    }

    const host = (await headers()).get("host");
    const supabase = createSupabaseAdminClient();

    const { error } = await supabase.from("public_site_visits").upsert(
      {
        workspace_id: workspaceId,
        visitor_key: visitorKey,
        page_path: pagePath,
        host,
        source_label: sourceLabel,
        referrer_url: referrerUrl,
        referrer_host: referrerHost,
        last_seen_at: new Date().toISOString(),
      },
      {
        onConflict: "workspace_id,visitor_key,visited_on",
        ignoreDuplicates: false,
      }
    );

    if (error) {
      console.error("Public visit tracking error:", error);
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Public visit tracking request error:", error);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
