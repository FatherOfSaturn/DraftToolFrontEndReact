import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { env } from '../config/env';
import { AccountPage } from '../features/account/pages/AccountPage';
import { AuthProvider } from '../features/auth/AuthContext';
import { RequireAuth } from '../features/auth/RequireAuth';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { DeckBuilderPage } from '../features/deck-builder/pages/DeckBuilderPage';
import { DraftRouteWrapper } from '../features/draft/pages/DraftRouteWrapper';
import { ClassicDraftRouteWrapper } from '../features/draft/pages/ClassicDraftRouteWrapper';
import { BurnDraftRouteWrapper } from '../features/draft/pages/BurnDraftRouteWrapper';
import { DraftSelectionPage } from '../features/draft/pages/DraftSelectionPage';
import { DraftSetupPage } from '../features/draft/pages/DraftSetupPage';
import { ClassicDraftSetupPage } from '../features/draft/pages/ClassicDraftSetupPage';
import { BurnDraftSetupPage } from '../features/draft/pages/BurnDraftSetupPage';
import type { RitualDefinition } from '../features/draft/pages/DraftSelectionPage';
import { FeatureRequestPage } from '../features/feature-requests/pages/FeatureRequestPage';
import { AdminPage } from '../features/admin/pages/AdminPage';
import { ActiveLobbiesPage } from '../features/active-lobbies/pages/ActiveLobbiesPage';
import { AppErrorBoundary } from '../shared/components/AppErrorBoundary';
import { lobbySetupUrl } from '../features/lobby/lib/lobbyRoutes';
import { HomePage } from '../features/home/pages/HomePage';
import { DonatePage } from '../features/donations/pages/DonatePage';
import { DonationThanksPage } from '../features/donations/pages/DonationThanksPage';
import { MulliganSimulatorPage } from '../features/mulligan-simulator/pages/MulliganSimulatorPage';
import { ScrollToTop } from '../shared/components/ScrollToTop';
import { ToastProvider } from '../shared/components/Toast';
import { ThemeProvider } from '../shared/theme/ThemeContext';

/**
 * Route table:
 *   /                              HomePage
 *   /draft-selection               DraftSelectionPage (choose a draft mode)
 *   /draft-setup                   DraftSetupPage (create or join pyramid draft)
 *   /draft-setup/classic           ClassicDraftSetupPage (create or join classic draft)
 *   /draft-setup/burn              BurnDraftSetupPage (create or join burn draft)
 *   /active-lobbies                ActiveLobbiesPage (browse open lobbies)
 *   /draft/:gameID/:playerName     DraftPage (the live draft board), via DraftRouteWrapper
 *   /classic-draft/:gameID/:playerName   ClassicDraftPage (the classic draft board), via ClassicDraftRouteWrapper
 *   /burn-draft/:gameID/:playerName      BurnDraftPage (the burn draft board), via BurnDraftRouteWrapper
 *   /deckbuilder/:gameID?/:playerName?   DeckBuilderPage (params optional — see its own docs)
 *   /account                       AccountPage
 *   /donate                        DonatePage (also the Stripe cancel URL target)
 *   /donate/thanks                 DonationThanksPage (Stripe success redirect, ?session_id=...)
 *   /mulligan-simulator            MulliganSimulatorPage
 *   /login                         LoginPage
 *   *                              redirects to /
 *
 * The three *Route wrapper functions below exist only so their pages can
 * take a plain callback prop (onSelectRitual, onEnterDraft, etc.)
 * instead of depending on react-router directly — keeps those page
 * components easier to reuse or test outside a router.
 */
export function App() {
  return (
    <GoogleOAuthProvider clientId={env.googleClientId}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollToTop />
          <ToastProvider>
            <AppErrorBoundary>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/draft-selection" element={<DraftSelectionRoute />} />
              <Route path="/draft-setup" element={<DraftSetupRoute />} />
              <Route path="/draft-setup/classic" element={<ClassicDraftSetupRoute />} />
              <Route path="/draft-setup/burn" element={<BurnDraftSetupRoute />} />
              <Route path="/active-lobbies" element={<ActiveLobbiesRoute />} />
              <Route path="/draft/:gameID/:playerName" element={<DraftRouteWrapper />} />
              <Route path="/classic-draft/:gameID/:playerName" element={<ClassicDraftRouteWrapper />} />
              <Route path="/burn-draft/:gameID/:playerName" element={<BurnDraftRouteWrapper />} />
              <Route path="/deckbuilder/:gameID?/:playerName?" element={<DeckBuilderPage />} />
              <Route
                path="/account"
                element={
                  env.skipAuth ? (
                    <AccountPage />
                  ) : (
                    <RequireAuth>
                      <AccountPage />
                    </RequireAuth>
                  )
                }
              />
              <Route path="/donate" element={<DonatePage />} />
              <Route path="/donate/thanks" element={<DonationThanksPage />} />
              <Route path="/mulligan-simulator" element={<MulliganSimulatorPage />} />
              <Route path="/feature-requests" element={<FeatureRequestPage />} />
              <Route
                path="/admin"
                element={
                  env.skipAuth ? (
                    <AdminPage />
                  ) : (
                    <RequireAuth>
                      <AdminPage />
                    </RequireAuth>
                  )
                }
              />
              <Route path="/login" element={<LoginPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </AppErrorBoundary>
          </ToastProvider>
        </BrowserRouter>
      </AuthProvider>
      </ThemeProvider>
    </GoogleOAuthProvider>
  );
}

// Draft mode selection routes each ritual card to the appropriate setup flow.
function DraftSelectionRoute() {
  const navigate = useNavigate();
  return (
    <DraftSelectionPage
      onSelectRitual={(ritual: RitualDefinition) => {
        if (ritual.id === 'planeswalkers-trial') {
          navigate('/draft-setup/classic');
        } else if (ritual.id === 'burn-draft') {
          navigate('/draft-setup/burn');
        } else {
          navigate('/draft-setup');
        }
      }}
      onCreateNewRitual={() => navigate('/feature-requests')}
    />
  );
}

// Thin wrapper so DraftSetupPage's onEnterDraft callback can call the real
// router's navigate() instead of taking a navigate function as a prop.
function DraftSetupRoute() {
  const navigate = useNavigate();
  return (
    <DraftSetupPage
      onEnterDraft={(gameID, playerName) =>
        navigate(`/draft/${encodeURIComponent(gameID)}/${encodeURIComponent(playerName)}`)
      }
    />
  );
}

function ClassicDraftSetupRoute() {
  const navigate = useNavigate();
  return (
    <ClassicDraftSetupPage
      onEnterDraft={(gameID, playerName) =>
        navigate(`/classic-draft/${encodeURIComponent(gameID)}/${encodeURIComponent(playerName)}`)
      }
    />
  );
}

function BurnDraftSetupRoute() {
  const navigate = useNavigate();
  return (
    <BurnDraftSetupPage
      onEnterDraft={(gameID, playerName) =>
        navigate(`/burn-draft/${encodeURIComponent(gameID)}/${encodeURIComponent(playerName)}`)
      }
    />
  );
}

// "Create Lobby" sends users to the format picker; a successful join opens the
// matching setup page with the saved session so its lobby view hydrates.
function ActiveLobbiesRoute() {
  const navigate = useNavigate();
  return (
    <ActiveLobbiesPage
      onCreateLobby={() => navigate('/draft-selection')}
      onJoined={(lobby) => navigate(lobbySetupUrl(lobby.draftType, lobby.lobbyCode))}
    />
  );
}
