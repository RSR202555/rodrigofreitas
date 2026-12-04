import React, { useState, useRef, useEffect } from 'react';
import { 
  ChevronLeft, ChevronRight, Star, CheckCircle2, ZoomIn, X, 
  MessageSquare, ShieldCheck, HeartPulse, ArrowUpRight, Sparkles,
  Smartphone, ExternalLink, ThumbsUp
} from 'lucide-react';

const Testimonials = () => {
  const scrollRef = useRef(null);
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState('todos');
  
  // Independent active image index for cards with multiple prints (André)
  const [andreCardImageIndex, setAndreCardImageIndex] = useState(0);

  const feedbacks = [
    {
      id: 'cristina',
      name: 'Cristina Melo',
      age: '70 anos',
      category: 'senior',
      categoryLabel: 'Osteoporose & Terceira Idade',
      headline: 'Tenho diagnóstico de osteoporose e está regridindo depois que comecei sob a orientação de Rodrigo.',
      fullQuote: 'Só comecei a fazer exercícios regularmente depois dos 60 anos. Morro de preguiça antes de começar. É uma luta permanente. No entanto, me faz muito bem depois. E assim, luto comigo mesma e persisto. Tenho diagnóstico de osteoporose e está regridindo depois que comecei a me exercitar sob a orientação de Rodrigo. Vale a pena começar. E continuar.',
      images: [
        {
          url: '/FEEDBACKS/DEPOIMENTO%20ALUNA%20CRISTINA%2070%20ANOS%20.jpeg',
          title: 'WhatsApp • Cristina Melo (70 anos)',
          caption: 'Depoimento real sobre a regressão da osteoporose após orientação especializada',
          isBubbleOnly: true,
        }
      ],
      highlights: [
        'Osteoporose regredindo com os treinos',
        'Iniciou treinos regulares após os 60 anos',
        'Mais disposição e autonomia diária',
      ],
      avatarColor: 'bg-emerald-600',
    },
    {
      id: 'kelly',
      name: 'Kelly',
      age: 'Aluna Consultoria',
      category: 'reab',
      categoryLabel: 'Pós-Cirúrgico LCA + Menisco',
      headline: 'Evolução na postura, equilíbrio, resistência e controle com diminuição da dor na execução dos exercícios.',
      fullQuote: 'Oi Rodrigo bom dia, tudo bem!! Passando para agradecer o cuidado, a atenção pelo meu processo de recuperação da minha cirurgia de LCA+ menisco no meu joelho, percebo que com suas orientações e seu treino personalizado venho tendo uma evolução gradativamente na minha postura, no meu equilíbrio, na minha resistência e controle com diminuição da dor na execução dos exercícios em tão pouco tempo, com isso pretendo seguir com seu acompanhamento. Obrigada e parabéns pelo seu profissionalismo e paciência comigo, onde me fez ter um novo olhar e ter grandes retornos imediatos e contínuos.',
      images: [
        {
          url: '/FEEDBACKS/DEPOIMENTO%20ALUNA%20KELLY%20.jpeg',
          title: 'WhatsApp • Kelly (Pós-Cirurgia de Joelho)',
          caption: 'Evolução na recuperação cirúrgica com treinos adaptados sem sobrecarga',
          isBubbleOnly: false,
        }
      ],
      highlights: [
        'Reabilitação de cirurgia de LCA + menisco',
        'Redução das dores nos movimentos',
        'Mais equilíbrio e firmeza articular',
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
      fullQuote: 'Durante meses, convivi com uma dor aguda e persistente na parte externa do cotovelo direito. O diagnóstico veio rápido: Epicondilite lateral. No começo, tarefas simples como segurar uma caneca de café, girar a maçaneta da porta ou digitar por muito tempo se tornaram um desafio frustrante. Como muita gente, meu primeiro instinto foi o repouso absoluto e o uso de antiinflamatórios. A dor aliviava temporariamente, mas bastava retomar a rotina para o incômodo voltar com força total. Foi então que entendi que o tendão precisava de fortalecimento gradual. Decidi dar uma chance à musculação com o acompanhamento de Rodrigo Freitas, Personal Especialista em Dor. Já nas primeiras semanas, as dores foram diminuindo e voltei a fazer movimentos que antes pareciam impossíveis. Após alguns meses, a dor melhorou praticamente 100% e hoje o incômodo é quase zero.',
      images: [
        {
          url: '/FEEDBACKS/DEPOIMENTO%20ALUNO%20ANDRE%2053%20ANOS%202.jpeg',
          title: 'WhatsApp • André (Parte 1: O desafio inicial da dor)',
          caption: 'Limitações para segurar caneca, digitar e abrir portas devido à epicondilite',
          isBubbleOnly: false,
        },
        {
          url: '/FEEDBACKS/DEPOIMENTO%20ALUNO%20ANDRE%2053%20ANOS%20.jpeg',
          title: 'WhatsApp • André (Parte 2: Melhora de 100%)',
          caption: 'Remissão da dor quase a zero com fortalecimento direcionado',
          isBubbleOnly: false,
        }
      ],
      highlights: [
        'Epicondilite lateral crônica revertida',
        'Melhora funcional de quase 100%',
        'Retorno pleno às tarefas do dia a dia',
      ],
      avatarColor: 'bg-primary',
    },
    {
      id: 'marineuza',
      name: 'Marinêuza',
      age: '56 anos',
      category: 'mobilidade',
      categoryLabel: 'Alívio de Dores & Mobilidade',
      headline: 'Redução significativa das dores, melhora da mobilidade, consciência corporal, funcionalidade e ganho de massa muscular.',
      fullQuote: 'Quando busquei um profissional que pudesse me auxiliar no alívio das dores e na melhora da minha qualidade de vida, não imaginava que essa experiência me proporcionaria tantos outros benefícios.\n\nO trabalho desenvolvido por Rodrigo foi fundamental não apenas para a redução significativa das dores, mas também para a melhora da mobilidade, da consciência corporal, da funcionalidade e do ganho de massa muscular.\n\nFoi um processo de evolução que me permitiu compreender ainda mais a importância de um acompanhamento profissional especializado, pautado no conhecimento técnico, na individualização das condutas e no respeito às necessidades e aos limites de cada pessoa.\n\nMinha gratidão ao Rodrigo pela competência, dedicação, profissionalismo e cuidado com...',
      images: [
        {
          url: '/FEEDBACKS/MARIN%C3%8AUZA%2056%20ANOS%20.jpeg',
          title: 'WhatsApp • Marinêuza (56 anos)',
          caption: 'Depoimento real sobre redução das dores, mobilidade, funcionalidade e ganho de massa muscular',
          isBubbleOnly: false,
        }
      ],
      highlights: [
        'Redução significativa das dores',
        'Melhora da mobilidade e funcionalidade',
        'Ganho de massa muscular e consciência corporal',
      ],
      avatarColor: 'bg-cyan-700',
    },
  ];

  const filteredFeedbacks = activeCategory === 'todos' 
    ? feedbacks 
    : feedbacks.filter(f => f.category === activeCategory);

  const scroll = (direction) => {
    const { current } = scrollRef;
    if (current) {
      const scrollAmount = direction === 'left' ? -360 : 360;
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
      <div className="absolute top-1/4 -left-40 w-[500px] h-[500px] bg-cta/10 rounded-full blur-[140px] pointer-events-none -z-10"></div>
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
              Conversas reais de quem <br className="hidden sm:inline" />
              <span className="text-primary underline decoration-cta decoration-4 underline-offset-6">eliminou as dores</span> e voltou a viver bem.
            </h2>

            <p className="text-secondary text-sm sm:text-base mt-4 leading-relaxed font-normal">
              Veja diretamente na tela do celular os relatos autênticos enviados pelos alunos no WhatsApp do 
              Personal Rodrigo Freitas. Sem frases inventadas: apenas resultados verdadeiros.
            </p>
          </div>

          {/* Carousel Arrows (Visible on mobile/tablet) */}
          <div className="flex items-center gap-3 self-start md:self-end lg:hidden">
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
        <div className="flex flex-wrap items-center gap-2 mb-12 pb-2 overflow-x-auto">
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
          <button
            onClick={() => setActiveCategory('mobilidade')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeCategory === 'mobilidade'
                ? 'bg-primary text-white shadow-md'
                : 'bg-white text-secondary hover:bg-gray-100 border border-gray-200'
            }`}
          >
            Marinêuza (56 anos • Mobilidade & Dores)
          </button>
        </div>

        {/* Showcase: Responsive Grid on Desktop & Swipe Carousel on Mobile */}
        <div 
          ref={scrollRef}
          className={`max-lg:flex max-lg:overflow-x-auto max-lg:gap-6 max-lg:pb-10 max-lg:snap-x max-lg:snap-mandatory max-lg:scrollbar-hide max-lg:-mx-4 max-lg:px-4 lg:grid lg:gap-8 lg:mx-auto items-stretch ${
            filteredFeedbacks.length === 1
              ? 'lg:grid-cols-1 lg:max-w-md'
              : 'lg:grid-cols-2 lg:max-w-5xl'
          }`}
        >
          {filteredFeedbacks.map((item) => {
            const currentImgIndex = item.id === 'andre' ? andreCardImageIndex : 0;
            const currentImage = item.images[currentImgIndex] || item.images[0];

            return (
              <div 
                key={item.id}
                className="max-lg:min-w-[310px] max-lg:max-w-[340px] w-full bg-white rounded-[36px] p-5 sm:p-6 border border-gray-200/80 shadow-[0_12px_45px_rgba(0,0,0,0.06)] max-lg:snap-center flex flex-col justify-between hover:shadow-[0_20px_50px_rgba(14,110,96,0.15)] hover:border-cta/40 transition-all duration-300"
              >
                {/* Card Top: Student Profile & Badge */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200 shadow-xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Print Real WhatsApp
                    </span>

                    <div className="flex gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={13} className="fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mb-3.5 pb-3 border-b border-gray-100">
                    <div className={`w-10 h-10 rounded-2xl ${item.avatarColor} text-white flex items-center justify-center font-heading font-black text-sm shadow-sm flex-shrink-0`}>
                      {item.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-heading font-black text-dark text-sm sm:text-base tracking-tight truncate">
                        {item.name} <span className="text-xs font-normal text-secondary">• {item.age}</span>
                      </h3>
                      <p className="text-[11px] font-semibold text-cta flex items-center gap-1 mt-0.5 truncate">
                        <HeartPulse className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{item.categoryLabel}</span>
                      </p>
                    </div>
                  </div>

                  {/* Multi-print selector if applicable (André part 1 / 2) */}
                  {item.images.length > 1 && (
                    <div className="flex gap-2 mb-3">
                      {item.images.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setAndreCardImageIndex(idx)}
                          className={`flex-1 py-1 px-2.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                            andreCardImageIndex === idx
                              ? 'bg-cta text-white shadow-sm'
                              : 'bg-gray-100 text-secondary hover:bg-gray-200'
                          }`}
                        >
                          📱 Parte {idx + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* ================= SMARTPHONE MOCKUP FRAME ================= */}
                <div className="my-2 py-1 flex justify-center">
                  <div 
                    onClick={() => openLightbox(item, currentImgIndex)}
                    className="relative w-[250px] sm:w-[265px] h-[480px] sm:h-[500px] bg-[#0E1520] rounded-[44px] p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.32)] border-[4px] border-[#2A3447] flex flex-col items-center select-none cursor-pointer group transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_25px_60px_rgba(14,110,96,0.25)] hover:border-cta"
                  >
                    {/* Phone Outer Side Buttons */}
                    <div className="absolute -left-[6px] top-20 w-[3px] h-8 bg-[#2A3447] rounded-l"></div>
                    <div className="absolute -left-[6px] top-32 w-[3px] h-10 bg-[#2A3447] rounded-l"></div>
                    <div className="absolute -right-[6px] top-24 w-[3px] h-12 bg-[#2A3447] rounded-r"></div>

                    {/* Phone Screen Container */}
                    <div className="relative w-full h-full bg-[#0B141A] rounded-[36px] overflow-hidden flex flex-col border border-white/10 shadow-inner">
                      {/* Phone Dynamic Island / Camera Notch */}
                      <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 w-22 h-3.5 bg-black rounded-full flex items-center justify-end pr-1.5 border border-white/10 shadow-md">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#1e293b]"></div>
                      </div>

                      {/* WhatsApp Screenshot: displayed naturally inside screen with hidden scrollbar */}
                      <div className="w-full flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] bg-[#0B141A] flex flex-col pt-1">
                        {currentImage.isBubbleOnly ? (
                          // For Cristina (shorter cropped chat bubble), render centered like authentic WhatsApp chat
                          <div className="flex-1 flex flex-col justify-center px-2 py-4">
                            <div className="w-full rounded-2xl overflow-hidden shadow-lg border border-white/5">
                              <img 
                                src={currentImage.url} 
                                alt={currentImage.title}
                                className="w-full h-auto object-contain"
                                loading="lazy"
                              />
                            </div>
                            <div className="mt-3 text-center">
                              <span className="text-[10px] text-gray-400 bg-white/5 px-2.5 py-1 rounded-full border border-white/5">
                                Mensagem direta do WhatsApp
                              </span>
                            </div>
                          </div>
                        ) : (
                          // For full phone screenshots (Kelly & André), image fits naturally
                          <img 
                            src={currentImage.url} 
                            alt={currentImage.title}
                            className="w-full h-auto object-cover object-top"
                            loading="lazy"
                          />
                        )}
                      </div>

                      {/* Quick Hover Overlay: Clique para Ampliar */}
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/50 to-transparent flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-30">
                        <span className="text-[11px] text-white font-bold bg-cta px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 transform group-hover:scale-105 transition-transform">
                          <ZoomIn size={13} /> Clique para Ampliar
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Bottom: Summary & CTA */}
                <div className="mt-2 pt-3 border-t border-gray-100 space-y-2.5">
                  <div className="space-y-1">
                    {item.highlights.slice(0, 2).map((h, i) => (
                      <div key={i} className="flex items-center gap-2 text-[11px] text-secondary">
                        <CheckCircle2 className="w-3.5 h-3.5 text-cta flex-shrink-0" />
                        <span className="truncate">{h}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => openLightbox(item, currentImgIndex)}
                    className="w-full py-2 px-3 rounded-xl bg-gray-50 hover:bg-cta hover:text-white text-dark font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs hover:shadow"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Ampliar Tela do Celular</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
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
                Você não precisa conviver com a dor.
              </h3>
              <p className="text-gray-300 text-sm mt-2 leading-relaxed">
                Assim como a Cristina, a Kelly, o André e a Marinêuza, você pode recuperar sua mobilidade, 
                força articular e qualidade de vida com o acompanhamento próximo de Rodrigo Freitas.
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
              {/* Left: The Actual Phone Screenshot */}
              <div className="w-full lg:w-1/2 flex flex-col items-center">
                {selectedFeedback.images.length > 1 && (
                  <div className="flex gap-2 mb-3 w-full">
                    {selectedFeedback.images.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveImageIndex(idx)}
                        className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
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

                <div className="w-full max-h-[60vh] sm:max-h-[65vh] rounded-2xl overflow-hidden border border-gray-200 shadow-md bg-[#0B141A] flex items-center justify-center relative">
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

              {/* Right: Verified Transcription & Case Details */}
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