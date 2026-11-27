import React, { useState, useRef, useEffect } from 'react';
import { 
  ChevronLeft, ChevronRight, Star, CheckCircle2, ZoomIn, X, 
  MessageSquare, ShieldCheck, HeartPulse, ArrowUpRight, Sparkles,
  UserCheck, ExternalLink
} from 'lucide-react';

const Testimonials = () => {
  const scrollRef = useRef(null);
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState('todos');

  const feedbacks = [
    {
      id: 'cristina',
      name: 'Cristina Melo',
      age: '70 anos',
      category: 'senior',
      categoryLabel: 'Osteoporose & Terceira Idade',
      headline: 'Tenho diagnóstico de osteoporose e está regridindo depois que comecei a me exercitar sob a orientação de Rodrigo.',
      fullQuote: 'Só comecei a fazer exercícios regularmente depois dos 60 anos. Morro de preguiça antes de começar. É uma luta permanente. No entanto, me faz muito bem depois. E assim, luto comigo mesma e persisto. Tenho diagnóstico de osteoporose e está regridindo depois que comecei a me exercitar sob a orientação de Rodrigo. Vale a pena começar. E continuar.',
      images: [
        {
          url: '/FEEDBACKS/DEPOIMENTO%20ALUNA%20CRISTINA%2070%20ANOS%20.jpeg',
          title: 'Mensagem de WhatsApp • Cristina Melo (70 anos)',
          caption: 'Depoimento real espontâneo sobre a regressão da osteoporose',
        }
      ],
      highlights: [
        'Diagnóstico de osteoporose em regressão',
        'Iniciou treinos regulares após os 60 anos',
        'Mais disposição e autonomia no dia a dia',
      ],
      avatarColor: 'bg-emerald-600',
    },
    {
      id: 'kelly',
      name: 'Kelly',
      age: 'Aluna da Consultoria',
      category: 'reab',
      categoryLabel: 'Pós-Cirúrgico (LCA + Menisco)',
      headline: 'Evolução na postura, equilíbrio, resistência e controle com diminuição da dor na execução dos exercícios em tão pouco tempo.',
      fullQuote: 'Oi Rodrigo bom dia, tudo bem!! Passando para agradecer o cuidado, a atenção pelo meu processo de recuperação da minha cirurgia de LCA+ menisco no meu joelho, percebo que com suas orientações e seu treino personalizado venho tendo uma evolução gradativamente na minha postura, no meu equilíbrio, na minha resistência e controle com diminuição da dor na execução dos exercícios em tão pouco tempo, com isso pretendo seguir com seu acompanhamento. Obrigada e parabéns pelo seu profissionalismo e paciência comigo, onde me fez ter um novo olhar e ter grandes retornos imediatos e contínuos.',
      images: [
        {
          url: '/FEEDBACKS/DEPOIMENTO%20ALUNA%20KELLY%20.jpeg',
          title: 'Mensagem de WhatsApp • Kelly (Pós-LCA e Menisco)',
          caption: 'Agradecimento pelo acompanhamento seguro no joelho pós-cirúrgico',
        }
      ],
      highlights: [
        'Recuperação pós-cirúrgica de joelho (LCA + Menisco)',
        'Diminuição imediata da dor nos exercícios',
        'Ganho de equilíbrio, resistência e postura',
      ],
      avatarColor: 'bg-teal-600',
    },
    {
      id: 'andre',
      name: 'André',
      age: '53 anos',
      category: 'epicondilite',
      categoryLabel: 'Epicondilite Lateral (Cotovelo)',
      headline: 'Após alguns meses, a dor melhorou praticamente 100% e hoje o incômodo é quase zero.',
      fullQuote: 'Durante meses, convivi com uma dor aguda e persistente na parte externa do cotovelo direito. O diagnóstico veio rápido: Epicondilite lateral. No começo, tarefas simples como segurar uma caneca de café, girar a maçaneta da porta ou digitar por muito tempo se tornaram um desafio frustrante. Como muita gente, meu primeiro instinto foi o repouso absoluto e o uso de antiinflamatórios. A dor aliviava temporariamente, mas bastava retomar a rotina para o incômodo voltar com força total. Foi então que entendi que o tendão precisava de fortalecimento gradual para suportar a carga do dia a dia. Decidi dar uma chance à musculação com o acompanhamento de Rodrigo Freitas, Personal Especialista em Dor. Já nas primeiras semanas, as dores foram diminuindo e voltei a fazer movimentos que antes pareciam impossíveis. Após alguns meses, a dor melhorou praticamente 100% e hoje o incômodo é quase zero. Agradeço imensamente pelo trabalho sério, competente e dedicado.',
      images: [
        {
          url: '/FEEDBACKS/DEPOIMENTO%20ALUNO%20ANDRE%2053%20ANOS%202.jpeg',
          title: 'Mensagem de WhatsApp • André (Parte 1: O desafio inicial da dor)',
          caption: 'Relato do diagnóstico de epicondilite lateral e as limitações diárias',
        },
        {
          url: '/FEEDBACKS/DEPOIMENTO%20ALUNO%20ANDRE%2053%20ANOS%20.jpeg',
          title: 'Mensagem de WhatsApp • André (Parte 2: Melhora de 100%)',
          caption: 'Evolução com a metodologia Alivia Dor e remissão quase total da dor',
        }
      ],
      highlights: [
        'Epicondilite lateral crônica revertida',
        'Recuperação da força para segurar objetos e trabalhar',
        'Melhora funcional de quase 100%',
      ],
      avatarColor: 'bg-primary',
    },
  ];

  const filteredFeedbacks = activeCategory === 'todos' 
    ? feedbacks 
    : feedbacks.filter(f => f.category === activeCategory);

  const scroll = (direction) => {
    const { current } = scrollRef;
    if (current) {
      const scrollAmount = direction === 'left' ? -420 : 420;
      current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const openLightbox = (feedback, imgIndex = 0) => {
    setSelectedFeedback(feedback);
    setActiveImageIndex(imgIndex);
  };

  const closeLightbox = () => {
    setSelectedFeedback(null);
    setActiveImageIndex(0);
  };

  // Close on ESC
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeLightbox();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <section id="feedbacks" className="py-28 px-4 sm:px-6 lg:px-8 relative overflow-hidden bg-gradient-to-b from-[#FCFBFA] via-white to-[#F6F8F9]">
      {/* Background radial blurs */}
      <div className="absolute top-1/4 -left-40 w-96 h-96 bg-cta/10 rounded-full blur-[130px] pointer-events-none -z-10"></div>
      <div className="absolute bottom-10 right-0 w-[550px] h-[550px] bg-primary/5 rounded-full blur-[150px] pointer-events-none -z-10"></div>

      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cta/10 border border-cta/25 text-cta text-xs font-bold uppercase tracking-wider mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Resultados Comprovados • Prova Social Real</span>
            </div>

            <h2 className="text-3xl sm:text-4xl md:text-5xl font-heading font-black text-dark tracking-tight leading-[1.15]">
              Histórias reais de quem <br className="hidden sm:inline" />
              <span className="text-primary underline decoration-cta decoration-4 underline-offset-6">eliminou as dores</span> e voltou a viver bem.
            </h2>

            <p className="text-secondary text-sm sm:text-base mt-4 leading-relaxed font-normal">
              Mensagens espontâneas enviadas no WhatsApp de quem sofria com osteoporose, 
              pós-cirurgias ou dores crônicas e encontrou no método do Personal Rodrigo Freitas 
              a segurança para treinar sem medo.
            </p>
          </div>

          {/* Carousel Arrows */}
          <div className="flex items-center gap-3 self-start md:self-end">
            <button 
              onClick={() => scroll('left')}
              className="w-12 h-12 rounded-full bg-white shadow-md border border-gray-200 flex items-center justify-center text-primary hover:bg-primary hover:text-white hover:border-primary transition-all duration-300 cursor-pointer"
              aria-label="Voltar depoimento"
            >
              <ChevronLeft size={22} />
            </button>
            <button 
              onClick={() => scroll('right')}
              className="w-12 h-12 rounded-full bg-white shadow-md border border-gray-200 flex items-center justify-center text-primary hover:bg-primary hover:text-white hover:border-primary transition-all duration-300 cursor-pointer"
              aria-label="Avançar depoimento"
            >
              <ChevronRight size={22} />
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-10 pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveCategory('todos')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeCategory === 'todos'
                ? 'bg-primary text-white shadow-md'
                : 'bg-white text-secondary hover:bg-gray-100 border border-gray-200'
            }`}
          >
            Todos os Feedbacks ({feedbacks.length})
          </button>
          <button
            onClick={() => setActiveCategory('senior')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeCategory === 'senior'
                ? 'bg-primary text-white shadow-md'
                : 'bg-white text-secondary hover:bg-gray-100 border border-gray-200'
            }`}
          >
            Cristina (70 anos • Osteoporose)
          </button>
          <button
            onClick={() => setActiveCategory('reab')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeCategory === 'reab'
                ? 'bg-primary text-white shadow-md'
                : 'bg-white text-secondary hover:bg-gray-100 border border-gray-200'
            }`}
          >
            Kelly (Pós-Cirúrgico LCA/Menisco)
          </button>
          <button
            onClick={() => setActiveCategory('epicondilite')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeCategory === 'epicondilite'
                ? 'bg-primary text-white shadow-md'
                : 'bg-white text-secondary hover:bg-gray-100 border border-gray-200'
            }`}
          >
            André (53 anos • Epicondilite)
          </button>
        </div>

        {/* Carousel / Cards Track */}
        <div 
          ref={scrollRef}
          className="flex overflow-x-auto gap-6 sm:gap-8 pb-8 snap-x snap-mandatory scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          {filteredFeedbacks.map((item) => (
            <div 
              key={item.id}
              className="min-w-[310px] sm:min-w-[380px] md:min-w-[420px] max-w-[440px] bg-white rounded-3xl p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_35px_rgba(0,0,0,0.04)] snap-center flex flex-col justify-between hover:shadow-[0_15px_40px_rgba(14,110,96,0.12)] hover:border-cta/40 transition-all duration-300 group"
            >
              {/* Top Meta */}
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Print Real WhatsApp
                  </span>

                  <div className="flex gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={14} className="fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3.5 mb-5 pb-4 border-b border-gray-100">
                  <div className={`w-12 h-12 rounded-2xl ${item.avatarColor} text-white flex items-center justify-center font-heading font-black text-lg shadow-sm flex-shrink-0`}>
                    {item.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-heading font-black text-dark text-base tracking-tight flex items-center gap-1.5">
                      <span>{item.name}</span>
                      <span className="text-xs font-normal text-secondary">• {item.age}</span>
                    </h3>
                    <p className="text-[11px] font-semibold text-cta flex items-center gap-1 mt-0.5">
                      <HeartPulse className="w-3 h-3" />
                      {item.categoryLabel}
                    </p>
                  </div>
                </div>

                {/* Highlight Headline */}
                <p className="text-dark font-sans font-medium text-sm leading-relaxed mb-4 italic">
                  "{item.headline}"
                </p>

                {/* Bullets */}
                <div className="space-y-1.5 mb-6">
                  {item.highlights.map((h, i) => (
                    <div key={i} className="flex items-center gap-2 text-[12px] text-secondary">
                      <span className="w-1.5 h-1.5 rounded-full bg-cta flex-shrink-0"></span>
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Print Preview & Zoom Action */}
              <div className="mt-2 pt-4 border-t border-gray-100">
                <div 
                  onClick={() => openLightbox(item, 0)}
                  className="relative rounded-2xl overflow-hidden border border-gray-200 bg-gray-50 aspect-[4/3] group-hover:border-cta cursor-pointer transition-all duration-300"
                >
                  <img 
                    src={item.images[0].url} 
                    alt={`Depoimento de ${item.name}`}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  
                  {/* Overlay on hover */}
                  <div className="absolute inset-0 bg-gradient-to-t from-dark/80 via-dark/30 to-transparent opacity-85 group-hover:opacity-95 transition-opacity flex flex-col justify-end p-4 text-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <ZoomIn className="w-4 h-4 text-cta-hover" />
                        <span>Clique para ler o print completo</span>
                      </div>
                      {item.images.length > 1 && (
                        <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-bold">
                          +{item.images.length} prints
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openLightbox(item, 0)}
                  className="w-full mt-3.5 py-2.5 px-4 rounded-xl bg-gray-50 hover:bg-cta hover:text-white text-secondary font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Ver Depoimento na Íntegra</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Banner Social Proof */}
        <div className="mt-14 bg-gradient-to-r from-primary to-[#172A3A] rounded-3xl p-8 sm:p-10 text-white relative overflow-hidden shadow-xl">
          <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-cta/20 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="max-w-2xl text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-cta-hover text-xs font-bold uppercase tracking-wider mb-3">
                <ShieldCheck className="w-4 h-4" />
                Prescrição 100% Individualizada e Supervisionada
              </div>
              <h3 className="text-2xl sm:text-3xl font-heading font-black leading-snug">
                Você não precisa aceitar a dor como parte da sua rotina.
              </h3>
              <p className="text-gray-300 text-sm mt-2 leading-relaxed">
                Assim como a Cristina, a Kelly e o André, você pode recuperar a força, a mobilidade 
                e a liberdade de movimentos com um plano seguro e desenhado para o seu corpo.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
              <a
                href="#planos"
                className="w-full sm:w-auto bg-cta hover:bg-cta-hover text-white font-bold py-4 px-8 rounded-full text-xs uppercase tracking-wider transition-all duration-300 shadow-lg hover:shadow-cta/30 text-center flex items-center justify-center gap-2"
              >
                <span>Quero Aliviar Minhas Dores</span>
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ======================= LIGHTBOX MODAL ======================= */}
      {selectedFeedback && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-dark/85 backdrop-blur-md animate-fade-in"
          onClick={closeLightbox}
        >
          <div 
            className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 sm:px-8 border-b border-gray-100 flex items-center justify-between flex-shrink-0 bg-white">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl ${selectedFeedback.avatarColor} text-white flex items-center justify-center font-heading font-black text-base shadow-sm`}>
                  {selectedFeedback.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-heading font-black text-dark text-lg leading-tight flex items-center gap-2">
                    <span>{selectedFeedback.name}</span>
                    <span className="text-xs font-normal text-secondary">({selectedFeedback.age})</span>
                  </h3>
                  <span className="text-xs font-bold text-cta flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    {selectedFeedback.categoryLabel}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={closeLightbox}
                className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 hover:text-dark transition-colors cursor-pointer"
                title="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-8 flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
              {/* Left / Top: The Actual Image Screenshot */}
              <div className="w-full lg:w-1/2 flex flex-col items-center">
                {/* Image selector tabs if multiple images (like André part 1 & 2) */}
                {selectedFeedback.images.length > 1 && (
                  <div className="flex gap-2 mb-3 w-full">
                    {selectedFeedback.images.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveImageIndex(idx)}
                        className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all ${
                          activeImageIndex === idx
                            ? 'bg-cta text-white shadow-sm'
                            : 'bg-gray-100 text-secondary hover:bg-gray-200'
                        }`}
                      >
                        Parte {idx + 1}
                      </button>
                    ))}
                  </div>
                )}

                <div className="w-full max-h-[60vh] sm:max-h-[65vh] rounded-2xl overflow-hidden border border-gray-200 shadow-md bg-gray-50 flex items-center justify-center relative group">
                  <img
                    src={selectedFeedback.images[activeImageIndex].url}
                    alt={selectedFeedback.images[activeImageIndex].title}
                    className="w-full h-auto max-h-[60vh] object-contain rounded-2xl"
                  />
                </div>

                <span className="text-[11px] text-gray-400 mt-2 text-center">
                  {selectedFeedback.images[activeImageIndex].caption}
                </span>
              </div>

              {/* Right / Bottom: Verified Transcription & Case Details */}
              <div className="w-full lg:w-1/2 flex flex-col justify-between space-y-6">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 mb-3">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Transcrição Fiel da Mensagem
                  </div>

                  <div className="p-5 rounded-2xl bg-[#FCFBFA] border border-gray-200 shadow-inner">
                    <p className="text-secondary text-sm leading-relaxed whitespace-pre-line font-sans italic">
                      "{selectedFeedback.fullQuote}"
                    </p>
                  </div>

                  <div className="mt-5 space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-dark block">
                      Principais Ganhos Conquistados:
                    </span>
                    <ul className="space-y-1.5">
                      {selectedFeedback.highlights.map((h, i) => (
                        <li key={i} className="flex items-center gap-2 text-xs text-secondary font-medium">
                          <CheckCircle2 className="w-4 h-4 text-cta flex-shrink-0" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Call to action inside modal */}
                <div className="pt-4 border-t border-gray-100">
                  <a
                    href="#planos"
                    onClick={closeLightbox}
                    className="w-full py-3.5 px-6 rounded-2xl bg-cta hover:bg-cta-hover text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md"
                  >
                    <span>Quero Iniciar Meu Protocolo Personalizado</span>
                    <ChevronRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Testimonials;