import React from 'react';
import { MessageCircle } from 'lucide-react';
import { WHATSAPP_URL } from '../constants';

const FinalCTA = () => {
  return (
    <section className="py-24 sm:py-32 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-r from-cta/10 to-primary/10 rounded-full blur-[100px] pointer-events-none -z-10"></div>

      <div className="max-w-5xl mx-auto relative z-10 glass-card bg-white/90 p-10 sm:p-16 md:p-24 border border-gray-100 shadow-[0_30px_60px_-15px_rgba(25,52,74,0.12)]">
        <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-[4.5rem] font-heading font-black text-dark mb-6 sm:mb-8 tracking-tighter leading-[1.05]">
          Está com <br className="hidden md:block"/>
          <span className="text-gradient-cta">mais dúvidas?</span>
        </h2>
        <p className="text-lg sm:text-xl md:text-2xl text-secondary mb-10 sm:mb-14 font-sans leading-relaxed max-w-2xl mx-auto font-normal">
          Converse com Rodrigo Freitas pelo WhatsApp e descubra a estratégia certa para o seu momento atual.
        </p>
        
        <div className="relative inline-block w-full sm:w-auto">
          <div className="absolute -inset-4 bg-cta/20 rounded-full blur-2xl animate-pulse"></div>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="relative group flex items-center justify-center bg-cta hover:bg-cta-hover text-white font-bold text-lg sm:text-xl py-5 sm:py-6 px-8 sm:px-12 rounded-full transition-all duration-500 shadow-[0_10px_40px_rgba(14,110,96,0.4)] hover:shadow-[0_20px_60px_rgba(14,110,96,0.6)] hover:-translate-y-1 w-full whitespace-nowrap"
          >
            <MessageCircle className="mr-3 sm:mr-4 group-hover:scale-110 transition-transform duration-300 flex-shrink-0" size={28} />
            Falar no WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
};

export default FinalCTA;
