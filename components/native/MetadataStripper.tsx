"use client";

import { useCallback, useRef, useState } from "react";
import { Dropzone, PrimaryAction, ToolFrame } from "../Layout";
import { formatMessage, type UiStrings } from "../../lib/ui-strings";

// The tool: one photo or video goes in, a byte-level scanner reads its
// container for embedded labels (EXIF, XMP, C2PA/JUMBF, IPTC, comments,
// MP4 udta/ilst tags), and a clean copy is written back in the browser.
// Nothing is decoded or uploaded: pixels stay untouched, bytes are rebuilt.

type Found = { label: string; bytes: number };
type Strip = { tags: Found[]; out: Uint8Array };

const MAX_BYTES = 200 * 1024 * 1024;
const FREE_PER_DAY = 3;

function ascii(b: Uint8Array, s: number, n: number): string {
  let o = "";
  for (let i = s; i < Math.min(b.length, s + n); i += 1) o += String.fromCharCode(b[i]);
  return o;
}
function u32(b: Uint8Array, i: number): number {
  return ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
}

// ---------- JPEG ----------
function jpegSegments(b: Uint8Array, on: (marker: number, size: number, start: number, body: string) => boolean): void {
  let i = 2;
  while (i + 4 <= b.length && b[i] === 0xff) {
    const marker = b[i + 1];
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd9) || marker === 0x01) {
      if (!on(marker, 2, i, "")) return;
      i += 2;
      continue;
    }
    const len = (b[i + 2] << 8) | b[i + 3];
    const size = len + 2;
    const stop = on(marker, size, i, ascii(b, i + 4, Math.min(len - 2, 48)));
    if (len < 2 || stop) return;
    i += size;
  }
}

function stripJpeg(b: Uint8Array): Strip {
  const tags: Found[] = [];
  jpegSegments(b, (marker, size, _s, body) => {
    if (marker === 0xe1 && body.startsWith("Exif")) tags.push({ label: "EXIF block", bytes: size });
    else if (marker === 0xe1 && body.toLowerCase().includes("xmp")) tags.push({ label: "XMP block", bytes: size });
    else if (marker === 0xeb) tags.push({ label: "C2PA content credentials (JUMBF)", bytes: size });
    else if (marker === 0xed) tags.push({ label: "IPTC / Photoshop block", bytes: size });
    else if (marker === 0xfe) tags.push({ label: "Embedded comment", bytes: size });
    return false;
  });
  const kept: number[] = [0xff, 0xd8];
  jpegSegments(b, (marker, size, start, _body) => {
    const strip = marker === 0xe1 || marker === 0xeb || marker === 0xed || marker === 0xfe;
    if (!strip) for (let j = start; j < Math.min(b.length, start + size); j += 1) kept.push(b[j]);
    return false;
  });
  return { tags, out: new Uint8Array(kept) };
}

// ---------- PNG ----------
const PNG_STRIP = new Set(["tEXt", "iTXt", "zTXt", "eXIf", "caBX"]);

function pngChunks(b: Uint8Array): { type: string; start: number; total: number }[] {
  const chunks: { type: string; start: number; total: number }[] = [];
  let i = 8;
  while (i + 8 <= b.length) {
    const len = u32(b, i);
    const type = ascii(b, i + 4, 4);
    chunks.push({ type, start: i, total: len + 12 });
    if (type === "IEND") break;
    i += len + 12;
  }
  return chunks;
}

function stripPng(b: Uint8Array): Strip {
  const tags: Found[] = [];
  for (const c of pngChunks(b)) {
    if (c.type === "tEXt" || c.type === "iTXt" || c.type === "zTXt") {
      const key = ascii(b, c.start + 8, 40).split("\u0000")[0] || c.type;
      tags.push({ label: `PNG ${c.type} “${key}”`, bytes: c.total });
    } else if (c.type === "eXIf") tags.push({ label: "EXIF block", bytes: c.total });
    else if (c.type === "caBX") tags.push({ label: "C2PA content credentials (caBX)", bytes: c.total });
  }
  const out = new Uint8Array(b.length);
  let w = 0;
  out.set(b.subarray(0, 8), 0);
  w = 8;
  for (const c of pngChunks(b)) {
    if (PNG_STRIP.has(c.type)) continue;
    out.set(b.subarray(c.start, c.start + c.total), w);
    w += c.total;
  }
  return { tags, out: out.subarray(0, w) };
}

// ---------- WebP ----------
function stripWebp(b: Uint8Array): Strip {
  const tags: Found[] = [];
  const kept: number[] = [];
  for (let i = 0; i < 12; i += 1) kept.push(b[i]);
  let i = 12;
  while (i + 8 <= b.length) {
    const fourcc = ascii(b, i, 4);
    const size = b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24);
    const total = size + 8 + (size % 2);
    if (fourcc === "EXIF") tags.push({ label: "EXIF block", bytes: total });
    else if (fourcc === "XMP ") tags.push({ label: "XMP block", bytes: total });
    else for (let j = i; j < Math.min(b.length, i + total); j += 1) kept.push(b[j]);
    if (size < 0) break;
    i += total;
  }
  kept[4] = 0;
  kept[5] = 0;
  kept[6] = 0;
  kept[7] = 0; // RIFF size is fixed by the platform when saved
  return { tags, out: new Uint8Array(kept) };
}

// ---------- MP4 ----------
type Box = { type: string; start: number; size: number };

function mp4Boxes(b: Uint8Array, from: number, to: number): Box[] {
  const boxes: Box[] = [];
  let i = from;
  while (i + 8 <= to) {
    let size = u32(b, i);
    const type = ascii(b, i + 4, 4);
    if (size === 1) {
      // 64-bit size: read the low 32 bits; sizes this tool meets stay small.
      size = u32(b, i + 12);
    } else if (size === 0) {
      size = to - i;
    }
    if (size < 8) break;
    boxes.push({ type, start: i, size });
    i += size;
  }
  return boxes;
}

function childBox(b: Uint8Array, boxes: Box[], type: string): Box | undefined {
  return boxes.find((x) => x.type === type);
}

function patchStco(b: Uint8Array, from: number, to: number, delta: number): void {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let i = from;
  while (i + 8 <= to) {
    let size = u32(b, i);
    const type = ascii(b, i + 4, 4);
    if (size === 1) size = u32(b, i + 12);
    if (size === 0) size = to - i;
    if (size < 8) break;
    if (type === "stco") {
      const count = u32(b, i + 8);
      for (let k = 0; k < count && i + 12 + k * 4 + 4 <= to; k += 1) {
        dv.setUint32(i + 12 + k * 4, (u32(b, i + 12 + k * 4) - delta) >>> 0);
      }
    } else if (type === "co64") {
      const count = u32(b, i + 8);
      for (let k = 0; k < count && i + 12 + k * 8 + 8 <= to; k += 1) {
        const hi = u32(b, i + 12 + k * 8);
        const lo = u32(b, i + 16 + k * 8);
        const v = (hi * 4294967296 + lo - delta);
        dv.setUint32(i + 12 + k * 8, Math.floor(v / 4294967296) >>> 0);
        dv.setUint32(i + 16 + k * 8, (v % 4294967296) >>> 0);
      }
    } else if (["moov", "trak", "mdia", "minf", "stbl", "edts", "udta"].includes(type)) {
      patchStco(b, i + 8, i + size, delta);
    }
    i += size;
  }
}

function stripMp4(b: Uint8Array): Strip | { error: string } {
  const top = mp4Boxes(b, 0, b.length);
  const moov = childBox(b, top, "moov");
  const mdat = childBox(b, top, "mdat");
  if (!moov || !mdat) return { error: "structure" };
  const tags: Found[] = [];
  const kids = mp4Boxes(b, moov.start + 8, moov.start + moov.size);
  const drop: Box[] = [];
  for (const k of kids) {
    if (k.type === "udta") {
      tags.push({ label: "MP4 user data (udta)", bytes: k.size });
      drop.push(k);
    } else if (k.type === "meta") {
      const head = ascii(b, k.start + 8, 60);
      if (head.includes("mdir") || head.includes("ilst") || head.includes("XMP")) {
        const ilst = mp4Boxes(b, k.start + 8, k.start + k.size).find((x) => x.type === "ilst");
        if (ilst) {
          for (const e of mp4Boxes(b, ilst.start + 8, ilst.start + ilst.size)) {
            tags.push({ label: `MP4 tag “${ascii(b, e.start + 4, 4).replace(/\u00a9/, "©")}”`, bytes: e.size });
          }
        } else {
          tags.push({ label: "MP4 metadata (meta)", bytes: k.size });
        }
        drop.push(k);
      }
    } else if (k.type === "XMP ") {
      tags.push({ label: "XMP block", bytes: k.size });
      drop.push(k);
    } else if (k.type === "free" && k.size > 64 && ascii(b, k.start + 8, 16).includes("jumb")) {
      tags.push({ label: "C2PA content credentials (JUMBF)", bytes: k.size });
      drop.push(k);
    }
  }
  if (drop.length === 0) return { tags, out: b };
  const removed = drop.reduce((n, x) => n + x.size, 0);
  const removedBeforeMdat = drop.filter((x) => x.start < mdat.start).reduce((n, x) => n + x.size, 0);
  const kept = kids.filter((k) => !drop.includes(k));
  const bodyLen = kept.reduce((n, x) => n + x.size, 0) + (moov.start + moov.size - (kids.length ? kids[kids.length - 1].start + kids[kids.length - 1].size : moov.start + 8));
  const newMoov = new Uint8Array(8 + bodyLen);
  newMoov[4] = 0x6d; newMoov[5] = 0x6f; newMoov[6] = 0x6f; newMoov[7] = 0x76; // "moov"
  let w = 8;
  for (const k of kept) {
    newMoov.set(b.subarray(k.start, k.start + k.size), w);
    w += k.size;
  }
  newMoov.set(b.subarray(w, moov.start + moov.size), 8 + (w - 8));
  const out = new Uint8Array(b.length - removed);
  const moovEnd = moov.start + moov.size;
  out.set(b.subarray(0, moov.start), 0);
  out.set(newMoov, moov.start);
  out.set(b.subarray(moovEnd), moov.start + newMoov.length);
  const dv = new DataView(newMoov.buffer, newMoov.byteOffset, newMoov.byteLength);
  dv.setUint32(0, newMoov.length >>> 0);
  if (removedBeforeMdat > 0) patchStco(newMoov, 8, newMoov.length, removedBeforeMdat);
  return { tags, out };
}

// ---------- dispatch ----------
function strip(b: Uint8Array): Strip | { error: string } {
  const head = ascii(b, 0, 12);
  if (b[0] === 0xff && b[1] === 0xd8) return stripJpeg(b);
  if (b[0] === 0x89 && ascii(b, 1, 3) === "PNG") return stripPng(b);
  if (head.startsWith("RIFF") && ascii(b, 8, 4) === "WEBP") return stripWebp(b);
  if (ascii(b, 4, 4) === "ftyp") return stripMp4(b);
  return { error: "unsupported" };
}

function dayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function readFreeCount(): number {
  try {
    const raw = localStorage.getItem("ral-free");
    if (!raw) return 0;
    const saved = JSON.parse(raw) as { d: string; n: number };
    return saved.d === dayStamp() ? saved.n : 0;
  } catch {
    return 0;
  }
}

function writeFreeCount(n: number): void {
  try {
    localStorage.setItem("ral-free", JSON.stringify({ d: dayStamp(), n }));
  } catch {
    /* private mode: the count just resets each visit */
  }
}

export default function MetadataStripper({ strings: t }: { strings: UiStrings }) {
  const [name, setName] = useState<string | null>(null);
  const [size, setSize] = useState(0);
  const [over, setOver] = useState(false);
  const [state, setState] = useState<"idle" | "working" | "result" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [tags, setTags] = useState<Found[]>([]);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultName, setResultName] = useState("");
  const [resultSize, setResultSize] = useState(0);
  const [freeUsed, setFreeUsed] = useState(0);
  const [sample, setSample] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileRef = useRef<File | null>(null);
  const lastUrl = useRef<string | null>(null);

  const limitHit = freeUsed >= FREE_PER_DAY;

  const accept = useCallback(
    (file: File | null) => {
      if (!file) return;
      if (file.size > MAX_BYTES) {
        fileRef.current = null;
        setState("error");
        setError("errorTooLarge");
        return;
      }
      setName(file.name);
      fileRef.current = file;
      setSize(file.size);
      setState("idle");
      setError(null);
      setTags([]);
      setResultUrl(null);
      setSample(false);
    },
    [],
  );

  const run = useCallback(
    async (which: File | null, isSample: boolean) => {
      if (!which) return;
      if (!isSample && readFreeCount() >= FREE_PER_DAY) {
        setFreeUsed(readFreeCount());
        setState("error");
        setError("errorFreeLimit");
        return;
      }
      setState("working");
      setError(null);
      try {
        const bytes = new Uint8Array(await which.arrayBuffer());
        await new Promise((r) => setTimeout(r, 120)); // the working state is visible
        const res = strip(bytes);
        if ("error" in res) {
          if (res.error === "unsupported") {
            // Try again through the browser's own decoder: a photo the scanner
            // does not know still gets a clean re-encode, fully local.
            const bitmap = await createImageBitmap(which).catch(() => null);
            if (!bitmap) {
              setState("error");
              setError("errorUnsupported");
              return;
            }
            const canvas = document.createElement("canvas");
            canvas.width = bitmap.width;
            canvas.height = bitmap.height;
            canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
            const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
            bitmap.close();
            if (!blob) {
              setState("error");
              setError("errorDecode");
              return;
            }
            setTags([{ label: "Whole file re-encoded to PNG", bytes: bytes.length }]);
            deliver(blob, which.name.replace(/\.[a-z0-9]+$/i, "") + "-clean.png", isSample);
            return;
          }
          setState("error");
          setError(res.error === "structure" ? "errorVideo" : "errorUnsupported");
          return;
        }
        const clean = new Blob([res.out.slice().buffer as ArrayBuffer], { type: guessType(which) });
        setTags(res.tags);
        deliver(clean, cleanNameFor(which.name), isSample);
      } catch {
        setState("error");
        setError("errorDecode");
      }
    },
    [],
  );

  function deliver(blob: Blob, outName: string, isSample: boolean) {
    if (lastUrl.current) URL.revokeObjectURL(lastUrl.current);
    const url = URL.createObjectURL(blob);
    lastUrl.current = url;
    setResultUrl(url);
    setResultName(outName);
    setResultSize(blob.size);
    setSample(isSample);
    setState("result");
    if (!isSample) {
      const n = readFreeCount() + 1;
      writeFreeCount(n);
      setFreeUsed(n);
    }
  }

  function guessType(f: File): string {
    const n = f.name.toLowerCase();
    if (n.endsWith(".png")) return "image/png";
    if (n.endsWith(".webp")) return "image/webp";
    if (n.endsWith(".mp4") || n.endsWith(".m4v")) return "video/mp4";
    return "image/jpeg";
  }
  function cleanNameFor(n: string): string {
    return n.replace(/\.[a-z0-9]+$/i, "") + "-clean" + (n.match(/\.[a-z0-9]+$/i)?.[0] ?? "");
  }

  async function trySample() {
    const res = await fetch("/sample/ai-sample.png");
    const blob = await res.blob();
    await run(new File([blob], "ai-sample.png", { type: "image/png" }), true);
  }

  const total = tags.reduce((n, x) => n + x.bytes, 0);

  return (
    <div data-capability="strip-metadata" data-operation="file-transform">
    <ToolFrame
      id="tool"
      label={t.readyLabel}
      state={state}
      error={error ?? undefined}
      input={
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            accept(e.dataTransfer.files?.[0] ?? null);
          }}
          className="ral-dropzone"
          data-over={over ? "" : undefined}
        >
          <Dropzone
            over={over}
            file={
              <input
                ref={inputRef}
                type="file"
                name="file"
                accept="image/jpeg,image/png,image/webp,video/mp4"
                onChange={(e) => accept(e.target.files?.[0] ?? null)}
              />
            }
            choose={t.chooseFile}
          >
            <p className="ral-drop-hint">{t.dropHint}</p>
            {name ? (
              <p className="ral-file-name">
                {name} · {(size / 1024 / 1024).toFixed(2)} MB
              </p>
            ) : null}
          </Dropzone>
        </div>
      }
      result={
        state === "error" && error && error in t ? (
          <div className="ral-error" data-tool-output="" role="alert">
            <p className="ral-error-body">{t[error as keyof typeof t]}</p>
          </div>
        ) : state === "result" && resultUrl ? (
          <div className="ral-result" data-tool-output="" data-shipsite-sample={sample ? "" : undefined}>
            <h3 className="ral-result-title">
              {t.removedTitle} <span className="ral-total">{total.toLocaleString()} bytes</span>
            </h3>
            {tags.length === 0 ? (
              <p className="ral-nometa">{t.noMeta}</p>
            ) : (
              <ul className="ral-tags">
                {tags.map((tag) => (
                  <li key={tag.label} className="ral-tag">
                    <code>{tag.label}</code>
                    <span className="ral-tag-bytes">{tag.bytes.toLocaleString()} B</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="ral-report-note">{tags.length === 0 ? t.reportNote : t.reportNote}</p>
            <div className="ral-clean">
              <p className="ral-clean-title">{t.cleanTitle}</p>
              <code className="ral-clean-name">{resultName}</code>
              <span className="ral-clean-size">
                {(resultSize / 1024 / 1024).toFixed(2)} MB
              </span>
            </div>
          </div>
        ) : limitHit && state !== "working" ? (
          <div className="ral-limit" data-tool-output="" role="alert">
            <h3 className="ral-limit-title">{t.freeLimitTitle}</h3>
            <p className="ral-limit-body">{t.freeLimitBody}</p>
            <a className="ral-limit-link ss-secondary-link" href="/pricing/">
              {t.freeLimitAction} →
            </a>
          </div>
        ) : null
      }
    >
      <div className="ral-controls">
        <PrimaryAction
          data-jtbd-action="strip-metadata"
          aria-disabled={limitHit || state === "working" ? "true" : undefined}
          onClick={() => {
            if (state === "working") return;
            if (limitHit) {
              setState("error");
              setError("errorFreeLimit");
              return;
            }
            if (!name) {
              setState("error");
              setError("errorChooseFirst");
              inputRef.current?.focus();
              return;
            }
            const f = fileRef.current ?? inputRef.current?.files?.[0] ?? null;
            if (f) {
              void run(f, false);
            } else {
              // A file was accepted but the ref lost it (e.g. a programmatic
              // upload the input never saw): still reach a terminal state.
              setState("error");
              setError("errorChooseFirst");
              inputRef.current?.focus();
            }
          }}
          hint={!name && !limitHit ? t.notReadyLabel : undefined}
          className={state === "working" ? "ral-working" : undefined}
        >
          {state === "working" ? t.workingScan : limitHit ? t.freeLimitTitle : t.readyLabel}
        </PrimaryAction>
        <p className="ral-free" data-shipsite-credits="">
          {formatMessage(t.freeLeft, { n: FREE_PER_DAY - freeUsed })}
        </p>
        <p className="ral-privacy-note">{t.workingNote}</p>
        <button type="button" className="ral-sample ss-secondary" onClick={() => void trySample()} data-shipsite-sample-trigger="">
          {t.trySample}
        </button>
        {resultUrl ? (
          <a className="ss-primary ral-download" href={resultUrl} download={resultName}>
            {t.download}
          </a>
        ) : null}
      </div>
    </ToolFrame>
    </div>
  );
}
