import { sha256 } from "@noble/hashes/sha2.js";

const enc = new TextEncoder();
const dec = new TextDecoder();

export const MAX_TEXT_BYTES = 1400; // keeps the share link near 2000 characters

/** Canonical letter text: LF newlines, no leading or trailing whitespace on the whole text. */
export function normalizeText(s: string): string {
  return s.replace(/\r\n?/g, "\n").trim();
}

export function hashText(s: string): string {
  return Array.from(sha256(enc.encode(normalizeText(s))), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function textMatches(text: string, hash: string): boolean {
  return hashText(text) === hash.toLowerCase();
}

export function toB64Url(s: string): string {
  let bin = "";
  for (const b of enc.encode(s)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromB64Url(s: string): string | null {
  try {
    const pad = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
    const bin = atob(pad);
    return dec.decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

export function buildShareLink(origin: string, address: string, text: string, height?: number): string {
  const q = new URLSearchParams({ x: toB64Url(normalizeText(text)) });
  if (height) q.set("b", String(height));
  return `${origin}/#/p/${address}?${q.toString()}`;
}

export interface Route {
  route: "home" | "new" | "demo" | "petition";
  address?: string;
  text?: string;
  height?: number;
}

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#\/?/, "");
  const [path, query = ""] = h.split("?");
  const parts = path.split("/").filter(Boolean);
  const q = new URLSearchParams(query);
  if (parts[0] === "p" && parts[1]) {
    const x = q.get("x");
    const b = Number(q.get("b"));
    return { route: "petition", address: parts[1], text: x ? fromB64Url(x) ?? undefined : undefined, height: b > 0 ? b : undefined };
  }
  if (parts[0] === "demo") return { route: "demo" };
  if (parts[0] === "new") return { route: "new" };
  return { route: "home" };
}
