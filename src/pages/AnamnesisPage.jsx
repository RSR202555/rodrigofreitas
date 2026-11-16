import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ClipboardCheck, CheckCircle2, ChevronRight, ChevronLeft, 
  Save, AlertCircle, Clock, ShieldCheck, HeartPulse, Activity, User, BedDouble 
} from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Identificação & Objetivo', icon: User },
  { id: 2, title: 'Saúde & Restrições', icon: HeartPulse },
  { id: 3, title: 'Histórico & Atividade', icon: Activity },
  { id: 4, title: 'Dores & Lesões', icon: AlertCircle },
  { id: 5, title: 'Sono, Estresse & Rotina', icon: BedDouble },
];

const AnamnesisPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [student, setStudent] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saving' | 'saved' | 'error'
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const debounceTimeoutRef = useRef(null);

  // Load questions and existing answers
  useEffect(() => {
    if (!token) {
      setError('Token de acesso não fornecido.');
      setLoading(false);
      return;
    }

    Promise.all([
      fetch('/api/anamnesis/questions').then(r => r.json()),
      fetch(`/api/anamnesis/by-token/${token}`).then(r => {
        if (!r.ok) throw new Error('Token inválido ou não autorizado');
        return r.json();
      })
    ])
      .then(([qData, aData]) => {
        setQuestions(qData.questions || []);
        setStudent(aData.student);
        setAnswers(aData.answers || {});
        if (aData.anamnesis?.current_step) {
          setCurrentStep(aData.anamnesis.current_step);
        }
        if (aData.anamnesis?.status === 'enviada') {
          setSubmitted(true);
        }
      })
      .catch(err => {
        setError(err.message || 'Erro ao carregar anamnese');
      })
      .finally(() => setLoading(false));
  }, [token]);

  // Autosave function
  const autoSave = useCallback((updatedAnswers, stepToSave) => {
    setSaveStatus('saving');
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    debounceTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch('/api/anamnesis/save-draft', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token,
            answers: updatedAnswers,
            currentStep: stepToSave,
          }),
        });

        if (res.ok) {
          setSaveStatus('saved');
        } else {
          setSaveStatus('error');
        }
      } catch (e) {
        setSaveStatus('error');
      }
    }, 800);
  }, [token]);

  const handleFieldChange = (key, value) => {
    setAnswers(prev => {
      const updated = { ...prev, [key]: value };
      autoSave(updated, currentStep);
      return updated;
    });
  };

  const handleNextStep = () => {
    if (currentStep < 5) {
      const next = currentStep + 1;
      setCurrentStep(next);
      autoSave(answers, next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      const prev = currentStep - 1;
      setCurrentStep(prev);
      autoSave(answers, prev);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/anamnesis/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          answers,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao enviar anamnese');
      }

      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message || 'Erro ao enviar anamnese');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FCFBFA]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cta"></div>
      </div>
    );
  }

  if (error && !student) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#FCFBFA]">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center">
          <p className="text-red-600 font-semibold mb-4">{error}</p>
          <Link to="/" className="inline-block bg-primary text-white font-bold px-6 py-3 rounded-full text-sm">
            Ir para a Página Inicial
          </Link>
        </div>
      </div>
    );
  }

  // Already submitted screen
  if (submitted) {
    return (
      <div className="min-h-screen bg-[#FCFBFA] py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="max-w-xl w-full bg-white rounded-3xl shadow-2xl border border-gray-100 p-8 sm:p-12 text-center">
          <div className="w-20 h-20 rounded-full bg-cta/15 text-cta flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-12 h-12" />
          </div>

          <span className="text-cta font-bold tracking-widest text-xs uppercase mb-2 block">
            Anamnese Enviada com Sucesso!
          </span>

          <h2 className="text-3xl font-heading font-black text-dark mb-4">
            Obrigado, {student?.name}! 📋
          </h2>

          <p className="text-secondary text-sm mb-6 leading-relaxed">
            Todas as suas respostas foram salvas com segurança no sistema. O personal <strong>Rodrigo Freitas</strong> já foi notificado e irá analisar seu perfil individualmente para estruturar o seu protocolo de treino.
          </p>

          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 text-left mb-8 space-y-2">
            <h4 className="font-bold text-xs uppercase tracking-wider text-dark">
              Próximos Passos:
            </h4>
            <p className="text-xs text-secondary">
              1. Rodrigo analisa sua anamnese detalhada.
            </p>
            <p className="text-xs text-secondary">
              2. Ele elabora suas orientações e cadastra seu treino no aplicativo do <strong>MFITT</strong>.
            </p>
            <p className="text-xs text-secondary">
              3. Você receberá a notificação de protocolo pronto e poderá acessá-lo na sua Área do Aluno!
            </p>
          </div>

          <div className="space-y-3">
            <Link
              to={`/primeiro-acesso?token=${token}`}
              className="w-full inline-flex items-center justify-center gap-2 bg-cta hover:bg-cta-hover text-white font-bold py-3.5 px-6 rounded-2xl shadow-md transition-all text-sm"
            >
              <span>Cadastrar Minha Senha de Acesso</span>
              <ChevronRight className="w-4 h-4" />
            </Link>

            <Link
              to="/login"
              className="w-full inline-flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-dark font-semibold py-3 px-6 rounded-2xl text-xs transition-colors"
            >
              Já criei minha senha? Ir para o Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const stepQuestions = questions.filter(q => q.step === currentStep);
  const progressPercent = Math.round(((currentStep - 1) / 5) * 100);

  return (
    <div className="min-h-screen bg-[#FCFBFA] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Top Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-block mb-3">
            <img src="/logo.png" alt="Alivia Dor" className="h-12 w-auto mx-auto object-contain" />
          </Link>
          <span className="text-cta font-bold text-xs uppercase tracking-widest block">
            Programa Alivia Dor • Rodrigo Freitas
          </span>
          <h1 className="text-3xl sm:text-4xl font-heading font-black text-dark mt-1">
            Anamnese Digital Individual
          </h1>
          <p className="text-sm text-secondary mt-1">
            Aluno: <strong className="text-primary">{student?.name}</strong>
          </p>
        </div>

        {/* Save indicator & Step Tracker */}
        <div className="bg-white rounded-3xl p-6 shadow-xl border border-gray-100 mb-8">
          {/* Progress Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-dark">
                Etapa {currentStep} de 5
              </span>
              <span className="text-xs text-secondary">• {STEPS[currentStep - 1]?.title}</span>
            </div>

            {/* Auto-save status indicator */}
            <div className="flex items-center gap-1.5 text-xs text-secondary">
              {saveStatus === 'saving' && (
                <span className="flex items-center gap-1 text-amber-600">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                  Salvando rascunho...
                </span>
              )}
              {saveStatus === 'saved' && (
                <span className="flex items-center gap-1 text-emerald-600 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Salvo automaticamente
                </span>
              )}
              {saveStatus === 'error' && (
                <span className="flex items-center gap-1 text-red-500 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Erro ao salvar
                </span>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden mb-6">
            <div
              className="bg-cta h-full transition-all duration-500 rounded-full"
              style={{ width: `${Math.max(10, (currentStep / 5) * 100)}%` }}
            />
          </div>

          {/* Step Pills */}
          <div className="grid grid-cols-5 gap-2">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const isDone = currentStep > s.id;
              const isCurrent = currentStep === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setCurrentStep(s.id);
                    autoSave(answers, s.id);
                  }}
                  className={`flex flex-col items-center py-2 px-1 rounded-xl transition-all text-center ${
                    isCurrent
                      ? 'bg-cta text-white font-bold shadow-sm'
                      : isDone
                      ? 'bg-cta/10 text-cta hover:bg-cta/20'
                      : 'bg-gray-50 text-gray-400 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-4 h-4 mb-1" />
                  <span className="text-[10px] hidden sm:block truncate w-full">
                    Passo {s.id}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Question Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-xl border border-gray-100">
          <form onSubmit={currentStep === 5 ? handleSubmit : (e) => { e.preventDefault(); handleNextStep(); }}>
            <div className="space-y-8 mb-10">
              {stepQuestions.map((q) => {
                const value = answers[q.question_key] ?? '';

                return (
                  <div key={q.question_key} className="space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <label className="block text-sm sm:text-base font-heading font-bold text-dark">
                        {q.question_text}
                        {q.required === 1 && <span className="text-cta ml-1">*</span>}
                      </label>
                      {q.question_number && q.question_number !== 'CABECALHO' && (
                        <span className="text-[11px] font-bold text-secondary bg-gray-100 px-2 py-0.5 rounded-full flex-shrink-0">
                          #{q.question_number}
                        </span>
                      )}
                    </div>

                    {q.description && (
                      <p className="text-xs text-secondary leading-relaxed">
                        {q.description}
                      </p>
                    )}

                    {/* Text Field */}
                    {q.type === 'text' && (
                      <input
                        type="text"
                        value={value}
                        onChange={(e) => handleFieldChange(q.question_key, e.target.value)}
                        placeholder="Digite sua resposta..."
                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-cta focus:ring-2 focus:ring-cta/20 outline-none transition-all text-dark text-sm"
                      />
                    )}

                    {/* Date Field */}
                    {q.type === 'date' && (
                      <input
                        type="date"
                        value={value}
                        onChange={(e) => handleFieldChange(q.question_key, e.target.value)}
                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-cta focus:ring-2 focus:ring-cta/20 outline-none transition-all text-dark text-sm"
                      />
                    )}

                    {/* Number Field */}
                    {q.type === 'number' && (
                      <input
                        type="number"
                        min="0"
                        value={value}
                        onChange={(e) => handleFieldChange(q.question_key, e.target.value)}
                        placeholder="Ex: 3"
                        className="w-full sm:w-48 px-4 py-3 rounded-2xl border border-gray-200 focus:border-cta focus:ring-2 focus:ring-cta/20 outline-none transition-all text-dark text-sm"
                      />
                    )}

                    {/* Textarea Field */}
                    {q.type === 'textarea' && (
                      <textarea
                        rows={3}
                        value={value}
                        onChange={(e) => handleFieldChange(q.question_key, e.target.value)}
                        placeholder="Detalhe aqui com o máximo de informações..."
                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-cta focus:ring-2 focus:ring-cta/20 outline-none transition-all text-dark text-sm resize-y"
                      />
                    )}

                    {/* Radio Options */}
                    {q.type === 'radio' && q.options && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                        {q.options.map((opt) => (
                          <label
                            key={opt}
                            className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                              value === opt
                                ? 'border-cta bg-cta/5 text-cta font-bold'
                                : 'border-gray-200 hover:border-gray-300 text-secondary'
                            }`}
                          >
                            <input
                              type="radio"
                              name={q.question_key}
                              value={opt}
                              checked={value === opt}
                              onChange={() => handleFieldChange(q.question_key, opt)}
                              className="accent-cta w-4 h-4"
                            />
                            <span className="text-xs sm:text-sm">{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {error && (
              <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between pt-6 border-t border-gray-100">
              {currentStep > 1 ? (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl border border-gray-200 text-secondary hover:text-dark hover:bg-gray-50 font-semibold text-xs transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Voltar
                </button>
              ) : (
                <div />
              )}

              {currentStep < 5 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="inline-flex items-center gap-2 bg-cta hover:bg-cta-hover text-white font-bold py-3.5 px-7 rounded-2xl shadow-md transition-all text-sm hover:-translate-y-0.5"
                >
                  <span>Continuar para Passo {currentStep + 1}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 bg-cta hover:bg-cta-hover text-white font-bold py-4 px-8 rounded-2xl shadow-[0_10px_25px_rgba(14,110,96,0.3)] transition-all text-base hover:-translate-y-0.5 disabled:opacity-50"
                >
                  {submitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      Enviando Anamnese Oficial...
                    </span>
                  ) : (
                    <>
                      <ClipboardCheck className="w-5 h-5" />
                      <span>Concluir e Enviar Anamnese</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Security and Privacy notice */}
        <div className="mt-8 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4 text-cta" />
          <span>Informações confidenciais acessadas exclusivamente pelo personal trainer Rodrigo Freitas.</span>
        </div>
      </div>
    </div>
  );
};

export default AnamnesisPage;
