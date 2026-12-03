import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { SocketProvider } from './context/SocketContext';

import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';

import LandingPage from './pages/landing/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import FarmerDashboard from './pages/farmer/FarmerDashboard';
import BookSlotPage from './pages/farmer/BookSlotPage';
import CropRegistrationPage from './pages/farmer/CropRegistrationPage';
import ProcurementHistoryPage from './pages/farmer/ProcurementHistoryPage';
import OfficerDashboard from './pages/officer/OfficerDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import AiAssistantPage from './pages/ai/AiAssistantPage';
import LiveQueuePage from './pages/queue/LiveQueuePage';
import FacilityMapPage from './pages/map/FacilityMapPage';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-slate-500 font-medium">Verifying Session Credentials...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <div className="flex flex-col min-h-screen bg-slate-50">
              <Navbar />
              <main className="flex-grow">
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/live-queue" element={<LiveQueuePage />} />
                  <Route path="/map" element={<FacilityMapPage />} />
                  <Route path="/ai-assistant" element={<AiAssistantPage />} />

                  {/* Farmer Protected Routes */}
                  <Route
                    path="/farmer"
                    element={
                      <ProtectedRoute allowedRoles={['FARMER', 'ADMIN']}>
                        <FarmerDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/book-slot"
                    element={
                      <ProtectedRoute allowedRoles={['FARMER', 'ADMIN']}>
                        <BookSlotPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/crop-registration"
                    element={
                      <ProtectedRoute allowedRoles={['FARMER', 'ADMIN']}>
                        <CropRegistrationPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/procurement-history"
                    element={
                      <ProtectedRoute allowedRoles={['FARMER', 'ADMIN']}>
                        <ProcurementHistoryPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Officer Protected Routes */}
                  <Route
                    path="/officer"
                    element={
                      <ProtectedRoute allowedRoles={['OFFICER', 'ADMIN']}>
                        <OfficerDashboard />
                      </ProtectedRoute>
                    }
                  />

                  {/* Admin Protected Routes */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />

                  {/* Catch-all redirect to Home */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
              <Footer />
            </div>
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
