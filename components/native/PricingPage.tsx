import type { ReactNode } from "react";
import type { PageContent, SiteConfig } from "@/lib/content";
import { LegalDoc } from "./LegalDoc";

const TIER_BY_TITLE: Record<string, { product: string; offer: string }> = {
  "Pro — $6/month · Recommended": { product: "pro", offer: "pro-monthly" },
  "Pro yearly — $5/month": { product: "pro-annual", offer: "pro-annual" },
  "10-File Pass — $3.99": { product: "pack-10", offer: "pack-10" },
  "50-File Pass — $9.99": { product: "pack-50", offer: "pack-50" },
};

// Pricing: the approved sections in order, with each paid card's own
// checkout link. The entry offer (10-File Pass, $3.99) is named in the
// opening paragraph's copy; the cards keep the contract's numbers.
export function PricingPage({
  content,
  config,
}: {
  content: PageContent;
  config: SiteConfig;
}): ReactNode {
  const plans = content.sections.find((s) => s.id === "plans");
  const rest = content.sections.filter((s) => s.id !== "plans");

  return (
    <LegalDoc content={{ ...content, sections: [] }} config={config}>
      {content.sections[0] && content.sections[0].id === "opening" ? (
        <p className="prose pricing-lede">{content.sections[0].body}</p>
      ) : null}
      {plans ? (
        <section id="plans" className="pricing-plans">
          <h2>{plans.title}</h2>
          {plans.body ? <p className="prose">{plans.body}</p> : null}
          <div className="plans-grid">
            {plans!.items!.map((it) => {
              const tier = TIER_BY_TITLE[it.title];
              return (
                <div
                  key={it.title}
                  className={tier && tier.product === "pro" ? "plan-card plan-card--lead" : "plan-card"}
                >
                  <h3>{it.title}</h3>
                  <p className="plan-body">{it.body}</p>
                  {tier ? (
                    <span className="plan-closed">
                      Sales are paused — start free today
                    </span>
                  ) : (
                    <a className="ss-secondary plan-cta" href="/">
                      Start free
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
      {rest.map((s) => (
        <section key={s.id} id={s.id} className="pricing-section">
          <h2>{s.title}</h2>
          {s.body ? <p className="prose">{s.body}</p> : null}
          {s.table ? (
            <figure className="ss-table-wrap">
              <table className="ss-table">
                <caption>{s.table.caption}</caption>
                <thead>
                  <tr>
                    {s.table.columns.map((c) => (
                      <th key={c} scope="col">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {s.table.rows.map((r, i) => (
                    <tr key={i}>
                      {r.cells.map((c, j) => (
                        <td key={j}>{j === 0 ? <strong>{c}</strong> : c}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {s.table.lastCheckedAt ? (
                <figcaption>
                  Checked{" "}
                  <time dateTime={s.table.lastCheckedAt}>{s.table.lastCheckedAt}</time>{" "}
                  against the live pricing.
                </figcaption>
              ) : null}
            </figure>
          ) : null}
        </section>
      ))}
      <p className="legal-cta">
        <a className="ss-primary" href="/">
          {content.ctas?.[0]?.label ?? "Start cleaning free"}
        </a>
      </p>
    </LegalDoc>
  );
}
