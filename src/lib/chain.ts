import type { RawTransfer } from "./types";

export const CHAIN_ID = "qorechain-diana";
export const REST_BASES = ["https://api-testnet.qore.host", "/lcd"]; // /lcd is the same-origin proxy (vercel.json)
export const RPC_BASE = "https://rpc-testnet.qore.host";
export const EXPLORER = "https://explore.qore.network";

export const explorerTx = (hash: string) => `${EXPLORER}/tx/${hash.toUpperCase()}?network=testnet`;

export interface ReadResult {
  transfers: RawTransfer[];
  source: "rest" | "rpc";
  endpoint: string;
  query: string;
  earliestHeight?: number;
  latestHeight?: number;
  checkedAt: string; // ISO
}

const PAGE = 100;
const MAX_PAGES = 50; // 5,000 transfers per petition read

async function getJson(url: string, ms = 20000): Promise<any> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error(`${r.status} from ${url.split("?")[0]}`);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

export const recipientQuery = (address: string) => `transfer.recipient='${address}'`;

/** Pull MsgSend transfers to `address` out of a REST GetTxsEvent response. */
export function parseRestTxs(address: string, json: any): RawTransfer[] {
  const out: RawTransfer[] = [];
  const txs: any[] = json?.txs ?? [];
  const resps: any[] = json?.tx_responses ?? [];
  txs.forEach((tx, i) => {
    const r = resps[i];
    if (!r || Number(r.code) !== 0) return;
    for (const m of tx?.body?.messages ?? []) {
      if (m?.["@type"] !== "/cosmos.bank.v1beta1.MsgSend" || m.to_address !== address) continue;
      const coin = m.amount?.[0] ?? { denom: "", amount: "0" };
      out.push({
        hash: String(r.txhash).toUpperCase(), height: Number(r.height), time: r.timestamp,
        sender: m.from_address, recipient: m.to_address, amount: String(coin.amount), denom: coin.denom,
        memo: String(tx.body.memo ?? ""),
      });
    }
  });
  return out;
}

async function readRest(base: string, address: string): Promise<{ transfers: RawTransfer[]; query: string }> {
  const q = recipientQuery(address);
  const transfers: RawTransfer[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const url = `${base}/cosmos/tx/v1beta1/txs?query=${encodeURIComponent(q)}&order_by=ORDER_BY_ASC&limit=${PAGE}&page=${page}`;
    const j = await getJson(url);
    if (!Array.isArray(j?.txs)) throw new Error("Unexpected REST response");
    transfers.push(...parseRestTxs(address, j));
    if (j.txs.length < PAGE) break;
  }
  return { transfers, query: `GET ${base}/cosmos/tx/v1beta1/txs?query=${q}&order_by=ORDER_BY_ASC` };
}

// ---- CometBFT fallback -------------------------------------------------------

function readVarint(b: Uint8Array, p: number): [number, number] {
  let v = 0, shift = 0;
  for (;;) {
    const x = b[p++];
    v += (x & 0x7f) * 2 ** shift;
    if (!(x & 0x80)) return [v, p];
    shift += 7;
  }
}

/** Memo (TxBody field 2) from a base64 TxRaw. */
export function memoFromRawTx(b64: string): string {
  const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const field = (buf: Uint8Array, want: number): Uint8Array | null => {
    let p = 0;
    while (p < buf.length) {
      let tag: number;
      [tag, p] = readVarint(buf, p);
      const wire = tag & 7, num = tag >> 3;
      if (wire === 2) {
        let len: number;
        [len, p] = readVarint(buf, p);
        if (num === want) return buf.slice(p, p + len);
        p += len;
      } else if (wire === 0) [, p] = readVarint(buf, p);
      else if (wire === 1) p += 8;
      else if (wire === 5) p += 4;
      else return null;
    }
    return null;
  };
  const body = field(raw, 1);
  const memo = body ? field(body, 2) : null;
  return memo ? new TextDecoder().decode(memo) : "";
}

export function parseRpcTx(address: string, t: any, time: string): RawTransfer | null {
  if (Number(t?.tx_result?.code) !== 0) return null;
  for (const ev of t.tx_result.events ?? []) {
    if (ev.type !== "transfer") continue;
    const a: Record<string, string> = {};
    for (const at of ev.attributes ?? []) a[at.key] = at.value;
    if (a.recipient !== address) continue;
    const m = /^(\d+)(.+)$/.exec(a.amount ?? "");
    if (!m) continue;
    return {
      hash: String(t.hash).toUpperCase(), height: Number(t.height), time, sender: a.sender, recipient: address,
      amount: m[1], denom: m[2], memo: memoFromRawTx(t.tx),
    };
  }
  return null;
}

async function readRpc(address: string): Promise<{ transfers: RawTransfer[]; query: string }> {
  const q = `"${recipientQuery(address)}"`;
  const hits: any[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const j = (await getJson(`${RPC_BASE}/tx_search?query=${encodeURIComponent(q)}&order_by=%22asc%22&per_page=${PAGE}&page=${page}`)).result;
    if (!Array.isArray(j?.txs)) throw new Error("Unexpected RPC response");
    hits.push(...j.txs);
    if (j.txs.length < PAGE) break;
  }
  const times = new Map<number, string>();
  for (const h of new Set(hits.map((t) => Number(t.height)))) {
    times.set(h, (await getJson(`${RPC_BASE}/block?height=${h}`)).result.block.header.time);
  }
  const transfers = hits.flatMap((t) => { const r = parseRpcTx(address, t, times.get(Number(t.height))!); return r ? [r] : []; });
  return { transfers, query: `GET ${RPC_BASE}/tx_search?query=${q}&order_by="asc"` };
}

export async function nodeHeights(): Promise<{ earliest?: number; latest?: number }> {
  try {
    const s = (await getJson(`${RPC_BASE}/status`, 8000)).result.sync_info;
    return { earliest: Number(s.earliest_block_height), latest: Number(s.latest_block_height) };
  } catch {
    return {};
  }
}

/** Reads every transfer to `address`. Throws when no endpoint can be reached. */
export async function readTransfers(address: string): Promise<ReadResult> {
  const errors: string[] = [];
  const attempts: Array<[string, "rest" | "rpc", () => Promise<{ transfers: RawTransfer[]; query: string }>]> = [
    ...REST_BASES.map((b) => [b, "rest", () => readRest(b, address)] as [string, "rest", () => Promise<{ transfers: RawTransfer[]; query: string }>]),
    [RPC_BASE, "rpc", () => readRpc(address)],
  ];
  for (const [endpoint, source, run] of attempts) {
    try {
      const [r, h] = await Promise.all([run(), nodeHeights()]);
      return { ...r, source, endpoint, earliestHeight: h.earliest, latestHeight: h.latest, checkedAt: new Date().toISOString() };
    } catch (e) {
      errors.push(`${endpoint}: ${(e as Error).message}`);
    }
  }
  throw new Error(errors.join(" | "));
}
