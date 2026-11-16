import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FCFBFA]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cta"></div>
      </div>
    );
  }

  if (!user) {
    // If the protected route is for gestor, send to private admin login
    if (allowedRoles?.includes('gestor') && !allowedRoles?.includes('aluno')) {
      return <Navigate to="/gestor-login" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to their proper portal
    if (user.role === 'gestor') return <Navigate to="/admin" replace />;
    if (user.role === 'aluno') return <Navigate to="/aluno" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
};
