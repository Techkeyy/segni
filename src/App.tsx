import { useEffect, useState } from "react";
import { parseHash, type Route } from "./lib/text";
import { Home } from "./pages/Home";
import { Create } from "./pages/Create";
import { PetitionView } from "./pages/PetitionView";
import { DemoView } from "./pages/DemoView";
import { Mark } from "./pages/parts";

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
      <footer>
        <p>Segni runs on the QoreChain <strong>testnet</strong> (qorechain-diana). Signatures here are practice, not legal or political weight.</p>
        <p>
          Limits, said plainly: one wallet is not one person. Public nodes prune old blocks, so download the proof file.
          Each signature leaves 1 uqor in an address nobody can spend from.
        </p>
      </footer>
    </>
  );
}
