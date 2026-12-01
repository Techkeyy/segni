import { useEffect, useState } from "react";
import { parseHash, type Route } from "./lib/text";
import { Home } from "./pages/Home";
import { Create } from "./pages/Create";
import { PetitionView } from "./pages/PetitionView";
import { DemoView } from "./pages/DemoView";
import { Mark } from "./pages/parts";
import { GITHUB, PROOF_URL } from "./lib/featured";

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  useEffect(() => {
    const on = () => { setRoute(parseHash(location.hash)); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  return (
    <>
      <header className="top">
        <a className="brand" href="#/"><Mark /> <span>Segni</span></a>
        <nav>
          <a href="#/demo">Sample</a>
          <a className="btn small" href="#/new">Start a petition</a>
        </nav>
      </header>
      <main>
        {route.route === "home" && <Home />}
        {route.route === "new" && <Create />}
        {route.route === "demo" && <DemoView />}
        {route.route === "petition" && <PetitionView key={route.address} address={route.address!} text={route.text} height={route.height} />}
      </main>
      <footer className="foot">
        <div className="foot-in">
          <div>
            <a className="brand" href="#/"><Mark /> <span>Segni</span></a>
            <p>Petitions nobody can fake or quietly edit. Runs on the QoreChain testnet (qorechain-diana). Signatures here are practice, not legal or political weight.</p>
          </div>
          <ul>
            <li><a href={GITHUB} target="_blank" rel="noreferrer">GitHub</a></li>
            <li><a href={PROOF_URL} target="_blank" rel="noreferrer">The proof (owner test)</a></li>
            <li><a href="https://explore.qore.network" target="_blank" rel="noreferrer">QoreChain testnet explorer</a></li>
            <li><a href="#/demo">Sample petition</a></li>
          </ul>
        </div>
      </footer>
    </>
  );
}
