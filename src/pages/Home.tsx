import { Mark } from "./parts";

export function Home() {
  return (
    <div className="page">
      <section className="hero">
        <p className="eyebrow">Petitions and open letters</p>
        <h1>A signature list nobody can pad, forge or quietly edit.</h1>
        <p className="lede">
          Write a letter. People add their name from their QoreX wallet. This page counts only what is written on the QoreChain testnet. There is no database and no admin: nobody can delete a name, add a fake one or reword the letter after people signed it.
        </p>
        <div className="row">
          <a className="btn" href="#/new">Start a petition</a>
          <a className="btn ghost" href="#/demo">Read a sample petition</a>
        </div>
      </section>

      <section className="steps">
        <div><b>1</b><h3>Write it once</h3><p>The title, goal and closing time are signed into the chain along with a fingerprint of your letter. After that they cannot change.</p></div>
        <div><b>2</b><h3>Share the link</h3><p>The link carries the letter. Every visitor's browser checks it against the signed fingerprint and shouts if a single word differs.</p></div>
        <div><b>3</b><h3>Sign from QoreX</h3><p>Each signer approves one small transaction. The list shows every name with a link to its transaction, so anyone can re-check a row.</p></div>
      </section>

      <section className="split">
        <div>
          <h2>What the list does and doesn't promise</h2>
          <ul className="plain">
            <li>Every row is a real transaction. Duplicates from one wallet are shown and counted once. Signatures after closing are shown as late and not counted. Nothing disappears silently.</li>
            <li>Under the hood each signature carries a post-quantum ML-DSA-87 signature next to the classical one, so a record kept for years can't be forged later.</li>
          </ul>
        </div>
        <div>
          <h2>Honest limits</h2>
          <ul className="plain">
            <li>One wallet is not one person. Segni cannot tell a person from several wallets.</li>
            <li>Public nodes prune old blocks. Download the proof file for anything you want to keep.</li>
            <li>This is testnet. Nothing here has legal or political weight yet.</li>
            <li>Each signature leaves 1 uqor in an address nobody can spend from.</li>
          </ul>
        </div>
      </section>
      <p className="signoff"><Mark size={22} /> Segni, from the Italian for signs.</p>
    </div>
  );
}
