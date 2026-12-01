# Segni: director log

Director: Claude (master director skill, Desktop/skill/master director skill.txt). Builders: Sonnet sub-agents. Owner asks to minimise credit use.
Fest: QoreChain Build Before Q-Day, **Quantum Pass** (10 x $150 jury, 20 x $50 raffle). Deadline 2026-12-02 23:59 UTC.
Research: Desktop/skill/idea-research/qorechain-quantum-pass-idea-research.md.

## Product
Petitions and open letters where each signature is a hybrid-signed (secp256k1 + ML-DSA-87) QoreX MsgSend with a memo, sent to an address derived per petition. The page builds count and signer list only from chain reads. Lead with the petition, not the crypto.

## Decisions (2026-12-01)
- Per-petition derived address (no private key): signatures = 1 uqor to it, so one recipient query lists them. Disclose that the dust is unspendable.
- Padding/funding-cluster warning CUT (critic): keep only "duplicate account, counted once" and "signed after closing".
- Permanence: "Download proof" JSON snapshot (petition, text hash, every signature with tx hash and height); README says public nodes prune.
- Hour-one gate: verify tx search by recipient on diana (REST /cosmos/tx/v1beta1/txs?query=… and CometBFT tx_search). Both paths worked earlier (2026-11-25, 2026-11-30). Fallback if both fail: a tiny registry contract.
- Quantum Pass gates: create-qorechain-dapp, connect QoreX, deploy on testnet, one hybrid-signed tx read back. Submission: public repo MIT, README, video of 3 minutes or less, testnet addresses.

## Log
- 2026-12-01: folder and director log created; builder 1 dispatched (verify, scaffold, build, deploy).

## Builder 1 report (2026-12-01)

**Gate (hour one): PASSED on both paths.** Test address qor1lzwj0fz45yne2u7xxfpztvcxg56wlaz28d2z9h (memo transfers `mzk:test-fund:...`).
- REST `GET https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=transfer.recipient='<addr>'&order_by=ORDER_BY_ASC&limit=100&page=N` -> 200, tx lists with `body.memo`, MsgSend `from_address`/`to_address`, `tx_responses.height/txhash/timestamp`, and `body.extension_options[]` = `/qorechain.pqc.v1.PQCHybridSignature` (the older research called it non_critical_extension_options; it is `extension_options` now). Pagination is `limit`+`page` (`pagination.limit` is ignored); default order ascending. CORS `*` on both hosts.
- CometBFT `https://rpc-testnet.qore.host/tx_search?query="transfer.recipient='<addr>'"` -> 200, 20 hits with hash, height, raw tx (memo decoded from protobuf), events (transfer sender/recipient/amount). Block time needs `/block?height=`. Node earliest height 8,790,799.
- Self-send is accepted by the chain (a `sweeft-login` MsgSend to self seen live). Sending to a brand-new 20-byte address is expected to work (normal Cosmos) but is NOT tested.

**Built** (create-qorechain-dapp 0.14.0, `fullstack-web` template, testnet preset; Vite + React + TS; static; no backend):
- Creation tx = organiser sends 1 uqor to the derived petition address with memo `segni:v1:{t,h,g,c,n}` (n = nonce). Address = bech32 qor of first 20 bytes of sha256("segni:petition:"+organiser+":"+nonce). A creation is valid only if its sender re-derives the address from the memo nonce (so it cannot be forged); first valid one wins; id = its tx hash. One recipient query returns the petition and all signatures.
- Signature = 1 uqor to the address, memo `segni:s:<name>`. Tally: one count per sender, late (block time > close), unreadable; creation not a signature.
- Letter text in link `/#/p/<addr>?x=<b64url>&b=<creation height>` (cap 1400 bytes, link ~<=2000 chars), hash-checked on page. Proof download JSON, degraded state ("Can't reach QoreChain, last checked hh:mm"), "history no longer on this node" when link height < node earliest, explorer links with Testnet hint, Open-in-QoreX link (link.qore.network/browse), sample petition at `#/demo` (fixtures, labelled sample). REST reader -> /lcd Vercel proxy -> CometBFT fallback.
- Pages: Home, Create, Petition view, Sample.

**Tests:** `npm test` = 26 passing (memo encode/decode, address derivation, tally: duplicate/late/unreadable/forged creation/second creation, text hash + link round-trip, REST and RPC parsing of real saved responses, MsgSend protobuf). Live read check `npm run readcheck`: REST returned 10 transfers to the test address, RPC fallback 20; memos, senders, heights, hashes parsed; correctly reported "no petition" (none are segni memos).

**Deploy:** https://segni-ebon.vercel.app (Vercel prod, project segni, team techkeyys-projects). /lcd proxy verified 200.

**Open issues / unverified:** no QoreX session so create and sign txs are untested (window.qorex.native.signAndBroadcast per docs; `txHash` assumed to be the Cosmos hash; `height` may be absent, then the link omits `b`). Send to a fresh derived address untested. Whether `#fragment` survives link.qore.network/browse unknown. Single-wallet, pruning, testnet, dust limits are on the page and in the README. No featured image or video yet. Mobile: sign card sits above the letter on narrow screens.
- 2026-12-01 director: segni.vercel.app belongs to someone else (Nuxt page); real alias is segni-ebon.vercel.app, refs fixed. Repo pushed to GitHub Techkeyy/segni.
- 2026-12-01 owner test PASSED: create + 4 signatures from 2 QoreX accounts, dedupe correct, all PQCHybridSignature (proofs/OWNER_TEST.md).
- 2026-12-01 redesign builder: "The open letter" (paper and ink-blue, Young Serif / Newsreader / Instrument Sans / IBM Plex Mono / Caveat). Home rebuilt as story plus product: living letter hero, cited problem cases, "Try to change one word" fingerprint box, four-step explainer with real memo and REST query, live read of the owner-test petition, honest limits. Create, petition and sample restyled as letter plus signature sheet. Audit: director log moved to docs/, stale env vars and old names removed, no secrets in history. README rewritten with fresh screenshots. Director: recovered the letter text ("it's needed", sha256 matches the creation memo), so the featured link now carries x= and shows the text check.
- 2026-12-01 film delivered: Desktop/demo videos/Segni_Demo_Final.mp4 (1:45, real site and chain captures, George VO, no faked wallet steps; audio normalized to -14.7 LUFS by director). Cover docs/cover-16x9.png. Owner to upload the video and add its link to the README.
- 2026-12-01 polish: accent changed from ink-blue to viridian notary ink (#1d5c4a, hover #16483a; counted = viridian, duplicate/late = amber, mismatch = muted red; text contrast 6.8:1 on paper, 7.8:1 on buttons). Hero woodcut added behind the living letter, multiplied into the paper. Form controls inherit fonts; numerals use lining tabular figures, display numbers use the serif.
