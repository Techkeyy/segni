import { useCallback, useEffect, useMemo, useState } from "react";
import { readTransfers, type ReadResult } from "../lib/chain";
import { isQorAddress } from "../lib/address";
import { tally as runTally } from "../lib/tally";
import { Counter, ExplorerHint, Letter, ProofButton, SignBox, Signatures, fmtDate } from "./parts";

export function PetitionView({ address, text, height }: { address: string; text?: string; height?: number }) {
  const [read, setRead] = useState<ReadResult | null>(null);
  const [failed, setFailed] = useState<{ at: Date; why: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const r = await readTransfers(address);
      setRead(r);
      setFailed(null);
    } catch (e) {
      setFailed({ at: new Date(), why: (e as Error).message });
    } finally { setLoading(false); }
  }, [address]);

  useEffect(() => {
    if (!isQorAddress(address)) return;
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [address, load]);

  const t = useMemo(() => (read ? runTally(address, read.transfers) : null), [read, address]);

  if (!isQorAddress(address)) return <div className="page"><h1>That link is not a petition</h1><p className="muted">The address in the link is not a valid QoreChain address.</p></div>;

  const hhmm = (d: Date) => d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  const degraded = failed && (
    <div className="notice warn" role="alert">
      <strong>Can't reach QoreChain, last checked {hhmm(read ? new Date(read.checkedAt) : failed.at)}.</strong>{" "}
      {read ? "Showing the last data we got. " : "No signature count is shown because nothing could be read. "}Retrying every 20 seconds.
    </div>
  );

  if (!t) {
    return (
      <div className="page narrow">
        {degraded}
        {loading && !failed && <p className="muted">Reading the chain…</p>}
      </div>
    );
  }

  const p = t.petition;
  if (!p) {
    const pruned = height && read!.earliestHeight && height < read!.earliestHeight;
    return (
      <div className="page narrow">
        {degraded}
        <h1>{pruned ? "History no longer on this node" : "Petition not found"}</h1>
        <p>
          {pruned
            ? `This petition was created at block ${height}, but this node only keeps blocks from ${read!.earliestHeight}. The record is not gone from the chain's history, only from this public node. Open a downloaded proof file, or ask the organiser for one.`
            : `We read the chain and found no petition creation sent to ${address}. ${read!.earliestHeight ? `This node keeps history from block ${read!.earliestHeight}; if the petition is older than that, history is no longer on this node. ` : ""}Check that the link is complete.`}
        </p>
      </div>
    );
  }

  const open = Date.now() / 1000 <= p.closes;
  return (
    <div className="page grid">
      <div className="main">
        {degraded}
        <Letter p={p} text={text} />
        <Signatures tally={t} />
      </div>
      <aside className="side">
        <Counter n={t.counted} goal={p.goal} />
        <p className="muted small">{open ? `Open until ${fmtDate(p.closes)}` : `Closed ${fmtDate(p.closes)}`}. Last checked {hhmm(new Date(read!.checkedAt))}.</p>
        <SignBox p={p} tally={t} onSigned={load} />
        <ProofButton tally={t} read={read!} text={text} />
        <section className="card small">
          <h2>How to check this yourself</h2>
          <p className="muted">
            Petition id (creation tx): <code className="wrap">{p.id}</code>
            <br />Signature address: <code className="wrap">{p.address}</code>
            <br />Read with <code className="wrap">{read!.query}</code>
          </p>
          <ExplorerHint />
        </section>
      </aside>
    </div>
  );
}
