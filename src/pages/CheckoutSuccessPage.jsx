import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ArrowRight, ClipboardCheck, Sparkles, ShieldCheck } from 'lucide-react';

const CheckoutSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const orderId = searchParams.get('orderId');

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) {
      setError('Identificador do pedido ausente.');
      setLoading(false);
      return;
    }

    fetch(`/api/checkout/order/${orderId}`)
      .then((res) => {
        if (!res.ok) throw new Error('Pedido não encontrado');
        return res.json();
      })
      .then((data) => {
        setOrder(data.order);
      })
      .catch((err) => {
        setError(err.message || 'Erro ao carregar confirmação');
      })
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FCFBFA]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cta"></div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#FCFBFA]">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center">
          <p className="text-red-600 font-semibold mb-4">{error || 'Pedido não localizado'}</p>
          <Link to="/" className="inline-block bg-primary text-white font-bold px-6 py-3 rounded-full text-sm">
            Voltar ao Início
          </Link>
        </div>
      </div>
    );
  }

  const anamnesisUrl = `/anamnese/${order.access_token}`;

  return (
    <div className="min-h-screen bg-[#FCFBFA] py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-xl w-full bg-white rounded-3xl shadow-2xl border border-gray-100 p-8 sm:p-12 text-center relative overflow-hidden">
        {/* Glow circle background */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-cta/10 rounded-full blur-3xl pointer-events-none -z-10"></div>

        {/* Success Icon */}
        <div className="w-20 h-20 rounded-full bg-cta/15 text-cta flex items-center justify-center mx-auto mb-6 shadow-inner">
          <CheckCircle2 className="w-12 h-12" />
        </div>

        <span className="text-cta font-bold tracking-widest text-xs uppercase mb-2 block">
          Pagamento Confirmado com Sucesso!
        </span>

        <h1 className="text-3xl sm:text-4xl font-heading font-black text-dark mb-4 tracking-tight">
          Parabéns, {order.student_name}! 🎉
        </h1>

        <p className="text-secondary text-base mb-8">
          Sua contratação do <strong className="text-primary">{order.plan_name}</strong> foi confirmada. Agora precisamos conhecer você para que o personal Rodrigo Freitas possa elaborar o seu protocolo individualizado.
        </p>

        {/* Next Step Box */}
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6 text-left mb-8">
          <div className="flex items-center gap-3 mb-3">
            <span className="w-8 h-8 rounded-full bg-cta text-white font-bold text-sm flex items-center justify-center">
              3
            </span>
            <div>
              <h4 className="font-heading font-bold text-dark text-base">
                Próxima Etapa: Preencher a Anamnese
              </h4>
              <p className="text-xs text-secondary">
                Leva apenas de 3 a 5 minutos e seu progresso é salvo automaticamente.
              </p>
            </div>
          </div>
          <ul className="text-xs text-secondary space-y-1.5 pl-11 list-disc">
            <li>Histórico médico e restrições articulares</li>
            <li>Nível de atividade física e objetivos</li>
            <li>Rotina diária, postura e sono</li>
          </ul>
        </div>

        {/* Primary Action Button */}
        <Link
          to={anamnesisUrl}
          className="w-full inline-flex items-center justify-center gap-3 bg-cta hover:bg-cta-hover text-white font-bold py-4 px-8 rounded-2xl shadow-[0_10px_25px_rgba(14,110,96,0.3)] transition-all text-base hover:-translate-y-0.5"
        >
          <ClipboardCheck className="w-5 h-5" />
          <span>Preencher Anamnese Agora</span>
          <ArrowRight className="w-5 h-5" />
        </Link>

        <p className="text-xs text-gray-400 mt-6">
          Também enviamos uma cópia deste link de acesso para o seu e-mail: <strong className="text-secondary">{order.student_email}</strong>
        </p>
      </div>
    </div>
  );
};

export default CheckoutSuccessPage;
