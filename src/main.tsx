import { StrictMode, Suspense, lazy, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { LandingPage } from "./landing/LandingPage";
import "./styles.css";

// The 3D constellation (three.js + R3F) only loads when you leave the landing page
// or express intent by hovering/focusing a 3D entry link.
let appPromise: Promise<typeof import("./App")> | null = null;
const preloadApp = () => {
  if (!appPromise) appPromise = import("./App");
  return appPromise;
};
const App = lazy(preloadApp);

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
    const onIntent = (e: Event) => {
      const anchor = (e.target as Element | null)?.closest?.("a[href]");
      const href = anchor?.getAttribute("href") ?? "";
      if (href === "#explore" || href.startsWith("#world/")) {
        void preloadApp();
      }
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("pointerover", onIntent, { passive: true });
    window.addEventListener("focusin", onIntent);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("pointerover", onIntent);
      window.removeEventListener("focusin", onIntent);
    };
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
