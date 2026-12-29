import type { NativeRouteProps } from "@/components/native/registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section } from "@/components/Layout";
import { Inline } from "@/lib/inline";
import { ContactForm } from "./ContactForm";

export default function ContactPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={config} />
      <main id="main" className="legal-main">
        <header className="ss-section ss-lines legal-head">
          <div className="ss-container">
            <h1>{content.h1}</h1>
            <p className="legal-lede"><Inline text={content.heroText} /></p>
            <div className="contact-form-wrap">
              <ContactForm />
            </div>
          </div>
        </header>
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
          </Section>
        ))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
