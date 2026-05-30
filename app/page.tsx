import Link from "next/link";

import { getSupplementLabPublicSiteData } from "@/lib/public-site";
import { PublicVisitTracker } from "./PublicVisitTracker";
import { HomeHeaderMenu } from "./HomeHeaderMenu";
import { publicFooterLinks } from "./publicLinks";

export default async function HomePage() {
  const site = await getSupplementLabPublicSiteData();

  if (!site) {
    return (
      <main className="min-h-screen bg-[#364149] px-6 py-10 text-white">
        <div className="mx-auto max-w-5xl">
          <h1 className="text-3xl font-semibold">Supplement Lab</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-white/75">
            The public front of Crystl is not configured yet.
          </p>
          <Link href="/login" className="mt-6 inline-flex rounded-full border border-white/20 px-5 py-3 text-sm font-medium text-white">
            Admin sign in
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#2f3940] text-white">
      <PublicVisitTracker workspaceId={site.workspaceId} />
      <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 sm:py-8 lg:px-10">
        <header className="relative flex flex-col items-center gap-3 pt-0 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-start sm:gap-6">
          <div className="absolute left-0 top-0 flex items-start sm:static">
            <HomeHeaderMenu links={publicFooterLinks} />
          </div>

          <div className="flex flex-col items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/supplement-lab-mark.png"
              alt={site.brandName}
              className="h-14 w-auto object-contain sm:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/supplement-lab-mark.png"
              alt={site.brandName}
              className="hidden h-28 w-auto object-contain sm:block sm:h-32"
            />
          </div>

          <div className="hidden justify-end sm:flex">
            <a
              href={`mailto:${site.publicEmail}`}
              className="text-xl font-medium text-white transition hover:text-white/80 sm:pt-6"
            >
              {site.publicEmail}
            </a>
          </div>
        </header>

        <section className="mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-8 sm:pt-12">
          <div className="text-center">
            <h1 className="mt-3 text-2xl font-semibold text-white sm:text-3xl">
              Start your new product development enquiry
            </h1>
          </div>

          <div className="mt-8">
            <p className="text-center text-xs font-semibold uppercase tracking-[0.22em] text-white/55">
              Digital AI Assisted Product Development
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Link
                href="/chat"
                className="flex min-h-[168px] flex-col justify-between rounded-[22px] border border-[#5ea687]/35 bg-[#5ea687]/16 p-5 text-center transition hover:bg-[#5ea687]/22"
              >
                <div>
                  <h2 className="mt-3 text-2xl font-semibold text-white">Chat with {site.assistantName}</h2>
                  <p className="mt-3 text-sm leading-7 text-white/72">
                    {site.assistantName} will work through your ideas and help give us the information we need quicker to provide a quote.
                  </p>
                </div>
                <span className="mt-5 text-sm font-medium text-white">Open chat</span>
              </Link>

              {site.publicPhone ? (
                <a
                  href={`tel:${site.publicPhone}`}
                  className="flex min-h-[168px] flex-col justify-between rounded-[22px] border border-[#5ea687]/35 bg-[#5ea687]/16 p-5 text-center transition hover:bg-[#5ea687]/22"
                >
                  <div>
                    <h2 className="mt-3 text-2xl font-semibold text-white">Call {site.assistantName}</h2>
                    <p className="mt-3 text-sm leading-7 text-white/72">
                      Talk it through live and we can gather the information we need faster to shape your quote.
                    </p>
                  </div>
                  <span className="mt-5 text-sm font-medium text-white">{site.publicPhone}</span>
                </a>
              ) : (
                <div className="flex min-h-[168px] flex-col justify-between rounded-[22px] border border-white/10 bg-white/4 p-5 text-center opacity-70">
                  <div>
                    <h2 className="mt-3 text-2xl font-semibold text-white">Call {site.assistantName}</h2>
                  </div>
                  <span className="mt-5 text-sm font-medium text-white/70">Coming soon</span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-8">
            <p className="text-center text-xs font-semibold uppercase tracking-[0.22em] text-white/55">
              Or use the options below
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {site.activeFormPath ? (
                <Link
                  href={site.activeFormPath}
                  className="flex min-h-[156px] flex-col justify-between rounded-[22px] border border-[#5ea687]/35 bg-[#5ea687]/16 p-5 text-center transition hover:bg-[#5ea687]/22"
                >
                  <div>
                    <h2 className="mt-3 text-2xl font-semibold text-white">Form</h2>
                    <p className="mt-3 text-sm leading-7 text-white/72">
                      Fill in the enquiry form and send the details the classic way.
                    </p>
                  </div>
                  <span className="mt-5 text-sm font-medium text-white">Open form</span>
                </Link>
              ) : null}

              <a
                href={`mailto:${site.publicEmail}`}
                className="flex min-h-[156px] flex-col justify-between rounded-[22px] border border-[#5ea687]/35 bg-[#5ea687]/16 p-5 text-center transition hover:bg-[#5ea687]/22"
              >
                <div>
                  <h2 className="mt-3 text-2xl font-semibold text-white">Email</h2>
                  <p className="mt-3 text-sm leading-7 text-white/72">
                    Reach the Supplement Lab team directly at {site.publicEmail}.
                  </p>
                </div>
                <span className="mt-5 text-sm font-medium text-white">Send email</span>
              </a>
            </div>
          </div>

          <footer className="mt-14 border-t border-white/10 pt-10 text-white/82">
            <div className="flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm">
              {publicFooterLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="border-b border-white/25 pb-1 transition hover:text-white"
                >
                  {link.label}
                </a>
              ))}
            </div>

            <div className="mt-8 text-center text-base">
              Email us:{" "}
              <a
                href={`mailto:${site.publicEmail}`}
                className="border-b border-white/25 pb-1 transition hover:text-white"
              >
                {site.publicEmail}
              </a>
            </div>

            <div className="mt-10 flex flex-col gap-4 text-sm text-white/72 sm:flex-row sm:items-center sm:justify-between">
              <p>Copyright © 2026 Supplement Lab UK - All Rights Reserved.</p>
              <p>
                Powered by{" "}
                <a
                  href="https://www.rocklabsystems.com/"
                  className="border-b border-white/25 pb-1 transition hover:text-white"
                >
                  Rocklab Systems
                </a>
              </p>
            </div>
          </footer>
        </section>
      </div>
    </main>
  );
}
