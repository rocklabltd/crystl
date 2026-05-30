import { getSupplementLabPublicSiteData } from "@/lib/public-site";
import { PublicSubpageHeader } from "@/app/PublicSubpageHeader";
import { PublicVisitTracker } from "@/app/PublicVisitTracker";
import { AimeeChat } from "./AimeeChat";

export default async function ChatPage() {
  const site = await getSupplementLabPublicSiteData();

  if (!site) {
    return (
      <main className="min-h-screen bg-[#364149] px-6 py-10 text-white">
        <div className="mx-auto max-w-4xl">
          <p className="text-sm text-white/70">Supplement Lab</p>
          <h1 className="mt-4 text-3xl font-semibold text-white">Chat is not configured yet</h1>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[100dvh] overflow-x-hidden overflow-y-auto bg-[#2f3940] text-white">
      <PublicVisitTracker workspaceId={site.workspaceId} />
      <div className="flex min-h-[100dvh] flex-col px-0 py-2 lg:px-0 lg:py-4">
        <PublicSubpageHeader brandName={site.brandName} />

        <AimeeChat
          assistantName={site.assistantName}
          brandName={site.brandName}
          logoSrc="/supplement-lab-mark.png"
          primaryColour={site.primaryColour}
          publicEmail={site.publicEmail}
          publicPhone={site.publicPhone}
        />
      </div>
    </main>
  );
}
