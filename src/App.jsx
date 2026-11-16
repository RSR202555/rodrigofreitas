import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import CheckoutPaymentSimPage from './pages/CheckoutPaymentSimPage';
import CheckoutSuccessPage from './pages/CheckoutSuccessPage';
import AnamnesisPage from './pages/AnamnesisPage';
import FirstAccessPage from './pages/FirstAccessPage';
import LoginPage from './pages/LoginPage';
import AdminLoginPage from './pages/AdminLoginPage';
import StudentPortal from './pages/StudentPortal';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Sales Page */}
          <Route path="/" element={<LandingPage />} />

          {/* Checkout & Payment Flow */}
          <Route path="/checkout/pagar" element={<CheckoutPaymentSimPage />} />
          <Route path="/checkout/sucesso" element={<CheckoutSuccessPage />} />

          {/* Digital Anamnese Form (Official Rodrigo Freitas Questionnaire) */}
          <Route path="/anamnese/:token" element={<AnamnesisPage />} />

          {/* Student First Access / Password Definition */}
          <Route path="/primeiro-acesso" element={<FirstAccessPage />} />

          {/* Public Student-Only Login */}
          <Route path="/login" element={<LoginPage />} />

          {/* Private Manager/Admin Login Route */}
          <Route path="/gestor-login" element={<AdminLoginPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Exclusive Student Portal (Protected) */}
          <Route
            path="/aluno/*"
            element={
              <ProtectedRoute allowedRoles={['aluno']}>
                <StudentPortal />
              </ProtectedRoute>
            }
          />

          {/* Manager / Admin Dashboard (Protected - Gestor Only) */}
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute allowedRoles={['gestor']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
