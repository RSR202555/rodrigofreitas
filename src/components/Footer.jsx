import React from 'react';
import { CREF_NUMBER, INSTAGRAM_URL, WHATSAPP_URL } from '../constants';

const Footer = () => {
  return (
    <footer className="pt-20 pb-10 px-4 relative overflow-hidden">
      <div className="max-w-7xl mx-auto flex flex-col items-center">
        <div className="mb-12">
          <a href="#" className="flex items-center justify-center">
            <img src="/logo.png" alt="Alivia Dor" className="h-24 sm:h-32 w-auto object-contain" />
          </a>
        </div>
        
        <div className="flex space-x-12 mb-16">
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-secondary hover:text-primary font-bold tracking-widest uppercase text-sm transition-colors relative group"
          >
            Instagram
            <span className="absolute -bottom-2 left-0 w-0 h-px bg-primary transition-all duration-500 group-hover:w-full"></span>
          </a>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-secondary hover:text-primary font-bold tracking-widest uppercase text-sm transition-colors relative group"
          >
            WhatsApp
            <span className="absolute -bottom-2 left-0 w-0 h-px bg-primary transition-all duration-500 group-hover:w-full"></span>
          </a>
        </div>

        <div className="w-full h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent mb-10"></div>

        <p className="text-secondary text-sm text-center font-normal tracking-wide">
          © 2026 Alivia Dor • Rodrigo Freitas • {CREF_NUMBER}. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
