import { HomeHeaderMenu } from "./HomeHeaderMenu";
import { publicFooterLinks } from "./publicLinks";

export function PublicSubpageHeader({
  brandName,
}: {
  brandName: string;
}) {
  return (
    <header className="mx-auto grid w-full max-w-[1500px] grid-cols-[48px_minmax(0,1fr)_64px] items-start gap-3 px-3 pb-3 pt-2 sm:grid-cols-[48px_minmax(0,1fr)_80px] lg:grid-cols-[48px_minmax(0,1fr)_200px] lg:px-3">
      <div className="flex items-start justify-start">
        <HomeHeaderMenu links={publicFooterLinks} />
      </div>

      <div className="min-w-0 flex-1 pt-2 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-white/82 lg:text-base">
          Supplement Lab
        </p>
      </div>

      <div className="flex items-start justify-end">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/supplement-lab-mark.png"
          alt={brandName}
          className="h-12 w-auto object-contain sm:h-10 lg:h-11"
        />
      </div>
    </header>
  );
}
