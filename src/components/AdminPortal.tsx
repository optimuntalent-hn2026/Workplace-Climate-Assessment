import React, { useState, useEffect } from 'react';
import { ClientAccount, AccessDuration } from '../types/auth';
import { getStoredClients, registerNewClient, updateClientStatus, renewClientAccess, deleteClientAccount, getDaysRemaining, MASTER_ADMIN_CREDENTIALS } from '../utils/authStore';
import { ShieldCheck, Plus, UserX, UserCheck, RefreshCw, Key, Copy, Check, ExternalLink, Search, Filter, AlertTriangle, Eye, EyeOff, LogOut, Clock, Building2, Users, FileSpreadsheet, Cloud, Loader2 } from 'lucide-react';
import { Mode1Configurator } from './Mode1Configurator';
import { Mode2Analytics } from './Mode2Analytics';
import { Mode3ExecutiveReports } from './Mode3ExecutiveReports';
import { Mode4ActionPlanGantt } from './Mode4ActionPlanGantt';
import { EmployeeResponse } from '../types/climate';
import { OptimumTalentLogo } from './OptimumTalentLogo';
import { useFirebase } from '../contexts/FirebaseContext';

interface AdminPortalProps {
  onLogout: () => void;
  onNavigateToClientPortal: (clientId?: string) => void;
  responses: EmployeeResponse[];
  onRegenerateData: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  onLogout,
  onNavigateToClientPortal,
  responses,
  onRegenerateData,
}) => {
  const {
    firebaseUser,
    isMasterAdmin,
    cloudClients,
    cloudLoaded,
    signInWithGoogle,
    seedInitialDemoToCloud,
    createClientCloud,
    updateClientStatusCloud,
    renewClientAccessCloud,
    deleteClientCloud,
  } = useFirebase();

  const [clients, setClients] = useState<ClientAccount[]>(() => getStoredClients());
  const [isSeedingCloud, setIsSeedingCloud] = useState<boolean>(false);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'clients' | 'audit_mode1' | 'audit_mode2' | 'audit_mode3' | 'audit_mode4'>('clients');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showPasswordMap, setShowPasswordMap] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [selectedClientForConfig, setSelectedClientForConfig] = useState<string>('');

  // Modal Alta
  const [showAltaModal, setShowAltaModal] = useState<boolean>(false);
  const [formCompany, setFormCompany] = useState<string>('');
  const [formContact, setFormContact] = useState<string>('');
  const [formEmail, setFormEmail] = useState<string>('');
  const [formPassword, setFormPassword] = useState<string>('');
  const [formDuration, setFormDuration] = useState<AccessDuration>('12_months');
  const [formMaxEmployees, setFormMaxEmployees] = useState<number>(200);
  const [formPlan, setFormPlan] = useState<'Clima Básico' | 'Clima Integral 360' | 'Empresarial'>('Clima Integral 360');
  const [formNotes, setFormNotes] = useState<string>('');

  // Modal Baja
  const [showBajaModal, setShowBajaModal] = useState<boolean>(false);
  const [clientToDeactivate, setClientToDeactivate] = useState<ClientAccount | null>(null);
  const [bajaReason, setBajaReason] = useState<string>('');

  // Modal Renovación
  const [showRenewModal, setShowRenewModal] = useState<boolean>(false);
  const [clientToRenew, setClientToRenew] = useState<ClientAccount | null>(null);
  const [renewDuration, setRenewDuration] = useState<AccessDuration>('12_months');

  // Keep clients in sync with Firestore when Master Admin is authenticated with Firebase
  useEffect(() => {
    if (isMasterAdmin && cloudLoaded) {
      setClients(cloudClients);
    }
  }, [isMasterAdmin, cloudLoaded, cloudClients]);

  const filteredClients = clients.filter((c) => {
    const matchesSearch =
      c.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.contactName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || c.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const activeCount = clients.filter((c) => c.status === 'active').length;
  const suspendedCount = clients.filter((c) => c.status === 'suspended').length;
  const expiringCount = clients.filter((c) => c.status === 'active' && getDaysRemaining(c.expirationDate) <= 30).length;

  const handleGenerateSecurePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
    let pwd = '';
    for (let i = 0; i < 10; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormPassword(pwd);
  };

  const handleSeedCloud = async () => {
    setIsSeedingCloud(true);
    setCloudNotice(null);
    try {
      const res = await seedInitialDemoToCloud();
      setCloudNotice(`Se inicializaron ${res.seeded} documentos iniciales en Cloud Firestore.`);
      setTimeout(() => setCloudNotice(null), 4000);
    } catch (err: any) {
      setCloudNotice(err?.message || 'Error al inicializar Firestore.');
    } finally {
      setIsSeedingCloud(false);
    }
  };

  const handleAltaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCompany.trim() || !formContact.trim() || !formEmail.trim()) return;

    if (isMasterAdmin) {
      await createClientCloud({
        companyName: formCompany.trim(),
        contactName: formContact.trim(),
        email: formEmail.trim(),
        accessDuration: formDuration,
        maxEmployees: formMaxEmployees,
        plan: formPlan,
        notes: formNotes.trim(),
      });
    } else {
      registerNewClient({
        companyName: formCompany.trim(),
        contactName: formContact.trim(),
        email: formEmail.trim(),
        password: formPassword.trim() || undefined,
        accessDuration: formDuration,
        maxEmployees: formMaxEmployees,
        plan: formPlan,
        notes: formNotes.trim(),
      });
      setClients(getStoredClients());
    }

    setShowAltaModal(false);
    // Reset form
    setFormCompany('');
    setFormContact('');
    setFormEmail('');
    setFormPassword('');
    setFormDuration('12_months');
    setFormNotes('');
  };

  const handleConfirmBaja = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientToDeactivate) return;

    const reason = bajaReason.trim() || 'Dado de baja por el Administrador Maestro.';
    if (isMasterAdmin) {
      await updateClientStatusCloud(clientToDeactivate.id, 'suspended', reason);
    } else {
      const updated = updateClientStatus(clientToDeactivate.id, 'suspended', reason);
      setClients(updated);
    }
    setShowBajaModal(false);
    setClientToDeactivate(null);
    setBajaReason('');
  };

  const handleReactivate = async (clientId: string) => {
    if (isMasterAdmin) {
      await updateClientStatusCloud(clientId, 'active');
    } else {
      const updated = updateClientStatus(clientId, 'active');
      setClients(updated);
    }
  };

  const handleConfirmRenew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientToRenew) return;

    if (isMasterAdmin) {
      await renewClientAccessCloud(clientToRenew.id, renewDuration);
    } else {
      const updated = renewClientAccess(clientToRenew.id, renewDuration);
      setClients(updated);
    }
    setShowRenewModal(false);
    setClientToRenew(null);
  };

  const handleDelete = async (clientId: string) => {
    if (window.confirm('¿Seguro que deseas eliminar permanentemente este cliente y sus registros?')) {
      if (isMasterAdmin) {
        await deleteClientCloud(clientId);
      } else {
        const updated = deleteClientAccount(clientId);
        setClients(updated);
      }
    }
  };

  const togglePasswordVisibility = (id: string) => {
    setShowPasswordMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyCredentials = (client: ClientAccount) => {
    const text = `Credenciales de Acceso - Clima Laboral 360\nPortal: ${window.location.origin}/cliente\nUsuario: ${client.email}\nContraseña: ${client.password}\nVigencia: ${client.accessDuration === '6_months' ? '6 meses' : '1 año'} (Vence: ${client.expirationDate})`;
    navigator.clipboard.writeText(text);
    setCopiedId(client.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleCopyClientUrl = () => {
    const url = `${window.location.origin}/cliente`;
    navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900 font-sans antialiased">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-6 h-16">
            {/* Zone 1: Brand with Logo */}
            <div className="flex items-center gap-3 shrink-0">
              <OptimumTalentLogo size="sm" variant="dark" />
              <div className="hidden sm:block border-l border-slate-700 pl-3">
                <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded font-mono font-bold">
                  /admin · Master Admin ({MASTER_ADMIN_CREDENTIALS.email})
                </span>
              </div>
            </div>

            {/* Zone 2: Navigation */}
            <nav className="hidden md:flex items-center gap-6 text-xs uppercase tracking-wider font-semibold text-slate-300">
              <button
                onClick={() => setActiveTab('clients')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'clients' ? 'border-teal-400 text-white' : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                Gestión de Clientes (Altas/Bajas)
              </button>
              <button
                onClick={() => setActiveTab('audit_mode2')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab.startsWith('audit_') ? 'border-teal-400 text-white' : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                Auditoría Global de Clima
              </button>
            </nav>

            {/* Zone 3: Actions */}
            <div className="flex items-center gap-3 shrink-0">
              {!firebaseUser && (
                <button
                  onClick={() => signInWithGoogle()}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  title="Conectar cuenta Google optimuntalent@gmail.com para sincronización en Firestore"
                >
                  <Cloud className="w-3.5 h-3.5 text-blue-600" />
                  <span>Conectar Firebase</span>
                </button>
              )}
              <button
                onClick={handleCopyClientUrl}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors cursor-pointer"
                title="Copiar URL que se entrega al cliente"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                <span>{copiedUrl ? '¡URL Copiada!' : 'Copiar URL /cliente'}</span>
              </button>
              <button
                onClick={() => onNavigateToClientPortal()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-500 hover:to-teal-500 rounded-lg transition-all shadow-xs cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Ver Portal Cliente</span>
              </button>
              <button
                onClick={onLogout}
                className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                title="Cerrar Sesión Administrador"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {cloudNotice && (
          <div className="p-3.5 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-900 font-semibold flex items-center gap-2">
            <Cloud className="w-4 h-4 text-teal-600 shrink-0" />
            <span>{cloudNotice}</span>
          </div>
        )}

        {isMasterAdmin && cloudLoaded && clients.length === 0 && activeTab === 'clients' && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blue-900">
            <div>
              <strong className="block text-sm">Base de datos Cloud Firestore vacía</strong>
              <span>Aún no hay clientes guardados en Firestore. Puedes inicializar las empresas de demostración o dar de alta una nueva.</span>
            </div>
            <button
              onClick={handleSeedCloud}
              disabled={isSeedingCloud}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-xs cursor-pointer disabled:opacity-60 shrink-0"
            >
              {isSeedingCloud ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
              <span>{isSeedingCloud ? 'Inicializando...' : 'Inicializar Datos Demo en Firestore'}</span>
            </button>
          </div>
        )}

        {activeTab === 'clients' ? (
          <>
            {/* Header Strip & KPIs */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-1">
                    <span>PANEL MAESTRO</span>
                    <span aria-hidden="true">·</span>
                    <span>Control de Cuentas Corporativas</span>
                    <span aria-hidden="true">·</span>
                    <span>Vigencia 6 Meses o 1 Año</span>
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Administración de Clientes y Licencias
                  </h1>
                  <p className="text-sm text-slate-600 mt-1">
                    Da de alta nuevas empresas, revoca o da de baja accesos, configura contraseñas seguras y monitorea vencimientos contractuales.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      handleGenerateSecurePassword();
                      setShowAltaModal(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Dar de Alta Cliente</span>
                  </button>
                </div>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-xs text-slate-500 font-medium">Clientes Totales</span>
                  <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{clients.length}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-xs text-slate-500 font-medium">Empresas Activas</span>
                  <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{activeCount}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-xs text-slate-500 font-medium">Cuentas Dadas de Baja</span>
                  <p className="text-2xl font-bold text-rose-700 mt-1 tabular-nums">{suspendedCount}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-xs text-slate-500 font-medium">Por Vencer (&le;30 días)</span>
                  <p className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">{expiringCount}</p>
                </div>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por empresa, contacto o correo..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
                />
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto text-xs">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50 font-medium text-slate-700 focus:outline-none"
                >
                  <option value="all">Todos los Estados</option>
                  <option value="active">Activos</option>
                  <option value="suspended">Dados de Baja (Suspendidos)</option>
                  <option value="expired">Expirados</option>
                </select>
              </div>
            </div>

            {/* Clients Table */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                      <th className="py-3 px-4 w-64">Empresa & Contacto</th>
                      <th className="py-3 px-4 w-56">Credenciales de Acceso</th>
                      <th className="py-3 px-4 w-44">Vigencia Contratada</th>
                      <th className="py-3 px-4 w-32 text-center">Estado</th>
                      <th className="py-3 px-4 w-44 text-right">Acciones de Gestión</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredClients.map((client) => {
                      const daysLeft = getDaysRemaining(client.expirationDate);
                      const isVisible = showPasswordMap[client.id];

                      return (
                        <tr key={client.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full overflow-hidden border border-teal-500/60 bg-slate-100 shrink-0 flex items-center justify-center shadow-xs">
                                {client.avatarUrl ? (
                                  <img src={client.avatarUrl} alt={client.contactName} className="w-full h-full object-cover" />
                                ) : (
                                  <Building2 className="w-4 h-4 text-slate-400" />
                                )}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900 text-sm">
                                  {client.companyName}
                                </div>
                                <div className="text-slate-600 text-xs">
                                  {client.contactName}
                                </div>
                              </div>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-1 pl-10.5">
                              Plan: <span className="font-medium text-slate-600">{client.plan}</span> · Máx. {client.maxEmployees} colaboradores
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="font-mono text-slate-800 text-xs font-semibold">
                              {client.email}
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                                {isVisible ? client.password : '••••••••••••'}
                              </span>
                              <button
                                onClick={() => togglePasswordVisibility(client.id)}
                                className="text-slate-400 hover:text-slate-600"
                                title="Mostrar / ocultar contraseña"
                              >
                                {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                onClick={() => handleCopyCredentials(client)}
                                className="text-slate-400 hover:text-blue-600 inline-flex items-center gap-0.5 text-[10px]"
                                title="Copiar usuario y contraseña para enviar al cliente"
                              >
                                {copiedId === client.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              <span>{client.accessDuration === '6_months' ? '6 Meses' : '1 Año (12 Meses)'}</span>
                            </div>
                            <div className="text-slate-500 text-[11px] mt-0.5">
                              Vence: <strong className="font-mono">{client.expirationDate}</strong>
                            </div>
                            <div className="text-[10px] mt-0.5">
                              {daysLeft > 0 ? (
                                <span className={daysLeft <= 30 ? 'text-amber-600 font-bold' : 'text-slate-400'}>
                                  {daysLeft} días restantes
                                </span>
                              ) : (
                                <span className="text-rose-600 font-bold">Vencido hace {Math.abs(daysLeft)} días</span>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-4 text-center">
                            {client.status === 'active' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Activo
                              </span>
                            ) : client.status === 'suspended' ? (
                              <div>
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Dado de baja
                                </span>
                                {client.deactivationReason && (
                                  <p className="text-[10px] text-slate-500 mt-1 max-w-[120px] mx-auto truncate" title={client.deactivationReason}>
                                    {client.deactivationReason}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Expirado
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              {/* Personalizar Ítems del Cuestionario */}
                              <button
                                onClick={() => {
                                  setSelectedClientForConfig(client.id);
                                  setActiveTab('audit_mode1');
                                }}
                                className="px-2 py-1 text-[11px] font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded transition-colors cursor-pointer"
                                title="Añadir o quitar reactivos para este cliente"
                              >
                                Personalizar Ítems
                              </button>

                              {/* Dar de baja / Reactivar */}
                              {client.status === 'active' ? (
                                <button
                                  onClick={() => {
                                    setClientToDeactivate(client);
                                    setBajaReason('');
                                    setShowBajaModal(true);
                                  }}
                                  className="px-2 py-1 text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded transition-colors cursor-pointer"
                                  title="Dar de baja este cliente"
                                >
                                  Dar de Baja
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleReactivate(client.id)}
                                  className="px-2 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded transition-colors cursor-pointer"
                                  title="Reactivar / dar de alta nuevamente"
                                >
                                  Reactivar
                                </button>
                              )}

                              {/* Renovar vigencia */}
                              <button
                                onClick={() => {
                                  setClientToRenew(client);
                                  setShowRenewModal(true);
                                }}
                                className="px-2 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded transition-colors cursor-pointer"
                                title="Renovar vigencia de 6 meses o 1 año"
                              >
                                Renovar
                              </button>

                              {/* Ver vista del cliente */}
                              <button
                                onClick={() => onNavigateToClientPortal(client.id)}
                                className="p-1 text-slate-400 hover:text-blue-600 transition-colors"
                                title="Ingresar al portal con la vista de este cliente"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </button>

                              {/* Eliminar */}
                              <button
                                onClick={() => handleDelete(client.id)}
                                className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                                title="Eliminar cliente"
                              >
                                &times;
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filteredClients.length === 0 && (
                <div className="p-8 text-center text-slate-500 text-xs">
                  No se encontraron clientes con el criterio de búsqueda seleccionado.
                </div>
              )}
            </div>
          </>
        ) : (
          /* Global Climate Study Audit View */
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Auditoría de Estudio de Clima Laboral
                </h3>
                <p className="text-xs text-slate-500">
                  Supervisión técnica de los 4 modos del estudio organizacional.
                </p>
              </div>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs">
                <button
                  onClick={() => setActiveTab('audit_mode1')}
                  className={`px-3 py-1 font-medium rounded-md ${activeTab === 'audit_mode1' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-600'}`}
                >
                  Modo 1: Taxonomía
                </button>
                <button
                  onClick={() => setActiveTab('audit_mode2')}
                  className={`px-3 py-1 font-medium rounded-md ${activeTab === 'audit_mode2' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-600'}`}
                >
                  Modo 2: Estadísticas
                </button>
                <button
                  onClick={() => setActiveTab('audit_mode3')}
                  className={`px-3 py-1 font-medium rounded-md ${activeTab === 'audit_mode3' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-600'}`}
                >
                  Modo 3: Reportes
                </button>
                <button
                  onClick={() => setActiveTab('audit_mode4')}
                  className={`px-3 py-1 font-medium rounded-md ${activeTab === 'audit_mode4' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-600'}`}
                >
                  Modo 4: Plan & Gantt
                </button>
              </div>
            </div>

            {activeTab === 'audit_mode1' && (
              <Mode1Configurator isMasterAdmin={true} initialClientId={selectedClientForConfig} />
            )}
            {activeTab === 'audit_mode2' && (
              <Mode2Analytics
                responses={responses}
                onRegenerateData={onRegenerateData}
                onNavigateToPlan={() => setActiveTab('audit_mode4')}
                onNavigateToReport={() => setActiveTab('audit_mode3')}
              />
            )}
            {activeTab === 'audit_mode3' && <Mode3ExecutiveReports responses={responses} />}
            {activeTab === 'audit_mode4' && <Mode4ActionPlanGantt responses={responses} />}
          </div>
        )}
      </main>

      {/* MODAL: DAR DE ALTA CLIENTE */}
      {showAltaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Dar de Alta Nuevo Cliente Corporativo
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Crea la cuenta de la empresa y define su vigencia de acceso segura (6 meses o 1 año).
            </p>

            <form onSubmit={handleAltaSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombre de la Empresa o Razón Social
                </label>
                <input
                  required
                  type="text"
                  placeholder="Ej: Grupo Industrial del Centro S.A."
                  value={formCompany}
                  onChange={(e) => setFormCompany(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombre del Contacto Responsable
                </label>
                <input
                  required
                  type="text"
                  placeholder="Ej: Lic. Claudia Morales - Gerente de DO"
                  value={formContact}
                  onChange={(e) => setFormContact(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Correo Electrónico Corporativo (Usuario de Acceso)
                </label>
                <input
                  required
                  type="email"
                  placeholder="Ej: talento@grupocentro.com"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Contraseña Segura de Acceso
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateSecurePassword}
                    className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                  >
                    Generar aleatoria
                  </button>
                </div>
                <input
                  required
                  type="text"
                  placeholder="••••••••••••"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                />
              </div>

              {/* Access Duration Selection: 6 Months or 1 Year */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <label className="block text-xs font-bold text-slate-800 mb-2">
                  Vigencia del Acceso
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer text-xs transition-colors ${formDuration === '6_months' ? 'bg-blue-50 border-blue-500 text-blue-900 font-bold' : 'bg-white border-slate-200 text-slate-700'}`}>
                    <input
                      type="radio"
                      name="duration"
                      value="6_months"
                      checked={formDuration === '6_months'}
                      onChange={() => setFormDuration('6_months')}
                      className="accent-blue-600"
                    />
                    <div>
                      <span>6 Meses</span>
                      <span className="block text-[10px] text-slate-500 font-normal">Acceso semestral</span>
                    </div>
                  </label>

                  <label className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer text-xs transition-colors ${formDuration === '12_months' ? 'bg-blue-50 border-blue-500 text-blue-900 font-bold' : 'bg-white border-slate-200 text-slate-700'}`}>
                    <input
                      type="radio"
                      name="duration"
                      value="12_months"
                      checked={formDuration === '12_months'}
                      onChange={() => setFormDuration('12_months')}
                      className="accent-blue-600"
                    />
                    <div>
                      <span>1 Año (12 Meses)</span>
                      <span className="block text-[10px] text-slate-500 font-normal">Acceso anual completo</span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Plan
                  </label>
                  <select
                    value={formPlan}
                    onChange={(e) => setFormPlan(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="Clima Básico">Clima Básico</option>
                    <option value="Clima Integral 360">Clima Integral 360</option>
                    <option value="Empresarial">Empresarial</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Límite Colaboradores
                  </label>
                  <input
                    type="number"
                    value={formMaxEmployees}
                    onChange={(e) => setFormMaxEmployees(parseInt(e.target.value) || 100)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAltaModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs"
                >
                  Dar de Alta Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DAR DE BAJA CLIENTE */}
      {showBajaModal && clientToDeactivate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center gap-3 mb-3 text-rose-600">
              <UserX className="w-6 h-6" />
              <h3 className="text-base font-bold text-slate-900">
                Confirmar Baja de Cliente
              </h3>
            </div>
            <p className="text-xs text-slate-600 mb-4">
              Estás a punto de dar de baja el acceso de <strong className="text-slate-900">{clientToDeactivate.companyName}</strong>. El cliente ya no podrá iniciar sesión en <code className="bg-slate-100 px-1 py-0.5 rounded">/cliente</code> hasta que el Administrador Maestro lo reactive.
            </p>

            <form onSubmit={handleConfirmBaja} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Motivo de la Baja (opcional)
                </label>
                <textarea
                  rows={2}
                  value={bajaReason}
                  onChange={(e) => setBajaReason(e.target.value)}
                  placeholder="Ej: Vencimiento de contrato sin renovación / Solicitud formal de cancelación..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBajaModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs cursor-pointer"
                >
                  Confirmar Baja de Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RENOVAR LICENCIA */}
      {showRenewModal && clientToRenew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Renovar Licencia de Acceso
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              Extiende el período de acceso para <strong className="text-slate-900">{clientToRenew.companyName}</strong>.
            </p>

            <form onSubmit={handleConfirmRenew} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRenewDuration('6_months')}
                  className={`p-3 rounded-xl border text-center text-xs transition-colors cursor-pointer ${renewDuration === '6_months' ? 'bg-blue-50 border-blue-500 text-blue-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700'}`}
                >
                  +6 Meses
                  <span className="block text-[10px] text-slate-500 font-normal">Renovación semestral</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRenewDuration('12_months')}
                  className={`p-3 rounded-xl border text-center text-xs transition-colors cursor-pointer ${renewDuration === '12_months' ? 'bg-blue-50 border-blue-500 text-blue-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700'}`}
                >
                  +1 Año (12 Meses)
                  <span className="block text-[10px] text-slate-500 font-normal">Renovación anual</span>
                </button>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRenewModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs cursor-pointer"
                >
                  Aplicar Renovación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Branded Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <OptimumTalentLogo size="sm" />
            <span className="font-bold text-slate-800">Workplace Climate Assessment by Optimun Talent</span>
          </div>

          <div className="flex items-center gap-4 text-slate-400">
            <span>Licencias 6 Meses y 1 Año</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
