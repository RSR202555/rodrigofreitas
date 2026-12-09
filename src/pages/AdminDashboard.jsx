import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Users, DollarSign, ClipboardCheck, Dumbbell, Bell, Search, Filter, 
  ExternalLink, CheckCircle2, Clock, AlertCircle, Plus, Edit3, Trash2, 
  Save, Eye, Lock, Unlock, Link as LinkIcon, LogOut, ChevronRight, X, Copy, Check,
  UserPlus, KeyRound, MessageCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CREF_NUMBER } from '../constants';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'students' | 'payments' | 'anamnesis' | 'protocols'

  // Data states
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [pendingActions, setPendingActions] = useState([]);
  const [students, setStudents] = useState([]);
  const [payments, setPayments] = useState([]);
  const [paymentSummary, setPaymentSummary] = useState(null);
  const [anamneses, setAnamneses] = useState([]);
  const [protocols, setProtocols] = useState([]);
  const [waitingStudents, setWaitingStudents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  // Filters & Search
  const [studentSearch, setStudentSearch] = useState('');
  const [studentStatusFilter, setStudentStatusFilter] = useState('todos');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('todos');
  const [anamnesisStatusFilter, setAnamnesisStatusFilter] = useState('todos');
  const [protocolStatusFilter, setProtocolStatusFilter] = useState('todos');

  // Modals & Drawers
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentDrawerOpen, setStudentDrawerOpen] = useState(false);
  const [viewingAnamnesis, setViewingAnamnesis] = useState(null);
  const [protocolModalOpen, setProtocolModalOpen] = useState(false);
  const [editingProtocol, setEditingProtocol] = useState({
    id: null,
    studentId: '',
    name: '',
    description: '',
    orientations: '',
    recommendations: '',
    startDate: '',
    endDate: '',
    complementFiles: '',
    mfittLink: '',
    status: 'draft',
  });

  const [copiedLink, setCopiedLink] = useState('');
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState('');

  // Manual Student Registration State
  const [createStudentModalOpen, setCreateStudentModalOpen] = useState(false);
  const [creatingStudent, setCreatingStudent] = useState(false);
  const [newStudentData, setNewStudentData] = useState({
    name: '',
    email: '',
    phone: '',
    cpf: '',
    status: 'AGUARDANDO_ANAMNESE',
    password: '',
    mfittLink: '',
  });

  // Direct Student Password Definition State
  const [studentPasswordInput, setStudentPasswordInput] = useState('');
  const [settingPassword, setSettingPassword] = useState(false);

  const authHeader = {
    headers: { Authorization: `Bearer ${localStorage.getItem('alivia_dor_token')}` },
  };

  const loadDashboardData = async () => {
    try {
      const [statsRes, notifsRes] = await Promise.all([
        fetch('/api/dashboard/stats', authHeader).then(r => r.json()),
        fetch('/api/notifications', authHeader).then(r => r.json()),
      ]);

      setStats(statsRes.stats);
      setRecentOrders(statsRes.recentOrders || []);
      setPendingActions(statsRes.pendingActions || []);
      setNotifications(notifsRes.notifications || []);
      setUnreadNotifs(notifsRes.unreadCount || 0);
    } catch (err) {
      console.error('Erro ao carregar dados do dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    try {
      const res = await fetch(`/api/students?search=${encodeURIComponent(studentSearch)}&status=${studentStatusFilter}`, authHeader);
      const data = await res.json();
      setStudents(data.students || []);
    } catch (err) {
      console.error('Erro ao carregar alunos:', err);
    }
  };

  const loadPayments = async () => {
    try {
      const res = await fetch(`/api/payments?status=${paymentStatusFilter}`, authHeader);
      const data = await res.json();
      setPayments(data.payments || []);
      setPaymentSummary(data.summary || null);
    } catch (err) {
      console.error('Erro ao carregar pagamentos:', err);
    }
  };

  const loadAnamneses = async () => {
    try {
      const res = await fetch(`/api/anamnesis/admin/all?status=${anamnesisStatusFilter}`, authHeader);
      const data = await res.json();
      setAnamneses(data.anamneses || []);
    } catch (err) {
      console.error('Erro ao carregar anamneses:', err);
    }
  };

  const loadProtocols = async () => {
    try {
      const res = await fetch(`/api/protocols/admin/all?status=${protocolStatusFilter}`, authHeader);
      const data = await res.json();
      setProtocols(data.protocols || []);
      setWaitingStudents(data.waitingStudents || []);
    } catch (err) {
      console.error('Erro ao carregar protocolos:', err);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    if (activeTab === 'students') loadStudents();
    if (activeTab === 'payments') loadPayments();
    if (activeTab === 'anamnesis') loadAnamneses();
    if (activeTab === 'protocols') loadProtocols();
  }, [activeTab, studentStatusFilter, paymentStatusFilter, anamnesisStatusFilter, protocolStatusFilter]);

  // Open full student drawer
  const handleOpenStudent = async (studentId) => {
    try {
      const res = await fetch(`/api/students/${studentId}`, authHeader);
      const data = await res.json();
      setSelectedStudent(data);
      setStudentDrawerOpen(true);
    } catch (err) {
      console.error('Erro ao abrir aluno:', err);
    }
  };

  // Toggle student access
  const handleToggleAccess = async (studentId) => {
    try {
      const res = await fetch(`/api/students/${studentId}/toggle-access`, {
        method: 'POST',
        ...authHeader,
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage(data.message);
        setTimeout(() => setActionMessage(''), 3000);
        loadStudents();
        if (selectedStudent?.student.id === studentId) {
          handleOpenStudent(studentId);
        }
      }
    } catch (err) {
      console.error('Erro ao alterar acesso:', err);
    }
  };

  // Update MFITT Link directly
  const handleUpdateStudentMfitt = async (studentId, newMfittLink) => {
    try {
      const res = await fetch(`/api/students/${studentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('alivia_dor_token')}`,
        },
        body: JSON.stringify({ mfittLink: newMfittLink }),
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage('Link do MFITT atualizado com sucesso!');
        setTimeout(() => setActionMessage(''), 3000);
        loadStudents();
        if (selectedStudent?.student.id === studentId) {
          handleOpenStudent(studentId);
        }
      }
    } catch (err) {
      console.error('Erro ao salvar link do MFITT:', err);
    }
  };

  // Open Anamnese Answers Modal
  const handleViewAnamnesis = async (studentId) => {
    try {
      const res = await fetch(`/api/anamnesis/admin/student/${studentId}`, authHeader);
      const data = await res.json();
      setViewingAnamnesis(data);
    } catch (err) {
      console.error('Erro ao visualizar anamnese:', err);
    }
  };

  // Open Protocol Modal (Create or Edit)
  const handleOpenProtocolModal = (studentId = '', existingProto = null) => {
    if (existingProto) {
      setEditingProtocol({
        id: existingProto.id,
        studentId: existingProto.student_id,
        name: existingProto.name,
        description: existingProto.description || '',
        orientations: existingProto.orientations || '',
        recommendations: existingProto.recommendations || '',
        startDate: existingProto.start_date || '',
        endDate: existingProto.end_date || '',
        complementFiles: existingProto.complement_files || '',
        mfittLink: existingProto.student_mfitt_link || '',
        status: existingProto.status || 'draft',
      });
    } else {
      // Find student if provided
      const targetStudent = students.find(s => s.id === studentId) || waitingStudents.find(s => s.id === studentId);
      setEditingProtocol({
        id: null,
        studentId: studentId,
        name: 'Protocolo Alivia Dor • Fase 1',
        description: 'Protocolo individualizado focado em descompressão articular, mobilidade e fortalecimento estabilizador.',
        orientations: 'Executar os exercícios respeitando a escala de dor. Manter a postura ereta e a respiração contínua.',
        recommendations: 'Faça pausas de 45 a 60 segundos entre as séries. Mantenha boa hidratação.',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
        complementFiles: '',
        mfittLink: targetStudent?.mfitt_link || '',
        status: 'draft',
      });
    }
    setProtocolModalOpen(true);
  };

  // Save or Publish Protocol
  const handleSaveProtocol = async (statusToSet) => {
    try {
      const res = await fetch('/api/protocols/admin/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('alivia_dor_token')}`,
        },
        body: JSON.stringify({
          ...editingProtocol,
          status: statusToSet,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar protocolo');

      setActionMessage(data.message);
      setTimeout(() => setActionMessage(''), 3000);
      setProtocolModalOpen(false);
      loadProtocols();
      loadDashboardData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Handle Manual Student Registration
  const handleCreateStudentManual = async (e) => {
    e.preventDefault();
    if (!newStudentData.name || !newStudentData.email) {
      alert('Nome e e-mail são obrigatórios.');
      return;
    }

    setCreatingStudent(true);
    try {
      const res = await fetch('/api/students/manual-create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('alivia_dor_token')}`,
        },
        body: JSON.stringify(newStudentData),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao cadastrar aluno');

      setActionMessage('Aluno cadastrado com sucesso!');
      setTimeout(() => setActionMessage(''), 3000);

      setCreateStudentModalOpen(false);
      setNewStudentData({
        name: '',
        email: '',
        phone: '',
        cpf: '',
        status: 'AGUARDANDO_ANAMNESE',
        password: '',
        mfittLink: '',
      });

      loadStudents();
      loadDashboardData();
    } catch (err) {
      alert(err.message || 'Erro ao cadastrar aluno');
    } finally {
      setCreatingStudent(false);
    }
  };

  // Handle Setting Student Password Directly
  const handleSetStudentPassword = async (studentId) => {
    if (!studentPasswordInput || studentPasswordInput.length < 6) {
      alert('A senha deve conter no mínimo 6 dígitos.');
      return;
    }

    setSettingPassword(true);
    try {
      const res = await fetch(`/api/students/${studentId}/set-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('alivia_dor_token')}`,
        },
        body: JSON.stringify({ password: studentPasswordInput }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao definir senha');

      setActionMessage('Senha do aluno definida com sucesso!');
      setTimeout(() => setActionMessage(''), 3000);
      setStudentPasswordInput('');

      // Refresh drawer
      handleOpenStudent(studentId);
    } catch (err) {
      alert(err.message || 'Erro ao definir senha');
    } finally {
      setSettingPassword(false);
    }
  };

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedLink(key);
    setTimeout(() => setCopiedLink(''), 2500);
  };

  const handleMarkNotifsRead = async () => {
    await fetch('/api/notifications/read', { method: 'POST', ...authHeader });
    setUnreadNotifs(0);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FCFBFA]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cta"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F8F9] text-dark font-sans flex flex-col">
      {/* Top Navigation Bar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/">
              <img src="/logo.png" alt="Alivia Dor" className="h-10 sm:h-12 w-auto object-contain" />
            </Link>
            <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-gray-200">
              <span className="text-xs font-bold text-dark uppercase tracking-widest">
                Gestão da Consultoria
              </span>
              <span className="text-[10px] font-bold text-white bg-cta px-2 py-0.5 rounded-full uppercase">
                Admin
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick Action: Cadastrar Novo Aluno */}
            <button
              type="button"
              onClick={() => setCreateStudentModalOpen(true)}
              className="inline-flex items-center gap-1.5 bg-cta hover:bg-cta-hover text-white font-bold py-2 px-3.5 rounded-xl text-xs transition-all shadow-sm hover:shadow cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span className="hidden sm:inline">Cadastrar Novo Aluno</span>
              <span className="sm:hidden">Novo Aluno</span>
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifDropdownOpen(!notifDropdownOpen);
                  if (!notifDropdownOpen && unreadNotifs > 0) handleMarkNotifsRead();
                }}
                className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-secondary hover:text-dark transition-colors relative"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadNotifs}
                  </span>
                )}
              </button>

              {notifDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 p-4 z-50 animate-fade-in">
                  <div className="flex justify-between items-center mb-3 pb-2 border-b border-gray-100">
                    <span className="text-xs font-bold uppercase tracking-wider text-dark">
                      Notificações do Sistema
                    </span>
                    <button
                      onClick={() => setNotifDropdownOpen(false)}
                      className="text-gray-400 hover:text-dark text-xs"
                    >
                      Fechar
                    </button>
                  </div>

                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {notifications.length > 0 ? (
                      notifications.map((n) => (
                        <div key={n.id} className="p-3 rounded-xl bg-gray-50 text-xs hover:bg-gray-100 transition-colors">
                          <p className="font-bold text-dark">{n.title}</p>
                          <p className="text-secondary mt-0.5 leading-relaxed">{n.message}</p>
                          <span className="text-[10px] text-gray-400 block mt-1">
                            {new Date(n.created_at).toLocaleString('pt-BR')}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-gray-400 text-center py-4">Nenhuma notificação no momento.</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="text-right hidden sm:block">
              <span className="block text-xs font-bold text-dark">{user?.name}</span>
              <span className="text-[11px] text-secondary">Personal Trainer • {CREF_NUMBER}</span>
            </div>

            <button
              onClick={logout}
              className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-secondary hover:text-dark transition-colors flex items-center gap-1.5 text-xs font-semibold"
              title="Sair"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Floating Action Message Alert */}
      {actionMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-cta text-white px-5 py-3 rounded-2xl shadow-2xl font-bold text-xs flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 mb-8 bg-white p-2 rounded-2xl border border-gray-200 overflow-x-auto shadow-sm">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
              activeTab === 'dashboard' ? 'bg-primary text-white shadow' : 'text-secondary hover:bg-gray-100'
            }`}
          >
            <Users className="w-4 h-4" />
            Dashboard
          </button>

          <button
            onClick={() => setActiveTab('students')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
              activeTab === 'students' ? 'bg-primary text-white shadow' : 'text-secondary hover:bg-gray-100'
            }`}
          >
            <Users className="w-4 h-4" />
            Alunos
          </button>

          <button
            onClick={() => setActiveTab('payments')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
              activeTab === 'payments' ? 'bg-primary text-white shadow' : 'text-secondary hover:bg-gray-100'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            Financeiro
          </button>

          <button
            onClick={() => setActiveTab('anamnesis')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
              activeTab === 'anamnesis' ? 'bg-primary text-white shadow' : 'text-secondary hover:bg-gray-100'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            Anamneses
          </button>

          <button
            onClick={() => setActiveTab('protocols')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
              activeTab === 'protocols' ? 'bg-primary text-white shadow' : 'text-secondary hover:bg-gray-100'
            }`}
          >
            <Dumbbell className="w-4 h-4" />
            Protocolos & MFITT
          </button>
        </div>

        {/* ===================== TAB 1: DASHBOARD ===================== */}
        {activeTab === 'dashboard' && stats && (
          <div className="space-y-8">
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-secondary block mb-1">
                  Total de Alunos
                </span>
                <span className="text-3xl font-heading font-black text-primary">
                  {stats.totalStudents}
                </span>
                <span className="text-[11px] text-emerald-600 block mt-1 font-semibold">
                  {stats.activeStudents} ativos na consultoria
                </span>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-secondary block mb-1">
                  Faturamento Total
                </span>
                <span className="text-3xl font-heading font-black text-cta">
                  R$ {Number(stats.totalRevenue).toFixed(2).replace('.', ',')}
                </span>
                <span className="text-[11px] text-secondary block mt-1">
                  {stats.approvedPaymentsCount} pagamentos aprovados
                </span>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-secondary block mb-1">
                  Anamneses
                </span>
                <span className="text-3xl font-heading font-black text-primary">
                  {stats.receivedAnamnesis}
                </span>
                <span className="text-[11px] text-amber-600 block mt-1 font-semibold">
                  {stats.waitingAnamnesis} aguardando preenchimento
                </span>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-secondary block mb-1">
                  Protocolos Pendentes
                </span>
                <span className="text-3xl font-heading font-black text-amber-600">
                  {stats.waitingProtocol}
                </span>
                <span className="text-[11px] text-secondary block mt-1">
                  {stats.publishedProtocols} protocolos publicados
                </span>
              </div>
            </div>

            {/* Action Items: Students Waiting For Protocol */}
            {pendingActions.length > 0 && (
              <div className="bg-amber-50/60 border border-amber-200 rounded-3xl p-6">
                <div className="flex items-center gap-2 mb-3">
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                  <h3 className="font-heading font-bold text-dark text-base">
                    Ação Necessária: Alunos aguardando elaboração do protocolo
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {pendingActions.map((item) => (
                    <div key={item.id} className="bg-white p-4 rounded-2xl border border-amber-200 shadow-sm flex flex-col justify-between">
                      <div>
                        <span className="font-bold text-dark text-sm block">{item.name}</span>
                        <span className="text-xs text-secondary block">{item.email}</span>
                        <span className="text-[11px] text-amber-600 font-semibold block mt-1">
                          Status: {item.status}
                        </span>
                      </div>
                      <div className="flex gap-2 mt-4 pt-3 border-t border-gray-100">
                        <button
                          onClick={() => handleViewAnamnesis(item.id)}
                          className="flex-1 py-1.5 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-secondary transition-colors"
                        >
                          Ver Anamnese
                        </button>
                        <button
                          onClick={() => handleOpenProtocolModal(item.id)}
                          className="flex-1 py-1.5 px-3 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold transition-colors"
                        >
                          Criar Protocolo
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Orders & Payments */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm">
              <h3 className="text-lg font-heading font-bold text-dark mb-4">
                Últimas Contratações e Pedidos
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-secondary uppercase font-bold tracking-wider">
                      <th className="py-3 px-4">Aluno</th>
                      <th className="py-3 px-4">Plano</th>
                      <th className="py-3 px-4">Valor</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Data</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {recentOrders.length > 0 ? (
                      recentOrders.map((ord) => (
                        <tr key={ord.id} className="hover:bg-gray-50 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-dark">
                            {ord.student_name}
                            <span className="block text-[11px] font-normal text-secondary">{ord.student_email}</span>
                          </td>
                          <td className="py-3.5 px-4 font-medium text-secondary">{ord.plan_name}</td>
                          <td className="py-3.5 px-4 font-black text-cta">R$ {Number(ord.amount).toFixed(2)}</td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] uppercase ${
                              ord.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {ord.status === 'paid' ? 'Pago' : 'Pendente'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-secondary">{new Date(ord.created_at).toLocaleDateString('pt-BR')}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-gray-400">Nenhum pedido registrado ainda.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===================== TAB 2: ALUNOS ===================== */}
        {activeTab === 'students' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm">
            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadStudents()}
                  placeholder="Buscar por nome, e-mail, telefone..."
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-cta focus:ring-2 focus:ring-cta/20 outline-none text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Filter className="w-4 h-4 text-secondary" />
                <select
                  value={studentStatusFilter}
                  onChange={(e) => setStudentStatusFilter(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-gray-200 text-xs font-medium text-dark outline-none bg-white"
                >
                  <option value="todos">Todos os Status</option>
                  <option value="AGUARDANDO_PAGAMENTO">Aguardando Pagamento</option>
                  <option value="AGUARDANDO_ANAMNESE">Aguardando Anamnese</option>
                  <option value="ANAMNESE_ENVIADA">Anamnese Enviada</option>
                  <option value="AGUARDANDO_ELABORACAO_PROTOCOLO">Aguardando Protocolo</option>
                  <option value="CONSULTORIA_ATIVA">Consultoria Ativa</option>
                  <option value="CONSULTORIA_ENCERRADA">Consultoria Encerrada</option>
                </select>

                <button
                  type="button"
                  onClick={() => setCreateStudentModalOpen(true)}
                  className="inline-flex items-center gap-1.5 bg-cta hover:bg-cta-hover text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all shadow-md cursor-pointer ml-1"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Cadastrar Novo Aluno</span>
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-secondary uppercase font-bold tracking-wider">
                    <th className="py-3 px-4">Aluno</th>
                    <th className="py-3 px-4">Contato</th>
                    <th className="py-3 px-4">Status da Consultoria</th>
                    <th className="py-3 px-4">MFITT</th>
                    <th className="py-3 px-4">Acesso</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {students.length > 0 ? (
                    students.map((st) => (
                      <tr key={st.id} className="hover:bg-gray-50 transition-colors">
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-dark block">{st.name}</span>
                          <span className="text-[11px] text-secondary">{st.email}</span>
                        </td>
                        <td className="py-3.5 px-4 text-secondary">
                          {st.phone || 'Não informado'}
                          {st.cpf && <span className="block text-[10px] text-gray-400">CPF: {st.cpf}</span>}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded-full font-bold text-[10px] uppercase bg-gray-100 text-dark">
                            {st.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {st.mfitt_link ? (
                            <a
                              href={st.mfitt_link.startsWith('http') ? st.mfitt_link : `https://${st.mfitt_link}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-cta font-bold hover:underline"
                            >
                              <span>Configurado</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-gray-400 italic">Pendente</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => handleToggleAccess(st.id)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              st.access_active === 1
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {st.access_active === 1 ? 'Ativo' : 'Suspenso'}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2">
                          <button
                            onClick={() => handleOpenStudent(st.id)}
                            className="px-3 py-1.5 rounded-xl bg-primary text-white hover:bg-dark font-bold text-xs transition-colors"
                          >
                            Ver Detalhes
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-400">Nenhum aluno encontrado com os filtros aplicados.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ===================== TAB 3: FINANCEIRO / PAGAMENTOS ===================== */}
        {activeTab === 'payments' && (
          <div className="space-y-6">
            {paymentSummary && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-6 rounded-3xl border border-gray-200">
                  <span className="text-xs font-bold text-secondary uppercase block mb-1">Total Aprovado</span>
                  <span className="text-2xl font-heading font-black text-cta">
                    R$ {Number(paymentSummary.totalApproved).toFixed(2).replace('.', ',')}
                  </span>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-gray-200">
                  <span className="text-xs font-bold text-secondary uppercase block mb-1">Transações Aprovadas</span>
                  <span className="text-2xl font-heading font-black text-primary">
                    {paymentSummary.countApproved}
                  </span>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-gray-200">
                  <span className="text-xs font-bold text-secondary uppercase block mb-1">Pedidos Pendentes</span>
                  <span className="text-2xl font-heading font-black text-amber-600">
                    {paymentSummary.countPending}
                  </span>
                </div>
              </div>
            )}

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm">
              <h3 className="text-lg font-heading font-bold text-dark mb-4">
                Transações Mercado Pago
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-secondary uppercase font-bold tracking-wider">
                      <th className="py-3 px-4">Aluno</th>
                      <th className="py-3 px-4">Plano</th>
                      <th className="py-3 px-4">Valor</th>
                      <th className="py-3 px-4">Método</th>
                      <th className="py-3 px-4">ID Transação MP</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Data</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {payments.length > 0 ? (
                      payments.map((p) => (
                        <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-dark">{p.student_name}</td>
                          <td className="py-3.5 px-4 text-secondary">{p.plan_name || 'Consultoria'}</td>
                          <td className="py-3.5 px-4 font-black text-cta">R$ {Number(p.amount).toFixed(2)}</td>
                          <td className="py-3.5 px-4 font-bold uppercase text-primary">{p.payment_method}</td>
                          <td className="py-3.5 px-4 font-mono text-[11px] text-gray-400">{p.mp_payment_id}</td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 rounded-full font-bold text-[10px] uppercase bg-emerald-50 text-emerald-700">
                              {p.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-secondary">{new Date(p.created_at).toLocaleString('pt-BR')}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-400">Nenhum pagamento registrado no período.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===================== TAB 4: ANAMNESES ===================== */}
        {activeTab === 'anamnesis' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-xl font-heading font-black text-dark">
                  Acompanhamento de Anamneses
                </h3>
                <p className="text-xs text-secondary mt-0.5">
                  Respostas originais do questionário oficial do Programa Alivia Dor.
                </p>
              </div>

              <select
                value={anamnesisStatusFilter}
                onChange={(e) => setAnamnesisStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium text-dark outline-none bg-white"
              >
                <option value="todos">Todos os Status</option>
                <option value="aguardando">Aguardando Preenchimento</option>
                <option value="em_andamento">Em Andamento</option>
                <option value="enviada">Recebidas / Enviadas</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-secondary uppercase font-bold tracking-wider">
                    <th className="py-3 px-4">Aluno</th>
                    <th className="py-3 px-4">Progresso / Respostas</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Data Envio</th>
                    <th className="py-3 px-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {anamneses.length > 0 ? (
                    anamneses.map((an) => (
                      <tr key={an.id} className="hover:bg-gray-50 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-dark">
                          {an.student_name}
                          <span className="block text-[11px] font-normal text-secondary">{an.student_email}</span>
                        </td>
                        <td className="py-3.5 px-4 text-secondary">
                          {an.answeredCount} perguntas respondidas (Passo {an.current_step} de 5)
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] uppercase ${
                            an.status === 'enviada'
                              ? 'bg-emerald-50 text-emerald-700'
                              : an.status === 'em_andamento'
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}>
                            {an.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-secondary">
                          {an.submitted_at ? new Date(an.submitted_at).toLocaleDateString('pt-BR') : 'Pendente'}
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2">
                          <button
                            onClick={() => handleViewAnamnesis(an.student_id)}
                            className="px-3 py-1.5 rounded-xl bg-primary text-white hover:bg-dark font-bold text-xs transition-colors"
                          >
                            Visualizar Respostas
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400">Nenhuma anamnese encontrada.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ===================== TAB 5: PROTOCOLOS & MFITT ===================== */}
        {activeTab === 'protocols' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-xl font-heading font-black text-dark">
                    Gerenciamento de Protocolos e Links do MFITT
                  </h3>
                  <p className="text-xs text-secondary mt-0.5">
                    Cadastre orientações, recomendações e o link individual do treino de cada aluno no MFITT.
                  </p>
                </div>

                <button
                  onClick={() => handleOpenProtocolModal()}
                  className="inline-flex items-center gap-2 bg-cta hover:bg-cta-hover text-white font-bold py-2.5 px-5 rounded-2xl text-xs transition-all shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>Novo Protocolo</span>
                </button>
              </div>

              {/* Waiting Students Alert */}
              {waitingStudents.length > 0 && (
                <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200">
                  <span className="text-xs font-bold text-amber-900 block mb-2">
                    ⚡ Alunos Aguardando Protocolo ({waitingStudents.length}):
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {waitingStudents.map((ws) => (
                      <button
                        key={ws.id}
                        onClick={() => handleOpenProtocolModal(ws.id)}
                        className="py-1 px-3 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 text-xs text-dark font-medium transition-colors flex items-center gap-1.5"
                      >
                        <span>{ws.name}</span>
                        <span className="text-[10px] text-cta font-bold">+ Criar</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Protocols List */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-secondary uppercase font-bold tracking-wider">
                      <th className="py-3 px-4">Aluno</th>
                      <th className="py-3 px-4">Nome do Protocolo</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Link do MFITT</th>
                      <th className="py-3 px-4">Validade</th>
                      <th className="py-3 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {protocols.length > 0 ? (
                      protocols.map((pr) => (
                        <tr key={pr.id} className="hover:bg-gray-50 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-dark">
                            {pr.student_name}
                            <span className="block text-[11px] font-normal text-secondary">{pr.student_email}</span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-primary">{pr.name}</td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] uppercase ${
                              pr.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-700'
                            }`}>
                              {pr.status === 'published' ? 'Publicado' : 'Rascunho'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {pr.student_mfitt_link ? (
                              <a
                                href={pr.student_mfitt_link.startsWith('http') ? pr.student_mfitt_link : `https://${pr.student_mfitt_link}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-cta font-bold hover:underline"
                              >
                                <span>Abrir MFITT</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <span className="text-gray-400 italic">Sem link</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-secondary">
                            {pr.end_date || 'Contínuo'}
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-2">
                            <button
                              onClick={() => handleOpenProtocolModal(pr.student_id, pr)}
                              className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-dark font-bold text-xs transition-colors"
                            >
                              Editar
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-gray-400">Nenhum protocolo cadastrado.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ===================== STUDENT DRAWER / MODAL ===================== */}
      {studentDrawerOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 relative shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setStudentDrawerOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-2xl font-heading font-black text-dark mb-1">
              Ficha do Aluno: {selectedStudent.student.name}
            </h3>
            <p className="text-xs text-secondary mb-6">
              Cadastrado em {new Date(selectedStudent.student.created_at).toLocaleDateString('pt-BR')}
            </p>

            <div className="space-y-6 text-xs">
              {/* Contact info */}
              <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-gray-50 border border-gray-200">
                <div>
                  <span className="text-secondary block font-semibold">E-mail:</span>
                  <span className="font-bold text-dark">{selectedStudent.student.email}</span>
                </div>
                <div>
                  <span className="text-secondary block font-semibold">WhatsApp:</span>
                  <span className="font-bold text-dark">{selectedStudent.student.phone || 'Não informado'}</span>
                </div>
                <div>
                  <span className="text-secondary block font-semibold">CPF:</span>
                  <span className="font-bold text-dark">{selectedStudent.student.cpf || 'Não informado'}</span>
                </div>
                <div>
                  <span className="text-secondary block font-semibold">Status Atual:</span>
                  <span className="font-black text-cta">{selectedStudent.student.status}</span>
                </div>
              </div>

              {/* MFITT Link Input for this student */}
              <div className="p-4 rounded-2xl bg-cta/5 border border-cta/20">
                <label className="block text-xs font-bold uppercase tracking-wider text-primary mb-1.5">
                  Link Individual do Treino no MFITT
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    defaultValue={selectedStudent.student.mfitt_link || ''}
                    placeholder="https://mfitt.app/treino/..."
                    id="student_mfitt_input"
                    className="flex-1 px-3 py-2 rounded-xl border border-gray-300 text-xs outline-none focus:border-cta"
                  />
                  <button
                    onClick={() => {
                      const input = document.getElementById('student_mfitt_input');
                      handleUpdateStudentMfitt(selectedStudent.student.id, input.value);
                    }}
                    className="bg-cta hover:bg-cta-hover text-white font-bold px-4 py-2 rounded-xl text-xs"
                  >
                    Salvar Link MFITT
                  </button>
                </div>
              </div>

              {/* Secure links */}
              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
                <span className="font-bold text-dark uppercase block tracking-wider">
                  Links Seguros de Acesso
                </span>
                <div className="flex items-center justify-between">
                  <span className="text-secondary">Link da Anamnese:</span>
                  <button
                    onClick={() => handleCopy(`${window.location.origin}/anamnese/${selectedStudent.student.access_token}`, 'anam')}
                    className="text-cta font-bold hover:underline flex items-center gap-1"
                  >
                    {copiedLink === 'anam' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>Copiar Link da Anamnese</span>
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-secondary">Link de Primeiro Acesso (Senha):</span>
                  <button
                    onClick={() => handleCopy(`${window.location.origin}/primeiro-acesso?token=${selectedStudent.student.access_token}`, 'first')}
                    className="text-cta font-bold hover:underline flex items-center gap-1"
                  >
                    {copiedLink === 'first' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>Copiar Link de Senha</span>
                  </button>
                </div>
              </div>

              {/* Direct Student Password Management */}
              <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-cta" />
                    Criar / Redefinir Senha do Aluno
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    selectedStudent.profile?.has_password ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                  }`}>
                    {selectedStudent.profile?.has_password ? 'Senha Criada' : 'Ainda Sem Senha'}
                  </span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={studentPasswordInput}
                    onChange={(e) => setStudentPasswordInput(e.target.value)}
                    placeholder="Digitar nova senha (mín. 6 dígitos)..."
                    className="flex-1 px-3 py-2 rounded-xl border border-gray-300 text-xs outline-none focus:border-cta bg-white"
                  />
                  <button
                    onClick={() => handleSetStudentPassword(selectedStudent.student.id)}
                    disabled={settingPassword}
                    className="bg-cta hover:bg-cta-hover text-white font-bold px-4 py-2 rounded-xl text-xs transition-colors flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{settingPassword ? 'Salvando...' : 'Salvar Senha'}</span>
                  </button>
                </div>

                {selectedStudent.student.phone && (
                  <a
                    href={`https://wa.me/55${selectedStudent.student.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                      `Olá ${selectedStudent.student.name}! Segue seu acesso à plataforma da consultoria Rodrigo Freitas - Alivia Dor:\n\nPortal: ${window.location.origin}/login\nE-mail: ${selectedStudent.student.email}\nLink para definir sua senha: ${window.location.origin}/primeiro-acesso?token=${selectedStudent.student.access_token}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Enviar Convite e Acesso pelo WhatsApp</span>
                  </a>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => {
                    setStudentDrawerOpen(false);
                    handleViewAnamnesis(selectedStudent.student.id);
                  }}
                  className="flex-1 py-3 px-4 rounded-xl bg-gray-100 hover:bg-gray-200 font-bold text-center text-secondary"
                >
                  Consultar Anamnese
                </button>

                <button
                  onClick={() => {
                    setStudentDrawerOpen(false);
                    handleOpenProtocolModal(selectedStudent.student.id);
                  }}
                  className="flex-1 py-3 px-4 rounded-xl bg-cta hover:bg-cta-hover text-white font-bold text-center"
                >
                  Criar / Editar Protocolo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== VIEW ANAMNESIS FULL MODAL ===================== */}
      {viewingAnamnesis && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 relative shadow-2xl border border-gray-100 max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setViewingAnamnesis(null)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500"
            >
              <X className="w-4 h-4" />
            </button>

            <span className="text-cta font-bold text-xs uppercase tracking-widest block mb-1">
              Programa Alivia Dor • Anamnese Oficial
            </span>
            <h3 className="text-2xl font-heading font-black text-dark mb-1">
              Respostas de: {viewingAnamnesis.student.name}
            </h3>
            <p className="text-xs text-secondary mb-6">
              Status: <strong className="text-primary">{viewingAnamnesis.anamnesis.status}</strong> • Enviada em:{' '}
              {viewingAnamnesis.anamnesis.submitted_at
                ? new Date(viewingAnamnesis.anamnesis.submitted_at).toLocaleString('pt-BR')
                : 'Ainda em preenchimento'}
            </p>

            <div className="space-y-4">
              {viewingAnamnesis.answers.map((ans, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-gray-50 border border-gray-200">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="font-heading font-bold text-dark text-xs sm:text-sm">
                      {ans.question_text}
                    </span>
                    {ans.question_number && (
                      <span className="text-[10px] font-bold text-secondary bg-gray-200 px-2 py-0.5 rounded-full">
                        #{ans.question_number}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-primary font-medium mt-1 whitespace-pre-line bg-white p-3 rounded-xl border border-gray-200">
                    {ans.answer_value || <span className="text-gray-400 italic">Não respondido</span>}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8 pt-4 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setViewingAnamnesis(null)}
                className="px-5 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-secondary"
              >
                Fechar
              </button>
              <button
                onClick={() => {
                  const sId = viewingAnamnesis.student.id;
                  setViewingAnamnesis(null);
                  handleOpenProtocolModal(sId);
                }}
                className="px-5 py-2.5 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold"
              >
                Criar Protocolo para este Aluno
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== PROTOCOL EDITOR MODAL (STICKY FOOTER) ===================== */}
      {protocolModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full relative shadow-2xl border border-gray-100 max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 sm:px-8 pb-4 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <div>
                <span className="text-cta font-bold text-xs uppercase tracking-widest block mb-0.5">
                  {editingProtocol.id ? 'Editar Protocolo' : 'Novo Protocolo'}
                </span>
                <h3 className="text-xl sm:text-2xl font-heading font-black text-dark">
                  Elaboração de Protocolo Personalizado
                </h3>
              </div>
              <button
                onClick={() => setProtocolModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="p-6 sm:px-8 overflow-y-auto flex-1 space-y-4 text-xs">
              {/* Select Student if creating new */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                  Aluno *
                </label>
                <select
                  disabled={!!editingProtocol.id}
                  value={editingProtocol.studentId}
                  onChange={(e) => {
                    const st = students.find(s => s.id === e.target.value);
                    setEditingProtocol({
                      ...editingProtocol,
                      studentId: e.target.value,
                      mfittLink: st?.mfitt_link || editingProtocol.mfittLink,
                    });
                  }}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 font-medium text-dark bg-white"
                >
                  <option value="">Selecione o Aluno...</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.email}) — Status: {st.status}
                    </option>
                  ))}
                </select>
              </div>

              {/* Protocol Name */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                  Nome do Protocolo *
                </label>
                <input
                  type="text"
                  required
                  value={editingProtocol.name}
                  onChange={(e) => setEditingProtocol({ ...editingProtocol, name: e.target.value })}
                  placeholder="Ex: Protocolo Alivia Dor • Fase 1: Descompressão Lombar"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-dark font-medium"
                />
              </div>

              {/* MFITT LINK (HIGHLIGHTED FIELD) */}
              <div className="p-4 rounded-2xl bg-cta/10 border-2 border-cta/30 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block font-black uppercase tracking-wider text-cta">
                    🔗 Link Individual do Treino no MFITT
                  </label>
                  <span className="text-[10px] text-cta font-bold bg-white px-2 py-0.5 rounded-full">
                    Essencial para o Aluno
                  </span>
                </div>
                <input
                  type="url"
                  value={editingProtocol.mfittLink}
                  onChange={(e) => setEditingProtocol({ ...editingProtocol, mfittLink: e.target.value })}
                  placeholder="Cole aqui o link do treino gerado no MFITT (ex: https://mfitt.app/treino/12345)"
                  className="w-full px-4 py-2.5 rounded-xl border border-cta/40 bg-white text-dark font-mono text-xs focus:ring-2 focus:ring-cta/30 outline-none"
                />
                <p className="text-[11px] text-secondary">
                  Este link será exibido no card destacado do aluno. Não utilize editor de exercícios interno — o treino é acessado no MFITT.
                </p>
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                  Descrição Geral
                </label>
                <textarea
                  rows={2}
                  value={editingProtocol.description}
                  onChange={(e) => setEditingProtocol({ ...editingProtocol, description: e.target.value })}
                  placeholder="Visão geral e metas deste ciclo..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-dark resize-y"
                />
              </div>

              {/* Orientations */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                  Orientações Personalizadas do Personal
                </label>
                <textarea
                  rows={3}
                  value={editingProtocol.orientations}
                  onChange={(e) => setEditingProtocol({ ...editingProtocol, orientations: e.target.value })}
                  placeholder="Instruções específicas para os movimentos, postura, respiração..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-dark resize-y"
                />
              </div>

              {/* Recommendations */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                  Recomendações e Cuidados
                </label>
                <textarea
                  rows={2}
                  value={editingProtocol.recommendations}
                  onChange={(e) => setEditingProtocol({ ...editingProtocol, recommendations: e.target.value })}
                  placeholder="Cuidados com intensidade, intervalos e hábitos no dia a dia..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-dark resize-y"
                />
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                    Data de Início
                  </label>
                  <input
                    type="date"
                    value={editingProtocol.startDate}
                    onChange={(e) => setEditingProtocol({ ...editingProtocol, startDate: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 text-dark"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                    Validade / Próxima Revisão
                  </label>
                  <input
                    type="date"
                    value={editingProtocol.endDate}
                    onChange={(e) => setEditingProtocol({ ...editingProtocol, endDate: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 text-dark"
                  />
                </div>
              </div>

              {/* Complementary notes / files */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                  Arquivos Complementares / Notas de Anexo
                </label>
                <input
                  type="text"
                  value={editingProtocol.complementFiles}
                  onChange={(e) => setEditingProtocol({ ...editingProtocol, complementFiles: e.target.value })}
                  placeholder="Ex: PDF de Mobilidade enviado por WhatsApp ou Link do Drive"
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 text-dark"
                />
              </div>
            </div>

            {/* Docked / Always Visible Sticky Footer */}
            <div className="p-4 sm:px-8 border-t border-gray-200 bg-gray-50 flex items-center justify-between flex-shrink-0">
              <button
                type="button"
                onClick={() => handleSaveProtocol('draft')}
                className="px-5 py-2.5 rounded-xl border border-gray-300 hover:bg-gray-100 font-bold text-secondary text-xs transition-colors cursor-pointer"
              >
                Salvar como Rascunho
              </button>

              <button
                type="button"
                onClick={() => handleSaveProtocol('published')}
                className="px-6 py-2.5 rounded-xl bg-cta hover:bg-cta-hover text-white font-bold text-xs transition-colors shadow-md flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Publicar e Liberar Acesso ao Aluno</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== MODAL DE CADASTRO MANUAL DE ALUNO ===================== */}
      {createStudentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full relative shadow-2xl border border-gray-100 max-h-[92vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="p-6 sm:px-8 pb-4 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <div>
                <span className="text-cta font-bold text-xs uppercase tracking-widest block mb-0.5">
                  Painel do Gestor
                </span>
                <h3 className="text-xl sm:text-2xl font-heading font-black text-dark">
                  Cadastrar Aluno & Criar Acesso
                </h3>
              </div>
              <button
                onClick={() => setCreateStudentModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateStudentManual} className="flex-1 overflow-y-auto p-6 sm:px-8 space-y-4 text-xs">
              <div>
                <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={newStudentData.name}
                  onChange={(e) => setNewStudentData({ ...newStudentData, name: e.target.value })}
                  placeholder="Ex: João Ferreira"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-dark font-medium"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                  E-mail *
                </label>
                <input
                  type="email"
                  required
                  value={newStudentData.email}
                  onChange={(e) => setNewStudentData({ ...newStudentData, email: e.target.value })}
                  placeholder="joao@exemplo.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-dark font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                    WhatsApp com DDD
                  </label>
                  <input
                    type="text"
                    value={newStudentData.phone}
                    onChange={(e) => setNewStudentData({ ...newStudentData, phone: e.target.value })}
                    placeholder="(11) 99999-9999"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-dark"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                    CPF
                  </label>
                  <input
                    type="text"
                    value={newStudentData.cpf}
                    onChange={(e) => setNewStudentData({ ...newStudentData, cpf: e.target.value })}
                    placeholder="000.000.000-00"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-dark"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                  Status Inicial
                </label>
                <select
                  value={newStudentData.status}
                  onChange={(e) => setNewStudentData({ ...newStudentData, status: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-dark font-medium bg-white"
                >
                  <option value="AGUARDANDO_ANAMNESE">Aguardando Anamnese</option>
                  <option value="AGUARDANDO_PAGAMENTO">Aguardando Pagamento</option>
                  <option value="AGUARDANDO_ELABORACAO_PROTOCOLO">Aguardando Protocolo</option>
                  <option value="CONSULTORIA_ATIVA">Consultoria Ativa</option>
                </select>
              </div>

              {/* Password definition directly */}
              <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block font-bold uppercase tracking-wider text-primary">
                    🔑 Criar Senha de Acesso do Aluno (Opcional)
                  </label>
                  <span className="text-[10px] text-cta font-bold bg-white px-2 py-0.5 rounded-full">
                    Acesso Imediato
                  </span>
                </div>
                <input
                  type="text"
                  value={newStudentData.password}
                  onChange={(e) => setNewStudentData({ ...newStudentData, password: e.target.value })}
                  placeholder="Definir senha de acesso para o aluno (mín. 6 dígitos)..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-dark text-xs bg-white"
                />
                <p className="text-[11px] text-secondary">
                  Se preenchida, a conta do aluno é criada imediatamente com essa senha. Se deixar em branco, o aluno poderá criar pelo link de primeiro acesso.
                </p>
              </div>

              {/* MFITT Link */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-secondary mb-1">
                  Link do Treino no MFITT (Opcional)
                </label>
                <input
                  type="url"
                  value={newStudentData.mfittLink}
                  onChange={(e) => setNewStudentData({ ...newStudentData, mfittLink: e.target.value })}
                  placeholder="https://mfitt.app/treino/..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-dark text-xs"
                />
              </div>

              {/* Footer */}
              <div className="pt-4 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCreateStudentModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-gray-300 hover:bg-gray-100 font-bold text-secondary text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creatingStudent}
                  className="px-6 py-2.5 rounded-xl bg-cta hover:bg-cta-hover text-white font-bold text-xs transition-colors shadow-md flex items-center gap-2 disabled:opacity-50"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{creatingStudent ? 'Cadastrando...' : 'Cadastrar Aluno & Salvar'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
