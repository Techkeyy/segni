import { useMemo } from "react";
import { deriveAddress } from "../lib/address";
import { encodeCreate, encodeSign } from "../lib/memo";
import { hashText } from "../lib/text";
import { tally } from "../lib/tally";
import type { RawTransfer } from "../lib/types";
import type { ReadResult } from "../lib/chain";
import { Counter, Letter, ProofButton, SignBox, Signatures, fmtDate } from "./parts";

const ORG = "qor1szl40n4ty089rg9wcg0tgrhmeeyjeywjgr4y6c";
const NONCE = "5e91c0de77aa";
export const DEMO_TEXT = `To the maintainers of the wallets and exchanges we all depend on,

Keys signed only with classical cryptography will be forgeable the day a large enough quantum computer exists. Anything signed today can be forged then, including the records we are asked to trust for years.

We ask you to publish a dated plan to move every account to hybrid signatures, classical plus post-quantum, before that day, and to tell your users where you stand.

Signed, the undersigned.`;

function demoTransfers(addr: string): { transfers: RawTransfer[]; closes: number } {
  const closes = Date.parse("2026-11-28T00:00:00Z") / 1000;
  let h = 11000000;
  const mk = (sender: string, memo: string, time: string): RawTransfer => ({
    hash: (h.toString(16) + "A".repeat(64)).slice(0, 64).toUpperCase(), height: h++ * 1, time, sender, recipient: addr, amount: "1", denom: "uqor", memo,
  });
  const acct = (n: number) => `qor1${(n.toString(36).repeat(40)).slice(0, 38)}`;
  return {
    closes,
    transfers: [
      mk(ORG, encodeCreate({ t: "Move wallets to hybrid keys before Q-Day", h: hashText(DEMO_TEXT), g: 10, c: closes, n: NONCE }), "2026-11-20T09:00:00Z"),
      mk(acct(1), encodeSign("Amara Okafor"), "2026-11-21T10:12:00Z"),
      mk(acct(2), encodeSign("Jonas Weber"), "2026-11-21T14:40:00Z"),
      mk(acct(3), encodeSign("Mei Tanaka"), "2026-11-22T08:05:00Z"),
      mk(acct(2), encodeSign("Jonas W. (again)"), "2026-11-22T09:30:00Z"),
      mk(acct(4), "hello from a script", "2026-11-23T11:00:00Z"),
      mk(acct(5), encodeSign("Priya Raman"), "2026-11-25T17:20:00Z"),
      mk(acct(6), encodeSign("Tomás Silva"), "2026-11-27T22:10:00Z"),
      mk(acct(7), encodeSign("Too late to count"), "2026-11-29T08:00:00Z"),
    ],
  };
}

export function DemoView() {
  const addr = useMemo(() => deriveAddress(ORG, NONCE), []);
  const { t, read } = useMemo(() => {
    const d = demoTransfers(addr);
    const read: ReadResult = { transfers: d.transfers, source: "rest", endpoint: "sample data, not read from the chain", query: "sample", checkedAt: new Date().toISOString() };
    return { t: tally(addr, d.transfers), read };
  }, [addr]);
  const p = t.petition!;
  return (
    <div className="page grid">
      <div className="main">
        <div className="notice"><strong>Sample petition.</strong> Not on the chain: it shows how a real one reads, including a duplicate, an unreadable memo and a late signature. Real petitions come from a share link.</div>
        <Letter p={p} text={DEMO_TEXT} />
        <Signatures tally={t} demo />
      </div>
      <aside className="side">
        <Counter n={t.counted} goal={p.goal} />
        <p className="muted small">Closed {fmtDate(p.closes)}.</p>
        <SignBox p={p} tally={t} onSigned={() => {}} demo />
        <ProofButton tally={t} read={read} text={DEMO_TEXT} demo />
      </aside>
    </div>
  );
}
