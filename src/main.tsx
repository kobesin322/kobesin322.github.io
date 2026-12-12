import { StrictMode, Suspense, lazy, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { LandingPage } from "./landing/LandingPage";
import "./styles.css";

// The 3D constellation (three.js + R3F) only loads when you leave the landing page.
const App = lazy(() => import("./App"));

const isLandingHash = (hash: string) => hash === "" || hash === "#";

function Root() {
  const [landing, setLanding] = useState(() => isLandingHash(window.location.hash));

  useEffect(() => {
    // Read from the event, not location: App's own hash listener may rewrite the URL first.
    const onHash = (e: HashChangeEvent) => {
      const next = isLandingHash(new URL(e.newURL).hash);
      setLanding(next);
      if (next) window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  if (landing) return <LandingPage />;
  return (
    <Suspense fallback={<div className="veil is-on" aria-hidden="true" />}>
      <App />
    </Suspense>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
