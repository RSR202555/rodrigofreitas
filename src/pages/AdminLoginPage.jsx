import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, ArrowRight, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AdminLoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          targetRole: 'gestor', // Enforces manager-only login
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao realizar login administrativo');
      }

      login(data.token, data.user);
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Falha no login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0E1720] text-white py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-cta/15 rounded-full blur-[140px] pointer-events-none -z-10"></div>

      <div className="max-w-md w-full bg-[#172A3A] rounded-3xl shadow-2xl border border-white/10 p-8 sm:p-10 relative">
        <div className="text-center mb-8">
          <Link to="/" className="inline-block mb-4">
            <img src="/logo.png" alt="Alivia Dor" className="h-12 w-auto mx-auto object-contain brightness-110" />
          </Link>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cta/20 text-cta-hover text-xs font-bold uppercase tracking-wider mb-2 border border-cta/30">
            <ShieldCheck className="w-3.5 h-3.5" /> Rota Privada • Gestão
          </div>

          <h2 className="text-2xl sm:text-3xl font-heading font-black text-white mt-1">
            Painel do Gestor
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Área confidencial para controle de alunos, anamneses e protocolos.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-2xl bg-red-950/60 border border-red-500/30 text-red-300 text-xs leading-relaxed">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1.5">
              E-mail do Administrador
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="gestor@exemplo.com"
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-white/10 bg-white/5 focus:border-cta focus:ring-2 focus:ring-cta/20 outline-none transition-all text-white text-sm font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1.5">
              Senha de Acesso
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-white/10 bg-white/5 focus:border-cta focus:ring-2 focus:ring-cta/20 outline-none transition-all text-white text-sm font-medium"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-cta hover:bg-cta-hover text-white font-bold py-3.5 px-6 rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 text-sm hover:-translate-y-0.5 disabled:opacity-50 mt-4 cursor-pointer"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                Autenticando Gestor...
              </span>
            ) : (
              <>
                <KeyRound className="w-4 h-4" />
                <span>Acessar Painel Administrativo</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-white/10 text-center">
          <Link to="/" className="text-xs text-gray-400 hover:text-white transition-colors">
            ← Voltar para a página pública
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
