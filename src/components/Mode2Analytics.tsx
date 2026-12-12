import React, { useState } from 'react';
import { EmployeeResponse } from '../types/climate';
import { analyzeClimateResponses, getTrafficLightLabel, getTrafficLight, ANONYMITY_THRESHOLD } from '../utils/climateAnalytics';
import { DIMENSIONES_OFICIALES } from '../data/instrumentoOficial';
import { ClimateCharts } from './ClimateCharts';
import { generateExcelClimateReport } from '../utils/excelExport';
import { ShieldCheck, ShieldAlert, TrendingUp, AlertOctagon, CheckCircle2, Building2, Users, ArrowUpRight, ArrowDownRight, RefreshCw, BarChart3, Filter, FileSpreadsheet, Download } from 'lucide-react';

interface Mode2AnalyticsProps {
  responses: EmployeeResponse[];
  onRegenerateData: () => void;
  onNavigateToPlan: (dimensionFilter?: string) => void;
  onNavigateToReport: () => void;
}

export const Mode2Analytics: React.FC<Mode2AnalyticsProps> = ({
  responses,
  onRegenerateData,
  onNavigateToPlan,
  onNavigateToReport,
}) => {
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [viewType, setViewType] = useState<'dimensiones' | 'departamentos' | 'reactivos'>('dimensiones');

  // Filter responses by department if chosen
  const activeResponses = selectedDepartment === 'all'
    ? responses
    : responses.filter(r => r.department === selectedDepartment);

  const stats = analyzeClimateResponses(activeResponses);
  const globalStats = analyzeClimateResponses(responses);

  const isDepartmentUnderThreshold = selectedDepartment !== 'all' && activeResponses.length < ANONYMITY_THRESHOLD;

  const overallLight = getTrafficLightLabel(stats.overallStatus);

  const handleExportExcel = () => {
    const xml = generateExcelClimateReport({
      companyName: selectedDepartment === 'all' ? 'Toda la Organización' : selectedDepartment,
      department: selectedDepartment === 'all' ? 'Consolidado General' : selectedDepartment,
      responses: activeResponses,
    });

    const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Informe_Clima_Laboral_${selectedDepartment === 'all' ? 'Global' : selectedDepartment.replace(/\s+/g, '_')}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Context */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-1">
              <span>MODO 2</span>
              <span aria-hidden="true">·</span>
              <span>Procesamiento y Análisis Estadístico</span>
              <span aria-hidden="true">·</span>
              <span>Motor Psicométrico</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Diagnóstico Consolidado de Clima Laboral
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Resultados calculados con semaforización oficial (🔴 Crítico &lt; 3.0 · 🟡 Aceptable 3.0–3.9 · 🟢 Fortalecimiento ≥ 4.0) y umbral estricto de confidencialidad N≥5.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors cursor-pointer"
              title="Descargar informe completo en formato Excel (.xls / .xlsx)"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-100" />
              <span>Informe Excel</span>
            </button>
            <button
              onClick={onRegenerateData}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
              title="Regenerar muestra aleatoria de colaboradores"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Simular Muestra</span>
            </button>
            <button
              onClick={onNavigateToReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Generar Informe</span>
            </button>
          </div>
        </div>

        {/* Global KPIs Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-slate-600" />
              Total Evaluados
            </span>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {stats.totalEmployees}
              <span className="text-xs font-normal text-slate-500 ml-1">colaboradores</span>
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-xs text-slate-500 font-medium">Calificación Promedio</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {stats.overallScore.toFixed(2)}
              </span>
              <span className="text-xs text-slate-500">/ 5.00</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-xs text-slate-500 font-medium">Índice Global de Clima</span>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {stats.overallPercentage}%
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-xs text-slate-500 font-medium">Estado General</span>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-lg">{overallLight.emoji}</span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${overallLight.badgeClass}`}>
                {overallLight.label}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Segmentation Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-700">Filtrar por Departamento:</span>
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="text-xs border border-slate-300 rounded-lg px-3 py-1.5 bg-slate-50 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Toda la Organización (85 respuestas)</option>
            {globalStats.departmentMetrics.map(dm => (
              <option key={dm.department} value={dm.department}>
                {dm.department} ({dm.totalResponses} respuestas)
                {!dm.meetsAnonymityThreshold ? ' — [Umbral < 5]' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs self-start md:self-auto">
          <button
            onClick={() => setViewType('dimensiones')}
            className={`px-3 py-1 font-medium rounded-md transition-colors ${
              viewType === 'dimensiones' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dimensiones (12)
          </button>
          <button
            onClick={() => setViewType('departamentos')}
            className={`px-3 py-1 font-medium rounded-md transition-colors ${
              viewType === 'departamentos' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Comparativa Departamental
          </button>
          <button
            onClick={() => setViewType('reactivos')}
            className={`px-3 py-1 font-medium rounded-md transition-colors ${
              viewType === 'reactivos' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todos los Ítems (49)
          </button>
        </div>
      </div>

      {/* ANONYMITY THRESHOLD WARNING IF < 5 RESPONSES */}
      {isDepartmentUnderThreshold && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-4 text-amber-900">
          <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-amber-900">
              Protección de Confidencialidad y Umbral de Anonimato Activa
            </h4>
            <p className="text-xs text-amber-800 leading-relaxed">
              El departamento seleccionado cuenta con únicamente <strong className="font-semibold">{activeResponses.length} respuestas registradas</strong>.
              El protocolo oficial de psicología organizacional exige un mínimo de <strong className="font-semibold">5 respuestas por grupo</strong> para publicar métricas desagregadas.
              Por tanto, las puntuaciones individuales de esta área se integran al consolidado general pero no se revelan en solitario para proteger el anonimato de los participantes.
            </p>
          </div>
        </div>
      )}

      {!isDepartmentUnderThreshold && (
        <>
          {/* Gráficos con Colores por Dimensión e Índice Global */}
          <ClimateCharts
            dimensionScores={stats.dimensionScores}
            overallScore={stats.overallScore}
            overallPercentage={stats.overallPercentage}
            overallStatus={stats.overallStatus}
            totalEmployees={stats.totalEmployees}
            onDimensionClick={(dim) => onNavigateToPlan(dim)}
          />

          {/* Top Strengths & Critical Opportunities Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Fortalezas */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-emerald-100 flex items-center justify-center text-emerald-700">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Top 5 Fortalezas Organizacionales
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400">Puntaje más alto</span>
              </div>

              <div className="space-y-3">
                {stats.strengths.map((it, idx) => (
                  <div key={it.id} className="p-3 bg-slate-50/80 rounded-lg border border-slate-100 flex items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.2 rounded">
                          #{idx + 1} · Ítem {it.id}
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium">
                          {it.dimension}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-snug">
                        {it.item}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-bold text-emerald-700 tabular-nums">
                        {it.score.toFixed(2)}
                      </span>
                      <span className="block text-[10px] text-slate-400">{it.percentage}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Oportunidades Críticas */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-rose-100 flex items-center justify-center text-rose-700">
                    <AlertOctagon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Top 5 Oportunidades Críticas de Mejora
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400">Requieren plan correctivo</span>
              </div>

              <div className="space-y-3">
                {stats.criticalAreas.map((it, idx) => (
                  <div key={it.id} className="p-3 bg-rose-50/40 rounded-lg border border-rose-100 flex items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-rose-700 font-semibold bg-rose-50 px-1.5 py-0.2 rounded">
                          #{idx + 1} · Ítem {it.id}
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium">
                          {it.dimension}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-snug">
                        {it.item}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-bold text-rose-700 tabular-nums">
                        {it.score.toFixed(2)}
                      </span>
                      <span className="block text-[10px] text-slate-400">{it.percentage}%</span>
                      <button
                        onClick={() => onNavigateToPlan(it.dimension)}
                        className="mt-1 text-[10px] text-blue-600 hover:text-blue-800 font-medium inline-flex items-center gap-0.5"
                      >
                        Planificar <ArrowUpRight className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* VIEW: Dimensiones (Default) */}
          {viewType === 'dimensiones' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <div className="p-4 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Semáforo de las 12 Dimensiones Organizacionales
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ordenado por prioridad de intervención (menor a mayor puntuación).
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 font-medium">
                    🔴 Crítico (&lt; 3.0)
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 font-medium">
                    🟡 Aceptable (3.0 - 3.9)
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 font-medium">
                    🟢 Fortalecimiento (≥ 4.0)
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                      <th className="py-3 px-4 w-60">Dimensión</th>
                      <th className="py-3 px-4 w-32 text-center">Estado Semáforo</th>
                      <th className="py-3 px-4 w-28 text-center">Promedio (1-5)</th>
                      <th className="py-3 px-4 w-24 text-center">Porcentaje</th>
                      <th className="py-3 px-4">Barra de Cumplimiento</th>
                      <th className="py-3 px-4 w-28 text-center">Desv. Estándar</th>
                      <th className="py-3 px-4 w-24 text-center">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...stats.dimensionScores].sort((a, b) => a.score - b.score).map((dim) => {
                      const light = getTrafficLightLabel(dim.status);
                      const isLow = dim.score < 3.8;
                      return (
                        <tr key={dim.dimension} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-semibold text-slate-800">
                            {dim.dimension}
                            <span className="block text-[11px] text-slate-400 font-normal">
                              {dim.itemCount} reactivos evaluados
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded border ${light.badgeClass}`}>
                              <span>{light.emoji}</span> {light.label}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-800 text-sm tabular-nums">
                            {dim.score.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-semibold text-slate-600 tabular-nums">
                            {dim.percentage}%
                          </td>
                          <td className="py-3 px-4">
                            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                              <div
                                className={`h-2.5 rounded-full transition-all duration-500 ${
                                  dim.status === 'critico'
                                    ? 'bg-rose-500'
                                    : dim.status === 'aceptable'
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                }`}
                                style={{ width: `${dim.percentage}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center font-mono text-slate-500 tabular-nums">
                            ±{dim.standardDeviation.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {isLow ? (
                              <button
                                onClick={() => onNavigateToPlan(dim.dimension)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-800 bg-blue-50 px-2 py-1 rounded cursor-pointer"
                              >
                                Planificar
                              </button>
                            ) : (
                              <span className="text-[11px] text-emerald-600 font-medium">
                                Monitorear
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW: Departamentos */}
          {viewType === 'departamentos' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <div className="p-4 border-b border-slate-200 bg-slate-50/60">
                <h3 className="text-sm font-bold text-slate-900">
                  Matriz Comparativa Interdepartamental
                </h3>
                <p className="text-xs text-slate-500">
                  Comparativa de satisfacción promedio por área. Se aplica el umbral mínimo de anonimato N≥5.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                      <th className="py-3 px-4">Departamento / Proceso</th>
                      <th className="py-3 px-4 text-center">N Respuestas</th>
                      <th className="py-3 px-4 text-center">Umbral Anonimato</th>
                      <th className="py-3 px-4 text-center">Puntaje Global</th>
                      <th className="py-3 px-4 text-center">Estado Semáforo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {globalStats.departmentMetrics.map((dept) => {
                      const light = getTrafficLightLabel(getTrafficLight(dept.overallScore));
                      return (
                        <tr key={dept.department} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-semibold text-slate-800 flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-slate-400" />
                            <span>{dept.department}</span>
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-medium text-slate-700 tabular-nums">
                            {dept.totalResponses}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {dept.meetsAnonymityThreshold ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium">
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Cumple (≥ 5)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded font-medium">
                                <ShieldAlert className="w-3.5 h-3.5 text-amber-600" /> Protegido (&lt; 5)
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-800 text-sm tabular-nums">
                            {dept.meetsAnonymityThreshold ? dept.overallScore.toFixed(2) : '—'}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {dept.meetsAnonymityThreshold ? (
                              <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded border ${light.badgeClass}`}>
                                <span>{light.emoji}</span> {light.label}
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic">Datos encriptados</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW: Todos los reactivos (49 ítems) */}
          {viewType === 'reactivos' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <div className="p-4 border-b border-slate-200 bg-slate-50/60">
                <h3 className="text-sm font-bold text-slate-900">
                  Desglose Detallado de los 49 Ítems del Instrumento
                </h3>
                <p className="text-xs text-slate-500">
                  Puntuaciones psicométricas ajustadas (reactivos inversos 9 y 19 calculados correspondientemente).
                </p>
              </div>

              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 bg-slate-100 z-10 shadow-xs">
                    <tr className="text-slate-700 font-semibold border-b border-slate-200">
                      <th className="py-2.5 px-3 w-12 text-center">No.</th>
                      <th className="py-2.5 px-3 w-48">Dimensión</th>
                      <th className="py-2.5 px-3">Texto del Ítem</th>
                      <th className="py-2.5 px-3 w-24 text-center">Promedio</th>
                      <th className="py-2.5 px-3 w-28 text-center">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stats.itemScores.map((it) => {
                      const light = getTrafficLightLabel(it.status);
                      return (
                        <tr key={it.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-2 px-3 text-center font-mono font-medium text-slate-500 tabular-nums">
                            {it.id}
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-800">
                            {it.dimension}
                          </td>
                          <td className="py-2 px-3 text-slate-700">
                            {it.item}
                            {it.isInverted && (
                              <span className="ml-1 text-[10px] text-amber-700 font-mono">(Inverso)</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-center font-mono font-bold text-slate-900 tabular-nums">
                            {it.score.toFixed(2)}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded border ${light.badgeClass}`}>
                              {light.emoji} {light.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
