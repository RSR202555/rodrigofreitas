import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Dumbbell, FileText, CheckCircle2, Clock, ExternalLink, AlertCircle, 
  Calendar, ShieldCheck, LogOut, User, ChevronRight, Sparkles, MessageCircle 
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CREF_NUMBER, WHATSAPP_URL } from '../constants';

const StudentPortal = () => {
  const { user, student, logout } = useAuth();
  const [protocolData, setProtocolData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'protocol' | 'anamnesis'
  const [anamnesisDetails, setAnamnesisDetails] = useState(null);

  useEffect(() => {
    fetch('/api/protocols/my-protocol', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('alivia_dor_token')}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setProtocolData(data);
      })
      .catch((err) => console.error('Erro ao carregar dados do aluno:', err))
      .finally(() => setLoading(false));
  }, []);

  const currentStudent = protocolData?.student || student;
  const protocol = protocolData?.protocol;
  const mfittLink = currentStudent?.mfittLink || currentStudent?.mfitt_link;

  // Status mapping
  const statusLabels = {
    AGUARDANDO_PAGAMENTO: { label: 'Aguardando Pagamento', color: 'bg-amber-50 text-amber-700 border-amber-200' },
    PAGAMENTO_APROVADO: { label: 'Pagamento Aprovado', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    AGUARDANDO_ANAMNESE: { label: 'Aguardando Preenchimento da Anamnese', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    ANAMNESE_EM_ANDAMENTO: { label: 'Anamnese em Preenchimento', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    ANAMNESE_ENVIADA: { label: 'Anamnese Enviada', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    AGUARDANDO_ELABORACAO_PROTOCOLO: { label: 'Aguardando Elaboração do Protocolo', color: 'bg-purple-50 text-purple-700 border-purple-200' },
    PROTOCOLO_EM_ELABORACAO: { label: 'Protocolo em Elaboração pelo Personal', color: 'bg-purple-50 text-purple-700 border-purple-200' },
    PROTOCOLO_PUBLICADO: { label: 'Protocolo Disponível', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    CONSULTORIA_ATIVA: { label: 'Consultoria Ativa', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    CONSULTORIA_ENCERRADA: { label: 'Consultoria Encerrada', color: 'bg-gray-100 text-gray-700 border-gray-300' },
  };

  const statusInfo = statusLabels[currentStudent?.status] || {
    label: currentStudent?.status || 'Em Acompanhamento',
    color: 'bg-gray-50 text-gray-700 border-gray-200',
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FCFBFA]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cta"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCFBFA] text-dark font-sans pb-16">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/">
              <img src="/logo.png" alt="Alivia Dor" className="h-10 sm:h-12 w-auto object-contain" />
            </Link>
            <span className="hidden sm:inline-block text-xs font-bold text-secondary uppercase tracking-widest pl-3 border-l border-gray-200">
              Área do Aluno
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <span className="block text-xs font-bold text-dark">{user?.name}</span>
              <span className="text-[11px] text-secondary">{user?.email}</span>
            </div>
            <button
              onClick={logout}
              className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-secondary hover:text-dark transition-colors flex items-center gap-1.5 text-xs font-semibold"
              title="Sair da conta"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-primary via-[#1A3348] to-primary text-white rounded-3xl p-6 sm:p-10 shadow-xl mb-8 relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <span className="text-cta-hover font-bold text-xs uppercase tracking-widest block mb-2">
              Acompanhamento Personalizado
            </span>
            <h1 className="text-3xl sm:text-4xl font-heading font-black mb-3">
              Olá, {user?.name?.split(' ')[0]}! 👋
            </h1>
            <p className="text-gray-300 text-sm leading-relaxed mb-6">
              Bem-vindo ao seu painel exclusivo do Programa Alivia Dor com Rodrigo Freitas. Aqui você acompanha o status da sua consultoria, seu protocolo e seus treinos no MFITT.
            </p>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white/10 backdrop-blur-sm border border-white/20">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Status Atual: {statusInfo.label}</span>
            </div>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex items-center gap-2 mb-8 border-b border-gray-200 pb-3 overflow-x-auto">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-5 py-2.5 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 ${
              activeTab === 'overview'
                ? 'bg-cta text-white shadow-sm'
                : 'bg-white hover:bg-gray-100 text-secondary border border-gray-200'
            }`}
          >
            <Dumbbell className="w-4 h-4" />
            Visão Geral & Treino
          </button>

          <button
            onClick={() => setActiveTab('protocol')}
            className={`px-5 py-2.5 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 ${
              activeTab === 'protocol'
                ? 'bg-cta text-white shadow-sm'
                : 'bg-white hover:bg-gray-100 text-secondary border border-gray-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            Meu Protocolo Detalhado
          </button>
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left 2 Cols: HIGHLIGHT CARD: MEU TREINO MFITT */}
            <div className="lg:col-span-2 space-y-8">
              {/* CARD DE DESTAQUE: MEU TREINO MFITT */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border-2 border-cta/30 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-cta/10 rounded-full blur-3xl pointer-events-none -z-10"></div>

                <div className="flex items-center justify-between mb-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cta/10 text-cta text-xs font-bold uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" /> Ficha de Treino Oficial
                  </div>
                  <span className="text-xs font-semibold text-secondary">
                    Plataforma MFITT
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-heading font-black text-dark mb-3">
                  MEU TREINO — MFITT
                </h2>

                <p className="text-sm text-secondary mb-6 leading-relaxed">
                  Seus treinos, séries, repetições, intervalos e vídeos demonstrativos de cada exercício são disponibilizados individualmente através da plataforma parceira <strong>MFITT</strong>.
                </p>

                {/* If MFITT Link is registered */}
                {mfittLink ? (
                  <div className="p-6 rounded-2xl bg-cta/5 border border-cta/20 mb-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <span className="text-xs font-bold text-cta uppercase tracking-widest block mb-1">
                          ✓ Treino Cadastrado e Disponível
                        </span>
                        <p className="text-xs text-secondary">
                          Clique no botão ao lado para abrir sua ficha no MFITT em uma nova aba.
                        </p>
                      </div>

                      <a
                        href={/^https?:\/\//i.test(mfittLink) ? mfittLink : `https://${mfittLink}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 bg-cta hover:bg-cta-hover text-white font-bold py-3.5 px-6 rounded-2xl shadow-[0_10px_20px_rgba(14,110,96,0.3)] transition-all text-sm flex-shrink-0 hover:-translate-y-0.5"
                      >
                        <Dumbbell className="w-4 h-4" />
                        <span>Abrir Meu Treino no MFITT</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                ) : (
                  /* If MFITT Link is NOT registered yet */
                  <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 mb-4 flex items-start gap-4">
                    <Clock className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-amber-900 text-sm mb-1">
                        Seu treino está sendo preparado pelo personal Rodrigo Freitas
                      </h4>
                      <p className="text-xs text-amber-800 leading-relaxed">
                        Com base na sua anamnese e limitações articulares, o personal está montando sua prescrição no MFITT. Assim que estiver concluído, o link direto de acesso aparecerá aqui e você receberá uma notificação!
                      </p>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-gray-100 flex items-center gap-2 text-xs text-secondary">
                  <ShieldCheck className="w-4 h-4 text-cta" />
                  <span>Dica: Você pode acessar pelo celular ou computador diretamente pelo navegador.</span>
                </div>
              </div>

              {/* Protocol summary card */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-heading font-black text-dark">
                    Protocolo Personalizado
                  </h3>
                  {protocol ? (
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                      Publicado
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-amber-600 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                      Em Elaboração
                    </span>
                  )}
                </div>

                {protocol ? (
                  <div className="space-y-4">
                    <h4 className="text-lg font-bold text-primary">{protocol.name}</h4>
                    {protocol.description && (
                      <p className="text-sm text-secondary leading-relaxed">
                        {protocol.description}
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {protocol.start_date && (
                        <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                          <span className="text-[11px] font-bold text-secondary uppercase block">Início</span>
                          <span className="text-xs font-semibold text-dark">{protocol.start_date}</span>
                        </div>
                      )}
                      {protocol.end_date && (
                        <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                          <span className="text-[11px] font-bold text-secondary uppercase block">Acompanhamento Até</span>
                          <span className="text-xs font-semibold text-dark">{protocol.end_date}</span>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => setActiveTab('protocol')}
                      className="inline-flex items-center gap-2 text-cta font-bold text-xs hover:underline pt-2"
                    >
                      <span>Ver todas as orientações e recomendações</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-secondary leading-relaxed">
                    Seu protocolo personalizado de exercícios e orientações posturais será publicado nesta área assim que o personal concluir a avaliação da sua anamnese.
                  </p>
                )}
              </div>
            </div>

            {/* Right 1 Col: Consulting Info & Steps */}
            <div className="space-y-6">
              {/* Stepper info */}
              <div className="bg-white rounded-3xl p-6 shadow-xl border border-gray-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-secondary mb-4">
                  Etapas da sua Consultoria
                </h4>

                <div className="space-y-4 text-xs">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 font-bold">
                      ✓
                    </div>
                    <div>
                      <span className="font-bold text-dark block">1. Contratação e Pagamento</span>
                      <span className="text-secondary">Confirmado via Mercado Pago</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 font-bold ${
                      currentStudent?.status !== 'AGUARDANDO_ANAMNESE' && currentStudent?.status !== 'AGUARDANDO_PAGAMENTO'
                        ? 'bg-emerald-100 text-emerald-600'
                        : 'bg-amber-100 text-amber-600'
                    }`}>
                      {currentStudent?.status !== 'AGUARDANDO_ANAMNESE' && currentStudent?.status !== 'AGUARDANDO_PAGAMENTO' ? '✓' : '2'}
                    </div>
                    <div>
                      <span className="font-bold text-dark block">2. Anamnese Digital</span>
                      <span className="text-secondary">
                        {currentStudent?.status === 'AGUARDANDO_ANAMNESE' ? (
                          <Link to={`/anamnese/${currentStudent?.access_token}`} className="text-cta font-bold underline">
                            Preencher Anamnese Agora →
                          </Link>
                        ) : 'Enviada e registrada no sistema'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 font-bold ${
                      protocol ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {protocol ? '✓' : '3'}
                    </div>
                    <div>
                      <span className="font-bold text-dark block">3. Elaboração do Protocolo</span>
                      <span className="text-secondary">
                        {protocol ? 'Concluído por Rodrigo Freitas' : 'Em análise individual'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 font-bold ${
                      mfittLink ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {mfittLink ? '✓' : '4'}
                    </div>
                    <div>
                      <span className="font-bold text-dark block">4. Treino no MFITT</span>
                      <span className="text-secondary">
                        {mfittLink ? 'Liberado para execução' : 'Aguardando publicação'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Personal Rodrigo Freitas Support */}
              <div className="bg-white rounded-3xl p-6 shadow-xl border border-gray-100 text-center">
                <img
                  src="/RODRIGOFREITAS.jpeg"
                  alt="Rodrigo Freitas"
                  className="w-16 h-16 rounded-full mx-auto object-cover object-top mb-3 border-2 border-cta shadow-md"
                />
                <h4 className="font-heading font-bold text-dark text-sm">
                  Rodrigo Freitas
                </h4>
                <p className="text-[11px] text-secondary mb-4">
                  Seu Personal Trainer • {CREF_NUMBER} • Especialista em Movimento e Alívio de Dores
                </p>

                <p className="text-xs text-secondary mb-4">
                  Dúvidas sobre seu protocolo ou execução? Entre em contato pelo WhatsApp oficial da consultoria.
                </p>

                <a
                  href={`${WHATSAPP_URL}?text=Ol%C3%A1%20Rodrigo!%20Sou%20aluno%20da%20consultoria%20Alivia%20Dor.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Falar no WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* PROTOCOL TAB */}
        {activeTab === 'protocol' && (
          <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-xl border border-gray-100 max-w-4xl mx-auto">
            {protocol ? (
              <div className="space-y-8">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-cta block mb-1">
                    Protocolo Individualizado
                  </span>
                  <h2 className="text-3xl font-heading font-black text-dark">
                    {protocol.name}
                  </h2>
                  <span className="text-xs text-secondary block mt-1">
                    Publicado em: {new Date(protocol.published_at || protocol.created_at).toLocaleDateString('pt-BR')}
                  </span>
                </div>

                {protocol.description && (
                  <div className="p-6 rounded-2xl bg-gray-50 border border-gray-200">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-secondary mb-2">
                      Descrição Geral do Protocolo
                    </h4>
                    <p className="text-sm text-dark leading-relaxed whitespace-pre-line">
                      {protocol.description}
                    </p>
                  </div>
                )}

                {protocol.orientations && (
                  <div>
                    <h4 className="font-bold text-sm uppercase tracking-wider text-primary mb-3">
                      Orientações Personalizadas do Rodrigo
                    </h4>
                    <div className="p-6 rounded-2xl bg-cta/5 border border-cta/20 text-sm text-dark leading-relaxed whitespace-pre-line">
                      {protocol.orientations}
                    </div>
                  </div>
                )}

                {protocol.recommendations && (
                  <div>
                    <h4 className="font-bold text-sm uppercase tracking-wider text-primary mb-3">
                      Recomendações e Cuidados
                    </h4>
                    <div className="p-6 rounded-2xl bg-amber-50/50 border border-amber-200 text-sm text-dark leading-relaxed whitespace-pre-line">
                      {protocol.recommendations}
                    </div>
                  </div>
                )}

                {protocol.complement_files && (
                  <div>
                    <h4 className="font-bold text-sm uppercase tracking-wider text-primary mb-3">
                      Arquivos Complementares / Observações de Anexos
                    </h4>
                    <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200 text-xs text-secondary leading-relaxed">
                      {protocol.complement_files}
                    </div>
                  </div>
                )}

                {/* Direct MFITT Card inside protocol */}
                <div className="pt-6 border-t border-gray-200">
                  <div className="p-6 rounded-2xl bg-primary text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="font-heading font-black text-lg">
                        Pronto para treinar?
                      </h4>
                      <p className="text-xs text-gray-300 mt-1">
                        Acesse agora a ficha no MFITT para visualizar vídeos e séries.
                      </p>
                    </div>

                    {mfittLink ? (
                      <a
                        href={/^https?:\/\//i.test(mfittLink) ? mfittLink : `https://${mfittLink}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 bg-cta hover:bg-cta-hover text-white font-bold py-3 px-6 rounded-xl text-xs transition-colors flex-shrink-0"
                      >
                        <Dumbbell className="w-4 h-4" />
                        <span>Abrir no MFITT</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    ) : (
                      <span className="text-xs text-amber-300 italic">
                        Link do MFITT sendo gerado pelo personal...
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <Clock className="w-16 h-16 text-amber-500 mx-auto mb-4" />
                <h3 className="text-2xl font-heading font-black text-dark mb-2">
                  Protocolo em Elaboração
                </h3>
                <p className="text-sm text-secondary max-w-md mx-auto leading-relaxed mb-6">
                  O personal Rodrigo Freitas está elaborando o seu protocolo sob medida. Você receberá uma notificação assim que for publicado!
                </p>
                <button
                  onClick={() => setActiveTab('overview')}
                  className="bg-primary text-white font-bold px-6 py-2.5 rounded-full text-xs"
                >
                  Voltar para a Visão Geral
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default StudentPortal;
