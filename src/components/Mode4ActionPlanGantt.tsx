import React, { useState, useEffect } from 'react';
import { ActionPlanItem, EmployeeResponse } from '../types/climate';
import { PLANES_ACCION_INICIALES, DIMENSIONES_OFICIALES } from '../data/instrumentoOficial';
import { exportActionPlanToCSV, exportGanttToMermaid, analyzeClimateResponses } from '../utils/climateAnalytics';
import { Plus, Sparkles, Download, Code, Filter, Edit3, Trash2, Loader2 } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';

interface Mode4ActionPlanGanttProps {
  responses: EmployeeResponse[];
  initialDimensionFilter?: string;
  clientId?: string;
}

export const Mode4ActionPlanGantt: React.FC<Mode4ActionPlanGanttProps> = ({
  responses,
  initialDimensionFilter,
  clientId,
}) => {
  const { authReady, firebaseUser, fetchActionPlansCloud, saveActionPlanCloud, deleteActionPlanCloud } = useFirebase();
  const [planItems, setPlanItems] = useState<ActionPlanItem[]>(PLANES_ACCION_INICIALES);
  const [selectedDimension, setSelectedDimension] = useState<string>(initialDimensionFilter || 'all');
  const [selectedPhase, setSelectedPhase] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'gantt' | 'mermaid'>('table');
  const [isGeneratingAI, setIsGeneratingAI] = useState<boolean>(false);
  const [copiedMermaid, setCopiedMermaid] = useState<boolean>(false);

  // Edit / Add Modal state
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<ActionPlanItem | null>(null);

  // Form state
  const [formDimension, setFormDimension] = useState<string>(DIMENSIONES_OFICIALES[0].name);
  const [formItemId, setFormItemId] = useState<string>('');
  const [formPriority, setFormPriority] = useState<'Alta' | 'Media' | 'Baja'>('Alta');
  const [formActivity, setFormActivity] = useState<string>('');
  const [formObjective, setFormObjective] = useState<string>('');
  const [formResponsible, setFormResponsible] = useState<string>('');
  const [formStartDate, setFormStartDate] = useState<string>('2026-11-01');
  const [formEndDate, setFormEndDate] = useState<string>('2026-12-15');
  const [formProgress, setFormProgress] = useState<number>(0);
  const [formPhase, setFormPhase] = useState<'Inicio / Preparación' | 'Ejecución de Iniciativas' | 'Monitoreo de Avance' | 'Re-evaluación y Cierre'>('Inicio / Preparación');
  const [formKpi, setFormKpi] = useState<string>('');
  const [formResources, setFormResources] = useState<string>('');

  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified || !clientId) return;
    let cancelled = false;
    fetchActionPlansCloud(clientId)
      .then((cloudPlans) => {
        if (!cancelled && cloudPlans.length > 0) {
          setPlanItems(cloudPlans);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, clientId, fetchActionPlansCloud]);

  const stats = analyzeClimateResponses(responses);

  // Filter items
  const filteredPlan = planItems.filter((item) => {
    const matchesDim = selectedDimension === 'all' || item.dimension === selectedDimension;
    const matchesPhase = selectedPhase === 'all' || item.phase === selectedPhase;
    return matchesDim && matchesPhase;
  });

  const phases = [
    'Inicio / Preparación',
    'Ejecución de Iniciativas',
    'Monitoreo de Avance',
    'Re-evaluación y Cierre',
  ];

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormDimension(DIMENSIONES_OFICIALES[0].name);
    setFormItemId('');
    setFormPriority('Alta');
    setFormActivity('');
    setFormObjective('');
    setFormResponsible('Gestión del Talento Humano');
    setFormStartDate('2026-11-01');
    setFormEndDate('2026-12-15');
    setFormProgress(0);
    setFormPhase('Inicio / Preparación');
    setFormKpi('');
    setFormResources('');
    setShowModal(true);
  };

  const handleOpenEdit = (item: ActionPlanItem) => {
    setEditingItem(item);
    setFormDimension(item.dimension);
    setFormItemId(item.itemId ? item.itemId.toString() : '');
    setFormPriority(item.priority);
    setFormActivity(item.activity);
    setFormObjective(item.objective);
    setFormResponsible(item.responsible);
    setFormStartDate(item.startDate);
    setFormEndDate(item.endDate);
    setFormProgress(item.progress);
    setFormPhase(item.phase);
    setFormKpi(item.kpi);
    setFormResources(item.resources);
    setShowModal(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formActivity.trim()) return;

    if (editingItem) {
      const updatedItem: ActionPlanItem = {
        ...editingItem,
        dimension: formDimension,
        itemId: formItemId ? parseInt(formItemId) : undefined,
        priority: formPriority,
        activity: formActivity,
        objective: formObjective,
        responsible: formResponsible,
        startDate: formStartDate,
        endDate: formEndDate,
        progress: formProgress,
        phase: formPhase,
        kpi: formKpi,
        resources: formResources,
      };
      setPlanItems((prev) => prev.map((it) => (it.id === editingItem.id ? updatedItem : it)));
      if (firebaseUser && firebaseUser.emailVerified && clientId) {
        await saveActionPlanCloud(clientId, updatedItem, false);
      }
    } else {
      const newItem: ActionPlanItem = {
        id: `ACT-${Date.now().toString().slice(-6)}`,
        dimension: formDimension,
        itemId: formItemId ? parseInt(formItemId) : undefined,
        priority: formPriority,
        activity: formActivity,
        objective: formObjective,
        responsible: formResponsible,
        startDate: formStartDate,
        endDate: formEndDate,
        progress: formProgress,
        phase: formPhase,
        kpi: formKpi,
        resources: formResources,
      };
      setPlanItems((prev) => [...prev, newItem]);
      if (firebaseUser && firebaseUser.emailVerified && clientId) {
        await saveActionPlanCloud(clientId, newItem, true);
      }
    }

    setShowModal(false);
  };

  const handleDeleteItem = async (id: string) => {
    setPlanItems((prev) => prev.filter((it) => it.id !== id));
    if (firebaseUser && firebaseUser.emailVerified && clientId) {
      await deleteActionPlanCloud(clientId, id);
    }
  };

  const handleUpdateProgress = (id: string, newProgress: number) => {
    setPlanItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, progress: Math.min(100, Math.max(0, newProgress)) } : it))
    );
  };

  const handleCommitProgressCloud = async (id: string) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !clientId) return;
    const item = planItems.find((it) => it.id === id);
    if (item) {
      await saveActionPlanCloud(clientId, item, false);
    }
  };

  const handleGenerateAIPlan = async () => {
    setIsGeneratingAI(true);
    try {
      const criticalDimensions = stats.criticalAreas.map((c) => c.dimension);
      const criticalItems = stats.criticalAreas.map((c) => ({
        id: c.id,
        dimension: c.dimension,
        item: c.item,
        score: c.score,
      }));

      const res = await fetch('/api/generate-action-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ criticalDimensions, criticalItems }),
      });

      if (!res.ok) throw new Error('Error al generar plan');
      const data = await res.json();
      if (Array.isArray(data.plan) && data.plan.length > 0) {
        const mapped = data.plan.map((p: any, idx: number) => ({
          ...p,
          id: `AI-ACT-${Date.now().toString().slice(-4)}-${idx + 1}`,
          progress: 0,
        }));
        setPlanItems((prev) => [...mapped, ...prev]);
      }
    } catch (e) {
      console.warn('Fallback al generar:', e);
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleExportCSV = () => {
    const csv = exportActionPlanToCSV(planItems);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Plan_de_Mejora_Clima_Laboral.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyMermaid = () => {
    const code = exportGanttToMermaid(planItems);
    navigator.clipboard.writeText(code);
    setCopiedMermaid(true);
    setTimeout(() => setCopiedMermaid(false), 2000);
  };

  // Gantt Timeline calculation helpers
  // Start reference: 2026-11-01 to 2027-05-31 (7 months = ~212 days)
  const timelineStart = new Date('2026-11-01').getTime();
  const timelineEnd = new Date('2027-05-31').getTime();
  const totalDays = (timelineEnd - timelineStart) / (1000 * 60 * 60 * 24);

  const monthsHeader = [
    { label: 'Nov 2026', days: 30 },
    { label: 'Dic 2026', days: 31 },
    { label: 'Ene 2027', days: 31 },
    { label: 'Feb 2027', days: 28 },
    { label: 'Mar 2027', days: 31 },
    { label: 'Abr 2027', days: 30 },
    { label: 'May 2027', days: 31 },
  ];

  const getGanttBarPosition = (startDate: string, endDate: string) => {
    const s = new Date(startDate).getTime();
    const e = new Date(endDate).getTime();

    const startOffsetDays = Math.max(0, (s - timelineStart) / (1000 * 60 * 60 * 24));
    const durationDays = Math.max(7, (e - s) / (1000 * 60 * 60 * 24));

    const leftPercent = Math.min(100, Math.max(0, (startOffsetDays / totalDays) * 100));
    const widthPercent = Math.min(100 - leftPercent, Math.max(3, (durationDays / totalDays) * 100));

    return { left: `${leftPercent}%`, width: `${widthPercent}%` };
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-1">
              <span>MODO 4</span>
              <span aria-hidden="true">·</span>
              <span>Plan de Mejora de Ambiente Laboral</span>
              <span aria-hidden="true">·</span>
              <span>Cronograma de Gantt</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Matriz de Plan de Acción y Programación Gantt
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Estructura oficial de seguimiento organizacional (Dimensión, Ítem, Prioridad, Actividades, Objetivo, Responsables, Fechas, % Avance y KPI).
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleGenerateAIPlan}
              disabled={isGeneratingAI}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {isGeneratingAI ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generando Plan IA...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Proponer Acciones IA</span>
                </>
              )}
            </button>
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Añadir Actividad</span>
            </button>
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>

        {/* Plan Overview Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div>
            <span className="text-xs text-slate-500 font-medium">Iniciativas Totales</span>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">{planItems.length}</p>
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">Prioridad Alta</span>
            <p className="text-2xl font-bold text-rose-700 tabular-nums">
              {planItems.filter((p) => p.priority === 'Alta').length}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">Avance Global del Plan</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {Math.round(planItems.reduce((acc, it) => acc + it.progress, 0) / (planItems.length || 1))}%
              </span>
            </div>
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">Horizonte Temporal</span>
            <p className="text-sm font-semibold text-slate-800 mt-1">Nov 2026 – May 2027 (24 semanas)</p>
          </div>
        </div>
      </div>

      {/* Toolbar & View Mode Toggle */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedDimension}
              onChange={(e) => setSelectedDimension(e.target.value)}
              className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50 font-medium text-slate-700 focus:outline-none"
            >
              <option value="all">Todas las Dimensiones</option>
              {DIMENSIONES_OFICIALES.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <select
            value={selectedPhase}
            onChange={(e) => setSelectedPhase(e.target.value)}
            className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50 font-medium text-slate-700 focus:outline-none"
          >
            <option value="all">Todas las Fases (4)</option>
            {phases.map((ph) => (
              <option key={ph} value={ph}>
                {ph}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs self-start md:self-auto">
          <button
            onClick={() => setViewMode('table')}
            className={`px-3 py-1 font-medium rounded-md transition-colors ${
              viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tabla Oficial (Doc. 2)
          </button>
          <button
            onClick={() => setViewMode('gantt')}
            className={`px-3 py-1 font-medium rounded-md transition-colors ${
              viewMode === 'gantt' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Diagrama de Gantt
          </button>
          <button
            onClick={() => setViewMode('mermaid')}
            className={`px-3 py-1 font-medium rounded-md transition-colors ${
              viewMode === 'mermaid' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Código Mermaid.js
          </button>
        </div>
      </div>

      {/* VIEW 1: TABLE STRICTLY MATCHING DOCUMENT 2 */}
      {viewMode === 'table' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <th className="py-3 px-3 w-40">Dimensión</th>
                  <th className="py-3 px-2 w-20 text-center">Ítem</th>
                  <th className="py-3 px-2 w-24 text-center">Prioridad</th>
                  <th className="py-3 px-3">Actividades plan de acción</th>
                  <th className="py-3 px-3">Objetivo</th>
                  <th className="py-3 px-3 w-48">Responsables</th>
                  <th className="py-3 px-2 w-24 text-center">Fecha inicio</th>
                  <th className="py-3 px-2 w-24 text-center">Fecha fin</th>
                  <th className="py-3 px-3 w-28 text-center">% Avance</th>
                  <th className="py-3 px-2 w-16 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPlan.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 font-semibold text-slate-800">
                      {it.dimension}
                      <span className="block text-[10px] text-blue-600 font-normal mt-0.5">{it.phase}</span>
                    </td>
                    <td className="py-3 px-2 text-center font-mono text-slate-500 tabular-nums">
                      {it.itemId ? `Ítem ${it.itemId}` : 'General'}
                    </td>
                    <td className="py-3 px-2 text-center">
                      <span
                        className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded ${
                          it.priority === 'Alta'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : it.priority === 'Media'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {it.priority}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-800 font-medium leading-relaxed max-w-xs">
                      {it.activity}
                      {it.kpi && (
                        <div className="text-[11px] text-slate-500 font-normal mt-1">
                          <strong>KPI:</strong> {it.kpi}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-600 leading-relaxed max-w-xs">
                      {it.objective}
                    </td>
                    <td className="py-3 px-3 text-slate-700 font-medium text-[11px]">
                      {it.responsible}
                    </td>
                    <td className="py-3 px-2 text-center font-mono text-slate-600 tabular-nums">
                      {it.startDate}
                    </td>
                    <td className="py-3 px-2 text-center font-mono text-slate-600 tabular-nums">
                      {it.endDate}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="5"
                          value={it.progress}
                          onChange={(e) => handleUpdateProgress(it.id, parseInt(e.target.value))}
                          onMouseUp={() => void handleCommitProgressCloud(it.id)}
                          onTouchEnd={() => void handleCommitProgressCloud(it.id)}
                          onBlur={() => void handleCommitProgressCloud(it.id)}
                          className="w-14 h-1.5 accent-blue-600 cursor-pointer"
                        />
                        <span className="font-mono font-bold text-slate-800 text-xs w-8 text-right tabular-nums">
                          {it.progress}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1 mt-1">
                        <div
                          className={`h-1 rounded-full ${
                            it.progress === 100
                              ? 'bg-emerald-500'
                              : it.progress > 0
                              ? 'bg-blue-600'
                              : 'bg-transparent'
                          }`}
                          style={{ width: `${it.progress}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleOpenEdit(it)}
                          className="p-1 text-slate-400 hover:text-blue-600 transition-colors"
                          title="Editar"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteItem(it.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: INTERACTIVE GANTT CHART */}
      {viewMode === 'gantt' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Cronograma Temporal de Implementación (Gantt)
              </h3>
              <p className="text-xs text-slate-500">
                Horizonte de 24 semanas distribuidas en 4 fases estratégicas de intervención.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-3 h-3 rounded-xs bg-indigo-500" /> Inicio/Prep.
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-3 h-3 rounded-xs bg-blue-600" /> Ejecución
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-3 h-3 rounded-xs bg-amber-500" /> Monitoreo
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-3 h-3 rounded-xs bg-emerald-600" /> Re-evaluación
              </span>
            </div>
          </div>

          {/* Timeline Grid Header */}
          <div className="relative border border-slate-200 rounded-lg overflow-hidden">
            {/* Months Header */}
            <div className="grid grid-cols-7 bg-slate-100 border-b border-slate-200 text-center text-xs font-semibold text-slate-700 py-2">
              {monthsHeader.map((m, i) => (
                <div key={i} className="border-r last:border-r-0 border-slate-200">
                  {m.label}
                </div>
              ))}
            </div>

            {/* Gantt Rows */}
            <div className="divide-y divide-slate-100 bg-white">
              {filteredPlan.map((item) => {
                const pos = getGanttBarPosition(item.startDate, item.endDate);
                const phaseColor =
                  item.phase === 'Inicio / Preparación'
                    ? 'bg-indigo-500'
                    : item.phase === 'Ejecución de Iniciativas'
                    ? 'bg-blue-600'
                    : item.phase === 'Monitoreo de Avance'
                    ? 'bg-amber-500'
                    : 'bg-emerald-600';

                return (
                  <div key={item.id} className="p-3 hover:bg-slate-50/60 transition-colors">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">{item.activity}</span>
                        <span className="text-[11px] text-slate-500">· {item.responsible}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500">
                        <span>{item.startDate} al {item.endDate}</span>
                        <span className="font-bold text-slate-800">({item.progress}%)</span>
                      </div>
                    </div>

                    {/* Timeline background track with bar */}
                    <div className="relative h-6 bg-slate-50 rounded-sm border border-slate-100 overflow-hidden">
                      {/* Grid lines for months */}
                      <div className="absolute inset-0 grid grid-cols-7 pointer-events-none">
                        {monthsHeader.map((_, i) => (
                          <div key={i} className="border-r border-slate-200/40 last:border-r-0 h-full" />
                        ))}
                      </div>

                      {/* Bar */}
                      <div
                        className={`absolute top-1 bottom-1 rounded-sm shadow-xs ${phaseColor} flex items-center justify-between px-2 text-[10px] text-white font-medium overflow-hidden transition-all`}
                        style={{ left: pos.left, width: pos.width }}
                        title={`${item.activity} (${item.progress}% completado)`}
                      >
                        <span className="truncate">{item.priority} · {item.phase.split('/')[0]}</span>
                        <span className="tabular-nums shrink-0">{item.progress}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: MERMAID.JS GANTT CODE */}
      {viewMode === 'mermaid' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Código Estructurado Mermaid.js / Markdown
              </h3>
              <p className="text-xs text-slate-500">
                Compatible con Notion, GitHub, Confluence, Obsidian o plataformas de gestión de proyectos.
              </p>
            </div>
            <button
              onClick={handleCopyMermaid}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Code className="w-3.5 h-3.5" />
              <span>{copiedMermaid ? '¡Copiado Código!' : 'Copiar Mermaid'}</span>
            </button>
          </div>

          <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed">
            {exportGanttToMermaid(filteredPlan)}
          </pre>
        </div>
      )}

      {/* MODAL TO ADD / EDIT ACTION PLAN ITEM */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              {editingItem ? 'Editar Actividad del Plan de Mejora' : 'Registrar Nueva Actividad Correctiva'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Completa todos los campos conforme a la matriz oficial de mejora del ambiente laboral.
            </p>

            <form onSubmit={handleSaveModal} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Dimensión Oficial
                  </label>
                  <select
                    value={formDimension}
                    onChange={(e) => setFormDimension(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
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
                    Ítem Vinculado (#1-49 opcional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="49"
                    value={formItemId}
                    onChange={(e) => setFormItemId(e.target.value)}
                    placeholder="Ej: 17"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Actividades plan de acción
                </label>
                <input
                  required
                  type="text"
                  value={formActivity}
                  onChange={(e) => setFormActivity(e.target.value)}
                  placeholder="Ej: Taller vivencial de liderazgo empático y gestión del feedback 1 a 1..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Objetivo
                </label>
                <textarea
                  required
                  rows={2}
                  value={formObjective}
                  onChange={(e) => setFormObjective(e.target.value)}
                  placeholder="Objetivo SMART específico para transformar la dimensión..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Prioridad
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="Alta">Alta</option>
                    <option value="Media">Media</option>
                    <option value="Baja">Baja</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fase del Cronograma
                  </label>
                  <select
                    value={formPhase}
                    onChange={(e) => setFormPhase(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    {phases.map((ph) => (
                      <option key={ph} value={ph}>
                        {ph}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Responsables
                  </label>
                  <input
                    required
                    type="text"
                    value={formResponsible}
                    onChange={(e) => setFormResponsible(e.target.value)}
                    placeholder="Ej: Dirección de Gestión del Talento"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    % Avance Actual
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formProgress}
                    onChange={(e) => setFormProgress(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fecha de inicio
                  </label>
                  <input
                    type="date"
                    required
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fecha fin
                  </label>
                  <input
                    type="date"
                    required
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Indicador KPI
                </label>
                <input
                  type="text"
                  value={formKpi}
                  onChange={(e) => setFormKpi(e.target.value)}
                  placeholder="Ej: 100% de jefaturas capacitadas y aumento de +0.5 en el Ítem 2..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                >
                  {editingItem ? 'Actualizar Actividad' : 'Guardar en Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
