import React, { useState, useEffect } from 'react';
import { AuthSession, ClientAccount } from '../types/auth';
import { getStoredClients, getDaysRemaining } from '../utils/authStore';
import { EmployeeResponse } from '../types/climate';
import {
  ShieldAlert,
  Clock,
  Building2,
  LogOut,
  Sparkles,
  Download,
  CheckCircle2,
  Camera,
  Mail,
  Edit3,
  FileSpreadsheet,
  Cloud,
} from 'lucide-react';
import { generateExcelClimateReport } from '../utils/excelExport';
import { Mode1Configurator } from './Mode1Configurator';
import { Mode2Analytics } from './Mode2Analytics';
import { Mode3ExecutiveReports } from './Mode3ExecutiveReports';
import { Mode4ActionPlanGantt } from './Mode4ActionPlanGantt';
import { AIConsultantModal } from './AIConsultantModal';
import { ClientProfileModal } from './ClientProfileModal';
import { exportItemsToCSV, exportActionPlanToCSV } from '../utils/climateAnalytics';
import { ITEMS_OFICIALES, PLANES_ACCION_INICIALES } from '../data/instrumentoOficial';
import { OptimumTalentLogo } from './OptimumTalentLogo';
import { ClientSurveySender } from './ClientSurveySender';
import { useFirebase } from '../contexts/FirebaseContext';

interface ClientPortalProps {
  session: AuthSession;
  onLogout: () => void;
  responses: EmployeeResponse[];
  onRegenerateData: () => void;
  onNavigateToAdmin: () => void;
}

export const ClientPortal: React.FC<ClientPortalProps> = ({
  session,
  onLogout,
  responses,
  onRegenerateData,
  onNavigateToAdmin,
}) => {
  const { authReady, firebaseUser, cloudClients, cloudLoaded, signInWithGoogle, fetchResponsesCloud } = useFirebase();
  const [currentTab, setCurrentTab] = useState<'config' | 'analytics' | 'reports' | 'plan' | 'campaign'>('analytics');
  const [isConsultantOpen, setIsConsultantOpen] = useState<boolean>(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [dimensionFilterForPlan, setDimensionFilterForPlan] = useState<string | undefined>(undefined);
  const [cloudResponses, setCloudResponses] = useState<EmployeeResponse[]>([]);

  // Fetch up-to-date client record with local & cloud sync
  const [currentClient, setCurrentClient] = useState<ClientAccount | undefined>(() => {
    const clients = getStoredClients();
    return clients.find(
      (c) => c.id === session.user.clientId || c.email.toLowerCase() === session.user.email.toLowerCase()
    );
  });

  useEffect(() => {
    if (cloudLoaded && cloudClients.length > 0) {
      const matched = cloudClients.find(
        (c) =>
          c.id === session.user.clientId ||
          c.email.toLowerCase() === session.user.email.toLowerCase()
      );
      if (matched) {
        setCurrentClient(matched);
      }
    }
  }, [cloudLoaded, cloudClients, session.user.clientId, session.user.email]);

  const activeClientId = currentClient?.id || session.user.clientId;

  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified || !activeClientId) return;
    let cancelled = false;
    fetchResponsesCloud(activeClientId)
      .then((res) => {
        if (!cancelled) setCloudResponses(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, activeClientId, fetchResponsesCloud]);

  const effectiveResponses = cloudResponses.length > 0 ? [...cloudResponses, ...responses] : responses;

  const isSuspended = currentClient?.status === 'suspended';
  const isExpired = currentClient?.status === 'expired' || (currentClient ? getDaysRemaining(currentClient.expirationDate) < 0 : false);
  const daysLeft = currentClient ? getDaysRemaining(currentClient.expirationDate) : 0;

  const handleExportExcel = () => {
    const xml = generateExcelClimateReport({
      companyName: currentClient?.companyName || session.user.companyName || 'Empresa',
      department: 'Consolidado General',
      responses: effectiveResponses,
    });

    const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Informe_Clima_${currentClient?.companyName ? currentClient.companyName.replace(/\s+/g, '_') : 'Empresa'}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportAll = () => {
    const itemsCsv = exportItemsToCSV(ITEMS_OFICIALES);
    const planCsv = exportActionPlanToCSV(PLANES_ACCION_INICIALES);
    const combined = `=== ESTUDIO DE CLIMA LABORAL - ${currentClient?.companyName || 'EMPRESA'} ===\n${itemsCsv}\n\n=== PLAN DE MEJORA Y GANTT ===\n${planCsv}`;

    const blob = new Blob([combined], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Estudio_Clima_${currentClient?.companyName ? currentClient.companyName.replace(/\s+/g, '_') : 'Empresa'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleProfileUpdated = (updatedClient: ClientAccount) => {
    setCurrentClient(updatedClient);
  };

  // Initials for avatar fallback
  const contactName = currentClient?.contactName || session.user.name || 'Cliente';
  const initials = contactName
    .split(' ')
    .filter((w) => w.length > 0)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  // If client is locked out (dado de baja o vencido)
  if (isSuspended || isExpired) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4 text-white">
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 max-w-lg w-full text-center shadow-2xl space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold">
            {isSuspended ? 'Acceso Corporativo Suspendido' : 'Licencia de Acceso Vencida'}
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            {isSuspended
              ? `La cuenta de ${currentClient?.companyName || 'su empresa'} ha sido dada de baja en la plataforma por el Administrador Maestro.`
              : `La licencia de acceso (${currentClient?.accessDuration === '6_months' ? '6 meses' : '1 año'}) para ${currentClient?.companyName} expiró el ${currentClient?.expirationDate}.`}
          </p>

          {currentClient?.deactivationReason && (
            <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-700 text-xs text-slate-400">
              <strong>Motivo:</strong> {currentClient.deactivationReason}
            </div>
          )}

          <div className="pt-4 flex flex-col gap-2">
            <button
              onClick={onLogout}
              className="w-full py-2.5 px-4 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Cerrar Sesión
            </button>
            <button
              onClick={onNavigateToAdmin}
              className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
            >
              Acceso a Portal Maestro (/admin)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900 font-sans antialiased">
      {/* Client Top Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 h-16">
            {/* Zone 1: Wordmark with Optimum Talent Logo */}
            <div className="flex items-center gap-3 shrink-0 min-w-0">
              <OptimumTalentLogo size="sm" showText={false} />
              <div className="flex flex-col text-left">
                <span className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
                  Workplace Climate Assessment
                </span>
                <span className="text-[10px] font-bold text-teal-600 tracking-wider uppercase -mt-0.5">
                  by Optimun Talent
                </span>
              </div>
              <span className="hidden lg:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="max-w-[200px] truncate">{currentClient?.companyName || session.user.companyName}</span>
              </span>
            </div>

            {/* Zone 2: Actions, Profile & Prominent Logout */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {/* Profile Pill with Avatar & Direct Edit Option */}
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(true)}
                className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-all cursor-pointer group"
                title="Editar Perfil: Cambiar imagen de perfil y contraseña"
              >
                <div className="w-7 h-7 rounded-full overflow-hidden border border-teal-500 bg-white flex items-center justify-center shrink-0">
                  {currentClient?.avatarUrl ? (
                    <img
                      src={currentClient.avatarUrl}
                      alt={contactName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-600 to-teal-600 text-white flex items-center justify-center text-[10px] font-bold">
                      {initials}
                    </div>
                  )}
                </div>
                <div className="text-left hidden sm:block">
                  <span className="block text-xs font-bold text-slate-800 leading-tight group-hover:text-blue-600 transition-colors max-w-[130px] truncate">
                    {contactName}
                  </span>
                  <span className="block text-[10px] text-teal-600 font-semibold leading-none flex items-center gap-0.5">
                    <Edit3 className="w-2.5 h-2.5" />
                    <span>Editar Perfil</span>
                  </span>
                </div>
              </button>

              <button
                onClick={handleExportExcel}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                title="Generar informe completo en formato Excel (.xls con hojas y semáforos)"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Informe Excel</span>
              </button>

              {!firebaseUser && (
                <button
                  type="button"
                  onClick={() => signInWithGoogle()}
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  title="Conectar cuenta Google para sincronización con Cloud Firestore"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Conectar Cloud</span>
                </button>
              )}

              <button
                onClick={handleExportAll}
                className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>

              <button
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                title="Cerrar Sesión de Empresa"
              >
                <LogOut className="w-4 h-4" />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Sub-bar */}
        <div className="border-t border-slate-100 bg-slate-50/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center gap-6 text-xs uppercase tracking-wider font-semibold text-slate-600 overflow-x-auto py-2.5">
              <button
                onClick={() => setCurrentTab('config')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  currentTab === 'config' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                01. Configurador
              </button>
              <button
                onClick={() => setCurrentTab('analytics')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  currentTab === 'analytics' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                02. Análisis de Datos
              </button>
              <button
                onClick={() => setCurrentTab('reports')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  currentTab === 'reports' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                03. Reportes Ejecutivos
              </button>
              <button
                onClick={() => setCurrentTab('plan')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  currentTab === 'plan' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                04. Plan & Gantt
              </button>
              <button
                onClick={() => setCurrentTab('campaign')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap cursor-pointer font-bold flex items-center gap-1.5 ${
                  currentTab === 'campaign' ? 'border-teal-600 text-teal-700' : 'border-transparent text-teal-700 hover:text-teal-900'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>05. Enviar Encuesta</span>
              </button>
              <button
                onClick={() => setIsConsultantOpen(true)}
                className="text-blue-700 hover:text-blue-900 transition-colors whitespace-nowrap flex items-center gap-1 py-1 ml-auto cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                Consultor IA
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Client License Banner */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Avatar in Banner */}
            <div className="relative group shrink-0">
              <div className="w-12 h-12 rounded-xl overflow-hidden border border-teal-500/80 shadow-xs bg-white flex items-center justify-center">
                {currentClient?.avatarUrl ? (
                  <img
                    src={currentClient.avatarUrl}
                    alt={contactName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 font-bold text-sm">
                    {initials}
                  </div>
                )}
              </div>
              <button
                onClick={() => setIsProfileModalOpen(true)}
                className="absolute -bottom-1 -right-1 p-1 bg-slate-900 hover:bg-blue-600 text-white rounded-full shadow-sm cursor-pointer transition-colors"
                title="Cambiar foto de perfil"
              >
                <Camera className="w-2.5 h-2.5" />
              </button>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">{currentClient?.companyName || session.user.companyName}</h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Licencia Activa
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                <span>
                  Contacto: <strong className="text-slate-700">{contactName}</strong> ({currentClient?.email || session.user.email})
                </span>
                <span>·</span>
                <span>
                  Plan: <strong className="text-slate-700">{currentClient?.plan || 'Clima Integral 360'}</strong>
                </span>
              </p>
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Editar Perfil & Contraseña</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Generar Informe Excel</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-600 hover:text-white border border-rose-300 px-3 py-1 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-200/80 shrink-0">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Vigencia Contratada</span>
              <span className="font-bold text-slate-800 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                {currentClient?.accessDuration === '6_months' ? '6 Meses' : '1 Año (12 Meses)'}
              </span>
            </div>
            <div className="border-l border-slate-200 pl-4">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Fecha de Vencimiento</span>
              <span className="font-mono font-bold text-slate-800">{currentClient?.expirationDate}</span>
              <span className="block text-[10px] text-emerald-700 font-semibold">{daysLeft} días restantes</span>
            </div>
          </div>
        </div>

        {/* Tab Components */}
        {currentTab === 'config' && (
          <Mode1Configurator isMasterAdmin={false} initialClientId={currentClient?.id} />
        )}

        {currentTab === 'analytics' && (
          <Mode2Analytics
            responses={effectiveResponses}
            onRegenerateData={onRegenerateData}
            onNavigateToPlan={(dim) => {
              setDimensionFilterForPlan(dim);
              setCurrentTab('plan');
            }}
            onNavigateToReport={() => setCurrentTab('reports')}
          />
        )}

        {currentTab === 'reports' && <Mode3ExecutiveReports responses={effectiveResponses} />}

        {currentTab === 'plan' && (
          <Mode4ActionPlanGantt
            responses={effectiveResponses}
            initialDimensionFilter={dimensionFilterForPlan}
            clientId={activeClientId}
          />
        )}

        {currentTab === 'campaign' && (
          <ClientSurveySender
            clientId={currentClient?.id || session.user.clientId || 'CLI-01'}
            companyName={currentClient?.companyName || session.user.companyName || 'Empresa'}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <OptimumTalentLogo size="sm" />
            <span className="font-bold text-slate-800">Workplace Climate Assessment by Optimun Talent</span>
          </div>

          <div className="flex items-center gap-4 text-slate-400">
            <span>Umbral Confidencialidad N≥5</span>
          </div>
        </div>
      </footer>

      {/* AI Consultant Modal */}
      <AIConsultantModal
        isOpen={isConsultantOpen}
        onClose={() => setIsConsultantOpen(false)}
        responses={effectiveResponses}
      />

      {/* Client Profile & Password Modal */}
      {currentClient && (
        <ClientProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          client={currentClient}
          onProfileUpdated={handleProfileUpdated}
        />
      )}
    </div>
  );
};
