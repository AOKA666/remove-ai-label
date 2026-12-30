"use client";
// The owner's analytics tags (lib/site-config.json, key analyticsTags),
// mounted once in the rendered body (components/PageRenderer.tsx). Renders
// nothing: in a useEffect on the production build only it reads
// siteConfig.analyticsTags and appends each tag to document.head, writing
// every vendor's bootstrap as ordinary code, never as script text.
// The tag ids here are public identifiers (owner-accounts.md), never secrets.
import { useEffect } from "react";
import siteConfig from "../lib/site-config.json";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string } | string;
};

export default function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (siteConfig as { analyticsTags?: AnalyticsTags }).analyticsTags;
    if (!tags || typeof tags !== "object") return;
    const head = document.head;
    const added = (script: HTMLScriptElement) => {
      if (head.querySelector(`script[src="${script.src}"]`)) return;
      script.async = true;
      head.appendChild(script);
    };
    const w = window as unknown as Record<string, unknown>;

    if (typeof tags.ga4 === "string" && tags.ga4) {
      const dl = (w.dataLayer as unknown[]) || [];
      w.dataLayer = dl;
      w.gtag = function gtag() {
        dl.push(arguments);
      };
      const g = w.gtag as (...a: unknown[]) => void;
      g("js", new Date());
      g("config", tags.ga4);
      const s = document.createElement("script");
      s.src = `https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`;
      added(s);
    }

    if (typeof tags.clarity === "string" && tags.clarity) {
      const clarity =
        (w.clarity as ((...a: unknown[]) => void) | undefined) ||
        function clarity(...args: unknown[]) {
          const c = w.clarity as { q?: unknown[] } | undefined;
          c!.q = c!.q || [];
          c!.q!.push(args);
        };
      w.clarity = clarity;
      const s = document.createElement("script");
      s.src = `https://www.clarity.ms/tag/${tags.clarity}`;
      added(s);
    }

    if (typeof tags.gtm === "string" && tags.gtm) {
      const dl = (w.dataLayer as unknown[]) || [];
      w.dataLayer = dl;
      dl.push({ "gtm.start": Date.now(), event: "gtm.js" });
      const s = document.createElement("script");
      s.src = `https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`;
      added(s);
    }

    if (typeof tags.cloudflare === "string" && tags.cloudflare) {
      const s = document.createElement("script");
      s.src = "https://static.cloudflareinsights.com/beacon.min.js";
      s.setAttribute("data-cf-beacon", JSON.stringify({ token: tags.cloudflare }));
      added(s);
    }

    const plausible = typeof tags.plausible === "string" ? { src: tags.plausible } : tags.plausible;
    if (plausible && typeof plausible.src === "string" && plausible.src) {
      try {
        if (new URL(plausible.src).protocol !== "https:") return;
      } catch {
        return;
      }
      const s = document.createElement("script");
      s.src = plausible.src;
      s.defer = true;
      if (plausible.domain) s.setAttribute("data-domain", plausible.domain);
      added(s);
    }
  }, []);
  return null;
}
