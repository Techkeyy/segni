// Live read-path check: npm run readcheck -- <qor1 address>
// Reads every transfer to the address from the real chain and runs the Segni tally on it.
import { readTransfers } from "../src/lib/chain";
import { tally } from "../src/lib/tally";

const addr = process.argv[2] ?? "qor1lzwj0fz45yne2u7xxfpztvcxg56wlaz28d2z9h";
const read = await readTransfers(addr);
console.log(`source=${read.source} endpoint=${read.endpoint}`);
console.log(`query=${read.query}`);
console.log(`node history: ${read.earliestHeight}..${read.latestHeight}; transfers read: ${read.transfers.length}`);
const t = tally(addr, read.transfers);
console.log(`petition=${t.petition ? t.petition.title : "none (no segni:v1 creation to this address)"} counted=${t.counted}`);
for (const r of t.rows.slice(0, 8)) {
  console.log(`${r.height} ${r.time} ${r.hash.slice(0, 10)}… from ${r.sender} ${r.amount}${r.denom} memo=${JSON.stringify(r.memo)} -> ${r.status} (${r.reason})`);
}
