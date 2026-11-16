import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [student, setStudent] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('alivia_dor_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
        .then((res) => {
          if (!res.ok) {
            throw new Error('Sessão expirada');
          }
          return res.json();
        })
        .then((data) => {
          setUser(data.user);
          setStudent(data.student || null);
        })
        .catch(() => {
          logout();
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = (authToken, authUser, authStudent) => {
    localStorage.setItem('alivia_dor_token', authToken);
    setToken(authToken);
    setUser(authUser);
    if (authStudent) setStudent(authStudent);
  };

  const logout = () => {
    localStorage.removeItem('alivia_dor_token');
    setToken(null);
    setUser(null);
    setStudent(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        student,
        token,
        loading,
        login,
        logout,
        isAuthenticated: !!user,
        isGestor: user?.role === 'gestor',
        isAluno: user?.role === 'aluno',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
