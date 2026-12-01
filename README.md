# Segni

**Petitions and open letters nobody can pad, forge or quietly edit.** Every signature is a hybrid-signed (secp256k1 + ML-DSA-87) transaction on QoreChain, and the page builds its count only from what it reads back from the chain.

**[Demo video](https://youtu.be/HpPLyTKLB34)** · **[Live app](https://segni-ebon.vercel.app)** · **[A real petition, read live](https://segni-ebon.vercel.app/#/p/qor16624e98e30qjhavv328chjye29xke700yp4626?b=11079256)** · **[Proof: two QoreX accounts](proofs/OWNER_TEST.md)** · **[Repo](https://github.com/Techkeyy/segni)**

![Segni home page: a letter being signed, with a seal tick next to each name](docs/screenshots/hero.png)

> *"Is this list real, or did the organiser just type the number?"*

Segni is for anyone who writes an open letter and wants readers to trust the count: campaigners, maintainers, communities. Built for the QoreChain **Build Before Q-Day** fest, Quantum Pass track. It runs on the **testnet** (`qorechain-diana`).

## Proof in 30 seconds

1. Open the **[real petition](https://segni-ebon.vercel.app/#/p/qor16624e98e30qjhavv328chjye29xke700yp4626?b=11079256)**. It shows 2 of 2 signed, built from four transactions: two extra names from one wallet are listed as "duplicate, counted once".
2. Re-count it yourself, no Segni code involved:
   ```bash
   curl -s "https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=transfer.recipient='qor16624e98e30qjhavv328chjye29xke700yp4626'&order_by=ORDER_BY_ASC"
   ```
3. Open any transaction in the explorer. It opens on Mainnet, so switch it to **Testnet** (top right); the links use Cosmos tx hashes.

| What | Explorer link (switch the explorer to **Testnet**, top right) |
|---|---|
| Petition creation tx | [`6F8C1A6B…7939D`](https://explore.qore.network/tx/6F8C1A6B2E01217634C5D7D17D7EE7B26AA893685C5B225421B4C8C9FD87939D?network=testnet) |
| Signature 1 (account A, counted) | [`31D7FF81…CF86C`](https://explore.qore.network/tx/31D7FF81C9240B87F45B09F623AB79B980408DCD1377B65AFE720A297AFCF86C?network=testnet) |
| Signature 4 (account B, counted) | [`AF7D1971…49F89F`](https://explore.qore.network/tx/AF7D19710C95F32F8D4DBA5F8EBC36BD9C85A8BC9AAE4BBE728DC9D92349F89F?network=testnet) |

Every one of those transactions carries `/qorechain.pqc.v1.PQCHybridSignature` (ML-DSA-87 next to secp256k1), checked by REST read-back. The full table is in [`proofs/OWNER_TEST.md`](proofs/OWNER_TEST.md). The link carries the letter text, and the page shows "Text matches the signed hash".

## Why this exists

Petition sites keep the count themselves, so they can add, remove or reword without telling you:

- The UK Parliament petitions site removed about 77,000 fraudulent signatures from the 2016 second-referendum petition ([ITV News](https://www.itv.com/news/2016-06-26/parliament-petitions-committee-removes-over-70-000-fraudulent-signatures)).
- A Change.org petition for Travis Scott at Coachella reached about 70,000 signatures in three days, and over 60,000 were reported fraudulent ([Billboard](https://www.billboard.com/music/rb-hip-hop/travis-scott-coachella-petition-1235023650/)).
- The 2023 AI "pause" letter listed fake signers, including names impersonating Sam Altman, Xi Jinping and Yann LeCun ([Vice](https://www.vice.com/en/article/the-open-letter-to-stop-dangerous-ai-race-is-a-huge-mess/)).

In each case you can only trust the organiser. Segni moves the record out of their hands:

```
  classic petition site                  Segni
  ---------------------                  -----
  organiser's database -> count          QoreChain (public transactions)
        |                                     |
    "trust us"                       anyone re-reads the same query
                                     one signature = one hybrid-signed tx
```

A record people sign now is read for years, and a record protected only by classical keys can be forged once quantum computers arrive. Each Segni signature also carries a post-quantum ML-DSA-87 signature.

## How it works

1. **Create.** The organiser's wallet derives a petition address and sends 1 uqor to it with the memo
   `segni:v1:{"t":title,"h":sha256(letter),"g":goal,"c":closeUnix,"n":nonce}`. That transaction's hash is the petition id.
2. **Share.** The letter text lives in the share link (`/#/p/<address>?x=<base64url text>&b=<creation block>`), not on the chain. The page hashes it and compares it to `h`: "Text matches the signed hash", or a loud mismatch.
3. **Sign.** A supporter sends 1 uqor to the same address with the memo `segni:s:<display name>` (60 characters at most, inside QoreX's 256-byte memo limit).
4. **Read.** One query lists everything sent to the address, and the page tallies from that:

   ```
   GET /cosmos/tx/v1beta1/txs?query=transfer.recipient='<address>'&order_by=ORDER_BY_ASC
   ```

   CometBFT `tx_search` is the fallback. Both return memo, sender, height and the `PQCHybridSignature` extension.

**Petition address.** The first 20 bytes of `sha256("segni:petition:" + organiser + ":" + nonce)`, as a `qor1…` bech32 address. The creation memo contains the nonce, so anyone can recompute the address from the sender. A creation counts only if its sender re-derives the address, so nobody but the organiser can forge one. The first valid creation wins. Nobody holds a key for this address.

**Tally rules.** The creation is not a signature. One count per sending account; later ones from the same account are "duplicate, counted once". A transfer in a block after the close time is "late, not counted". A memo that is not a `segni:s:` name, or a transfer under 1 uqor, is "unreadable". Rows are never hidden, and each links to its transaction.

**Download proof.** A JSON snapshot of the petition, the letter hash check, and every transfer with tx hash, height, sender, memo and status. It survives node pruning.

![Editing one word of the letter turns the fingerprint red: No longer the letter that was signed](docs/screenshots/change-one-word.png)

The home page has this as a live box: edit the letter and the SHA-256 fingerprint stops matching.

| Live petition | Create | Phone (390 x 844) |
|---|---|---|
| ![Petition page: the letter and a signing sheet](docs/screenshots/petition.png) | ![Create page](docs/screenshots/create.png) | ![Mobile home page](docs/screenshots/mobile.png) |

## Quantum Pass gates

| Gate | Where it is met |
|---|---|
| Scaffold with create-qorechain-dapp | Project created with `create-qorechain-dapp` 0.14.0 (`fullstack-web` template, testnet preset); Vite + React + TypeScript, `@qorechain/sdk` in `package.json` |
| Connect QoreX | `src/lib/wallet.ts` uses `window.qorex.native` to connect and `signAndBroadcast` a bank `MsgSend` |
| Deploy on testnet | [segni-ebon.vercel.app](https://segni-ebon.vercel.app) reading `qorechain-diana` |
| A hybrid-signed tx read back | The [owner test](proofs/OWNER_TEST.md): create + 4 signatures, each with `PQCHybridSignature`, read back by REST |

## How I tried to break it

The first seven rows are unit tests in `tests/lib.test.ts` (26 tests, some against saved real chain responses). The last two are page states I checked by hand.

| Input | Result |
|---|---|
| Same wallet signs twice | Both rows shown, counted once ("duplicate, counted once") |
| Signature in a block after the close time | "late, not counted" |
| Memo that isn't `segni:s:` | "unreadable", never counted |
| A fake creation memo sent by someone else | Ignored unless its sender re-derives the address |
| A second valid creation | The first valid one wins |
| Letter text changed by one character | Hash mismatch, loud warning on the page |
| REST and RPC response shapes | Parsed from real saved responses, same result |
| Chain unreachable | "Can't reach QoreChain, last checked hh:mm", never a silent 0 |
| Petition older than the node's earliest block | "History no longer on this node" |

Known blind spot, stated plainly: a person with several wallets counts several times.

## Honest limits

- **One wallet is not one person.** Segni counts accounts. It cannot tell a person from several wallets.
- **Public nodes prune.** The public node keeps history from about block 8.79M. Download the proof file for anything you want to keep.
- **Testnet only.** Nothing here has legal or political weight.
- **The dust is unspendable.** Each signature and each creation leaves 1 uqor in an address with no key. Network fees (about 0.06 QOR) go to the chain as usual.
- The organiser cannot delete or change a signature or the letter, but can stop promoting the link.

## Run locally

```bash
npm install
npm run dev                    # http://localhost:5173
npm test                       # 26 unit tests (vitest)
npm run build                  # typecheck + production build
npm run readcheck -- qor16624e98e30qjhavv328chjye29xke700yp4626   # tally an address from the live chain
```

The browser reads `https://api-testnet.qore.host` directly (it sends CORS headers), then `/lcd` (a Vercel rewrite to the same node), then CometBFT RPC at `https://rpc-testnet.qore.host`. To sign you need the QoreX extension (desktop) or QoreX's in-app browser (phone), switched to testnet, with some faucet QOR. Without a wallet you can still read every petition and the [sample](https://segni-ebon.vercel.app/#/demo).

## Repo map

| Path | Job |
|---|---|
| `src/lib/address.ts` | Derive the petition address from organiser and nonce |
| `src/lib/memo.ts` | Encode and decode `segni:v1` and `segni:s` memos |
| `src/lib/text.ts` | Normalise the letter, SHA-256 check, share link, hash routes |
| `src/lib/tally.ts` | Tally rules: creation, duplicate, late, unreadable |
| `src/lib/chain.ts` | REST and CometBFT readers, explorer links |
| `src/lib/wallet.ts` | QoreX `signAndBroadcast` for the bank `MsgSend` |
| `src/lib/proof.ts` | Proof snapshot download |
| `src/lib/featured.ts` | The real owner-test petition shown on the home page |
| `src/pages/` | Home, Create, PetitionView, DemoView, shared parts |
| `tests/` | Unit tests and real chain fixtures |
| `proofs/OWNER_TEST.md` | The two-account test on the testnet |
| `docs/` | Director log and screenshots |

## Credits

- **create-qorechain-dapp** scaffolded the project; **QoreX** (`window.qorex.native`) signs and broadcasts; QoreChain public REST, CometBFT RPC and the QoreChain explorer. `@qorechain/sdk` is a scaffold dependency.
- Hero woodcut (quill and inkwell) supplied by the project owner.
- `@noble/hashes` and `@scure/base` for SHA-256 and bech32.
- Fonts, via Google Fonts under the SIL Open Font License: Young Serif (headings), Newsreader (letters), Instrument Sans (interface), IBM Plex Mono (hashes and memos), Caveat (signatures).

## AI usage

This project was built with AI assistance: Claude directed the work and Claude sub-agents wrote most of the code and the redesign, under my review. The decisions, hand-offs and test results are logged in [`docs/director.md`](docs/director.md); see [`AI_USAGE.md`](AI_USAGE.md) for what AI did and what it got wrong.

## Licence

[MIT](LICENSE)
