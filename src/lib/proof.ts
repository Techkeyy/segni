import { CHAIN_ID, explorerTx, type ReadResult } from "./chain";
import type { Tally } from "./types";

/** Self-contained snapshot, so the record survives node pruning. */
export function buildProof(t: Tally, read: ReadResult, letterText: string | undefined, textMatchesHash: boolean | undefined) {
  const p = t.petition;
  return {
    format: "segni-proof/1",
    exportedAt: new Date().toISOString(),
    chainId: CHAIN_ID,
    petition: p && {
      id: p.id, address: p.address, organiser: p.organiser, nonce: p.nonce, title: p.title,
      textSha256: p.textHash, goal: p.goal, closesUnix: p.closes, closesIso: new Date(p.closes * 1000).toISOString(),
      createdHeight: p.height, createdTime: p.time,
    },
    letter: letterText === undefined ? null : { text: letterText, matchesSignedHash: textMatchesHash === true },
    counted: t.counted,
    read: { source: read.source, endpoint: read.endpoint, query: read.query, checkedAt: read.checkedAt, nodeEarliestHeight: read.earliestHeight ?? null, nodeLatestHeight: read.latestHeight ?? null },
    rules: "One count per sending account (first wins). Signatures after closesUnix are late and not counted. Memo must be segni:s:<name>. Creation is valid only if sha256('segni:petition:'+organiser+':'+nonce)[0..20] bech32(qor) equals the address.",
    transfers: t.rows.map((r) => ({
      status: r.status, reason: r.reason, name: r.name ?? null, sender: r.sender, recipient: r.recipient,
      amount: `${r.amount}${r.denom}`, memo: r.memo, height: r.height, time: r.time, txHash: r.hash, explorer: explorerTx(r.hash),
    })),
  };
}

export function downloadJson(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
