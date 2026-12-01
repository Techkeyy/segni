# Segni

Petitions and open letters whose signatures nobody can fake and whose text nobody can quietly edit.

Each signature is one hybrid-signed (secp256k1 + ML-DSA-87) native QoreChain transaction sent from the QoreX wallet. The page builds its count and signer list only by reading the chain. There is no database and no backend. Built for the QoreChain "Build Before Q-Day" fest, Quantum Pass track. Runs on the **testnet** (`qorechain-diana`).

## Why

Petition sites keep the count themselves, so they can remove or add names without telling you (fake signers appeared on the 2023 AI "pause" letter, and mass removals have hit other petitions). A letter that people sign now is a record kept for years, and a record signed only with classical keys can be forged once quantum computers arrive. Segni makes the record a set of public transactions that anyone can re-read, each carrying a post-quantum signature.

## How it works

1. **Create.** The organiser writes a title, a letter, a goal and a closing time. Their wallet derives a petition address and sends 1 uqor to it with the memo `segni:v1:{"t":title,"h":sha256(letter),"g":goal,"c":closeUnix,"n":nonce}`. That transaction's hash is the petition id.
2. **Share.** The letter text lives in the share link (`/#/p/<address>?x=<base64url text>&b=<height>`), not on the chain. The page hashes it and compares it to `h`: "Text matches the signed hash", or a loud mismatch.
3. **Sign.** A supporter sends 1 uqor to the same address with the memo `segni:s:<display name>` (60 characters at most). Memos stay within QoreX's 256-byte limit.
4. **Read.** One query lists everything sent to the address: `GET /cosmos/tx/v1beta1/txs?query=transfer.recipient='<address>'` (REST), with CometBFT `tx_search` as fallback. Both return memo, sender, height and the `PQCHybridSignature` extension. The page tallies from that.

**Petition address.** The first 20 bytes of `sha256("segni:petition:" + organiser + ":" + nonce)`, encoded as a `qor1…` bech32 address. The creation memo contains the nonce, so anyone can recompute the address from the sender. A creation counts only if its sender re-derives the address, so nobody but the organiser can forge one. The first valid creation wins. Nobody holds a key for this address.

**Tally rules.**
- The creation is not a signature.
- One count per sending account. Later signatures from the same account: "duplicate, counted once".
- Signed in a block after the close time: "late, not counted".
- Memo is not a `segni:s:` name, or the transfer is not at least 1 uqor: "unreadable".
- Rows are never hidden. Each links to its transaction in the explorer (`https://explore.qore.network/tx/<HASH>?network=testnet`; switch the explorer to Testnet if it says not found).

**Download proof.** A JSON snapshot: petition fields, the letter hash check, every transfer with tx hash, height, sender, memo and status, and the query used. It survives node pruning.

**If the chain can't be reached** the page says "Can't reach QoreChain, last checked hh:mm" and never shows 0. If a petition predates the node's earliest block, it says history is no longer on this node.

## Honest limits

- **One wallet is not one person.** Segni counts accounts. It cannot tell a person from several wallets.
- **Public nodes prune.** The public node keeps history from a certain block (about 8.79M when this was written). Download the proof file for anything you want to keep.
- **Testnet only.** Nothing here has legal or political weight.
- **The dust is unspendable.** Each signature and each creation leaves 1 uqor in an address with no key. Fees (about 0.06 QOR) go to the chain as usual.
- The organiser cannot delete or change a signature or the letter, but can stop promoting the link.

## Run locally

```bash
npm install
npm run dev                    # http://localhost:5173
npm test                       # unit tests (vitest)
npm run build
npm run readcheck -- qor1...   # read an address from the live chain and tally it
```

Use npm, or `pnpm --ignore-workspace` if a stray `pnpm-workspace.yaml` sits in your home folder.

The browser reads `https://api-testnet.qore.host` directly (it sends CORS headers), then `/lcd` (a Vercel rewrite to the same node), then CometBFT RPC at `https://rpc-testnet.qore.host`. To sign you need the QoreX extension (desktop) or QoreX's in-app browser (phone), switched to testnet, with some faucet QOR.

## Layout

```
src/lib/address.ts   petition address derivation
src/lib/memo.ts      segni:v1 / segni:s memo encode and decode
src/lib/text.ts      letter normalise, SHA-256 check, share link
src/lib/tally.ts     tally rules (creation, duplicate, late, unreadable)
src/lib/chain.ts     REST + CometBFT readers, explorer links
src/lib/wallet.ts    QoreX window.qorex.native signAndBroadcast (bank MsgSend)
src/lib/proof.ts     proof snapshot
src/pages/           Home, Create, PetitionView, DemoView
tests/               unit tests and real chain fixtures
```

## Kits and credits

- **create-qorechain-dapp** (`fullstack-web` template, testnet preset) scaffolded the project (Vite + React + TypeScript).
- **QoreX** `window.qorex.native` dApp provider for signing and broadcasting.
- QoreChain public REST and CometBFT RPC, and the QoreChain explorer.
- `@noble/hashes` and `@scure/base` for SHA-256 and bech32. Fonts: Newsreader, Instrument Sans, Caveat (Google Fonts).

## Licence

MIT
