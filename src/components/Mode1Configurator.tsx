import React, { useState, useEffect } from 'react';
import { ITEMS_OFICIALES, DIMENSIONES_OFICIALES } from '../data/instrumentoOficial';
import { SurveyItem } from '../types/climate';
import { exportItemsToCSV } from '../utils/climateAnalytics';
import { getStoredClients, updateClientInstrument, resetClientInstrumentToDefault } from '../utils/authStore';
import { Search, Download, FileSpreadsheet, PlusCircle, CheckCircle2, AlertTriangle, Layers, Lock, RotateCcw, Building2 } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';

interface Mode1ConfiguratorProps {
  isMasterAdmin?: boolean;
  initialClientId?: string;
}

export const Mode1Configurator: React.FC<Mode1ConfiguratorProps> = ({
  isMasterAdmin = false,
  initialClientId,
}) => {
  const { isMasterAdmin: firebaseIsAdmin, cloudClients, cloudLoaded, updateClientInstrumentCloud } = useFirebase();
  const localClients = getStoredClients();
  const clients = cloudLoaded && cloudClients.length > 0 ? cloudClients : localClients;
  const [selectedClientId, setSelectedClientId] = useState<string>(initialClientId || (clients[0]?.id || ''));
  const [selectedDimension, setSelectedDimension] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (initialClientId) {
      setSelectedClientId(initialClientId);
    } else if (!selectedClientId && clients[0]?.id) {
      setSelectedClientId(clients[0].id);
    }
  }, [initialClientId, clients, selectedClientId]);

  // New item modal state (Master Admin only)
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newItemDimension, setNewItemDimension] = useState<string>(DIMENSIONES_OFICIALES[0].name);
  const [newItemText, setNewItemText] = useState<string>('');
  const [newItemScale, setNewItemScale] = useState<'frecuencia' | 'acuerdo'>('acuerdo');
  const [newItemInverted, setNewItemInverted] = useState<boolean>(false);

  // Current client being viewed/configured
  const currentClient = clients.find((c) => c.id === selectedClientId) || clients[0];
  const disabledItemIds = currentClient?.disabledItemIds || [];
  const clientCustomItems = currentClient?.customItems || [];

  // Effective items for this client
  const allMasterItems = [...ITEMS_OFICIALES, ...clientCustomItems];

  const filteredItems = allMasterItems.filter((item) => {
    const matchesDim = selectedDimension === 'all' || item.dimension === selectedDimension;
    const matchesSearch =
      item.item.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.dimension.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.id.toString() === searchQuery.trim();
    return matchesDim && matchesSearch;
  });

  const handleToggleItemForClient = async (itemId: number) => {
    if (!isMasterAdmin || !currentClient) return;

    let updatedDisabled = [...disabledItemIds];
    if (updatedDisabled.includes(itemId)) {
      updatedDisabled = updatedDisabled.filter((id) => id !== itemId);
    } else {
      updatedDisabled.push(itemId);
    }

    if (firebaseIsAdmin) {
      await updateClientInstrumentCloud(currentClient.id, updatedDisabled, clientCustomItems);
    } else {
      updateClientInstrument(currentClient.id, updatedDisabled, clientCustomItems);
    }
    setSaveFeedback('Configuración del cliente actualizada.');
    setTimeout(() => setSaveFeedback(null), 2000);
  };

  const handleResetToStandard = async () => {
    if (!isMasterAdmin || !currentClient) return;
    if (window.confirm(`¿Restablecer el cuestionario de ${currentClient.companyName} al Instrumento Estándar Original de 49 reactivos?`)) {
      if (firebaseIsAdmin) {
        await updateClientInstrumentCloud(currentClient.id, [], []);
      } else {
        resetClientInstrumentToDefault(currentClient.id);
      }
      setSaveFeedback('Se restableció el instrumento estándar original de 49 reactivos.');
      setTimeout(() => setSaveFeedback(null), 2500);
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMasterAdmin || !newItemText.trim() || !currentClient) return;

    const nextId = 50 + clientCustomItems.length;
    const itemToAdd: SurveyItem = {
      id: nextId,
      dimension: newItemDimension,
      item: newItemText.trim(),
      scaleType: newItemScale,
      isInverted: newItemInverted,
      notes: `Ítem personalizado creado para ${currentClient.companyName}`,
    };

    const updatedCustom = [...clientCustomItems, itemToAdd];
    if (firebaseIsAdmin) {
      await updateClientInstrumentCloud(currentClient.id, disabledItemIds, updatedCustom);
    } else {
      updateClientInstrument(currentClient.id, disabledItemIds, updatedCustom);
    }

    setNewItemText('');
    setShowAddModal(false);
    setSaveFeedback(`Se añadió el reactivo personalizado #${nextId} a ${currentClient.companyName}.`);
    setTimeout(() => setSaveFeedback(null), 3000);
  };

  const handleDownloadCSV = () => {
    const csvContent = exportItemsToCSV(allMasterItems);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Instrumento_Clima_${currentClient ? currentClient.companyName.replace(/\s+/g, '_') : 'Oficial'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyJSON = () => {
    const jsonStr = JSON.stringify(allMasterItems, null, 2);
    navigator.clipboard.writeText(jsonStr);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2500);
  };

  const activeItemsCount = allMasterItems.length - disabledItemIds.length;

  return (
    <div className="space-y-6">
      {/* Title & Metadata Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-1">
              <span>MODO 1</span>
              <span aria-hidden="true">·</span>
              <span>{isMasterAdmin ? 'Gestor de Batería de Ítems (Master Admin)' : 'Instrumento Certificado'}</span>
              <span aria-hidden="true">·</span>
              <span>Workplace Climate Assessment by Optimun Talent</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Taxonomía del Instrumento de Clima Laboral
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              {isMasterAdmin
                ? 'Como Administrador Maestro, puedes personalizar el cuestionario para cada cliente añadiendo o quitando reactivos, manteniendo siempre preservado el instrumento original de 49 ítems.'
                : 'Cuestionario oficial certificado por Optimun Talent. La adición o exclusión de reactivos psicométricos es gestionada exclusivamente por el Administrador Maestro.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleDownloadCSV}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>CSV Excel</span>
            </button>
            <button
              onClick={handleCopyJSON}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-blue-600" />
              <span>{copiedNotice ? '¡Copiado!' : 'JSON'}</span>
            </button>

            {/* Add Item ONLY visible and accessible to Master Admin */}
            {isMasterAdmin ? (
              <button
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-500 hover:to-teal-500 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Añadir Ítem Personalizado</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg text-xs font-medium">
                <Lock className="w-3.5 h-3.5 text-teal-600" />
                <span>Edición Exclusiva Master Admin</span>
              </div>
            )}
          </div>
        </div>

        {/* Master Admin Client Selection Selector */}
        {isMasterAdmin && (
          <div className="mt-5 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3">
              <Building2 className="w-5 h-5 text-blue-600 shrink-0" />
              <div>
                <span className="text-xs font-bold text-slate-900 block">Personalizando Cuestionario Para:</span>
                <span className="text-[11px] text-slate-500">Selecciona el cliente a configurar</span>
              </div>
              <select
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="text-xs font-bold border border-slate-300 rounded-lg px-3 py-1.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName} ({c.plan})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleResetToStandard}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="Restablece la batería original de 49 reactivos descartando exclusiones"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                <span>Restablecer a Original (49 Ítems)</span>
              </button>
            </div>
          </div>
        )}

        {saveFeedback && (
          <div className="mt-3 p-2.5 bg-teal-50 border border-teal-200 text-teal-800 rounded-lg text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
            <span>{saveFeedback}</span>
          </div>
        )}

        {/* Quick Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div>
            <span className="text-xs text-slate-500 font-medium">Ítems Base Originales</span>
            <p className="text-xl font-bold text-slate-900 tabular-nums">49 <span className="text-xs font-normal text-emerald-600">(Preservados)</span></p>
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">Ítems Activos para Empresa</span>
            <p className="text-xl font-bold text-blue-700 tabular-nums">
              {activeItemsCount}
              {disabledItemIds.length > 0 && <span className="text-xs text-rose-600 font-normal ml-1">(-{disabledItemIds.length} quitados)</span>}
              {clientCustomItems.length > 0 && <span className="text-xs text-teal-600 font-normal ml-1">(+{clientCustomItems.length} añadidos)</span>}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">Dimensiones Analizadas</span>
            <p className="text-xl font-bold text-slate-900 tabular-nums">12</p>
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">Escalas de Valoración</span>
            <p className="text-xl font-bold text-slate-900">Likert 1-5 (2 escalas)</p>
          </div>
        </div>
      </div>

      {/* Dimension Overview Chips & Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por reactivo, dimensión o #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50"
            />
          </div>

          <div className="text-xs text-slate-500 self-end sm:self-center">
            Mostrando <span className="font-semibold text-slate-900">{filteredItems.length}</span> ítems
          </div>
        </div>

        {/* Dimension Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <button
            onClick={() => setSelectedDimension('all')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedDimension === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Todas (12)
          </button>
          {DIMENSIONES_OFICIALES.map((dim) => {
            const count = allMasterItems.filter((it) => it.dimension === dim.name).length;
            const isSelected = selectedDimension === dim.name;
            return (
              <button
                key={dim.id}
                onClick={() => setSelectedDimension(dim.name)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-r from-blue-600 to-teal-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {dim.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Table of Items */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-3 px-4 w-12 text-center">No.</th>
                <th className="py-3 px-4 w-52">Dimensión</th>
                <th className="py-3 px-4">Ítem / Reactivo</th>
                <th className="py-3 px-4 w-40">Escala</th>
                <th className="py-3 px-4 w-28 text-center">Polaridad</th>
                {isMasterAdmin && (
                  <th className="py-3 px-4 w-32 text-center">Acción (Admin)</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const isDisabledForClient = disabledItemIds.includes(item.id);
                const isCustom = item.id > 49;

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      isDisabledForClient ? 'bg-slate-50/50 opacity-60' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-3 px-4 text-center font-mono font-medium text-slate-500 tabular-nums">
                      {item.id}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      <div className="flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{item.dimension}</span>
                      </div>
                      {isCustom && (
                        <span className="inline-block text-[10px] text-teal-700 font-medium bg-teal-50 border border-teal-200 px-1.5 py-0.2 rounded mt-0.5">
                          Personalizado
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700 leading-relaxed font-normal">
                      <div className={isDisabledForClient ? 'line-through text-slate-400' : ''}>
                        {item.item}
                      </div>
                      {item.notes && (
                        <p className="text-[11px] text-amber-700 mt-1 italic">
                          {item.notes}
                        </p>
                      )}
                      {isDisabledForClient && (
                        <span className="text-[10px] text-rose-600 font-semibold block mt-0.5">
                          [Excluido del cuestionario de {currentClient?.companyName}]
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {item.scaleType === 'frecuencia' ? (
                        <div>
                          <span className="font-medium text-indigo-700">Frecuencia (1-5)</span>
                          <div className="text-[10px] text-slate-400 mt-0.5">Nunca → Siempre</div>
                        </div>
                      ) : (
                        <div>
                          <span className="font-medium text-emerald-700">Acuerdo (1-5)</span>
                          <div className="text-[10px] text-slate-400 mt-0.5">Muy en desacuerdo → Muy de acuerdo</div>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {item.isInverted ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          Invertido
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Directo
                        </span>
                      )}
                    </td>

                    {/* Master Admin Toggle: Añadir o Quitar Ítem */}
                    {isMasterAdmin && (
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleItemForClient(item.id)}
                          className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer inline-flex items-center gap-1 ${
                            isDisabledForClient
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                          }`}
                          title={isDisabledForClient ? 'Restaurar ítem para este cliente' : 'Quitar ítem para este cliente (conservando original)'}
                        >
                          {isDisabledForClient ? (
                            <>
                              <PlusCircle className="w-3 h-3" />
                              <span>Activar</span>
                            </>
                          ) : (
                            <>
                              <span>Quitar</span>
                            </>
                          )}
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal to Add Custom Item (MASTER ADMIN ONLY) */}
      {showAddModal && isMasterAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Añadir Ítem Personalizado para {currentClient?.companyName}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              El ítem se asignará a este cliente sin alterar el instrumento base estándar de 49 reactivos.
            </p>

            <form onSubmit={handleAddItem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dimensión Oficial
                </label>
                <select
                  value={newItemDimension}
                  onChange={(e) => setNewItemDimension(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                >
                  {DIMENSIONES_OFICIALES.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Texto del Reactivo / Pregunta
                </label>
                <textarea
                  required
                  rows={3}
                  value={newItemText}
                  onChange={(e) => setNewItemText(e.target.value)}
                  placeholder="Ej: En esta planta contamos con protocolos ágiles para reportar fallas mecánicas..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tipo de Escala
                  </label>
                  <select
                    value={newItemScale}
                    onChange={(e) => setNewItemScale(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    <option value="acuerdo">Acuerdo (Muy en desacuerdo - Muy de acuerdo)</option>
                    <option value="frecuencia">Frecuencia (Nunca - Siempre)</option>
                  </select>
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 font-medium">
                    <input
                      type="checkbox"
                      checked={newItemInverted}
                      onChange={(e) => setNewItemInverted(e.target.checked)}
                      className="rounded text-teal-600 focus:ring-teal-500"
                    />
                    <span>¿Es ítem inverso (negativo)?</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-500 hover:to-teal-500 rounded-lg shadow-xs cursor-pointer"
                >
                  Guardar Ítem Personalizado
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
