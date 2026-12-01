# Segni: director log

Director: Claude (master director skill, Desktop/skill/master director skill.txt). Builders: Sonnet sub-agents. Owner asks to minimise credit use.
Fest: QoreChain Build Before Q-Day, **Quantum Pass** (10 x $150 jury, 20 x $50 raffle). Deadline 2026-12-02 23:59 UTC. Main entry Hanko (Encrypted Apps) is separate: own repo, no shared code.
Research: Desktop/skill/idea-research/qorechain-quantum-pass-idea-research.md (runs 3-4, as "Undersigned"; owner renamed it **Segni**).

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
