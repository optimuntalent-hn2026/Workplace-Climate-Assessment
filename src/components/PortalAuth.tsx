import React, { useState } from 'react';
import { ShieldCheck, Lock, Mail, Eye, EyeOff, ArrowRight, Building, KeyRound, AlertCircle, RotateCcw, X, Check, Send, Loader2 } from 'lucide-react';
import { authenticateUser, MASTER_ADMIN_CREDENTIALS, getStoredClients, requestPasswordReset, resetPasswordWithCode, PasswordResetTicket } from '../utils/authStore';
import { AuthSession } from '../types/auth';
import { OptimumTalentLogo } from './OptimumTalentLogo';
import { useFirebase } from '../contexts/FirebaseContext';
import { MASTER_ADMIN_EMAIL } from '../firebase';

interface PortalAuthProps {
  portal: 'admin' | 'client';
  onLoginSuccess: (session: AuthSession) => void;
  onSwitchPortal: (newPortal: 'admin' | 'client') => void;
}

export const PortalAuth: React.FC<PortalAuthProps> = ({
  portal,
  onLoginSuccess,
  onSwitchPortal,
}) => {
  const { signInWithGoogle, refreshClientsFromCloud, isGoogleSigningIn, signOutFirebase } = useFirebase();

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Password Recovery state
  const [showForgotModal, setShowForgotModal] = useState<boolean>(false);
  const [forgotEmail, setForgotEmail] = useState<string>('');
  const [recoveryStep, setRecoveryStep] = useState<'request' | 'verify'>('request');
  const [activeTicket, setActiveTicket] = useState<PasswordResetTicket | null>(null);
  const [verificationCode, setVerificationCode] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [recoverySuccess, setRecoverySuccess] = useState<string | null>(null);

  const isAdmin = portal === 'admin';
  const clients = getStoredClients();
  const activeDemoClient = clients.find((c) => c.status === 'active') || clients[0];

  const handleGoogleLogin = async () => {
    setError(null);
    const user = await signInWithGoogle();
    if (!user || !user.email) {
      setError('No se pudo completar la autenticación con Google.');
      return;
    }

    const userEmail = user.email.toLowerCase();

    if (isAdmin) {
      if (userEmail !== MASTER_ADMIN_EMAIL.toLowerCase()) {
        await signOutFirebase();
        setError(`Acceso restringido: El portal /admin es exclusivo para el Administrador Maestro (${MASTER_ADMIN_EMAIL}). Tu cuenta (${user.email}) no tiene privilegios maestros.`);
        return;
      }

      onLoginSuccess({
        user: {
          id: user.uid,
          name: user.displayName || MASTER_ADMIN_CREDENTIALS.name,
          email: user.email,
          role: 'master_admin',
          avatarUrl: user.photoURL || undefined,
        },
        token: `firebase-admin-${user.uid}`,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      return;
    }

    // Client portal Google login
    const cloudClients = await refreshClientsFromCloud();
    const matched =
      cloudClients.find((c) => c.email.toLowerCase() === userEmail || c.ownerUid === user.uid) ||
      (userEmail === MASTER_ADMIN_EMAIL.toLowerCase() ? cloudClients[0] : undefined);

    if (!matched) {
      setError(`Tu cuenta Google (${user.email}) no tiene una licencia corporativa activa registrada en Firestore. Solicita el alta al Administrador Maestro (${MASTER_ADMIN_EMAIL}).`);
      return;
    }

    if (matched.status === 'suspended') {
      setError(`Acceso restringido: La cuenta de ${matched.companyName} fue dada de baja. Motivo: ${matched.deactivationReason || 'Consulte al Administrador Maestro.'}`);
      return;
    }

    onLoginSuccess({
      user: {
        id: user.uid,
        name: matched.contactName || user.displayName || user.email,
        email: matched.email,
        role: 'client',
        companyName: matched.companyName,
        clientId: matched.id,
        avatarUrl: matched.avatarUrl || user.photoURL || undefined,
      },
      token: `firebase-client-${user.uid}`,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    setTimeout(() => {
      const res = authenticateUser(email, password, portal);
      setIsLoading(false);

      if (res.success && res.session) {
        onLoginSuccess(res.session);
      } else {
        setError(res.error || 'Error al iniciar sesión.');
      }
    }, 250);
  };

  const handleFillDemoAdmin = () => {
    setEmail(MASTER_ADMIN_CREDENTIALS.email);
    setPassword(MASTER_ADMIN_CREDENTIALS.password);
    setError(null);
  };

  const handleFillDemoClient = () => {
    if (activeDemoClient) {
      setEmail(activeDemoClient.email);
      setPassword(activeDemoClient.password);
      setError(null);
    }
  };

  const handleOpenForgot = () => {
    setForgotEmail(email || (isAdmin ? MASTER_ADMIN_CREDENTIALS.email : activeDemoClient?.email || ''));
    setRecoveryStep('request');
    setActiveTicket(null);
    setVerificationCode('');
    setNewPassword('');
    setRecoveryError(null);
    setRecoverySuccess(null);
    setShowForgotModal(true);
  };

  const handleRequestReset = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);
    const res = requestPasswordReset(forgotEmail);
    if (res.success && res.ticket) {
      setActiveTicket(res.ticket);
      setVerificationCode(res.ticket.code); // Autofill code for immediate convenience
      setRecoveryStep('verify');
    } else {
      setRecoveryError(res.error || 'Error al procesar la solicitud.');
    }
  };

  const handleApplyNewPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);
    if (!newPassword.trim() || newPassword.trim().length < 6) {
      setRecoveryError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    const res = resetPasswordWithCode(forgotEmail, verificationCode, newPassword);
    if (res.success) {
      setRecoverySuccess('¡Contraseña restablecida exitosamente! Ya puedes iniciar sesión con tu nueva clave.');
      setPassword(newPassword.trim());
      setEmail(forgotEmail);
      setTimeout(() => {
        setShowForgotModal(false);
      }, 2000);
    } else {
      setRecoveryError(res.error || 'Código incorrecto.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background Corporate Gradients (Royal Blue, Deep Teal, Amber) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/3 -translate-x-1/2 w-[650px] h-[350px] bg-blue-600/15 blur-[120px] rounded-full" />
        <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[300px] bg-teal-500/10 blur-[120px] rounded-full" />
        <div className="absolute top-10 right-10 w-[200px] h-[200px] bg-amber-500/10 blur-[100px] rounded-full" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="flex justify-center mb-3">
            <OptimumTalentLogo size="lg" variant="dark" />
          </div>

          <div className="mt-2 text-xs font-semibold text-teal-400 tracking-wider uppercase">
            Workplace Climate Assessment
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight mt-1">
            {isAdmin ? 'Portal del Administrador Maestro' : 'Portal de Clientes Corporativos'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {isAdmin
              ? 'Control central de clientes, vigencias de 6 meses o 1 año y altas/bajas.'
              : 'Acceso a diagnósticos psicométricos, reportes y planes de mejora.'}
          </p>

          {/* Independent URL indicator */}
          <div className="mt-2 text-[11px] font-mono text-slate-400">
            URL Independiente: <span className="text-teal-300 bg-slate-800 px-2 py-0.5 rounded font-bold">{isAdmin ? '/admin' : '/cliente'}</span>
          </div>
        </div>

        {/* Card */}
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-md">
          {error && (
            <div className="mb-5 p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start gap-3 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed">{error}</div>
            </div>
          )}

          {/* Primary Google Sign-In (Firebase Auth) */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isGoogleSigningIn}
            className="w-full py-2.5 px-4 bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60 mb-4"
          >
            {isGoogleSigningIn ? (
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
            )}
            <span>
              {isGoogleSigningIn
                ? 'Conectando con Google...'
                : isAdmin
                ? 'Acceder con Google (Firebase Auth)'
                : 'Continuar con Google (Firebase Auth)'}
            </span>
          </button>

          <div className="relative flex py-2 items-center mb-4">
            <div className="flex-grow border-t border-slate-700" />
            <span className="shrink mx-3 text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
              o acceso por credencial corporativa
            </span>
            <div className="flex-grow border-t border-slate-700" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Correo Electrónico Asignado
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isAdmin ? 'optimuntalent@gmail.com' : 'rh@empresa.com'}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-900/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Contraseña Segura
                </label>
                <button
                  type="button"
                  onClick={handleOpenForgot}
                  className="text-[11px] text-teal-400 hover:text-teal-300 transition-colors font-medium cursor-pointer"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-900/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-2.5 px-4 bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{isLoading ? 'Verificando...' : 'Iniciar Sesión'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick-fill Demo Account Button */}
          <div className="mt-6 pt-5 border-t border-slate-700/60">
            <span className="block text-[11px] text-slate-400 mb-2 font-medium text-center">
              Acceso rápido con credenciales de prueba:
            </span>
            {isAdmin ? (
              <button
                type="button"
                onClick={handleFillDemoAdmin}
                className="w-full py-2 px-3 bg-slate-700/60 hover:bg-slate-700 border border-slate-600/80 rounded-xl text-xs text-slate-200 flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  <span className="font-mono text-[11px] text-teal-300">{MASTER_ADMIN_CREDENTIALS.email}</span>
                </div>
                <span className="text-[10px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded font-medium">Autocompletar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFillDemoClient}
                className="w-full py-2 px-3 bg-slate-700/60 hover:bg-slate-700 border border-slate-600/80 rounded-xl text-xs text-slate-200 flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 truncate">
                  <Building className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  <span className="font-mono text-[11px] truncate text-slate-200">{activeDemoClient?.email || 'rh@innovatech.com'}</span>
                </div>
                <span className="text-[10px] bg-teal-500/20 text-teal-300 px-1.5 py-0.5 rounded font-medium shrink-0 ml-2">Autocompletar</span>
              </button>
            )}
          </div>

          {/* Switch Portal Link */}
          <div className="mt-5 text-center">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => onSwitchPortal('client')}
                className="text-xs text-slate-400 hover:text-teal-400 transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                ¿Eres cliente de una empresa? Acceder por <strong className="text-white underline">/cliente</strong>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSwitchPortal('admin')}
                className="text-xs text-slate-400 hover:text-teal-400 transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                ¿Eres Administrador Maestro? Acceder por <strong className="text-white underline">/admin</strong>
              </button>
            )}
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-6 text-center text-[11px] text-slate-500 flex items-center justify-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Workplace Climate Assessment by Optimun Talent · Seguridad de grado corporativo</span>
        </div>
      </div>

      {/* MODAL: RECUPERAR CONTRASEÑA */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl max-w-md w-full p-6 text-white relative">
            <button
              onClick={() => setShowForgotModal(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Recuperar Contraseña</h3>
                <span className="text-[11px] text-teal-400 font-medium">Workplace Climate Assessment by Optimun Talent</span>
              </div>
            </div>

            {recoveryError && (
              <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{recoveryError}</span>
              </div>
            )}

            {recoverySuccess && (
              <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{recoverySuccess}</span>
              </div>
            )}

            {recoveryStep === 'request' ? (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Ingresa la dirección de correo asignada a tu perfil (Administrador Maestro o Cliente). Enviaremos un código seguro de restablecimiento a tu bandeja.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Correo Registrado
                  </label>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="optimuntalent@gmail.com o correo corporativo"
                    className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Enviar Correo</span>
                  </button>
                </div>
              </form>
            ) : (
              /* Verification Step with Code & New Password */
              <form onSubmit={handleApplyNewPassword} className="space-y-4">
                {/* Simulated Email Notification Preview */}
                <div className="p-3 bg-slate-900/80 border border-teal-500/30 rounded-xl text-xs space-y-1">
                  <div className="flex items-center justify-between text-teal-400 font-semibold text-[11px]">
                    <span>✓ Correo enviado a {forgotEmail}</span>
                    <span className="bg-teal-500/20 px-1.5 py-0.2 rounded font-mono">Bandeja de Entrada</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Hola <strong className="text-white">{activeTicket?.userName || 'Usuario'}</strong>, tu código de restablecimiento oficial es:
                  </p>
                  <div className="text-center py-1">
                    <span className="text-xl font-bold font-mono tracking-widest text-amber-400 bg-slate-950 px-3 py-1 rounded-lg border border-slate-700">
                      {activeTicket?.code}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Código de 6 Dígitos
                  </label>
                  <input
                    type="text"
                    required
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    placeholder="123456"
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white text-center font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Nueva Contraseña Segura
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Nueva clave (mínimo 6 caracteres)"
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRecoveryStep('request')}
                    className="px-3 py-2 text-xs font-medium text-slate-400 hover:text-white"
                  >
                    Volver a enviar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Guardar Nueva Contraseña
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
