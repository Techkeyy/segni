import { useMemo, useState } from "react";
import { deriveAddress, randomNonce, shortAddr } from "../lib/address";
import { encodeCreate, TITLE_MAX } from "../lib/memo";
import { buildShareLink, hashText, MAX_TEXT_BYTES, normalizeText } from "../lib/text";
import { friendlyWalletError, qorexBrowseLink, sendDust } from "../lib/wallet";
import { ExplorerHint, NoWallet, useWallet } from "./parts";
import { explorerTx } from "../lib/chain";

const enc = new TextEncoder();
const inDays = (d: number) => {
  const t = new Date(Date.now() + d * 864e5 - new Date().getTimezoneOffset() * 6e4);
  return t.toISOString().slice(0, 16);
};

export function Create() {
  const w = useWallet();
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [goal, setGoal] = useState(100);
  const [closes, setClosesAt] = useState(inDays(14));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<{ link: string; hash: string; address: string } | null>(null);

  const bytes = enc.encode(normalizeText(text)).length;
  const closeUnix = Math.floor(new Date(closes).getTime() / 1000);
  const problem = useMemo(() => {
    if (!title.trim()) return "Give the petition a title.";
    if (!normalizeText(text)) return "Write the letter.";
    if (bytes > MAX_TEXT_BYTES) return `The letter is ${bytes - MAX_TEXT_BYTES} bytes too long for a share link.`;
    if (!Number.isInteger(goal) || goal < 1) return "Goal must be at least 1.";
    if (!Number.isFinite(closeUnix) || closeUnix * 1000 < Date.now() + 5 * 6e4) return "Closing time must be in the future.";
    return null;
  }, [title, text, bytes, goal, closeUnix]);

  const publish = async () => {
    setErr(null);
    try {
      const nonce = randomNonce();
      const address = deriveAddress(w.address!, nonce);
      const memo = encodeCreate({ t: title, h: hashText(text), g: goal, c: closeUnix, n: nonce });
      setBusy(true);
      const res = await sendDust(w.address!, address, memo);
      const height = res.height ? Number(res.height) : undefined;
      setDone({ link: buildShareLink(location.origin, address, text, height), hash: res.txHash, address });
    } catch (e) {
      setErr(friendlyWalletError(e));
    } finally { setBusy(false); }
  };

  if (done) {
    return (
      <div className="page narrow">
        <h1>Your petition is on the chain</h1>
        <p>Share this link. It carries the letter text, which every visitor's browser checks against the hash you just signed.</p>
        <textarea readOnly className="linkbox" value={done.link} onFocus={(e) => e.currentTarget.select()} />
        <div className="row">
          <button className="btn" onClick={() => navigator.clipboard?.writeText(done.link)}>Copy link</button>
          <a className="btn ghost" href={done.link}>Open petition</a>
          <a className="btn ghost" href={qorexBrowseLink(done.link)}>Open in QoreX</a>
        </div>
        <p className="muted small">Link length: {done.link.length} characters. Petition id (creation tx): <a href={explorerTx(done.hash)} target="_blank" rel="noreferrer"><code className="wrap">{done.hash}</code></a></p>
        <ExplorerHint />
      </div>
    );
  }

  return (
    <div className="page narrow">
      <h1>Start a petition</h1>
      <p className="muted">Write the letter, set a goal and a closing time, then sign the creation from QoreX. After that nobody, including you, can change the text, the goal or the close.</p>
      <label>Title <small>{title.length}/{TITLE_MAX}</small>
        <input value={title} maxLength={TITLE_MAX} onChange={(e) => setTitle(e.target.value)} placeholder="One clear sentence" />
      </label>
      <label>The letter <small className={bytes > MAX_TEXT_BYTES ? "over" : ""}>{bytes}/{MAX_TEXT_BYTES} bytes</small>
        <textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder="What you are asking for, and from whom." />
      </label>
      <p className="hint">The letter itself is not stored on the chain, only its fingerprint (SHA-256). The text travels inside the share link, so keep it short enough to fit.</p>
      <div className="two">
        <label>Signature goal <input type="number" min={1} value={goal} onChange={(e) => setGoal(Math.floor(Number(e.target.value)))} /></label>
        <label>Closes <input type="datetime-local" value={closes} onChange={(e) => setClosesAt(e.target.value)} /></label>
      </div>
      <p className="hint">Closing time is read in your local time zone, stored as a UTC timestamp. Signatures in blocks after it show as late and are not counted.</p>

      <section className="card">
        <h2>Sign and publish</h2>
        <p className="muted">
          This sends 1 uqor from your wallet to a new petition address derived from your account. That address has no owner and no key, so the 1 uqor stays there for good. Cost: that plus the network fee (about 0.06 QOR on testnet).
        </p>
        {!w.present ? <NoWallet /> : !w.address ? (
          <button className="btn" onClick={w.connect}>Connect QoreX</button>
        ) : (
          <>
            <p className="muted small">Organiser: <code>{shortAddr(w.address)}</code></p>
            <button className="btn" disabled={busy || !!problem} onClick={publish}>{busy ? "Waiting for QoreX…" : "Publish petition"}</button>
            {problem && <p className="hint">{problem}</p>}
          </>
        )}
        {(err || w.err) && <p className="err">{err ?? w.err}</p>}
      </section>
    </div>
  );
}
