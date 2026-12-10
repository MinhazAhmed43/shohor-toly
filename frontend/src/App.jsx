
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AppProvider } from './context/AppContext';
import MainLayout from './components/layout/MainLayout';
import HomePage from './pages/HomePage';
import ExplorePage from './pages/ExplorePage';
import DealsPage from './pages/DealsPage';
import OfferDetailsPage from './pages/OfferDetailsPage';
import BusinessesPage from './pages/BusinessesPage';
import BusinessDetailsPage from './pages/BusinessDetailsPage';
import TransportPage from './pages/TransportPage';
import TransportDetailsPage from './pages/TransportDetailsPage';
import CommunityPage from './pages/CommunityPage';
import ReportDetailsPage from './pages/ReportDetailsPage';
import EventsPage from './pages/EventsPage';
import EventDetailsPage from './pages/EventDetailsPage';
import EmergencyPage from './pages/EmergencyPage';
import {
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  VerifyEmailPage
} from './pages/AuthPages';
import UserProfilePage from './pages/UserProfilePage';
import UserDashboardPage from './pages/UserDashboardPage';
import MerchantDashboardPage from './pages/MerchantDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import { ProtectedRoute } from './components/auth/ProtectedRoute';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Toaster position="top-right" />
        <Routes>
          <Route element={<MainLayout />}>
            {/* Public City Discovery Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/deals" element={<DealsPage />} />
            <Route path="/deals/:id" element={<OfferDetailsPage />} />
            <Route path="/businesses" element={<BusinessesPage />} />
            <Route path="/businesses/:slug" element={<BusinessDetailsPage />} />
            <Route path="/transport" element={<TransportPage />} />
            <Route path="/transport/:id" element={<TransportDetailsPage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="/community/:id" element={<ReportDetailsPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/:id" element={<EventDetailsPage />} />
            <Route path="/emergency" element={<EmergencyPage />} />

            {/* Authentication Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />

            {/* Protected User Routes */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <UserProfilePage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <UserDashboardPage />
                </ProtectedRoute>
              }
            />

            {/* Merchant Dashboard */}
            <Route
              path="/merchant/dashboard"
              element={
                <ProtectedRoute allowedRoles={['merchant']}>
                  <MerchantDashboardPage />
                </ProtectedRoute>
              }
            />

            {/* Admin Dashboard */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
