# AI usage

Segni was built by one person directing AI agents. This file documents how, as the AI-Native award asks.

## Setup
- **Director:** Claude (Anthropic) in Claude Code, following the owner's own "master director" workflow. It wrote the briefs, made product and design decisions, reviewed every builder's output against the live app and the chain, and kept the log in [`docs/director.md`](docs/director.md).
- **Builders:** Claude Sonnet sub-agents, each given one scoped brief: (1) verify the chain query, scaffold, build, test and deploy; (2) redesign, repo audit and README; (3) the demo film.
- **Research:** the owner's idea-research skill (an AI-run process) picked the idea after rejecting others because they already existed in the fest or in QoreX. An independent AI critic then stress-tested it.
- **Owner:** chose the track, named the product, approved each step, and ran the only part AI could not: real signing with two QoreX accounts ([`proofs/OWNER_TEST.md`](proofs/OWNER_TEST.md)).

## What AI did
- Ran a gate check before any code was written: proving that QoreChain's public REST and CometBFT nodes list transfers by recipient, with memo, sender and the `PQCHybridSignature` extension. If that had failed, the "no server" design would have been dropped.
- Wrote the app (create-qorechain-dapp scaffold, memo format, derived petition addresses, tally rules, proof download) and 26 unit tests against real saved chain responses.
- Redesigned the UI ("The open letter"), audited the repo, and wrote the README and its screenshots.
- Produced the demo video: ElevenLabs voice, music and SFX, Remotion motion, and Playwright captures of the real site and explorer.

## What AI got wrong, and how it was caught
- An early headline ("a fake name never appears") was false, since any account can type any name. The critic caught it, and it was replaced with "padding stays visible, nothing is removed silently".
- A planned "funded from the same wallet" padding warning was cut as too easy to get wrong.
- A builder reported the deploy URL as segni.vercel.app, which belongs to someone else. The director caught it by opening the page; the real alias is segni-ebon.vercel.app.
- The featured petition link first had no letter text. The director recovered it and checked its SHA-256 against the on-chain memo.
- Explorer links first used EVM hashes that the QoreChain explorer cannot resolve. They were switched to Cosmos hashes, with a note to switch the explorer to Testnet.

## Human-verified facts
Every claim in the README and video is backed by the chain (proofs/OWNER_TEST.md) or by a cited source. No wallet interaction in the video is faked.
