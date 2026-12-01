import { useEffect, useMemo, useState, type ReactNode } from "react";
import { readTransfers, explorerTx, type ReadResult } from "../lib/chain";
import { hashText } from "../lib/text";
import { tally as runTally } from "../lib/tally";
import { FEATURED, FEATURED_PATH, PROOF_URL } from "../lib/featured";
import { useReveal } from "../hooks/useReveal";
import { Mark, Signatures } from "./parts";

function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const [ref, shown] = useReveal<HTMLDivElement>();
  return <div ref={ref} className={`reveal ${shown ? "in" : ""} ${className}`} style={{ ["--d" as string]: `${delay}ms` }}>{children}</div>;
}

const Tick = () => (
  <svg className="tick" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <circle cx="9" cy="9" r="7.5" />
    <path d="M5.4 9.3l2.4 2.4 4.8-5.2" />
  </svg>
);

/* ---------- 1. Hero with the living letter ---------- */
const HERO_NAMES = ["Amara Okafor", "Jonas Weber", "Mei Tanaka", "Priya Raman", "Tomas Silva"];

function Hero() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow">Open letters, signed on QoreChain</p>
        <h1>Petitions nobody can pad, and nobody can quietly edit.</h1>
        <p className="lede">
          Every name on a Segni petition is a real transaction from a real wallet. The count is rebuilt from the chain each time you open the page, and the letter is checked against the fingerprint its author signed.
        </p>
        <div className="row">
          <a className="btn" href="#/new">Start a petition</a>
          <a className="btn ghost" href={FEATURED_PATH}>See a real one</a>
        </div>
      </div>
      <div className="hero-art">
      <figure className="sheet" aria-label="Illustration of a letter being signed">
        <div className="sheet-head">
          <span className="sheet-kicker">Open letter</span>
          <h2>Ship hybrid keys in every wallet before Q-Day</h2>
        </div>
        <p className="sheet-body">
          We ask every wallet maintainer to publish a dated plan to move accounts to hybrid post-quantum signatures, and to tell users where they stand.
        </p>
        <ol className="sigrows">
          {HERO_NAMES.map((n, i) => (
            <li key={n} style={{ ["--i" as string]: i }}>
              <span className="ink"><span>{n}</span></span>
              <Tick />
            </li>
          ))}
        </ol>
        <figcaption>Illustration. A real petition is read live further down.</figcaption>
      </figure>
      <picture>
        <source srcSet="/quill.webp" type="image/webp" />
        <img className="quill" src="/quill.jpg" width="736" height="736" alt="" aria-hidden="true" decoding="async" />
      </picture>
      </div>
    </section>
  );
}

/* ---------- 2. The problem ---------- */
const CASES = [
  {
    year: "2016",
    head: "UK Parliament petition",
    body: "The petition for a second EU referendum drew millions of signatures. The Petitions Committee said it removed about 77,000 that were added fraudulently. Only the committee could say what was real.",
    src: "ITV News, 26 June 2016",
    href: "https://www.itv.com/news/2016-06-26/parliament-petitions-committee-removes-over-70-000-fraudulent-signatures",
  },
  {
    year: "2022",
    head: "The Coachella petition",
    body: "A Change.org petition asking Coachella to rebook Travis Scott reached about 70,000 signatures in three days. More than 60,000 were reported as fraudulent and the petition was removed.",
    src: "Billboard, January 2022",
    href: "https://www.billboard.com/music/rb-hip-hop/travis-scott-coachella-petition-1235023650/",
  },
  {
    year: "2023",
    head: "The AI pause letter",
    body: "Early signatories of the open letter calling for a pause on giant AI experiments included fake entries impersonating Sam Altman, Xi Jinping and Yann LeCun. The organisers paused the list to re-verify names.",
    src: "Vice, April 2023",
    href: "https://www.vice.com/en/article/the-open-letter-to-stop-dangerous-ai-race-is-a-huge-mess/",
  },
];

function Problem() {
  return (
    <section className="block" id="problem">
      <Reveal>
        <p className="eyebrow">The problem</p>
        <h2 className="h2">A petition is only as honest as whoever holds the list.</h2>
        <p className="sub">When one party keeps the count, that party can pad it, trim it, or fix a word in the letter after people signed. You can only take their word for it.</p>
      </Reveal>
      <div className="cases">
        {CASES.map((c, i) => (
          <Reveal key={c.year} delay={i * 90} className="case">
            <span className="year">{c.year}</span>
            <h3>{c.head}</h3>
            <p>{c.body}</p>
            <a href={c.href} target="_blank" rel="noreferrer">{c.src}</a>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ---------- 3. Try to change one word ---------- */
const SIGNED_LETTER = "We ask the maintainers of every wallet we rely on to publish a dated plan to move accounts to hybrid post-quantum signatures before the day a large quantum computer arrives, and to tell their users where they stand.";
const SIGNED_HASH = hashText(SIGNED_LETTER);

function Fingerprint() {
  const [text, setText] = useState(SIGNED_LETTER);
  const hash = useMemo(() => hashText(text), [text]);
  const intact = hash === SIGNED_HASH;
  const nudge = () => setText(intact ? SIGNED_LETTER.replace("dated", "vague") : SIGNED_LETTER);
  return (
    <section className="block try" id="try">
      <Reveal>
        <p className="eyebrow">The idea in one box</p>
        <h2 className="h2">Try to change one word.</h2>
        <p className="sub">When a petition is created, the SHA-256 fingerprint of its letter is signed into the chain. Every visitor's browser recomputes it. Edit the letter below, even by a comma, and watch the fingerprint stop matching.</p>
      </Reveal>
      <Reveal className={`tryboard ${intact ? "ok" : "bad"}`}>
        <div className="paper">
          <label htmlFor="try-text" className="sr">The signed letter, editable</label>
          <textarea id="try-text" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} rows={6} />
          <div className="try-actions">
            <button className="btn small ghost" onClick={nudge}>{intact ? "Change one word for me" : "Put it back"}</button>
            <button className="btn small ghost" onClick={() => setText(SIGNED_LETTER)} disabled={intact}>Reset</button>
          </div>
        </div>
        <div className="verdict" role="status" aria-live="polite">
          <div className={`seal ${intact ? "" : "broken"}`} aria-hidden="true">
            <svg viewBox="0 0 64 64" width="64" height="64">
              <circle cx="32" cy="32" r="28" />
              {intact ? <path d="M19 33l9 9 17-19" /> : <path d="M21 21l22 22M43 21L21 43" />}
            </svg>
          </div>
          <p className="verdict-line">{intact ? "This is the letter that was signed." : "No longer the letter that was signed."}</p>
          <dl className="hashes">
            <dt>Signed on-chain</dt>
            <dd className="mono">{SIGNED_HASH}</dd>
            <dt>This text hashes to</dt>
            <dd className="mono">
              {hash.split("").map((c, i) => (c === SIGNED_HASH[i] ? c : <mark key={i}>{c}</mark>))}
            </dd>
          </dl>
        </div>
      </Reveal>
    </section>
  );
}

/* ---------- 4. How a signature works ---------- */
const STEPS: { n: string; h: string; p: string; code: string; label: string }[] = [
  {
    n: "1",
    h: "Write it, publish it",
    p: "The organiser sends 1 uqor to an address derived for this petition. The memo carries the title, the letter's fingerprint, a goal and a closing time. That transaction is the petition.",
    label: "Memo of a creation transaction (real, from the chain)",
    code: `segni:v1:{"t":"Ship hybrid keys in every wallet before Q-Day",\n"h":"755285eae94daf7b7af48b734e3c43230a4f3e9c3041cf7e208eb21042b85ab9",\n"g":2,"c":1796159520,"n":"c6cdf4b8f73a"}`,
  },
  {
    n: "2",
    h: "Share the link",
    p: "The letter itself lives in the link, not on the chain. The page hashes it and compares it to the signed fingerprint. One changed character and it says so.",
    label: "Share link",
    code: "https://segni-ebon.vercel.app/#/p/<petition address>?x=<letter, base64url>&b=<creation block>",
  },
  {
    n: "3",
    h: "Sign from QoreX",
    p: "A supporter sends 1 uqor to the same address with their name in the memo. QoreX signs it with two keys at once, classical secp256k1 and post-quantum ML-DSA-87.",
    label: "Memo of a signature",
    code: "segni:s:John",
  },
  {
    n: "4",
    h: "Anyone re-counts from the chain",
    p: "One query lists everything sent to the petition address. Segni counts one signature per account, marks the rest as duplicates, and never hides a row.",
    label: "The read-back query",
    code: `GET https://api-testnet.qore.host/cosmos/tx/v1beta1/txs\n  ?query=transfer.recipient='${FEATURED.address}'\n  &order_by=ORDER_BY_ASC`,
  },
];

function Steps() {
  return (
    <section className="block" id="how">
      <Reveal>
        <p className="eyebrow">How a signature works</p>
        <h2 className="h2">Four steps, all of them checkable.</h2>
      </Reveal>
      <ol className="steps">
        {STEPS.map((s) => (
          <li key={s.n}>
            <Reveal className="step">
              <span className="num">{s.n}</span>
              <div className="stepbody">
                <h3>{s.h}</h3>
                <p>{s.p}</p>
                <figure className="code">
                  <figcaption>{s.label}</figcaption>
                  <pre><code>{s.code}</code></pre>
                </figure>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------- 5. Live from the chain ---------- */
function Live() {
  const [read, setRead] = useState<ReadResult | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    const go = () => readTransfers(FEATURED.address).then((r) => { if (alive) { setRead(r); setFailed(false); } }).catch(() => { if (alive) setFailed(true); });
    go();
    const t = setInterval(go, 30000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  const t = useMemo(() => (read ? runTally(FEATURED.address, read.transfers) : null), [read]);
  const p = t?.petition;
  const dups = t ? t.rows.filter((r) => r.status === "duplicate").length : 0;
  return (
    <section className="block live" id="live">
      <Reveal>
        <p className="eyebrow">Live from the chain</p>
        <h2 className="h2">{FEATURED.title}</h2>
        <p className="sub">A real petition from our owner test: two QoreX accounts on the testnet. The numbers below are read from QoreChain right now, not stored anywhere.</p>
      </Reveal>
      <Reveal className="livecard">
        {!t && !failed && <p className="muted">Reading the chain…</p>}
        {failed && !t && <p className="notice warn">Can't reach QoreChain right now, so no count is shown. Try again in a moment.</p>}
        {t && p && (
          <>
            <div className="livehead">
              <div className="big"><span>{t.counted}</span><small>of {p.goal} signed</small></div>
              <ul className="livefacts">
                <li><b>{dups}</b> duplicate{dups === 1 ? "" : "s"}, counted once</li>
                <li><b>{t.rows.length - 1}</b> signature transactions read</li>
                <li>Checked {new Date(read!.checkedAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</li>
              </ul>
            </div>
            <Signatures tally={t} />
            <div className="row livelinks">
              <a className="btn" href={FEATURED_PATH}>Open the petition</a>
              <a className="btn ghost" href={explorerTx(FEATURED.id)} target="_blank" rel="noreferrer">Creation tx in the explorer</a>
              <a className="btn ghost" href={PROOF_URL} target="_blank" rel="noreferrer">Read the proof</a>
            </div>
            <p className="hint">The explorer opens on mainnet by default. Switch it to Testnet if a hash says not found.</p>
          </>
        )}
        {t && !p && <p className="notice warn">The chain was reachable, but this node no longer holds the petition's history. See the proof file instead.</p>}
      </Reveal>
    </section>
  );
}

/* ---------- 6. Honest limits ---------- */
const LIMITS = [
  ["One wallet is not one person.", "Segni counts accounts. It can't tell one person from several wallets."],
  ["Nodes prune.", "Public nodes drop old blocks. Download the proof file for anything you want to keep."],
  ["This is a testnet.", "Nothing here carries legal or political weight. It is practice with real cryptography."],
  ["Each signature costs 1 uqor of dust.", "It lands in an address with no key, so it is gone for good, plus a small network fee."],
];

function Limits() {
  return (
    <section className="block limits" id="limits">
      <Reveal>
        <p className="eyebrow">What Segni does not promise</p>
        <h2 className="h2">The fine print, printed large.</h2>
      </Reveal>
      <ul>
        {LIMITS.map(([h, p], i) => (
          <li key={h}>
            <Reveal delay={i * 70}>
              <h3>{h}</h3>
              <p>{p}</p>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Home() {
  return (
    <div className="home">
      <Hero />
      <Problem />
      <Fingerprint />
      <Steps />
      <Live />
      <Limits />
      <section className="block closing">
        <Reveal>
          <h2 className="h2">Write the letter. Let the chain keep the list.</h2>
          <div className="row"><a className="btn" href="#/new">Start a petition</a><a className="btn ghost" href="#/demo">Read a sample</a></div>
          <p className="signoff"><Mark size={22} /> Segni, from the Italian for signs.</p>
        </Reveal>
      </section>
    </div>
  );
}
