import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './App.css';
import { ThemeModeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import ErrorBoundary from './components/ErrorBoundary';
import BRLoader from './components/BRLoader';
import PageLoader from './components/PageLoader';
import Login from './pages/Login';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import useAutoLogout from './hooks/useAutoLogout';

const PartyList = lazy(() => import('./pages/PartyList'));
const Sauda = lazy(() => import('./pages/Sauda'));
const Invoice = lazy(() => import('./pages/Invoice'));
const SaudaCheck = lazy(() => import('./pages/SaudaCheck'));
const SalesInvoice = lazy(() => import('./pages/SalesInvoice'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const PaggaList = lazy(() => import('./pages/PaggaList'));
const PartyLedger = lazy(() => import('./pages/PartyLedger'));
const CaseBook = lazy(() => import('./pages/CaseBook'));
const Case = lazy(() => import('./pages/Case'));
const CreditDebitNote = lazy(() => import('./pages/CreditDebitNote'));
const UserProfile = lazy(() => import('./pages/UserProfile'));
const StockVerification = lazy(() => import('./pages/StockVerification'));
const MetalPalta = lazy(() => import('./pages/MetalPalta'));
const Pakki999 = lazy(() => import('./pages/Chorsa999'));
const Reports = lazy(() => import('./pages/Reports'));
const Outstanding = lazy(() => import('./pages/Outstanding'));
const PartyWiseReport = lazy(() => import('./pages/PartyWiseReport'));
const CompanyMaster = lazy(() => import('./pages/CompanyMaster'));

// Gold Module Pages
const GoldSauda = lazy(() => import('./pages/GoldSauda'));
const GoldPurchase = lazy(() => import('./pages/GoldPurchase'));
const GoldSale = lazy(() => import('./pages/GoldSale'));
const GoldPalta = lazy(() => import('./pages/GoldPalta'));
const GoldStock = lazy(() => import('./pages/GoldStock'));

function AuthSessionGuard() {
  const { token, logout } = useAuth();
  useAutoLogout(token, logout);
  return null;
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeModeProvider>
        <AuthProvider>
          <AuthSessionGuard />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <NavBar>
                    <Suspense fallback={<PageLoader />}>
                      <Routes>
                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/companies" element={<CompanyMaster />} />
                        <Route path="/party-list" element={<PartyList />} />
                        <Route path="/outstanding" element={<Outstanding />} />
                        <Route path="/sauda" element={<Sauda />} />
                        <Route path="/invoice" element={<Invoice />} />
                        <Route path="/sales-invoice" element={<SalesInvoice />} />
                        <Route path="/sauda-check" element={<SaudaCheck />} />
                        <Route path="/pagga-list" element={<PaggaList />} />
                        <Route path="/party-ledger" element={<PartyLedger />} />
                        <Route path="/case-book" element={<CaseBook />} />
                        <Route path="/case" element={<Case />} />
                        <Route path="/credit-debit-note" element={<CreditDebitNote />} />
                        <Route path="/profile" element={<UserProfile />} />
                        <Route path="/stock-verification" element={<StockVerification />} />
                        <Route path="/metal-palta" element={<MetalPalta />} />
                        <Route path="/pakki-999" element={<Pakki999 />} />
                        <Route path="/pakki-999/chorsa" element={<Pakki999 />} />
                        <Route path="/pakki-999/bank" element={<Pakki999 />} />
                        <Route path="/reports" element={<Reports />} />
                        <Route path="/party-wise-report" element={<PartyWiseReport />} />
                        <Route path="/party-report" element={<PartyWiseReport />} />

                        {/* Gold Module Routes */}
                        <Route path="/gold/sauda" element={<GoldSauda />} />
                        <Route path="/gold/purchase" element={<GoldPurchase />} />
                        <Route path="/gold/sale" element={<GoldSale />} />
                        <Route path="/gold/palta" element={<GoldPalta />} />
                        <Route path="/gold/stock" element={<GoldStock />} />

                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                      </Routes>
                    </Suspense>
                  </NavBar>
                </ProtectedRoute>
              }
            />
          </Routes>
          <ToastContainer />
          <BRLoader />
        </AuthProvider>
      </ThemeModeProvider>
    </ErrorBoundary>
  );
}

export default App;
