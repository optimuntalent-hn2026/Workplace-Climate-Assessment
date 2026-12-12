import React, { useState, useEffect } from 'react';
import { SurveyInvitation } from '../types/auth';
import { getStoredInvitations, createAndSendInvitations, resendReminder } from '../utils/surveyCampaignStore';
import { Mail, Send, CheckCircle2, Clock, Copy, Check, ExternalLink, Lock, ShieldCheck } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';

interface ClientSurveySenderProps {
  clientId: string;
  companyName: string;
  onOpenSurveyWithToken?: (token: string) => void;
}

export const ClientSurveySender: React.FC<ClientSurveySenderProps> = ({
  clientId,
  companyName,
}) => {
  const { authReady, firebaseUser, fetchInvitationsCloud, createInvitationsCloud, resendInvitationCloud } = useFirebase();
  const [invitations, setInvitations] = useState<SurveyInvitation[]>(() => getStoredInvitations(clientId));
  const [showSendModal, setShowSendModal] = useState<boolean>(false);
  const [emailsText, setEmailsText] = useState<string>('');
  const [subjectText, setSubjectText] = useState<string>(`Estudio de Clima Laboral 2026 - ${companyName}`);
  const [messageText, setMessageText] = useState<string>(
    `Estimado/a colaborador/a:\n\nTe invitamos a participar en el Estudio Oficial de Clima Laboral de ${companyName}, evaluado y certificado por Optimun Talent.\n\nTu participación es 100% anónima y confidencial. Cada enlace es personal e intransferible y puede responderse una sola vez.\n\nPor favor haz clic en tu enlace único para responder el cuestionario.`
  );
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [copiedGeneralLink, setCopiedGeneralLink] = useState<boolean>(false);
  const [sentSuccessNotice, setSentSuccessNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified || !clientId) {
      setInvitations(getStoredInvitations(clientId));
      return;
    }
    let cancelled = false;
    fetchInvitationsCloud(clientId)
      .then((cloudList) => {
        if (!cancelled) {
          setInvitations(cloudList);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, clientId, fetchInvitationsCloud]);

  const completedCount = invitations.filter((i) => i.status === 'completed').length;
  const pendingCount = invitations.filter((i) => i.status === 'pending').length;
  const participationRate = invitations.length > 0 ? Math.round((completedCount / invitations.length) * 100) : 0;

  const handleSendBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailsText.trim()) return;

    const rawLines = emailsText.split(/[\n,;]+/);
    const recipients: { email: string; name?: string; department?: string }[] = [];

    for (const line of rawLines) {
      const clean = line.trim();
      if (clean && clean.includes('@')) {
        const emailMatch = clean.match(/<([^>]+)>/);
        if (emailMatch) {
          recipients.push({ email: emailMatch[1].trim(), name: clean.split('<')[0].trim() });
        } else {
          recipients.push({ email: clean });
        }
      }
    }

    if (recipients.length === 0) return;

    let createdCount = 0;
    if (firebaseUser && firebaseUser.emailVerified) {
      const created = await createInvitationsCloud(clientId, companyName, recipients);
      createdCount = created.length;
      const refreshed = await fetchInvitationsCloud(clientId);
      setInvitations(refreshed);
    } else {
      const res = createAndSendInvitations(clientId, companyName, recipients);
      createdCount = res.createdCount;
      setInvitations(getStoredInvitations(clientId));
    }

    setShowSendModal(false);
    setEmailsText('');
    setSentSuccessNotice(`¡Se enviaron ${createdCount} invitaciones oficiales por correo exitosamente!`);
    setTimeout(() => setSentSuccessNotice(null), 4000);
  };

  const handleResend = async (id: string) => {
    if (firebaseUser && firebaseUser.emailVerified) {
      const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
      await resendInvitationCloud(clientId, id, `${now} (Recordatorio)`);
      const refreshed = await fetchInvitationsCloud(clientId);
      setInvitations(refreshed);
    } else {
      resendReminder(id);
      setInvitations(getStoredInvitations(clientId));
    }
  };

  const handleCopyLink = (token: string) => {
    const url = `${window.location.origin}/encuesta?c=${encodeURIComponent(clientId)}&token=${token}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const handleCopyPublicLink = () => {
    const url = `${window.location.origin}/encuesta?c=${encodeURIComponent(clientId)}`;
    navigator.clipboard.writeText(url);
    setCopiedGeneralLink(true);
    setTimeout(() => setCopiedGeneralLink(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-1">
              <span>CANAL DE APLICACIÓN</span>
              <span aria-hidden="true">·</span>
              <span>Envío por Correo Electrónico</span>
              <span aria-hidden="true">·</span>
              <span>Acceso de 1 Sola Vez por Persona</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Despliegue y Campaña de Encuesta a Colaboradores
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Envía invitaciones oficiales a los colaboradores de <strong>{companyName}</strong> con enlaces únicos e intransferibles. Cada encuesta cuenta con token de seguridad para completarse una sola vez por persona.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleCopyPublicLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              {copiedGeneralLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-600" />}
              <span>{copiedGeneralLink ? '¡Enlace Copiado!' : 'Copiar URL /encuesta'}</span>
            </button>
            <button
              onClick={() => setShowSendModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-500 hover:to-teal-500 rounded-lg shadow-sm transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Enviar por Correo</span>
            </button>
          </div>
        </div>

        {/* Campaign Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-xs text-slate-500 font-medium">Invitaciones Enviadas</span>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{invitations.length}</p>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-xs text-slate-500 font-medium">Encuestas Completadas</span>
            <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{completedCount}</p>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-xs text-slate-500 font-medium">Pendientes por Responder</span>
            <p className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">{pendingCount}</p>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-xs text-slate-500 font-medium">Tasa de Participación</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-blue-700 tabular-nums">{participationRate}%</span>
              <span className="text-xs text-slate-400">del objetivo</span>
            </div>
          </div>
        </div>
      </div>

      {sentSuccessNotice && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center gap-2 animate-in fade-in duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="font-semibold">{sentSuccessNotice}</span>
        </div>
      )}

      {/* Security Rule Card */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between text-xs text-slate-600">
        <div className="flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-teal-600" />
          <span>
            <strong>Control de Envío Único:</strong> Cada invitación genera un token personal. En cuanto el colaborador envía sus respuestas, el token queda bloqueado permanentemente.
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-400 text-[11px] shrink-0 ml-4">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Anonimato Certificado</span>
        </div>
      </div>

      {/* Invitations Tracking Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Registro de Invitaciones y Estado de Respuestas
          </h3>
          <span className="text-xs text-slate-500">
            Mostrando {invitations.length} colaboradores
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                <th className="py-3 px-4 w-60">Colaborador / Correo</th>
                <th className="py-3 px-4 w-44">Departamento</th>
                <th className="py-3 px-4 w-36">Token de Acceso</th>
                <th className="py-3 px-4 w-32 text-center">Estado</th>
                <th className="py-3 px-4 w-36">Fecha de Envío</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invitations.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-900 block">{inv.employeeName || 'Colaborador'}</span>
                    <span className="font-mono text-slate-500 text-[11px]">{inv.employeeEmail}</span>
                  </td>

                  <td className="py-3 px-4 text-slate-700">
                    {inv.department || 'General'}
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-700 bg-slate-100 px-2 py-0.5 rounded w-fit">
                      <span>{inv.token}</span>
                      <button
                        onClick={() => handleCopyLink(inv.token)}
                        className="text-slate-400 hover:text-blue-600"
                        title="Copiar enlace directo con este token"
                      >
                        {copiedToken === inv.token ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </td>

                  <td className="py-3 px-4 text-center">
                    {inv.status === 'completed' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Completada
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                        <Clock className="w-3.5 h-3.5 text-amber-600" /> Pendiente
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">
                    {inv.completedAt ? (
                      <div>
                        <span>Respondida: {inv.completedAt}</span>
                      </div>
                    ) : (
                      <span>Enviado: {inv.sentAt}</span>
                    )}
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {inv.status === 'pending' ? (
                        <>
                          <button
                            onClick={() => handleResend(inv.id)}
                            className="px-2 py-1 text-[10px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded transition-colors"
                            title="Reenviar correo de recordatorio"
                          >
                            Reenviar
                          </button>
                          <a
                            href={`/encuesta?token=${inv.token}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 text-slate-400 hover:text-teal-600 transition-colors"
                            title="Abrir encuesta con este token para probar"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-mono">Bloqueado (1 uso)</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: ENVIAR INVITACIONES VIA CORREO */}
      {showSendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Enviar Estudio de Clima por Correo Electrónico
                </h3>
                <span className="text-xs text-teal-600 font-medium">{companyName}</span>
              </div>
            </div>

            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              Ingresa la lista de correos electrónicos de tus colaboradores. El sistema generará automáticamente un enlace seguro con token de un solo uso para cada persona.
            </p>

            <form onSubmit={handleSendBatch} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Correos de Colaboradores (separados por coma o salto de línea)
                </label>
                <textarea
                  required
                  rows={4}
                  value={emailsText}
                  onChange={(e) => setEmailsText(e.target.value)}
                  placeholder="ejemplo1@empresa.com, ejemplo2@empresa.com&#10;o formato: Carlos Gómez <carlos@empresa.com>"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Asunto del Correo
                </label>
                <input
                  type="text"
                  required
                  value={subjectText}
                  onChange={(e) => setSubjectText(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mensaje Institucional
                </label>
                <textarea
                  rows={4}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none leading-relaxed text-slate-700"
                />
              </div>

              <div className="p-3 bg-teal-50/70 border border-teal-200 rounded-xl text-xs text-teal-800 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span>Cada colaborador recibirá un enlace intransferible que se bloquea tras ser completado una sola vez.</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSendModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-500 hover:to-teal-500 rounded-xl shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Despachar Correos Ahora</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
