import type { ReactNode } from "react";
import type { PageContent, SiteConfig } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section } from "@/components/Layout";
import { Inline } from "@/lib/inline";

type Block =
  | { kind: "p"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: string[] };

/** Split sanitized prose into paragraphs and bullet/numbered list blocks. */
function proseBlocks(body: string): Block[] {
  const out: Block[] = [];
  for (const block of (body ?? "").split(/\n{2,}/)) {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    if (lines.every((line) => /^-\s+/.test(line))) {
      out.push({ kind: "ul", items: lines.map((line) => line.replace(/^-\s+/, "")) });
    } else if (lines.every((line) => /^\d+[.)]\s+/.test(line))) {
      out.push({ kind: "ol", items: lines.map((line) => line.replace(/^\d+[.)]\s+/, "")) });
    } else {
      out.push({ kind: "p", text: block });
    }
  }
  return out;
}

function Prose({ body }: { body: string }): ReactNode {
  return (
    <div className="prose">
      {proseBlocks(body).map((block, i) => {
        if (block.kind === "p") return <p key={i}><Inline text={block.text} /></p>;
        if (block.kind === "ul") {
          return (
            <ul key={i} className="legal-list">
              {block.items.map((item, j) => (
                <li key={j}><span><Inline text={item} /></span></li>
              ))}
            </ul>
          );
        }
        return (
          <ol key={i} className="legal-list ss-steps">
            {block.items.map((item, j) => (
              <li key={j}><span><Inline text={item} /></span></li>
            ))}
          </ol>
        );
      })}
    </div>
  );
}

export default function HowItWorksPage({
  content,
  config,
}: {
  route: unknown;
  content: PageContent;
  config: SiteConfig;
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
          </div>
        </header>
        {content.sections.map((s) => (
          <Section key={s.id} id={s.id} title={s.title}>
            {s.body ? <Prose body={s.body} /> : null}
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
          <Section id="get-started">
            <p className="legal-cta">
              <a className="ss-primary" href={content.ctas[0].href}>
                {content.ctas[0].label}
              </a>
            </p>
          </Section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
