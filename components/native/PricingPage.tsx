import type { ReactNode } from "react";
import type { PageContent, SiteConfig } from "@/lib/content";
import { LegalDoc } from "./LegalDoc";

const TIER_BY_TITLE: Record<string, { product: string; offer: string }> = {
  "Pro — $6/month · Recommended": { product: "pro", offer: "pro-monthly" },
  "Pro yearly — $5/month": { product: "pro-annual", offer: "pro-annual" },
  "10-File Pass — $3.99": { product: "pack-10", offer: "pack-10" },
  "50-File Pass — $9.99": { product: "pack-50", offer: "pack-50" },
};

// Pricing: the approved sections in order (LegalDoc renders them with the
// kit's Section), with the plans section injected between the opening and
// the rest. Sales are paused, so each paid card names that plainly.
export function PricingPage({
  content,
  config,
}: {
  content: PageContent;
  config: SiteConfig;
}): ReactNode {
  const plans = content.sections.find((s) => s.id === "plans");
  const rest = content.sections.filter((s) => s.id !== "plans");

  const mid = plans ? (
    <section id="plans" aria-labelledby="plans-title" className="ss-section ss-lines">
      <div className="ss-container">
        <div className="ss-head">
          <h2 id="plans-title">{plans.title}</h2>
        </div>
        <div className="ss-body">
          <div className="ss-flow">
            {plans.body ? <p className="prose">{plans.body}</p> : null}
            <div className="plans-grid">
              {plans.items!.map((it) => {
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
          </div>
        </div>
      </div>
    </section>
  ) : null;

  return (
    <LegalDoc content={{ ...content, sections: rest }} config={config} mid={mid}>
    </LegalDoc>
  );
}
