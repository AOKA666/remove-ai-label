import type { ReactNode } from "react";
import type { PageContent, SiteConfig } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section } from "@/components/Layout";
import { Inline } from "@/lib/inline";

export function LegalDoc({
  content,
  config,
  children,
  mid,
}: {
  content: PageContent;
  config: SiteConfig;
  children?: ReactNode;
  mid?: ReactNode;
}): ReactNode {
  return (
    <>
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={config} />
      <main id="main" className="legal-main">
        <header className="ss-section ss-lines legal-head">
          <div className="ss-container">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="legal-lede"><Inline text={content.heroText} /></p> : null}
          {children}
          </div>
        </header>
        {mid}
          {content.sections.map((s) => (
            <Section key={s.id} id={s.id} title={s.title}>
              {s.body ? (
                <div className="prose">
                  <p>
                    <Inline text={s.body} />
                  </p>
                </div>
              ) : null}
              {s.items ? (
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
              {s.table ? (
                <figure className="ss-table-wrap">
                  <table className="ss-table">
                    <caption>{s.table.caption}</caption>
                    <thead>
                      <tr>
                        {s.table.columns.map((c) => (
                          <th key={c} scope="col">{c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {s.table.rows.map((r, i) => (
                        <tr key={i}>
                          {r.cells.map((c, j) => (
                            <td key={j}>{c}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {s.table.lastCheckedAt ? (
                    <figcaption>
                      Checked <time dateTime={s.table.lastCheckedAt}>{s.table.lastCheckedAt}</time> against the live pricing.
                    </figcaption>
                  ) : null}
                </figure>
              ) : null}
            </Section>
          ))}
          {content.faq && content.faq.length > 0 ? (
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
          {content.ctas && content.ctas.length > 0 ? (
            <p className="legal-cta">
              <a className="ss-primary" href={content.ctas[0].href}>
                {content.ctas[0].label}
              </a>
            </p>
          ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
