"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { nav } from "@/config/site";

export function Header() {
  const path = usePathname();
  const active = (href: string) =>
    href === "/" ? path === "/" : path.startsWith(href) || (href === "/predictions" && path.startsWith("/match"));
  return (
    <header className="top">
      <div className="wrap">
        <Link className="logo" href="/" aria-label="NinetyPlus Predictions home">
          <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true">
            <rect width="38" height="38" rx="10" fill="#22E07A" />
            <text x="19" y="25" textAnchor="middle" fontFamily="Inter Tight,sans-serif" fontWeight="800" fontSize="15" fill="#0B0F14">90+</text>
          </svg>
          <span><b>NinetyPlus</b><small>Predictions</small></span>
        </Link>
        <nav className="nav" aria-label="Main">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={active(n.href) ? "on" : ""}>
              {n.live && <span className="ldot" />}{n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
