"use client";

import { useState } from "react";
import type { ReactNode } from "react";

export function ContactForm(): ReactNode {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setStatus("Sending…");
    const post = () =>
      fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") ?? ""),
          message: String(data.get("message") ?? ""),
        }),
      });
    try {
      let res = await post();
      if (res.status === 429) {
        setStatus("Sending… (retrying)");
        await new Promise((r) => setTimeout(r, 2500));
        res = await post();
      }
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && body.ok) {
        setStatus("Message stored. A reply usually comes within a few days.");
        form.reset();
      } else {
        setStatus(body.error ? `Could not store the message: ${body.error}` : "Could not store the message. Please try again.");
      }
    } catch {
      setStatus("Could not reach the server. Please try again.");
    }
    setBusy(false);
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={onSubmit}>
      <label htmlFor="contact-email">Your email</label>
      <input id="contact-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
      <label htmlFor="contact-message">Message</label>
      <textarea id="contact-message" name="message" required rows={7} placeholder="What you cleaned, what happened, and what you expected." />
      <button className="ss-primary" type="submit" disabled={busy} aria-busy={busy}>
        {busy ? "Sending…" : "Send message"}
      </button>
      <p data-shipsite-status role="status" aria-live="polite" className="contact-status">
        {status}
      </p>
    </form>
  );
}
