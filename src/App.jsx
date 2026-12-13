import { BrowserRouter, Navigate, Route, Routes } from 'react-router';

import AppFooter from './components/AppFooter.jsx';
import AppHeader from './components/AppHeader.jsx';
import RutaProtejata from './components/RutaProtejata.jsx';
import SesiuneProvider from './components/SesiuneProvider.jsx';
import AdminFacilitatePage from './pages/Admin/AdminFacilitatePage.jsx';
import AdminFacilitatiPage from './pages/Admin/AdminFacilitatiPage.jsx';
import AdminStatisticiPage from './pages/Admin/AdminStatisticiPage.jsx';
import AutentificarePage from './pages/Autentificare/AutentificarePage.jsx';
import FacilitatePage from './pages/Facilitati/FacilitatePage.jsx';
import FacilitatiPage from './pages/Facilitati/FacilitatiPage.jsx';
import InregistrarePage from './pages/Inregistrare/InregistrarePage.jsx';
import RezervarePage from './pages/Rezervari/RezervarePage.jsx';
import RezervariPage from './pages/Rezervari/RezervariPage.jsx';

/**
 * Componenta radacina: sesiunea, antetul, rutele aplicatiei si subsolul.
 */
export default function App() {
  return (
    <BrowserRouter>
      <SesiuneProvider>
        <div className="flex min-h-screen flex-col bg-page font-sans text-ink">
          <AppHeader />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
            <Routes>
              <Route path="/" element={<Navigate to="/facilitati" replace />} />
              <Route path="/facilitati" element={<FacilitatiPage />} />
              <Route path="/facilitati/:id" element={<FacilitatePage />} />
              <Route path="/inregistrare" element={<InregistrarePage />} />
              <Route path="/autentificare" element={<AutentificarePage />} />
              <Route element={<RutaProtejata />}>
                <Route path="/rezervari" element={<RezervariPage />} />
                <Route path="/rezervari/:id" element={<RezervarePage />} />
              </Route>
              <Route element={<RutaProtejata rol="Administrator" />}>
                <Route
                  path="/admin/facilitati"
                  element={<AdminFacilitatiPage />}
                />
                <Route
                  path="/admin/facilitati/:id"
                  element={<AdminFacilitatePage />}
                />
                <Route
                  path="/admin/statistici"
                  element={<AdminStatisticiPage />}
                />
              </Route>
            </Routes>
          </main>
          <AppFooter />
        </div>
      </SesiuneProvider>
    </BrowserRouter>
  );
}
