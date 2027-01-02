import type { ReactNode } from "react";
import type { NativeRouteProps } from "./registry";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { Section } from "../Layout";
import { Inline } from "../../lib/inline";

// /how-it-works/: the approved guide rendered from content/how-it-works.json
// with the site's shared chrome, so the registered route prerenders instead of
// failing with native_route_missing. The copy is untouched.
export default function HowItWorksPage({ content, config }: NativeRouteProps): ReactNode {
  const primaryCta = content.ctas?.[0];
  return (
    <>
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={config} />
      <main id="main" className="legal-main">
        <header className="ss-section ss-lines legal-head">
          <div className="ss-container">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="legal-lede"><Inline text={content.heroText} /></p> : null}
          </div>
        </header>
        {content.sections.map((s) => (
          <Section key={s.id} id={s.id} title={s.title} lead={s.body ? <Inline text={s.body} /> : undefined}>
            {s.items?.length ? (
              <ul className="legal-list">
                {s.items.map((it) => (
                  <li key={it.title}>
                    <strong>{it.title}</strong>
                    <span>
                      <Inline text={it.body} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            {s.steps?.length ? (
              <ol className="legal-list">
                {s.steps.map((step) => (
                  <li key={step.title}>
                    <strong>{step.title}</strong>
                    <span>
                      <Inline text={step.body} />
                    </span>
                  </li>
                ))}
              </ol>
            ) : null}
          </Section>
        ))}
        {content.faq?.length ? (
          <Section id="faq" title="Questions">
            <dl className="ss-faq">
              {content.faq.map((f) => (
                <div key={f.question}>
                  <dt>{f.question}</dt>
                  <dd>
                    <Inline text={f.answer} />
                  </dd>
                </div>
              ))}
            </dl>
          </Section>
        ) : null}
        {primaryCta ? (
          <p className="legal-cta">
            <a className="ss-primary" href={primaryCta.href}>{primaryCta.label}</a>
          </p>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
