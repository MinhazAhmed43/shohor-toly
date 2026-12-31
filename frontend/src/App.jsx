import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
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
import TransportRequestPage from './pages/TransportRequestPage';
import CommunityPage from './pages/CommunityPage';
import ReportDetailsPage from './pages/ReportDetailsPage';
import EventsPage from './pages/EventsPage';
import EventDetailsPage from './pages/EventDetailsPage';
import CityInfoPage from './pages/CityInfoPage';
import CityInfoDetailsPage from './pages/CityInfoDetailsPage';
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
import NeighborhoodsPage from './pages/NeighborhoodsPage';
import NeighborhoodDetailsPage from './pages/NeighborhoodDetailsPage';
import NeighborhoodFeedPage from './pages/NeighborhoodFeedPage';
import NeighborhoodListingPage from './pages/NeighborhoodListingPage';
import NeighborhoodBoardPage from './pages/NeighborhoodBoardPage';
import NeighborhoodManagePage from './pages/NeighborhoodManagePage';
import MyNeighborhoodsPage from './pages/MyNeighborhoodsPage';
import NeighborhoodMembersPage from './pages/NeighborhoodMembersPage';
import NeighborhoodMapPage from './pages/NeighborhoodMapPage';
import NeighborhoodMarketplacePage from './pages/NeighborhoodMarketplacePage';
import ChatPage from './pages/ChatPage';
import ChatModerationPage from './pages/ChatModerationPage';
import MarketplacePage from './pages/MarketplacePage';
import ListingDetailsPage from './pages/ListingDetailsPage';
import ListingFormPage from './pages/ListingFormPage';
import MyListingsPage from './pages/MyListingsPage';
import SellerProfilePage from './pages/SellerProfilePage';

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
            <Route
              path="/transport/request"
              element={
                <ProtectedRoute>
                  <TransportRequestPage />
                </ProtectedRoute>
              }
            />
            <Route path="/transport/:id" element={<TransportDetailsPage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="/community/:id" element={<ReportDetailsPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/:id" element={<EventDetailsPage />} />
            <Route path="/emergency" element={<EmergencyPage />} />
            <Route path="/city-information" element={<CityInfoPage />} />
            <Route path="/city-information/:id" element={<CityInfoDetailsPage />} />

            <Route path="/marketplace" element={<MarketplacePage />} />
            <Route path="/marketplace/listings/:id" element={<ListingDetailsPage />} />
            <Route path="/marketplace/sellers/:userId" element={<SellerProfilePage />} />
            <Route path="/marketplace/new" element={<ProtectedRoute><ListingFormPage /></ProtectedRoute>} />
            <Route path="/marketplace/edit/:id" element={<ProtectedRoute><ListingFormPage /></ProtectedRoute>} />
            <Route path="/marketplace/my-listings" element={<ProtectedRoute><MyListingsPage /></ProtectedRoute>} />
            <Route path="/neighborhoods" element={<NeighborhoodsPage />} />
            <Route path="/neighborhoods/:slug/members" element={<NeighborhoodMembersPage />} />
            <Route path="/neighborhoods/:slug/map" element={<NeighborhoodMapPage />} />
            <Route path="/neighborhoods/:slug/marketplace" element={<NeighborhoodMarketplacePage />} />
            <Route path="/neighborhoods/:slug/feed" element={<NeighborhoodFeedPage />} />
            <Route path="/neighborhoods/:slug/help" element={<NeighborhoodListingPage key="help" path="help-requests" />} />
            <Route path="/neighborhoods/:slug/lost-found" element={<NeighborhoodListingPage key="lost" path="lost-found" />} />
            <Route path="/neighborhoods/:slug/polls" element={<NeighborhoodBoardPage key="polls" path="polls" />} />
            <Route path="/neighborhoods/:slug/events" element={<NeighborhoodBoardPage key="events" path="events" />} />
            <Route path="/neighborhoods/:slug/notices" element={<NeighborhoodBoardPage key="notices" path="notices" />} />
            <Route path="/neighborhoods/:slug" element={<NeighborhoodDetailsPage />} />
            <Route path="/neighborhoods/manage/:id" element={<ProtectedRoute><NeighborhoodManagePage /></ProtectedRoute>} />
            <Route path="/my-neighborhoods" element={<ProtectedRoute><MyNeighborhoodsPage /></ProtectedRoute>} />

            <Route path="/chat" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
            <Route path="/chat/moderation" element={<ProtectedRoute allowedRoles={['admin']}><ChatModerationPage /></ProtectedRoute>} />
            <Route path="/chat/:conversationId" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />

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
          <Route path="/merchant/register" element={<Navigate to="/profile" replace />} />
          <Route path="*" element={<div className="py-20 text-center"><h1 className="text-2xl font-bold">404: Page not found</h1><a href="/" className="text-[#2563EB] underline">Back to home</a></div>} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}