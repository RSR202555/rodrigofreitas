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

          <nav className="hidden lg:flex items-center space-x-10 glass-panel px-8 py-3 rounded-full border border-white/40 bg-white/40">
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

          <div className="hidden lg:flex items-center space-x-3">
            <Link
              to={isAuthenticated ? portalUrl : '/login'}
              className="px-5 py-2.5 rounded-full border border-primary/20 hover:border-primary text-primary font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 hover:bg-white/50"
            >
              <User className="w-3.5 h-3.5" />
              <span>{isAuthenticated ? 'Meu Painel' : 'Área do Aluno'}</span>
            </Link>

            <a
              href="#planos"
              className="bg-primary hover:bg-dark text-white font-bold py-3 px-8 rounded-full transition-all duration-300 shadow-[0_8px_20px_rgba(25,52,74,0.15)] hover:shadow-[0_12px_25px_rgba(25,52,74,0.25)] hover:-translate-y-0.5 text-xs uppercase tracking-wider"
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
          isOpen ? 'max-h-[450px] opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-6 pt-4 pb-8 flex flex-col items-center justify-center space-y-6">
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
