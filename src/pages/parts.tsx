import { useEffect, useMemo, useState, type ReactNode } from "react";
import { explorerTx, type ReadResult } from "../lib/chain";
import { shortAddr } from "../lib/address";
import { textMatches } from "../lib/text";
import type { Petition, Row, Tally } from "../lib/types";
import { buildProof, downloadJson } from "../lib/proof";
import { connect, friendlyWalletError, getProvider, qorexBrowseLink, sendDust } from "../lib/wallet";
import { encodeSign } from "../lib/memo";

/** Hand-signed mark: a looping stroke. */
export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M3 22c3-9 6-15 9-15 2 0 1 7-2 13-1 3 1 4 4 1 3-3 4-7 6-7 1 0 0 5 1 5 2 0 4-3 7-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const fmtDate = (iso: string | number) =>
  new Date(typeof iso === "number" ? iso * 1000 : iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function useWallet() {
  const [address, setAddress] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [present, setPresent] = useState(!!getProvider());
  useEffect(() => {
    if (present) return;
    const t = setInterval(() => { if (getProvider()) { setPresent(true); clearInterval(t); } }, 500); // injected late in some browsers
    return () => clearInterval(t);
  }, [present]);
  const doConnect = async () => {
    setErr(null);
    try { setAddress(await connect()); } catch (e) { setErr(friendlyWalletError(e)); }
  };
  return { address, err, present, connect: doConnect };
}

export function NoWallet() {
  return (
    <div className="notice">
      <strong>QoreX wallet not detected.</strong> On your phone, open this page inside QoreX:{" "}
      <a href={qorexBrowseLink(location.href)}>Open in QoreX</a>. On desktop, install the QoreX browser extension, switch it to the
      testnet and reload.
    </div>
  );
}

export function ExplorerHint() {
  return <p className="hint">The explorer opens on mainnet by default. If a transaction says "not found", switch the explorer to Testnet (toggle at the top right).</p>;
}

const LABEL: Record<Row["status"], string> = {
  creation: "created", counted: "counted", duplicate: "duplicate, counted once", late: "late, not counted", unreadable: "unreadable",
};

export function Signatures({ tally, demo }: { tally: Tally; demo?: boolean }) {
  const rows = useMemo(() => tally.rows.filter((r) => r.status !== "creation").slice().reverse(), [tally]);
  const [showAll, setShowAll] = useState(false);
  if (!rows.length) return <p className="muted">No signatures yet. Be the first.</p>;
  const shown = showAll ? rows : rows.slice(0, 50);
  return (
    <>
      <ol className="sigs" aria-label="Signature sheet">
        {shown.map((r) => (
          <li key={r.hash + r.status} className={`sig ${r.status}`}>
            <span className="who">{r.name ?? <em>unreadable memo</em>}</span>
            {r.status === "counted" && (
              <svg className="tick" width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" /><path d="M5.4 9.3l2.4 2.4 4.8-5.2" /></svg>
            )}
            <span className="meta">
              {shortAddr(r.sender)} · {fmtDate(r.time)} · block {r.height}
            </span>
            <span className="tag">{LABEL[r.status]}</span>
            {demo ? <span className="proof muted">sample</span> : <a className="proof" href={explorerTx(r.hash)} target="_blank" rel="noreferrer">view tx</a>}
          </li>
        ))}
      </ol>
      {rows.length > shown.length && <button className="btn ghost" onClick={() => setShowAll(true)}>Show all {rows.length}</button>}
    </>
  );
}

export function Counter({ n, goal }: { n: number; goal: number }) {
  const pct = Math.min(100, Math.round((n / goal) * 100));
  return (
    <div className="counter" aria-live="polite">
      <div className="big"><span>{n.toLocaleString()}</span> <small>of {goal.toLocaleString()} signed</small></div>
      <div className="bar" role="progressbar" aria-valuenow={n} aria-valuemax={goal}><i style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export function Letter({ p, text }: { p: Petition; text?: string }) {
  const ok = text === undefined ? undefined : textMatches(text, p.textHash);
  return (
    <article className="letter">
      <p className="eyebrow">Open letter</p>
      <h1>{p.title}</h1>
      {text === undefined ? (
        <div className="notice">
          This link does not carry the letter text, so it cannot be checked here. Ask the organiser for the full share link. The signed fingerprint of the letter is <code>{p.textHash}</code>.
        </div>
      ) : (
        <>
          <div className="body">{text}</div>
          {ok ? (
            <p className="check good">Text matches the signed hash. This is exactly the letter the organiser published on-chain.</p>
          ) : (
            <p className="check bad"><strong>This text does NOT match the signed hash.</strong> The words shown differ from what the organiser signed. Do not sign. Signed fingerprint: <code>{p.textHash}</code></p>
          )}
        </>
      )}
      <p className="byline">
        Organiser <code title={p.organiser}>{shortAddr(p.organiser)}</code> · created {fmtDate(p.time)} · closes {fmtDate(p.closes)}
      </p>
    </article>
  );
}

export function SignBox({ p, tally, onSigned, demo }: { p: Petition; tally: Tally; onSigned: () => void; demo?: boolean }) {
  const w = useWallet();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const closed = Date.now() / 1000 > p.closes;
  const mine = w.address ? tally.rows.find((r) => r.sender === w.address && r.status === "counted") : undefined;

  if (demo) return <section className="card"><h2>Sign</h2><p className="muted">This is a sample, so there is nothing to sign. Real petitions open from a share link.</p></section>;
  if (closed) return <section className="card"><h2>Closed</h2><p className="muted">This petition closed on {fmtDate(p.closes)}. Signatures sent now are shown as late and not counted.</p></section>;

  const sign = async () => {
    setMsg(null);
    let memo: string;
    try { memo = encodeSign(name); } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); return; }
    setBusy(true);
    try {
      await sendDust(w.address!, p.address, memo);
      setMsg({ kind: "ok", text: "Signed. Your name appears once the block is indexed, usually within seconds." });
      setName("");
      [3000, 8000, 15000].forEach((ms) => setTimeout(onSigned, ms));
    } catch (e) {
      setMsg({ kind: "err", text: friendlyWalletError(e) });
    } finally { setBusy(false); }
  };

  return (
    <section className="card sign">
      <h2>Add your name</h2>
      {!w.present ? <NoWallet /> : !w.address ? (
        <>
          <p className="muted">Signing is one small transaction from your QoreX wallet (about 0.06 testnet QOR in fees, plus 1 uqor).</p>
          <button className="btn" onClick={w.connect}>Connect QoreX</button>
          {w.err && <p className="err">{w.err}</p>}
        </>
      ) : (
        <>
          <p className="muted">Signing as <code>{shortAddr(w.address)}</code>. One signature counts per wallet.</p>
          {mine && <p className="check good">This wallet already signed and is counted.</p>}
          <label>Name to show <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Your name or handle" /></label>
          <button className="btn" disabled={busy || !name.trim()} onClick={sign}>{busy ? "Waiting for QoreX…" : "Sign this letter"}</button>
        </>
      )}
      {msg && <p className={msg.kind === "ok" ? "check good" : "err"}>{msg.text}</p>}
    </section>
  );
}

export function ProofButton({ tally, read, text, demo }: { tally: Tally; read: ReadResult; text?: string; demo?: boolean }) {
  const p = tally.petition!;
  const go = () => {
    const proof = buildProof(tally, read, text, text === undefined ? undefined : textMatches(text, p.textHash));
    downloadJson(`segni-proof-${p.id.slice(0, 8).toLowerCase()}.json`, proof);
  };
  return (
    <section className="card">
      <h2>Keep a copy</h2>
      <p className="muted">
        Public nodes prune old blocks, so this page may stop showing an old petition one day. The proof file is a snapshot of the petition and every signature with its transaction hash, height and status.
      </p>
      <button className="btn ghost" onClick={go}>Download proof (JSON){demo ? " of this sample" : ""}</button>
    </section>
  );
}

export function Section({ children }: { children: ReactNode }) {
  return <div className="stack">{children}</div>;
}
