import React, { useState, useRef } from 'react';
import { ClientAccount } from '../types/auth';
import { updateClientProfile } from '../utils/authStore';
import { useFirebase } from '../contexts/FirebaseContext';
import { BLUEPRINT_LIMITS } from '../firebase';
import {
  X,
  User,
  Camera,
  Lock,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  Building,
  Mail,
  ShieldCheck,
  Upload,
  Trash2,
  Sparkles,
} from 'lucide-react';

interface ClientProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: ClientAccount;
  onProfileUpdated: (updatedClient: ClientAccount) => void;
}

// Preset corporate avatars for quick 1-click selection
const AVATAR_PRESETS = [
  {
    id: 'preset-1',
    name: 'Líder de DO',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="%230d9488"/><stop offset="100%" stop-color="%231e3a8a"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(%23g1)"/><circle cx="50" cy="40" r="18" fill="%23ffffff" opacity="0.95"/><path d="M22 84 C22 66, 34 62, 50 62 C66 62, 78 66, 78 84 Z" fill="%23ffffff" opacity="0.95"/></svg>',
  },
  {
    id: 'preset-2',
    name: 'Directivo / CEO',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="%231e3a8a"/><stop offset="100%" stop-color="%232563eb"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(%23g2)"/><circle cx="50" cy="38" r="17" fill="%23ffffff"/><path d="M24 82 C24 65, 36 60, 50 60 C64 60, 76 65, 76 82 Z" fill="%23ffffff"/><polygon points="45,62 50,70 55,62 50,56" fill="%23f59e0b"/></svg>',
  },
  {
    id: 'preset-3',
    name: 'Especialista Talento',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="%23059669"/><stop offset="100%" stop-color="%230d9488"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(%23g3)"/><circle cx="50" cy="38" r="17" fill="%23ffffff"/><path d="M24 82 C24 66, 35 61, 50 61 C65 61, 76 66, 76 82 Z" fill="%23ffffff"/><circle cx="50" cy="48" r="4" fill="%23fbbf24"/></svg>',
  },
  {
    id: 'preset-4',
    name: 'Analista de Clima',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g4" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="%23d97706"/><stop offset="100%" stop-color="%23b45309"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(%23g4)"/><circle cx="50" cy="38" r="17" fill="%23ffffff"/><path d="M24 82 C24 66, 35 61, 50 61 C65 61, 76 66, 76 82 Z" fill="%23ffffff"/><rect x="42" y="65" width="16" height="10" rx="2" fill="%231e3a8a"/></svg>',
  },
  {
    id: 'preset-5',
    name: 'Corporativo 360',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g5" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="%234f46e5"/><stop offset="100%" stop-color="%2306b6d4"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(%23g5)"/><rect x="30" y="32" width="40" height="46" rx="4" fill="%23ffffff" opacity="0.95"/><rect x="37" y="40" width="8" height="8" rx="1.5" fill="%234f46e5"/><rect x="55" y="40" width="8" height="8" rx="1.5" fill="%234f46e5"/><rect x="37" y="52" width="8" height="8" rx="1.5" fill="%234f46e5"/><rect x="55" y="52" width="8" height="8" rx="1.5" fill="%234f46e5"/><rect x="46" y="66" width="8" height="12" fill="%231e3a8a"/></svg>',
  },
  {
    id: 'preset-6',
    name: 'Optimun Badge',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g6" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="%230f766e"/><stop offset="100%" stop-color="%231d4ed8"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(%23g6)"/><path d="M50 20 L76 34 L76 66 L50 80 L24 66 L24 34 Z" fill="%23ffffff" opacity="0.25"/><circle cx="50" cy="50" r="16" fill="%23ffffff"/><polygon points="50,38 54,46 62,47 56,53 58,61 50,57 42,61 44,53 38,47 46,46" fill="%23f59e0b"/></svg>',
  },
];

export const ClientProfileModal: React.FC<ClientProfileModalProps> = ({
  isOpen,
  onClose,
  client,
  onProfileUpdated,
}) => {
  const { firebaseUser, updateClientProfileCloud } = useFirebase();
  const [activeTab, setActiveTab] = useState<'profile' | 'password'>('profile');

  // Contact info
  const [contactName, setContactName] = useState<string>(client.contactName);
  const [email, setEmail] = useState<string>(client.email);

  // Avatar state
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(client.avatarUrl);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password state
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showCurrentPassword, setShowCurrentPassword] = useState<boolean>(false);
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  // Status feedback
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  if (!isOpen) return null;

  // Handle image upload from computer (compressed to keep Firestore docs compact)
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      setErrorMessage('La imagen no debe superar los 3 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const dataUrl = uploadEvent.target?.result as string;
      if (!dataUrl) return;

      if (file.type === 'image/svg+xml') {
        if (dataUrl.length > BLUEPRINT_LIMITS.avatarUrlMaxLength) {
          setErrorMessage('El SVG supera el tamaño permitido para el perfil.');
          return;
        }
        setAvatarUrl(dataUrl);
        setErrorMessage(null);
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setAvatarUrl(dataUrl.slice(0, BLUEPRINT_LIMITS.avatarUrlMaxLength));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        if (compressed.length > BLUEPRINT_LIMITS.avatarUrlMaxLength) {
          setErrorMessage('La imagen procesada supera el límite permitido.');
          return;
        }
        setAvatarUrl(compressed);
        setErrorMessage(null);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPreset = (url: string) => {
    setAvatarUrl(url);
    setErrorMessage(null);
  };

  const handleRemoveAvatar = () => {
    setAvatarUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Save General Profile info (Avatar + Name + Email)
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!contactName.trim()) {
      setErrorMessage('El nombre del responsable no puede estar vacío.');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Ingresa un correo electrónico corporativo válido.');
      return;
    }

    setIsSaving(true);
    const nextAvatar = avatarUrl !== undefined ? avatarUrl : client.avatarUrl;

    try {
      if (firebaseUser) {
        await updateClientProfileCloud(client.id, {
          contactName: contactName.trim(),
          email: email.trim().toLowerCase(),
          avatarUrl: nextAvatar,
        });
      }

      const res = updateClientProfile(client.id, {
        contactName: contactName.trim(),
        email: email.trim().toLowerCase(),
        avatarUrl: nextAvatar,
      });

      const updatedClientObj: ClientAccount = res.client || {
        ...client,
        contactName: contactName.trim(),
        email: email.trim().toLowerCase(),
        avatarUrl: nextAvatar,
      };

      onProfileUpdated(updatedClientObj);
      setSuccessMessage('¡Perfil corporativo e imagen actualizados exitosamente!');
      setTimeout(() => {
        setSuccessMessage(null);
      }, 3000);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error al actualizar el perfil en la nube.');
    } finally {
      setIsSaving(false);
    }
  };

  // Change Password
  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    // Verify current password
    if (currentPassword !== client.password) {
      setErrorMessage('La contraseña actual ingresada es incorrecta.');
      return;
    }

    // Verify new password
    if (newPassword.length < 6) {
      setErrorMessage('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('La nueva contraseña y su confirmación no coinciden.');
      return;
    }

    if (newPassword === currentPassword) {
      setErrorMessage('La nueva contraseña debe ser diferente a la contraseña actual.');
      return;
    }

    setIsSaving(true);

    const res = updateClientProfile(client.id, {
      password: newPassword.trim(),
    });

    setIsSaving(false);

    if (res.success && res.client) {
      onProfileUpdated(res.client);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMessage('¡Contraseña actualizada con éxito! Utiliza tu nueva clave en tu próximo inicio de sesión.');
      setTimeout(() => {
        setSuccessMessage(null);
      }, 3500);
    } else {
      setErrorMessage(res.error || 'Error al actualizar la contraseña.');
    }
  };

  // Initials for avatar fallback
  const initials = contactName
    ? contactName
        .split(' ')
        .filter((w) => w.length > 0)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('')
    : 'CL';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-teal-400">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Editar Perfil del Cliente
              </h3>
              <p className="text-[11px] text-teal-400">
                {client.companyName} · {client.plan}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-3 text-xs font-semibold gap-6">
          <button
            type="button"
            onClick={() => {
              setActiveTab('profile');
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
            className={`pb-3 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'profile'
                ? 'border-blue-600 text-blue-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Foto de Perfil & Datos</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('password');
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
            className={`pb-3 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'password'
                ? 'border-blue-600 text-blue-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>Cambiar Contraseña</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Feedback alerts */}
          {errorMessage && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2.5 animate-in fade-in duration-200">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2.5 animate-in fade-in duration-200">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed font-semibold">{successMessage}</div>
            </div>
          )}

          {/* TAB 1: PROFILE & AVATAR */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              {/* Avatar Selector Section */}
              <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-4">
                <label className="block text-xs font-bold text-slate-800 mb-3">
                  Imagen de Perfil Corporativo
                </label>

                <div className="flex flex-col sm:flex-row items-center gap-5">
                  {/* Current Avatar Preview */}
                  <div className="relative group shrink-0">
                    <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-teal-500 shadow-md bg-white flex items-center justify-center">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={contactName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-blue-600 to-teal-600 text-white flex items-center justify-center text-xl font-bold tracking-wider">
                          {initials}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute bottom-0 right-0 p-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg border-2 border-white transition-all cursor-pointer"
                      title="Subir foto desde tu dispositivo"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex-1 text-center sm:text-left space-y-2">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Subir desde mi equipo</span>
                      </button>

                      {avatarUrl && (
                        <button
                          type="button"
                          onClick={handleRemoveAvatar}
                          className="px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Quitar foto</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Formatos compatibles: JPG, PNG, WebP o SVG (máximo 3 MB).
                    </p>
                  </div>
                </div>

                {/* Preset Avatars Grid */}
                <div className="mt-4 pt-3 border-t border-slate-200/80">
                  <span className="block text-[11px] font-semibold text-slate-600 mb-2 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-teal-600" />
                    <span>O selecciona un avatar corporativo prediseñado:</span>
                  </span>

                  <div className="grid grid-cols-6 gap-2">
                    {AVATAR_PRESETS.map((preset) => {
                      const isSelected = avatarUrl === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset.url)}
                          className={`group relative rounded-full p-0.5 border-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-teal-500 ring-2 ring-teal-500/30 scale-105'
                              : 'border-transparent hover:border-slate-300'
                          }`}
                          title={preset.name}
                        >
                          <img
                            src={preset.url}
                            alt={preset.name}
                            className="w-10 h-10 rounded-full object-cover shadow-xs"
                          />
                          {isSelected && (
                            <span className="absolute -top-1 -right-1 w-4 h-4 bg-teal-600 text-white rounded-full flex items-center justify-center text-[9px] shadow-sm">
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Contact Information Fields */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nombre del Responsable / Contacto
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Lic. Mariana Fernández"
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Correo Electrónico Corporativo (Usuario de Acceso)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rh@innovatech.com"
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Empresa / Razón Social (Asignada por Administrador Maestro)
                  </label>
                  <div className="relative">
                    <Building className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      disabled
                      value={client.companyName}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 bg-slate-100 text-slate-500 rounded-lg cursor-not-allowed font-medium"
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Para modificar la razón social corporativa, contacte al Administrador Maestro DO.
                  </span>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-500 hover:to-teal-500 rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Guardando...' : 'Guardar Cambios de Perfil'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: CHANGE PASSWORD */}
          {activeTab === 'password' && (
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  Por seguridad, ingresa tu contraseña actual para confirmar tu identidad antes de establecer la nueva clave.
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contraseña Actual
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Tu contraseña actual"
                    className="w-full pl-9 pr-10 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nueva Contraseña Segura
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full pl-9 pr-10 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Password strength indicator */}
                {newPassword && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          newPassword.length < 6
                            ? 'w-1/4 bg-rose-500'
                            : newPassword.length < 10
                            ? 'w-2/3 bg-amber-500'
                            : 'w-full bg-emerald-500'
                        }`}
                      />
                    </div>
                    <span className="text-[10px] text-slate-500 font-medium">
                      {newPassword.length < 6
                        ? 'Débil'
                        : newPassword.length < 10
                        ? 'Media'
                        : 'Fuerte'}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirmar Nueva Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repite la nueva contraseña"
                    className="w-full pl-9 pr-10 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Guardando...' : 'Actualizar Contraseña'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
