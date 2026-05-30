"use client";

import { Menu, X } from "lucide-react";
import { useState } from "react";

type FooterLink = {
  href: string;
  label: string;
};

export function HomeHeaderMenu({ links }: { links: FooterLink[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative flex items-start">
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/14 text-white transition hover:bg-white/8"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open ? (
        <div className="absolute left-0 top-14 z-20 w-72 rounded-[24px] border border-white/14 bg-[#364149] p-4 shadow-[0_24px_80px_rgba(0,0,0,0.28)]">
          <nav className="grid gap-2">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-[16px] px-4 py-3 text-sm text-white/88 transition hover:bg-white/8 hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      ) : null}
    </div>
  );
}
