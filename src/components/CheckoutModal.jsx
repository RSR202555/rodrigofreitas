import React, { useState } from 'react';
import { X, ShieldCheck, Lock, CheckCircle2, CreditCard, QrCode } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CheckoutModal = ({ isOpen, onClose, selectedPlan }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    cpf: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !selectedPlan) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim()) {
      setError('Por favor preencha nome, e-mail e WhatsApp.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/checkout/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          cpf: formData.cpf,
          planId: selectedPlan.id,
        }),
      });

      const rawText = await response.text();
      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          response.ok
            ? 'Resposta inválida do servidor de pagamentos.'
            : `Erro no servidor (${response.status}). Verifique se a API e as variáveis do Supabase estão configuradas na Vercel.`
        );
      }

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao processar pedido');
      }

      // If in live Mercado Pago mode and initPoint is external
      if (data.checkoutUrl && data.checkoutUrl.startsWith('http') && data.mode === 'mercadopago_live') {
        window.location.href = data.checkoutUrl;
      } else {
        // Dev / Simulation checkout page
        navigate(`/checkout/pagar?orderId=${data.orderId}`);
      }
    } catch (err) {
      setError(err.message || 'Falha ao iniciar contratação. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 relative shadow-2xl border border-gray-100 max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 hover:text-dark transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cta/10 text-cta text-xs font-bold uppercase tracking-wider mb-2">
            <Lock className="w-3.5 h-3.5" /> Ambiente Seguro
          </div>
          <h3 className="text-2xl sm:text-3xl font-heading font-black text-dark">
            Contratar Consultoria
          </h3>
          <p className="text-sm text-secondary mt-1">
            Plano selecionado: <span className="font-bold text-primary">{selectedPlan.name}</span> —{' '}
            <span className="font-black text-cta text-base">{selectedPlan.price}</span>{' '}
            <span className="text-xs text-secondary">({selectedPlan.period})</span>
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
              Nome Completo *
            </label>
            <input
              type="text"
              name="name"
              required
              value={formData.name}
              onChange={handleChange}
              placeholder="Ex: Maria Silva Santos"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-cta focus:ring-2 focus:ring-cta/20 outline-none transition-all text-dark font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
              E-mail *
            </label>
            <input
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              placeholder="seuemail@exemplo.com"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-cta focus:ring-2 focus:ring-cta/20 outline-none transition-all text-dark font-medium"
            />
            <span className="text-[11px] text-gray-400 mt-1 block">
              Seu acesso à anamnese e à plataforma será enviado para este e-mail.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                WhatsApp com DDD *
              </label>
              <input
                type="tel"
                name="phone"
                required
                value={formData.phone}
                onChange={handleChange}
                placeholder="(11) 98765-4321"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-cta focus:ring-2 focus:ring-cta/20 outline-none transition-all text-dark font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                CPF (para NF / Pagamento)
              </label>
              <input
                type="text"
                name="cpf"
                value={formData.cpf}
                onChange={handleChange}
                placeholder="000.000.000-00"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-cta focus:ring-2 focus:ring-cta/20 outline-none transition-all text-dark font-medium"
              />
            </div>
          </div>

          {/* Payment Methods Info */}
          <div className="pt-2 pb-1 border-t border-gray-100 flex items-center justify-between text-xs text-secondary">
            <span className="flex items-center gap-1 font-medium text-dark">
              <QrCode className="w-4 h-4 text-cta" /> PIX Instantâneo
            </span>
            <span className="flex items-center gap-1 font-medium text-dark">
              <CreditCard className="w-4 h-4 text-cta" /> Até 12x no Cartão
            </span>
            <span className="flex items-center gap-1 text-gray-500">
              <ShieldCheck className="w-4 h-4 text-cta" /> Mercado Pago
            </span>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-cta hover:bg-cta-hover text-white font-bold py-4 px-6 rounded-2xl shadow-[0_10px_25px_rgba(14,110,96,0.3)] transition-all flex items-center justify-center gap-2 text-base hover:-translate-y-0.5 disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                Processando Checkout...
              </span>
            ) : (
              <>
                <span>Avançar para Pagamento</span>
                <span className="text-white/80 font-normal">→</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-4 text-center">
          <p className="text-[11px] text-gray-400">
            🔒 Seus dados estão protegidos por criptografia SSL 256 bits.
          </p>
        </div>
      </div>
    </div>
  );
};

export default CheckoutModal;
