import { sha256 } from "@noble/hashes/sha2.js";
import { bech32 } from "@scure/base";

const enc = new TextEncoder();
export const PREFIX = "qor";

/**
 * Petition address: first 20 bytes of sha256("segni:petition:" + organiser + ":" + nonce),
 * bech32 with the qor prefix. Nobody holds a private key for it.
 */
export function deriveAddress(organiser: string, nonce: string): string {
  const digest = sha256(enc.encode(`segni:petition:${organiser}:${nonce}`)).slice(0, 20);
  return bech32.encode(PREFIX, bech32.toWords(digest));
}

export function isQorAddress(a: string): boolean {
  try {
    const d = bech32.decode(a as `${string}1${string}`);
    return d.prefix === PREFIX && bech32.fromWords(d.words).length === 20;
  } catch {
    return false;
  }
}

export function randomNonce(): string {
  const b = new Uint8Array(6);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

export const shortAddr = (a: string) => `${a.slice(0, 8)}…${a.slice(-6)}`;
