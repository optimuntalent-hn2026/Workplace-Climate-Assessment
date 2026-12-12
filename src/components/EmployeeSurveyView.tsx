import React, { useState, useEffect, useCallback } from 'react';
import { getInvitationByToken, completeSurveySubmission } from '../utils/surveyCampaignStore';
import { getStoredClients } from '../utils/authStore';
import { ITEMS_OFICIALES, DIMENSIONES_OFICIALES, DEPARTAMENTOS_OFICIALES } from '../data/instrumentoOficial';
import { SurveyItem } from '../types/climate';
import { OptimumTalentLogo } from './OptimumTalentLogo';
import { ShieldCheck, CheckCircle2, AlertCircle, ArrowRight, ArrowLeft, Send, Lock, UserCheck } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';

interface EmployeeSurveyViewProps {
  initialToken?: string;
  onExit?: () => void;
}

export const EmployeeSurveyView: React.FC<EmployeeSurveyViewProps> = ({
  initialToken = '',
}) => {
  const {
    authReady,
    firebaseUser,
    signInWithGoogle,
    lookupInvitationByTokenCloud,
    submitSurveyResponseAtomicCloud,
    cloudClients,
  } = useFirebase();

  const [tokenInput, setTokenInput] = useState<string>(initialToken);
  const [urlClientId, setUrlClientId] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('c') || '';
  });
  const [invitation, setInvitation] = useState<any | null>(null);
  const [isCloudInvitation, setIsCloudInvitation] = useState<boolean>(false);
  const [tokenVerified, setTokenVerified] = useState<boolean>(false);
  const [alreadyCompleted, setAlreadyCompleted] = useState<boolean>(false);
  const [tokenError, setTokenError] = useState<string | null>(null);

  // Demographic fields
  const [department, setDepartment] = useState<string>(DEPARTAMENTOS_OFICIALES[0]);
  const [seniority, setSeniority] = useState<'<1 año' | '1-3 años' | '3-5 años' | '>5 años'>('1-3 años');
  const [gender, setGender] = useState<'F' | 'M' | 'Prefiero no decir'>('Prefiero no decir');
  const [roleCategory, setRoleCategory] = useState<'Operativo' | 'Administrativo' | 'Jefatura / Mando Medio' | 'Gerencial'>('Administrativo');

  // Answers state: itemId -> 1..5
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [currentStep, setCurrentStep] = useState<'demographics' | 'questions' | 'submitted'>('demographics');
  const [activeDimensionIndex, setActiveDimensionIndex] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Active items for this client
  const [clientItems, setClientItems] = useState<SurveyItem[]>(ITEMS_OFICIALES);

  const verifyToken = useCallback(async (tokenToVerify: string, explicitClientId?: string) => {
    setTokenError(null);
    const targetClientId = explicitClientId || urlClientId;

    // 1. Try Cloud Firestore if authenticated and clientId is known
    if (firebaseUser && firebaseUser.emailVerified && targetClientId) {
      try {
        const cloudInv = await lookupInvitationByTokenCloud(targetClientId, tokenToVerify);
        if (cloudInv) {
          setIsCloudInvitation(true);
          if (cloudInv.status === 'completed') {
            setAlreadyCompleted(true);
            setInvitation(cloudInv);
            setTokenVerified(true);
            return;
          }
          setInvitation(cloudInv);
          setTokenVerified(true);
          setAlreadyCompleted(false);
          return;
        }
      } catch (err) {
        console.warn('Cloud invitation lookup fallback to local:', err);
      }
    }

    // 2. Fallback to local store
    const found = getInvitationByToken(tokenToVerify);
    if (!found) {
      setTokenError(
        targetClientId && !firebaseUser
          ? 'Inicia sesión con tu correo Google corporativo para validar tu invitación en la nube o verifica el código recibido.'
          : 'Token o código de invitación no válido. Verifica el enlace recibido en tu correo.'
      );
      setTokenVerified(false);
      return;
    }

    setIsCloudInvitation(false);
    if (found.status === 'completed') {
      setAlreadyCompleted(true);
      setInvitation(found);
      setTokenVerified(true);
      return;
    }

    setInvitation(found);
    setTokenVerified(true);
    setAlreadyCompleted(false);

    // Load client items if customized by Master Admin
    const clients = cloudClients.length > 0 ? cloudClients : getStoredClients();
    const client = clients.find((c) => c.id === found.clientId);
    if (client) {
      let items = [...ITEMS_OFICIALES];
      if (client.disabledItemIds && client.disabledItemIds.length > 0) {
        items = items.filter((it) => !client.disabledItemIds!.includes(it.id));
      }
      if (client.customItems && client.customItems.length > 0) {
        items = [...items, ...client.customItems];
      }
      setClientItems(items);
    }
  }, [urlClientId, firebaseUser, lookupInvitationByTokenCloud, cloudClients]);

  // Check URL token on load
  useEffect(() => {
    if (!authReady) return;
    const urlParams = new URLSearchParams(window.location.search);
    const urlToken = urlParams.get('token') || initialToken;
    const cParam = urlParams.get('c') || '';
    if (cParam) setUrlClientId(cParam);
    if (urlToken) {
      setTokenInput(urlToken);
      void verifyToken(urlToken, cParam);
    }
  }, [initialToken, authReady, verifyToken]);

  const handleManualTokenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    void verifyToken(tokenInput.trim());
  };

  const handleGoogleVerifyAndOpen = async () => {
    const user = await signInWithGoogle();
    if (user && tokenInput.trim()) {
      void verifyToken(tokenInput.trim());
    }
  };

  const handleAnswerChange = (itemId: number, val: number) => {
    setAnswers((prev) => ({ ...prev, [itemId]: val }));
  };

  // Group items by dimension
  const currentDimension = DIMENSIONES_OFICIALES[activeDimensionIndex];
  const itemsInCurrentDimension = clientItems.filter((it) => it.dimension === currentDimension?.name);

  const answeredCount = Object.keys(answers).length;
  const totalItemsCount = clientItems.length;
  const progressPercent = Math.round((answeredCount / (totalItemsCount || 1)) * 100);

  const handleSubmitSurvey = async () => {
    if (answeredCount < totalItemsCount) {
      setSubmitError(`Por favor responde todas las preguntas antes de enviar (respondidas ${answeredCount} de ${totalItemsCount}).`);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      if (isCloudInvitation && firebaseUser && invitation?.clientId) {
        await submitSurveyResponseAtomicCloud(invitation.clientId, invitation, {
          department,
          seniority,
          gender,
          roleCategory,
          answers,
        });
        setCurrentStep('submitted');
      } else {
        const res = completeSurveySubmission(invitation.token, {
          department,
          seniority,
          gender,
          roleCategory,
          answers,
        });

        if (res.success) {
          setCurrentStep('submitted');
        } else {
          setSubmitError(res.error || 'Error al enviar la encuesta.');
        }
      }
    } catch (err: any) {
      setSubmitError(err?.message || 'Error al registrar tu respuesta en Firestore.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 1. Token Entry Screen (if not provided or verified yet)
  if (!tokenVerified) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4">
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl text-center">
          <div className="flex justify-center mb-4">
            <OptimumTalentLogo size="md" variant="dark" />
          </div>
          <h2 className="text-xl font-bold text-white mb-1">
            Cuestionario de Clima Laboral
          </h2>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed">
            Ingresa tu código único de invitación para acceder a la encuesta oficial de tu organización.
          </p>

          {tokenError && (
            <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-start gap-2 text-left">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{tokenError}</span>
            </div>
          )}

          <form onSubmit={handleManualTokenSubmit} className="space-y-4">
            <input
              type="text"
              required
              placeholder="Ej: OT-INV-849201"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white font-mono text-center tracking-wider focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Acceder al Cuestionario</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {!firebaseUser && (
            <button
              type="button"
              onClick={handleGoogleVerifyAndOpen}
              className="mt-3 w-full py-2 px-4 bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Verificar correo con Google (Firebase)</span>
            </button>
          )}

          <div className="mt-6 pt-4 border-t border-slate-700/60 text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
            <span>Participación 100% Confidencial y Anónima</span>
          </div>
        </div>
      </div>
    );
  }

  // 2. Already Completed Screen (Strict One-time enforcement)
  if (alreadyCompleted) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4">
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 max-w-lg w-full text-center shadow-2xl space-y-4">
          <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
            <UserCheck className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-white">
            Encuesta Ya Completada
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Este enlace único de acceso ya fue utilizado y registrado el <strong className="text-white">{invitation?.completedAt || 'recientemente'}</strong>.
          </p>
          <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-700 text-xs text-slate-400 text-left space-y-1.5">
            <div className="flex items-center gap-1.5 text-teal-400 font-semibold">
              <Lock className="w-3.5 h-3.5" />
              <span>Garantía de Participación Única:</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Para asegurar el rigor estadístico y la confidencialidad absoluta, el protocolo de <strong className="text-slate-200">Workplace Climate Assessment by Optimun Talent</strong> establece que cada colaborador puede completar la encuesta una sola vez.
            </p>
          </div>
          <p className="text-xs text-slate-400 pt-2">
            ¡Muchas gracias por haber formado parte del estudio de clima laboral de <strong className="text-slate-200">{invitation?.companyName}</strong>!
          </p>
        </div>
      </div>
    );
  }

  // 3. Successfully Submitted Confirmation Screen
  if (currentStep === 'submitted') {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4">
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 max-w-lg w-full text-center shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-300">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <span className="text-[10px] uppercase font-bold text-teal-400 tracking-wider">
            Respuestas Guardadas
          </span>
          <h2 className="text-2xl font-bold text-white">
            ¡Gracias por tu participación!
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Tus respuestas han sido recibidas y consolidadas de forma 100% anónima en el estudio de clima laboral de <strong className="text-white">{invitation?.companyName}</strong>.
          </p>
          <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-700 text-xs text-slate-400">
            Tu opinión es fundamental para el diseño del Plan de Mejora y las acciones de bienestar organizacional.
          </div>
          <div className="pt-2 text-[11px] text-slate-500">
            Workplace Climate Assessment by Optimun Talent · Ya puedes cerrar esta ventana.
          </div>
        </div>
      </div>
    );
  }

  // 4. Main Survey Interface
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900 font-sans antialiased">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <OptimumTalentLogo size="sm" showText={false} />
            <div>
              <span className="text-sm font-bold text-slate-900 block leading-tight">
                Workplace Climate Assessment
              </span>
              <span className="text-[10px] font-bold text-teal-600 tracking-wider uppercase">
                {invitation?.companyName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="hidden sm:inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
              <Lock className="w-3 h-3 text-emerald-600" /> 100% Anónimo
            </span>
            <span className="font-mono font-bold text-slate-800 tabular-nums">
              {answeredCount}/{totalItemsCount} ({progressPercent}%)
            </span>
          </div>
        </div>

        {/* Global Progress Bar */}
        <div className="w-full bg-slate-100 h-1">
          <div
            className="bg-gradient-to-r from-blue-600 to-teal-500 h-1 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Confidentiality Guarantee Banner */}
        <div className="bg-teal-50/70 border border-teal-200/80 rounded-xl p-4 flex items-start gap-3 text-xs text-teal-900">
          <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <h4 className="font-bold text-teal-900">
              Garantía de Anonimato y Confidencialidad
            </h4>
            <p className="text-teal-800 text-[11px] leading-relaxed">
              Tus respuestas son estrictamente confidenciales y se procesan únicamente de forma agregada (se requiere un mínimo de 5 respuestas por área para publicar resultados). Ningún líder ni directivo tendrá acceso a respuestas individuales.
            </p>
          </div>
        </div>

        {/* STEP 1: DEMOGRAPHICS */}
        {currentStep === 'demographics' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Información Demográfica General
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Estos datos permiten segmentar los resultados de clima laboral respetando el umbral de anonimato.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Departamento o Proceso al que perteneces
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {DEPARTAMENTOS_OFICIALES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Antigüedad en la Empresa
                </label>
                <select
                  value={seniority}
                  onChange={(e) => setSeniority(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="<1 año">Menos de 1 año (&lt;1 año)</option>
                  <option value="1-3 años">De 1 a 3 años</option>
                  <option value="3-5 años">De 3 a 5 años</option>
                  <option value=">5 años">Más de 5 años (&gt;5 años)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Género
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="Prefiero no decir">Prefiero no decir</option>
                  <option value="F">Femenino</option>
                  <option value="M">Masculino</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nivel de Puesto
                </label>
                <select
                  value={roleCategory}
                  onChange={(e) => setRoleCategory(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="Operativo">Operativo</option>
                  <option value="Administrativo">Administrativo</option>
                  <option value="Jefatura / Mando Medio">Jefatura / Mando Medio</option>
                  <option value="Gerencial">Gerencial / Dirección</option>
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setCurrentStep('questions')}
                className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer shadow-md"
              >
                <span>Comenzar Cuestionario</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: QUESTIONS (Grouped by Dimension for high completion comfort) */}
        {currentStep === 'questions' && (
          <div className="space-y-6">
            {/* Dimension Navigator Pill Strip */}
            <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs flex items-center justify-between gap-3 overflow-x-auto text-xs">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {DIMENSIONES_OFICIALES.map((dim, idx) => {
                  const dimItems = clientItems.filter((it) => it.dimension === dim.name);
                  if (dimItems.length === 0) return null;
                  const isAnswered = dimItems.every((it) => answers[it.id] !== undefined);
                  const isCurrent = activeDimensionIndex === idx;

                  return (
                    <button
                      key={dim.id}
                      onClick={() => setActiveDimensionIndex(idx)}
                      className={`px-3 py-1.5 rounded-lg whitespace-nowrap text-xs font-semibold transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-slate-900 text-white shadow-xs'
                          : isAnswered
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {idx + 1}. {dim.name.split(' ')[0]} {isAnswered && '✓'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Current Dimension Header */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <span>Dimensión {activeDimensionIndex + 1} de {DIMENSIONES_OFICIALES.length}</span>
                <span className="font-semibold text-teal-700">{currentDimension?.focusArea}</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                {currentDimension?.name}
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                {currentDimension?.description}
              </p>
            </div>

            {/* Dimension Items List */}
            <div className="space-y-4">
              {itemsInCurrentDimension.map((item, itemIdx) => {
                const currentAnswer = answers[item.id];
                const scaleLabels = item.scaleType === 'frecuencia'
                  ? ['Nunca (1)', 'Pocas veces (2)', 'Regularmente (3)', 'La mayoría de veces (4)', 'Siempre (5)']
                  : ['Muy en desacuerdo (1)', 'En desacuerdo (2)', 'Neutral (3)', 'De acuerdo (4)', 'Muy de acuerdo (5)'];

                return (
                  <div
                    key={item.id}
                    className={`p-5 rounded-xl border transition-all ${
                      currentAnswer
                        ? 'bg-white border-slate-200'
                        : 'bg-white border-blue-200/70 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start gap-3 mb-4">
                      <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {item.id}
                      </span>
                      <p className="text-sm text-slate-800 font-semibold leading-relaxed">
                        {item.item}
                      </p>
                    </div>

                    {/* Likert Scale Buttons (1 to 5) */}
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-2">
                      {[1, 2, 3, 4, 5].map((score) => {
                        const isSelected = currentAnswer === score;
                        return (
                          <button
                            key={score}
                            type="button"
                            onClick={() => handleAnswerChange(item.id, score)}
                            className={`p-2.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer text-center ${
                              isSelected
                                ? 'bg-gradient-to-r from-blue-600 to-teal-600 text-white border-transparent shadow-md'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <span className="block font-mono font-bold text-sm">{score}</span>
                            <span className="block text-[10px] mt-0.5 font-normal leading-tight">
                              {scaleLabels[score - 1].split('(')[0].trim()}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Submit Error alert */}
            {submitError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Dimension Step Navigation Buttons */}
            <div className="flex items-center justify-between pt-4">
              <button
                type="button"
                disabled={activeDimensionIndex === 0}
                onClick={() => setActiveDimensionIndex((prev) => Math.max(0, prev - 1))}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Dimensión Anterior</span>
              </button>

              {activeDimensionIndex < DIMENSIONES_OFICIALES.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveDimensionIndex((prev) => Math.min(DIMENSIONES_OFICIALES.length - 1, prev + 1))}
                  className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <span>Siguiente Dimensión</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSubmitSurvey}
                  className="px-6 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? 'Enviando...' : 'Finalizar y Enviar Encuesta'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto py-4 text-center text-xs text-slate-400">
        Workplace Climate Assessment by Optimun Talent · Confidencialidad y Rigor Psicométrico
      </footer>
    </div>
  );
};
