import React, { useState, useEffect } from 'react';
import { Menu, X, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Header = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const menuItems = [
    { name: 'Metodologia', href: '#como-funciona' },
    { name: 'O Profissional', href: '#sobre' },
    { name: 'Feedbacks', href: '#feedbacks' },
    { name: 'Investimento', href: '#planos' },
    { name: 'FAQ', href: '#faq' },
  ];

  const portalUrl = user?.role === 'gestor' ? '/admin' : '/aluno';
  const whatsappUrl = 'https://wa.me/5571983532229';
  const instagramUrl = 'https://www.instagram.com/_rodrigofreitas1?bqrl=MTVrdWE5aHB4eHRwZw==';

  const whatsappIcon = (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .16 5.33.16 11.9c0 2.1.55 4.15 1.59 5.96L0 24l6.31-1.65a11.85 11.85 0 0 0 5.75 1.47h.01c6.57 0 11.9-5.33 11.9-11.9 0-3.18-1.24-6.17-3.45-8.44Zm-8.45 18.32h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.27c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.9 6.99c0 5.46-4.44 9.9-9.9 9.9Zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  );

  const instagramIcon = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );

  return (
    <header 
      className={`fixed top-0 w-full z-50 transition-all duration-500 ease-in-out ${
        scrolled 
          ? 'glass-panel border-x-0 border-t-0 py-2' 
          : 'bg-transparent py-4'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex justify-between items-center py-1">
          <div className="flex-shrink-0 flex items-center">
            <a href="#" className="flex items-center">
              <img src="/logo.png" alt="Alivia Dor" className="h-14 sm:h-16 w-auto object-contain" />
            </a>
          </div>

          <nav className="hidden lg:flex items-center space-x-6 xl:space-x-10 glass-panel px-5 xl:px-8 py-3 rounded-full border border-white/40 bg-white/40">
            {menuItems.map((item) => (
              <a
                key={item.name}
                href={item.href}
                className="text-secondary hover:text-primary font-semibold text-xs uppercase tracking-widest transition-colors relative group"
              >
                {item.name}
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-cta opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
              </a>
            ))}
          </nav>

          <div className="hidden lg:flex items-center space-x-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              title="Falar no WhatsApp"
              className="w-10 h-10 rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all flex items-center justify-center"
            >
              {whatsappIcon}
            </a>

            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              title="Seguir no Instagram"
              className="w-10 h-10 rounded-full border border-pink-500/25 bg-pink-500/10 text-pink-700 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-pink-600 hover:to-purple-600 hover:text-white hover:border-transparent transition-all flex items-center justify-center"
            >
              {instagramIcon}
            </a>

            <Link
              to={isAuthenticated ? portalUrl : '/login'}
              className="px-5 py-2.5 rounded-full border border-primary/20 hover:border-primary text-primary font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 hover:bg-white/50"
            >
              <User className="w-3.5 h-3.5" />
              <span>{isAuthenticated ? 'Meu Painel' : 'Área do Aluno'}</span>
            </Link>

            <a
              href="#planos"
              className="bg-primary hover:bg-dark text-white font-bold py-3 px-7 rounded-full transition-all duration-300 shadow-[0_8px_20px_rgba(25,52,74,0.15)] hover:shadow-[0_12px_25px_rgba(25,52,74,0.25)] hover:-translate-y-0.5 text-xs uppercase tracking-wider"
            >
              Avaliação
            </a>
          </div>

          <div className="lg:hidden flex items-center gap-2">
            <Link
              to={isAuthenticated ? portalUrl : '/login'}
              className="px-3 py-1.5 rounded-full bg-white/80 border border-gray-200 text-xs font-bold text-primary"
            >
              {isAuthenticated ? 'Painel' : 'Entrar'}
            </Link>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-primary p-2 focus:outline-none bg-white/50 rounded-lg"
            >
              {isOpen ? <X size={28} strokeWidth={2} /> : <Menu size={28} strokeWidth={2} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div 
        className={`lg:hidden absolute w-full glass-panel border-b border-white/50 transition-all duration-500 overflow-hidden ${
          isOpen ? 'max-h-[560px] opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-6 pt-4 pb-8 flex flex-col items-center justify-center space-y-5">
          {menuItems.map((item) => (
            <a
              key={item.name}
              href={item.href}
              onClick={() => setIsOpen(false)}
              className="text-xl font-heading font-bold text-secondary hover:text-primary transition-colors"
            >
              {item.name}
            </a>
          ))}
          <div className="w-full grid grid-cols-2 gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-full border border-emerald-600/30 bg-emerald-500/10 text-emerald-700 font-bold text-sm"
            >
              {whatsappIcon}
              <span>WhatsApp</span>
            </a>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-full border border-pink-600/30 bg-pink-500/10 text-pink-700 font-bold text-sm"
            >
              {instagramIcon}
              <span>Instagram</span>
            </a>
          </div>
          <Link
            to={isAuthenticated ? portalUrl : '/login'}
            onClick={() => setIsOpen(false)}
            className="w-full text-center border-2 border-primary text-primary font-bold py-3.5 px-6 rounded-full"
          >
            {isAuthenticated ? 'Acessar Meu Painel' : 'Entrar na Área do Aluno'}
          </Link>
          <a
            href="#planos"
            onClick={() => setIsOpen(false)}
            className="w-full text-center bg-cta text-white font-bold py-4 px-6 rounded-full"
          >
            Agendar avaliação
          </a>
        </div>
      </div>
    </header>
  );
};

export default Header;
