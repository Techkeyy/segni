import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { deriveAddress, isQorAddress } from "../src/lib/address";
import { decodeCreate, decodeSign, encodeCreate, encodeSign, byteLen, MEMO_MAX_BYTES } from "../src/lib/memo";
import { buildShareLink, hashText, parseHash, textMatches, MAX_TEXT_BYTES } from "../src/lib/text";
import { tally } from "../src/lib/tally";
import { memoFromRawTx, parseRestTxs, parseRpcTx } from "../src/lib/chain";
import { encodeMsgSend } from "../src/lib/wallet";
import type { RawTransfer } from "../src/lib/types";

const ORG = "qor1szl40n4ty089rg9wcg0tgrhmeeyjeywjgr4y6c";
const NONCE = "a1b2c3d4e5f6";
const ADDR = deriveAddress(ORG, NONCE);
const LETTER = "We the undersigned ask for hybrid keys before Q-Day.";
const H = hashText(LETTER);
const CLOSE = Date.parse("2026-12-10T00:00:00Z") / 1000;

describe("address derivation", () => {
  it("is deterministic, 20-byte qor bech32", () => {
    expect(ADDR).toBe(deriveAddress(ORG, NONCE));
    expect(ADDR.startsWith("qor1")).toBe(true);
    expect(isQorAddress(ADDR)).toBe(true);
    expect(isQorAddress(ORG)).toBe(true);
  });
  it("changes with organiser and nonce", () => {
    expect(deriveAddress(ORG, "00000000")).not.toBe(ADDR);
    expect(deriveAddress("qor1lzwj0fz45yne2u7xxfpztvcxg56wlaz28d2z9h", NONCE)).not.toBe(ADDR);
  });
  it("rejects wrong prefix or garbage", () => {
    expect(isQorAddress("cosmos1abc")).toBe(false);
    expect(isQorAddress("nope")).toBe(false);
  });
});

describe("memo encode/decode", () => {
  const f = { t: "Hybrid keys before Q-Day", h: H, g: 100, c: CLOSE, n: NONCE };
  it("round-trips a creation memo", () => {
    const m = encodeCreate(f);
    expect(m.startsWith("segni:v1:")).toBe(true);
    expect(byteLen(m)).toBeLessThanOrEqual(MEMO_MAX_BYTES);
    expect(decodeCreate(m)).toEqual(f);
  });
  it("fits a 100-character ASCII title in 256 bytes", () => {
    expect(byteLen(encodeCreate({ ...f, t: "x".repeat(100) }))).toBeLessThanOrEqual(256);
  });
  it("rejects over-long or multi-byte-overflowing titles", () => {
    expect(() => encodeCreate({ ...f, t: "x".repeat(101) })).toThrow();
    expect(() => encodeCreate({ ...f, t: "é".repeat(100) })).toThrow(/memo/);
  });
  it("rejects bad creation memos on decode", () => {
    expect(decodeCreate("segni:v1:{nope")).toBeNull();
    expect(decodeCreate("segni:v1:[]")).toBeNull();
    expect(decodeCreate(`segni:v1:${JSON.stringify({ ...f, h: "zz" })}`)).toBeNull();
    expect(decodeCreate(`segni:v1:${JSON.stringify({ ...f, g: 0 })}`)).toBeNull();
    expect(decodeCreate("hello")).toBeNull();
  });
  it("round-trips signatures and cleans names", () => {
    expect(decodeSign(encodeSign("  Ada   Lovelace "))).toBe("Ada Lovelace");
    expect(decodeSign(encodeSign("Zoë 小明"))).toBe("Zoë 小明");
  });
  it("rejects bad names", () => {
    expect(() => encodeSign("")).toThrow();
    expect(() => encodeSign("a".repeat(61))).toThrow();
    expect(decodeSign("segni:s:")).toBeNull();
    expect(decodeSign("segni:s:   ")).toBeNull();
    expect(decodeSign("segni:s:a\u0007b")).toBeNull();
    expect(decodeSign("segni:s:" + "a".repeat(61))).toBeNull();
    expect(decodeSign("pay:alice")).toBeNull();
  });
});

describe("letter text hash check", () => {
  it("matches the signed hash, ignoring newline style and edge whitespace", () => {
    expect(textMatches(LETTER, H)).toBe(true);
    expect(textMatches(`\n${LETTER}  \r\n`, H)).toBe(true);
    expect(textMatches("a\r\nb", hashText("a\nb"))).toBe(true);
  });
  it("flags any edit", () => {
    expect(textMatches(LETTER + "!", H)).toBe(false);
    expect(textMatches(LETTER.replace("hybrid", "classical"), H)).toBe(false);
  });
  it("share link round-trips unicode text and fits the cap", () => {
    const text = "Čau svete. 你好\nLine two";
    const link = buildShareLink("https://segni-ebon.vercel.app", ADDR, text, 12345);
    const r = parseHash(link.slice(link.indexOf("#")));
    expect(r).toMatchObject({ route: "petition", address: ADDR, text, height: 12345 });
    const max = buildShareLink("https://segni-ebon.vercel.app", ADDR, "a".repeat(MAX_TEXT_BYTES), 11078509);
    expect(max.length).toBeLessThanOrEqual(2000);
  });
  it("parses other routes", () => {
    expect(parseHash("").route).toBe("home");
    expect(parseHash("#/new").route).toBe("new");
    expect(parseHash("#/demo").route).toBe("demo");
  });
});

let h = 1000;
const tx = (sender: string, memo: string, time: string, extra: Partial<RawTransfer> = {}): RawTransfer => ({
  hash: `HASH${h}`, height: h++, time, sender, recipient: ADDR, amount: "1", denom: "uqor", memo, ...extra,
});
const create = (sender = ORG, time = "2026-12-01T10:00:00Z") =>
  tx(sender, encodeCreate({ t: "Hybrid keys before Q-Day", h: H, g: 3, c: CLOSE, n: NONCE }), time);

describe("tally rules", () => {
  it("reads the creation and counts signatures from distinct accounts", () => {
    const t = tally(ADDR, [create(), tx("qor1a", encodeSign("Ann"), "2026-12-02T00:00:00Z"), tx("qor1b", encodeSign("Bo"), "2026-12-03T00:00:00Z")]);
    expect(t.petition?.title).toBe("Hybrid keys before Q-Day");
    expect(t.petition?.id).toBe("HASH1000");
    expect(t.petition?.organiser).toBe(ORG);
    expect(t.counted).toBe(2);
    expect(t.rows.map((r) => r.status)).toEqual(["creation", "counted", "counted"]);
  });
  it("counts a sender once; later ones are duplicates", () => {
    const t = tally(ADDR, [create(), tx("qor1a", encodeSign("Ann"), "2026-12-02T00:00:00Z"), tx("qor1a", encodeSign("Ann again"), "2026-12-03T00:00:00Z")]);
    expect(t.counted).toBe(1);
    expect(t.rows[2].status).toBe("duplicate");
    expect(t.rows[2].reason).toMatch(/counted once/);
  });
  it("marks signatures after close as late and not counted", () => {
    const t = tally(ADDR, [create(), tx("qor1a", encodeSign("Ann"), "2026-12-10T00:00:01Z")]);
    expect(t.counted).toBe(0);
    expect(t.rows[1].status).toBe("late");
  });
  it("a late signature does not use up the sender's slot, and on-time first wins", () => {
    const t = tally(ADDR, [create(), tx("qor1a", encodeSign("Ann"), "2026-12-05T00:00:00Z"), tx("qor1a", encodeSign("Ann"), "2026-12-11T00:00:00Z")]);
    expect(t.rows.map((r) => r.status)).toEqual(["creation", "counted", "late"]);
  });
  it("marks unparseable memos unreadable", () => {
    const t = tally(ADDR, [create(), tx("qor1a", "hello", "2026-12-02T00:00:00Z"), tx("qor1b", "segni:s:", "2026-12-02T00:00:00Z"), tx("qor1c", "segni:s:Cy", "2026-12-02T00:00:00Z", { denom: "uatom" })]);
    expect(t.counted).toBe(0);
    expect(t.rows.slice(1).map((r) => r.status)).toEqual(["unreadable", "unreadable", "unreadable"]);
  });
  it("organiser creation is not a signature, but the organiser may sign once", () => {
    const t = tally(ADDR, [create(), tx(ORG, encodeSign("The organiser"), "2026-12-02T00:00:00Z")]);
    expect(t.counted).toBe(1);
  });
  it("rejects a forged creation memo from someone who is not the organiser", () => {
    const forged = tx("qor1mallory", encodeCreate({ t: "Fake", h: H, g: 1, c: CLOSE, n: NONCE }), "2026-12-01T09:00:00Z");
    const t = tally(ADDR, [forged, create(), tx("qor1a", encodeSign("Ann"), "2026-12-02T00:00:00Z")]);
    expect(t.petition?.title).toBe("Hybrid keys before Q-Day");
    expect(t.rows[0].status).toBe("unreadable");
    expect(t.counted).toBe(1);
  });
  it("first valid creation wins; a second one is not a signature", () => {
    const t = tally(ADDR, [create(), tx(ORG, encodeCreate({ t: "Edited", h: H, g: 1, c: CLOSE, n: NONCE }), "2026-12-02T00:00:00Z")]);
    expect(t.petition?.title).toBe("Hybrid keys before Q-Day");
    expect(t.rows[1].status).toBe("unreadable");
  });
  it("has no petition when no valid creation exists", () => {
    const t = tally(ADDR, [tx("qor1a", encodeSign("Ann"), "2026-12-02T00:00:00Z")]);
    expect(t.petition).toBeNull();
    expect(t.counted).toBe(0);
  });
});

describe("chain parsing against real responses", () => {
  const rest = JSON.parse(readFileSync("tests/fixtures/rest.json", "utf8"));
  it("parses REST txs: memo, sender, height, hash, time", () => {
    const to = rest.txs[0].body.messages[0].to_address;
    const rows = parseRestTxs(to, rest);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0]).toMatchObject({ memo: "mzk:test-fund:pay-swap-phone", sender: "qor1szl40n4ty089rg9wcg0tgrhmeeyjeywjgr4y6c", height: 11074974, denom: "uqor" });
    expect(rows[0].hash).toMatch(/^[0-9A-F]{64}$/);
    expect(rest.txs[0].body.extension_options[0]["@type"]).toBe("/qorechain.pqc.v1.PQCHybridSignature");
  });
  it("parses a CometBFT tx_search hit, decoding the memo from the raw tx", () => {
    const hit = JSON.parse(readFileSync("tests/fixtures/rpc.json", "utf8"));
    expect(memoFromRawTx(hit.tx)).toBe("mzk:test-fund:pay-swap-phone");
    const r = parseRpcTx("qor1lzwj0fz45yne2u7xxfpztvcxg56wlaz28d2z9h", hit, "2026-12-01T07:26:54Z");
    expect(r).toMatchObject({ height: 11074974, memo: "mzk:test-fund:pay-swap-phone", sender: "qor1szl40n4ty089rg9wcg0tgrhmeeyjeywjgr4y6c", amount: "61000000" });
  });
  it("a real transfer memo is unreadable to Segni, not an error", () => {
    const to = rest.txs[0].body.messages[0].to_address;
    const rows = parseRestTxs(to, rest);
    const t = tally(to, rows);
    expect(t.petition).toBeNull();
    expect(t.rows.every((r) => r.status === "unreadable")).toBe(true);
  });
});

describe("MsgSend encoding", () => {
  it("encodes from, to and a 1 uqor coin as protobuf", () => {
    const b = encodeMsgSend(ORG, ADDR, "1");
    expect(b[0]).toBe(0x0a);
    const s = new TextDecoder().decode(b);
    expect(s).toContain(ORG);
    expect(s).toContain(ADDR);
    expect(Array.from(b.slice(-11))).toEqual([0x1a, 0x09, 0x0a, 0x04, 0x75, 0x71, 0x6f, 0x72, 0x12, 0x01, 0x31]);
  });
});
