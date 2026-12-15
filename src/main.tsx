import { StrictMode, Suspense, lazy, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import { NewPasswordForm } from "./components/NewPasswordForm";
import { OfflineBanner } from "./components/OfflineBanner";
import { refreshOfflineBoats } from "./data/store";
import { BoatDecks } from "./pages/BoatDecks";
import { Boats } from "./pages/Boats";
import { CrewPage } from "./pages/CrewPage";
import { DeckPlan } from "./pages/DeckPlan";
import { InvitePage, PENDING_INVITE_KEY } from "./pages/InvitePage";
import { LocationPage } from "./pages/LocationPage";
import { SearchPage } from "./pages/SearchPage";
import { Login } from "./pages/Login";
import { startAutoUpdate } from "./lib/autoUpdate";
import { LOCAL_ONLY, isNativeApp } from "./lib/edition";
import "./styles.css";

// The Play Store app updates through the store, and its code is already on the phone.
if (!isNativeApp) startAutoUpdate();

// The 3D view brings in a large graphics library, so it only downloads when opened.
const Deck3D = lazy(() => import("./pages/Deck3D"));

/** An invite opened before signing up (and confirming email) — pick it back up once signed in. */
function pendingInvite() {
  try { return localStorage.getItem(PENDING_INVITE_KEY); } catch { return null; }
}

function App() {
  const { session, choosingNewPassword, doneChoosingPassword } = useAuth();
  const { pathname } = useLocation();

  // Opened the link in a "reset your password" email: they're signed in; now pick the new password.
  if (session && choosingNewPassword) {
    return (
      <main className="login">
        <img className="login-logo" src={`${import.meta.env.BASE_URL}logo.png`} alt="" />
        <div className="card form" style={{ marginTop: 28, width: "100%" }}>
          <h2>Choose a new password</h2>
          <p className="muted">For {session.email}</p>
          <NewPasswordForm onDone={doneChoosingPassword} />
        </div>
      </main>
    );
  }

  if (LOCAL_ONLY) return <LocalApp />;

  // Invite links work signed in or out.
  if (pathname.startsWith("/invite/")) {
    return <Routes><Route path="/invite/:token" element={<InvitePage />} /></Routes>;
  }
  if (!session) return <Login />;

  const resume = pendingInvite();
  if (resume) return <Navigate to={`/invite/${resume}`} replace />;

  return (
    <>
    <OfflineBanner />
    <KeepOfflineCopiesFresh userId={session.userId} />
    <Routes>
      <Route path="/" element={<Boats />} />
      <Route path="/boats/:boatId" element={<BoatDecks />} />
      <Route path="/boats/:boatId/search" element={<SearchPage />} />
      <Route path="/boats/:boatId/crew" element={<CrewPage />} />
      <Route path="/decks/:deckId" element={<DeckPlan />} />
      <Route path="/decks/:deckId/3d" element={<Suspense fallback={<p className="hint centered">Loading 3D view…</p>}><Deck3D /></Suspense>} />
      <Route path="/locations/:locationId" element={<LocationPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}

/** The Play Store app: no sign-in, invites, crew or cloud copies; every boat is on the phone. */
function LocalApp() {
  return (
    <Routes>
      <Route path="/" element={<Boats />} />
      <Route path="/boats/:boatId" element={<BoatDecks />} />
      <Route path="/boats/:boatId/search" element={<SearchPage />} />
      <Route path="/decks/:deckId" element={<DeckPlan />} />
      <Route path="/decks/:deckId/3d" element={<Suspense fallback={<p className="hint centered">Loading 3D view…</p>}><Deck3D /></Suspense>} />
      <Route path="/locations/:locationId" element={<LocationPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

/** Refresh the boats kept on this device when the app opens, comes back to the front, or reconnects. */
function KeepOfflineCopiesFresh({ userId }: { userId: string }) {
  useEffect(() => {
    const refresh = () => refreshOfflineBoats(userId);
    const refreshIfShown = () => { if (document.visibilityState === "visible") refresh(); };
    refresh();
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refreshIfShown);
    return () => {
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refreshIfShown);
    };
  }, [userId]);
  return null;
}

// Lets the app itself open with no signal (it's kept on the device after the first visit).
if (import.meta.env.PROD && !isNativeApp && "serviceWorker" in navigator) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => {});
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
