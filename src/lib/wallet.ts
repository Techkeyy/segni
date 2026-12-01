import { CHAIN_ID } from "./chain";

const enc = new TextEncoder();

function varint(n: number): number[] {
  const out: number[] = [];
  while (n > 127) { out.push((n & 127) | 128); n = Math.floor(n / 128); }
  out.push(n);
  return out;
}
const str = (field: number, s: string): number[] => {
  const b = Array.from(enc.encode(s));
  return [(field << 3) | 2, ...varint(b.length), ...b];
};

/** protobuf bytes of cosmos.bank.v1beta1.MsgSend with one coin. */
export function encodeMsgSend(from: string, to: string, amount: string, denom = "uqor"): Uint8Array {
  const coin = [...str(1, denom), ...str(2, amount)];
  return Uint8Array.from([...str(1, from), ...str(2, to), (3 << 3) | 2, ...varint(coin.length), ...coin]);
}

interface NativeProvider {
  capabilities?: string[];
  enable(chainId: string): Promise<void>;
  getKey(chainId: string): Promise<{ bech32Address: string }>;
  signAndBroadcast(req: { chainId: string; messages: { typeUrl: string; value: Uint8Array }[]; memo?: string; gasLimit?: number }): Promise<{ txHash: string; code?: number; height?: number | string; shield?: string; rawLog?: string }>;
}

export const getProvider = (): NativeProvider | null => ((window as any).qorex?.native as NativeProvider) ?? null;

/** Open this exact page inside the QoreX app's dApp browser (phone). */
export const qorexBrowseLink = (url: string) => `https://link.qore.network/browse?url=${encodeURIComponent(url)}`;

export async function connect(): Promise<string> {
  const p = getProvider();
  if (!p) throw new Error("QoreX was not found in this browser.");
  if (p.capabilities && !p.capabilities.includes("signAndBroadcast")) throw new Error("Please update QoreX to a version that supports signAndBroadcast.");
  await p.enable(CHAIN_ID);
  return (await p.getKey(CHAIN_ID)).bech32Address;
}

/** One hybrid-signed MsgSend of 1 uqor with a memo. QoreX adds the ML-DSA-87 layer. */
export async function sendDust(from: string, to: string, memo: string) {
  const p = getProvider();
  if (!p) throw new Error("QoreX was not found in this browser.");
  const res = await p.signAndBroadcast({
    chainId: CHAIN_ID,
    messages: [{ typeUrl: "/cosmos.bank.v1beta1.MsgSend", value: encodeMsgSend(from, to, "1") }],
    memo,
    gasLimit: 300000,
  });
  if (res.code && Number(res.code) !== 0) throw new Error(`The chain rejected the transaction (code ${res.code}). ${res.rawLog ?? ""}`.trim());
  return res;
}

export function friendlyWalletError(e: unknown): string {
  const m = (e as any)?.message ?? String(e);
  if ((e as any)?.code === 4001 || /reject/i.test(m)) return "You declined the request in QoreX.";
  if (/chain/i.test(m) && /active|mismatch|network/i.test(m)) return `${m} Switch QoreX to the testnet (qorechain-diana) in its network settings.`;
  return m;
}
