import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, QrCode, CreditCard, ArrowLeft, CheckCircle2, Lock, Copy, Check } from 'lucide-react';

const CheckoutPaymentSimPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const orderId = searchParams.get('orderId');

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState('pix');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) {
      setError('ID do pedido não informado.');
      setLoading(false);
      return;
    }

    fetch(`/api/checkout/order/${orderId}`)
      .then((res) => {
        if (!res.ok) throw new Error('Pedido não localizado');
        return res.json();
      })
      .then((data) => {
        setOrder(data.order);
        if (data.order.status === 'paid') {
          navigate(`/checkout/sucesso?orderId=${orderId}`);
        }
      })
      .catch((err) => {
        setError(err.message || 'Erro ao carregar detalhes do pedido');
      })
      .finally(() => setLoading(false));
  }, [orderId, navigate]);

  const handleSimulatePayment = async () => {
    setProcessing(true);
    setError('');

    try {
      const response = await fetch('/api/checkout/simulate-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          paymentMethod: selectedMethod,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Erro ao processar pagamento');
      }

      // Smooth redirect to success page
      navigate(`/checkout/sucesso?orderId=${orderId}`);
    } catch (err) {
      setError(err.message || 'Erro ao confirmar pagamento');
      setProcessing(false);
    }
  };

  const handleCopyPix = () => {
    navigator.clipboard.writeText('00020126580014br.gov.bcb.pix0136123e4567-e89b-12d3-a456-426614174000520400005303986540' + (order ? order.amount : '297.00') + '5802BR5915Rodrigo Freitas6009Sao Paulo62070503***6304ABCD');
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FCFBFA]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cta"></div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[#FCFBFA] text-center">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full border border-gray-100">
          <p className="text-red-600 font-semibold mb-4">{error || 'Pedido não encontrado'}</p>
          <Link to="/" className="inline-block bg-primary text-white font-bold px-6 py-3 rounded-full text-sm">
            Voltar ao Início
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCFBFA] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-8">
          <Link to="/" className="inline-flex items-center gap-2 text-secondary hover:text-dark font-medium text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" /> Cancelar e voltar ao site
          </Link>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-secondary bg-white px-3 py-1.5 rounded-full border border-gray-200">
            <Lock className="w-3.5 h-3.5 text-cta" /> Checkout Seguro Mercado Pago
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Main Checkout Box */}
          <div className="md:col-span-2 bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-gray-100">
            <h2 className="text-2xl font-heading font-black text-dark mb-2">
              Escolha como pagar
            </h2>
            <p className="text-sm text-secondary mb-6">
              Ambiente de pagamento oficial protegido por criptografia de ponta.
            </p>

            {/* Payment Method Selector */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button
                type="button"
                onClick={() => setSelectedMethod('pix')}
                className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${
                  selectedMethod === 'pix'
                    ? 'border-cta bg-cta/5 text-cta'
                    : 'border-gray-200 hover:border-gray-300 text-secondary'
                }`}
              >
                <QrCode className="w-6 h-6" />
                <span className="font-bold text-sm">PIX Instantâneo</span>
                <span className="text-[11px] font-medium text-cta bg-cta/10 px-2 py-0.5 rounded-full">
                  Aprovação Imediata
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMethod('credit_card')}
                className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${
                  selectedMethod === 'credit_card'
                    ? 'border-cta bg-cta/5 text-cta'
                    : 'border-gray-200 hover:border-gray-300 text-secondary'
                }`}
              >
                <CreditCard className="w-6 h-6" />
                <span className="font-bold text-sm">Cartão de Crédito</span>
                <span className="text-[11px] text-gray-500">
                  Em até 12x
                </span>
              </button>
            </div>

            {/* Method Content */}
            {selectedMethod === 'pix' ? (
              <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200 text-center mb-6">
                <div className="w-48 h-48 mx-auto bg-white p-3 rounded-2xl border border-gray-300 shadow-inner flex items-center justify-center mb-4">
                  {/* Visual QR Code Mockup */}
                  <div className="grid grid-cols-6 gap-1 w-full h-full p-2 bg-dark rounded-lg">
                    {Array.from({ length: 36 }).map((_, i) => (
                      <div
                        key={i}
                        className={`rounded-sm ${
                          (i % 2 === 0 || i % 7 === 0 || i === 0 || i === 5 || i === 30 || i === 35)
                            ? 'bg-white'
                            : 'bg-transparent'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-xs text-secondary mb-3">
                  Abra o aplicativo do seu banco e escaneie o QR Code ou copie o código Pix abaixo:
                </p>

                <button
                  type="button"
                  onClick={handleCopyPix}
                  className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-gray-100 text-dark border border-gray-300 font-semibold py-2.5 px-4 rounded-xl text-xs transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 text-cta" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Código Pix Copiado com Sucesso!' : 'Copiar Código Pix Copia e Cola'}
                </button>
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200 mb-6 space-y-3">
                <div className="flex items-center justify-between text-xs text-secondary mb-1">
                  <span>Cartão de Crédito Protegido</span>
                  <span className="text-cta font-bold">12x de R$ {(order.amount / 12 * 1.08).toFixed(2)}</span>
                </div>
                <input
                  type="text"
                  disabled
                  value="•••• •••• •••• 4242 (Cartão de Teste Aprovado)"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-dark text-xs font-mono"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    disabled
                    value="12/28"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-dark text-xs text-center font-mono"
                  />
                  <input
                    type="text"
                    disabled
                    value="CVC 123"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-dark text-xs text-center font-mono"
                  />
                </div>
              </div>
            )}

            {/* Action Button: Confirm / Simulate real payment approval */}
            <button
              onClick={handleSimulatePayment}
              disabled={processing}
              className="w-full bg-cta hover:bg-cta-hover text-white font-bold py-4 px-6 rounded-2xl shadow-[0_10px_25px_rgba(14,110,96,0.3)] transition-all flex items-center justify-center gap-2 text-base hover:-translate-y-0.5 disabled:opacity-50"
            >
              {processing ? (
                <span className="flex items-center gap-2">
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  Confirmando Pagamento Oficial no Mercado Pago...
                </span>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Simular Pagamento Aprovado ({selectedMethod === 'pix' ? 'PIX' : 'Cartão'})</span>
                </>
              )}
            </button>

            <p className="text-[11px] text-gray-400 text-center mt-3">
              ⚡ O backend processará a aprovação via Webhook, liberará automaticamente sua Anamnese e registrará no painel do personal.
            </p>
          </div>

          {/* Sidebar Summary */}
          <div className="bg-white rounded-3xl p-6 shadow-xl border border-gray-100 flex flex-col justify-between h-fit">
            <div>
              <span className="text-xs font-bold text-cta uppercase tracking-widest block mb-2">
                Resumo da Contratação
              </span>
              <h3 className="text-xl font-heading font-black text-dark mb-4">
                {order.plan_name}
              </h3>

              <div className="space-y-3 pb-6 border-b border-gray-100 text-sm">
                <div className="flex justify-between text-secondary">
                  <span>Aluno:</span>
                  <span className="font-semibold text-dark text-right">{order.student_name}</span>
                </div>
                <div className="flex justify-between text-secondary">
                  <span>E-mail:</span>
                  <span className="font-semibold text-dark text-right truncate max-w-[140px]">{order.student_email}</span>
                </div>
                <div className="flex justify-between text-secondary">
                  <span>Status:</span>
                  <span className="font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full text-xs">
                    Aguardando Pagamento
                  </span>
                </div>
              </div>

              <div className="pt-6 pb-4">
                <div className="flex justify-between items-baseline mb-1">
                  <span className="text-sm font-medium text-secondary">Total a pagar:</span>
                  <span className="text-3xl font-heading font-black text-cta">
                    R$ {Number(order.amount).toFixed(2).replace('.', ',')}
                  </span>
                </div>
                <span className="text-[11px] text-gray-400 block text-right">
                  Sem taxa de matrícula ou cobranças ocultas
                </span>
              </div>
            </div>

            <div className="pt-6 border-t border-gray-100 flex items-center gap-2 text-xs text-secondary">
              <ShieldCheck className="w-5 h-5 text-cta flex-shrink-0" />
              <span>Garantia oficial de 7 dias com suporte direto do personal Rodrigo Freitas.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPaymentSimPage;
