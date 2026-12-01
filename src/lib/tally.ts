import { deriveAddress } from "./address";
import { decodeCreate, decodeSign, type CreateFields } from "./memo";
import type { Petition, RawTransfer, Row, Tally } from "./types";

const atLeastOne = (amount: string) => {
  try {
    return BigInt(amount || "0") >= 1n;
  } catch {
    return false;
  }
};

/**
 * Builds the petition and the signature list from transfers to one address.
 * `transfers` must be in chain order (height, then index in block).
 *
 * Rules:
 * - The creation is the first transfer whose memo is a valid segni:v1 AND whose
 *   sender re-derives the address from the nonce in the memo. Nobody else can pass
 *   that check, so it proves the organiser sent it. It is not a signature.
 * - A signature needs memo `segni:s:<name>`, denom uqor, amount >= 1, and must come after the creation.
 * - One count per sender. Later transfers from the same sender: "duplicate".
 * - Block time after the close time: "late", not counted.
 * - Anything else: "unreadable".
 */
export function tally(address: string, transfers: RawTransfer[]): Tally {
  let petition: Petition | null = null;
  const rows: Row[] = [];
  const seen = new Set<string>();

  for (const t of transfers) {
    const create: CreateFields | null = petition ? null : decodeCreate(t.memo);
    if (create && t.denom === "uqor" && atLeastOne(t.amount) && deriveAddress(t.sender, create.n) === address) {
      petition = {
        title: create.t, textHash: create.h, goal: create.g, closes: create.c, nonce: create.n,
        organiser: t.sender, address, id: t.hash, height: t.height, time: t.time,
      };
      rows.push({ ...t, status: "creation", reason: "Petition created by the organiser" });
      continue;
    }
    const name = decodeSign(t.memo);
    if (!petition) { rows.push({ ...t, status: "unreadable", reason: "Not part of a valid petition (no creation before it)" }); continue; }
    if (name === null) { rows.push({ ...t, status: "unreadable", reason: "Memo is not a readable signature" }); continue; }
    if (t.denom !== "uqor" || !atLeastOne(t.amount)) { rows.push({ ...t, name, status: "unreadable", reason: "Not a transfer of uqor" }); continue; }
    if (Date.parse(t.time) / 1000 > petition.closes) { rows.push({ ...t, name, status: "late", reason: "Signed after the petition closed, not counted" }); continue; }
    if (seen.has(t.sender)) { rows.push({ ...t, name, status: "duplicate", reason: "Same account already signed, counted once" }); continue; }
    seen.add(t.sender);
    rows.push({ ...t, name, status: "counted", reason: "Counted" });
  }
  return { petition, rows, counted: seen.size };
}
