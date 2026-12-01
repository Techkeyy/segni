export const CREATE_PREFIX = "segni:v1:";
export const SIGN_PREFIX = "segni:s:";
export const MEMO_MAX_BYTES = 256; // QoreX limit
export const TITLE_MAX = 100;
export const NAME_MAX = 60;

const enc = new TextEncoder();
export const byteLen = (s: string) => enc.encode(s).length;
const chars = (s: string) => Array.from(s).length;
// eslint-disable-next-line no-control-regex
const CONTROL = new RegExp("[\u0000-\u001f\u007f-\u009f\u2028\u2029]");

export interface CreateFields {
  t: string; // title
  h: string; // sha256 hex of letter text
  g: number; // goal
  c: number; // close, unix seconds
  n: string; // nonce (hex), part of the address derivation
}

export function encodeCreate(f: CreateFields): string {
  const t = f.t.trim();
  if (!t || chars(t) > TITLE_MAX) throw new Error(`Title must be 1 to ${TITLE_MAX} characters.`);
  if (CONTROL.test(t)) throw new Error("Title cannot contain line breaks.");
  if (!/^[0-9a-f]{64}$/.test(f.h)) throw new Error("Bad text hash.");
  if (!Number.isInteger(f.g) || f.g < 1 || f.g > 10_000_000) throw new Error("Goal must be a whole number from 1 to 10,000,000.");
  if (!Number.isInteger(f.c) || f.c < 1) throw new Error("Bad closing time.");
  if (!/^[0-9a-f]{8,16}$/.test(f.n)) throw new Error("Bad nonce.");
  const memo = CREATE_PREFIX + JSON.stringify({ t, h: f.h, g: f.g, c: f.c, n: f.n });
  if (byteLen(memo) > MEMO_MAX_BYTES) throw new Error(`Title is too long for the ${MEMO_MAX_BYTES}-byte memo (${byteLen(memo)} bytes). Shorten it.`);
  return memo;
}

export function decodeCreate(memo: string): CreateFields | null {
  if (!memo.startsWith(CREATE_PREFIX)) return null;
  try {
    const o = JSON.parse(memo.slice(CREATE_PREFIX.length));
    if (!o || typeof o !== "object" || Array.isArray(o)) return null;
    const { t, h, g, c, n } = o as Record<string, unknown>;
    if (typeof t !== "string" || !t.trim() || chars(t) > TITLE_MAX || CONTROL.test(t)) return null;
    if (typeof h !== "string" || !/^[0-9a-f]{64}$/.test(h)) return null;
    if (typeof g !== "number" || !Number.isInteger(g) || g < 1 || g > 10_000_000) return null;
    if (typeof c !== "number" || !Number.isInteger(c) || c < 1) return null;
    if (typeof n !== "string" || !/^[0-9a-f]{8,16}$/.test(n)) return null;
    return { t, h, g, c, n };
  } catch {
    return null;
  }
}

export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

export function encodeSign(name: string): string {
  const n = cleanName(name);
  if (!n) throw new Error("Enter the name to show next to your signature.");
  if (chars(n) > NAME_MAX) throw new Error(`Name must be ${NAME_MAX} characters or fewer.`);
  if (CONTROL.test(n)) throw new Error("Name cannot contain control characters.");
  const memo = SIGN_PREFIX + n;
  if (byteLen(memo) > MEMO_MAX_BYTES) throw new Error("Name is too long for the memo.");
  return memo;
}

/** Returns the display name, or null if the memo is not a readable signature. */
export function decodeSign(memo: string): string | null {
  if (!memo.startsWith(SIGN_PREFIX)) return null;
  const raw = memo.slice(SIGN_PREFIX.length);
  if (CONTROL.test(raw)) return null;
  const n = cleanName(raw);
  if (!n || chars(n) > NAME_MAX) return null;
  return n;
}
