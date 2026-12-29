// The site's shared chrome: the header row (brand, nav links, drawer) and the
// footer (one column per link group, then the small print). The site sells
// nothing (free-first launch, sales closed), so there is no account area and
// no checkout control here.
"use client";

import { usePathname } from "next/navigation";
import { Header, Footer, Brand } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";

/** One header row per page: brand left, grouped links, drawer on a phone. */
export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const pathname = usePathname();
  const current = currentPath ?? pathname;
  const t = uiStringsFor(config.language ?? "en");
  const links = (config.nav ?? []).map((entry) => {
    const href = entry.href ?? "/";
    const label = entry.label ?? config.brandName;
    return (
      <a key={href} href={href} aria-current={current === href ? "page" : undefined}>
        {label}
      </a>
    );
  });
  return (
    <Header
      brand={<Brand name={config.brandName} logo={config.brandLogo} href="/" />}
      links={links}
      menuLabel={t.menuLabel}
    />
  );
}

/** Every published page lives in one footer group; groups come from config. */
export function SiteFooter({ config }: { config: SiteConfig }) {
  const note = config.footerNote;
  const groups = config.footerGroups ?? [];
  return (
    <Footer smallprint={<p>{note}</p>}>
      {groups.map((group) => (
        <div key={group.title} className="ss-footer-group">
          <h2 className="ss-footer-heading">{group.title}</h2>
          <ul className="ss-footer-links">
            {(group.links ?? []).map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Footer>
  );
}
