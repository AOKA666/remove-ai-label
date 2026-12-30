import { HeroTool, Section, Points, Faq, Closing, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import MetadataStripper from "./MetadataStripper";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// Home: the tool first, then the page's sections in the order the copy fixes
// them, ending back at the tool.
export function HomePage({ content, config }: NativeRouteProps) {
  const lang = config.language ?? "en";
  const t = uiStringsFor(lang);
  const primary = content.ctas?.[0];
  const closingHref = "#tool";
  return (
    <>
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={config} />
      <main id="main">
        <HeroTool
          title={content.h1 ?? content.title}
          intro={content.heroText}
          id="tool"
        >
          <MetadataStripper strings={t} />
        </HeroTool>

        {content.sections.map((s) => (
          <Section key={s.id} id={`tool-${s.id}`} title={s.title} lead={s.body ? <>{inline(s.body)}</> : undefined}>
            {s.id === "tool-support" ? (
              <table>
                <caption className="ss-vh">Metadata fields this tool removes, by source</caption>
                <thead>
                  <tr><th scope="col">Field</th><th scope="col">Written by</th><th scope="col">Status</th></tr>
                </thead>
                <tbody>
                  <tr><th scope="row">C2PA content credentials (JUMBF)</th><td>Adobe, OpenAI and other generators</td><td>Removed</td></tr>
                  <tr><th scope="row">XMP and IPTC AI tags</th><td>Editing apps and cameras</td><td>Removed</td></tr>
                  <tr><th scope="row">EXIF camera, time and location</th><td>The capturing device</td><td>Removed</td></tr>
                  <tr><th scope="row">Video provenance block</th><td>AI video tools</td><td>Removed</td></tr>
                </tbody>
              </table>
            ) : null}
            {s.items && s.items.length > 0 ? (
              <Points
                items={s.items.map((it, i) => ({
                  key: `${s.id}-${i}`,
                  title: it.title ? <>{inline(it.title)}</> : undefined,
                  text: <>{inline(it.body)}</>,
                }))}
              />
            ) : null}
          </Section>
        ))}

        {content.faq && content.faq.length > 0 ? (
          <Faq
            items={content.faq.map((f, i) => ({
              key: `faq-${i}`,
              question: <>{inline(f.question)}</>,
              answer: <>{inline(f.answer)}</>,
            }))}
          />
        ) : null}

        <Closing
          id="closing"
          title="Strip the labels from your file"
          line={undefined}
          action={<a className="ss-primary" href={closingHref}>{primary?.label ?? "Clean a file now"}</a>}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export default HomePage;
