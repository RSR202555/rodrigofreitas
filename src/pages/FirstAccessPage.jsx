import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Lock, CheckCircle2, ShieldCheck, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FirstAccessPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { login } = useAuth();

  const [studentInfo, setStudentInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setError('Token de acesso não informado.');
      setLoading(false);
      return;
    }

    fetch(`/api/auth/verify-access-token/${token}`)
      .then(res => {
        if (!res.ok) throw new Error('Token inválido ou expirado');
        return res.json();
      })
      .then(data => {
        if (data.hasAccount) {
          throw new Error('Sua conta já foi ativada anteriormente. Faça login com seu e-mail e senha.');
        }
        setStudentInfo(data.student);
      })
      .catch(err => {
        setError(err.message || 'Erro ao validar link de acesso');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('A senha deve conter pelo menos 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/setup-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessToken: token,
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao cadastrar senha');
      }

      login(data.token, data.user);
      navigate('/aluno');
    } catch (err) {
      setError(err.message || 'Falha ao salvar senha');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FCFBFA]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cta"></div>
      </div>
    );
  }

  if (error && !studentInfo) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#FCFBFA]">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center">
          <p className="text-red-600 font-semibold mb-4">{error}</p>
          <Link to="/login" className="inline-block bg-primary text-white font-bold px-6 py-3 rounded-full text-sm">
            Ir para a Tela de Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCFBFA] py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl border border-gray-100 p-8 sm:p-10 text-center">
        <Link to="/" className="inline-block mb-4">
          <img src="/logo.png" alt="Alivia Dor" className="h-12 w-auto mx-auto object-contain" />
        </Link>

        <span className="text-cta font-bold tracking-widest text-xs uppercase mb-1 block">
          Primeiro Acesso • Aluno
        </span>

        <h2 className="text-2xl sm:text-3xl font-heading font-black text-dark mb-2">
          Crie sua Senha
        </h2>

        <p className="text-xs text-secondary mb-6">
          Olá, <strong className="text-primary">{studentInfo?.name}</strong>! Defina sua senha pessoal para acessar sua Área do Aluno, seus protocolos e o link do MFITT.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs text-left">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1">
              E-mail de Acesso
            </label>
            <input
              type="text"
              disabled
              value={studentInfo?.email || ''}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-gray-500 text-xs font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1">
              Nova Senha (mínimo 6 dígitos) *
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-cta focus:ring-2 focus:ring-cta/20 outline-none transition-all text-dark text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1">
              Confirmar Senha *
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-cta focus:ring-2 focus:ring-cta/20 outline-none transition-all text-dark text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-cta hover:bg-cta-hover text-white font-bold py-3.5 px-6 rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 text-sm hover:-translate-y-0.5 disabled:opacity-50 mt-2"
          >
            {submitting ? (
              <span>Salvando Senha...</span>
            ) : (
              <>
                <span>Ativar Conta e Entrar</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-[11px] text-gray-400 mt-6">
          🔒 Senha criptografada com salt e hash seguro bcrypt.
        </p>
      </div>
    </div>
  );
};

export default FirstAccessPage;
