import React, { useState } from 'react';
import { DimensionScore, TrafficLight } from '../types/climate';
import { DIMENSIONES_OFICIALES } from '../data/instrumentoOficial';
import { getTrafficLightLabel } from '../utils/climateAnalytics';
import { BarChart3, PieChart, Activity, Sparkles, TrendingUp, Info } from 'lucide-react';

interface ClimateChartsProps {
  dimensionScores: DimensionScore[];
  overallScore: number;
  overallPercentage: number;
  overallStatus: TrafficLight;
  totalEmployees: number;
  onDimensionClick?: (dimensionName: string) => void;
}

/**
 * Returns the exact 3-color traffic light styling according to standard Likert rating ranges:
 * - Rojo (Crítico): < 3.00 pts (< 60.0%)
 * - Amarillo (Aceptable): 3.00 a 3.99 pts (60.0% a 79.9%)
 * - Verde (Fortalecimiento): >= 4.00 pts (>= 80.0%)
 */
export function getScaleTrafficColor(status: TrafficLight): {
  color: string;
  lightBg: string;
  borderColor: string;
  label: string;
  emoji: string;
  badgeClass: string;
} {
  switch (status) {
    case 'critico':
      return {
        color: '#e11d48', // Rojo vibrante (Rose-600)
        lightBg: '#ffe4e6', // Rose-100
        borderColor: '#f43f5e',
        label: 'Crítico (< 3.0 pts)',
        emoji: '🔴',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    case 'aceptable':
      return {
        color: '#d97706', // Amarillo / Ámbar dorado (Amber-600)
        lightBg: '#fef3c7', // Amber-100
        borderColor: '#f59e0b',
        label: 'Aceptable (3.0 - 3.9 pts)',
        emoji: '🟡',
        badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    case 'fortalecimiento':
      return {
        color: '#059669', // Verde Esmeralda (Emerald-600)
        lightBg: '#d1fae5', // Emerald-100
        borderColor: '#10b981',
        label: 'Fortalecimiento (≥ 4.0 pts)',
        emoji: '🟢',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
  }
}

export const ClimateCharts: React.FC<ClimateChartsProps> = ({
  dimensionScores,
  overallScore,
  overallPercentage,
  overallStatus,
  totalEmployees,
  onDimensionClick,
}) => {
  const [activeTab, setActiveTab] = useState<'bar' | 'donut' | 'cards'>('bar');
  const [hoveredDimension, setHoveredDimension] = useState<string | null>(null);

  const overallLight = getScaleTrafficColor(overallStatus);

  // Map each dimension with strictly the 3 traffic light colors (Red, Yellow, Green)
  const enrichedDimensions = dimensionScores.map((d) => {
    const meta = DIMENSIONES_OFICIALES.find((m) => m.name === d.dimension);
    const trafficInfo = getScaleTrafficColor(d.status);

    return {
      ...d,
      shortName: meta?.shortName || d.dimension.split(' ')[0],
      focusArea: meta?.focusArea || 'General',
      trafficInfo,
      // Main color is strictly red, yellow, or green based on the status range
      color: trafficInfo.color,
      lightBg: trafficInfo.lightBg,
      borderColor: trafficInfo.borderColor,
    };
  });

  // Calculate counts by traffic light status
  const countFortalecimiento = dimensionScores.filter((d) => d.status === 'fortalecimiento').length;
  const countAceptable = dimensionScores.filter((d) => d.status === 'aceptable').length;
  const countCritico = dimensionScores.filter((d) => d.status === 'critico').length;

  // Donut chart calculations
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (overallPercentage / 100) * circumference;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
      {/* Top Header with Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <span
              className="w-2.5 h-2.5 rounded-full animate-pulse"
              style={{ backgroundColor: overallLight.color }}
            />
            <span>Diagnóstico Visual con Escala Semáforo Oficial</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Gráficos por Dimensión e Índice Global de Clima</span>
            <span className="text-xs font-normal bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-mono">
              Semaforización Roja · Amarilla · Verde
            </span>
          </h2>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('bar')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'bar' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-blue-600" />
            <span>Barras por Dimensión</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('donut')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'donut' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PieChart className="w-3.5 h-3.5 text-teal-600" />
            <span>Índice Circular & Semáforo</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cards')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'cards' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-purple-600" />
            <span>Tarjetas de Semáforo</span>
          </button>
        </div>
      </div>

      {/* Global Index Hero Summary (Banner with Gauge) */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-60 h-60 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Left: Overall index presentation */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-teal-400 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Índice Global de Clima Laboral (IGCL)
            </span>
            <div className="flex items-baseline gap-3">
              <span className="text-4xl sm:text-5xl font-black tracking-tight text-white tabular-nums">
                {overallPercentage}%
              </span>
              <span className="text-lg sm:text-xl font-bold text-slate-300">
                ({overallScore.toFixed(2)} / 5.00)
              </span>
            </div>
            <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
              Puntuación promedio calculada sobre la muestra de <strong className="text-white font-semibold">{totalEmployees} colaboradores</strong> evaluados en los 49 reactivos oficiales.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-2">
              <span
                className="text-xs px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 border"
                style={{
                  backgroundColor: `${overallLight.color}25`,
                  borderColor: `${overallLight.color}60`,
                  color: '#ffffff',
                }}
              >
                <span>{overallLight.emoji}</span>
                <span>Estado Global: {overallLight.label}</span>
              </span>
              <span className="text-xs px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                🟢 {countFortalecimiento} Fortalecimiento (≥ 4.0 pts)
              </span>
              <span className="text-xs px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">
                🟡 {countAceptable} Aceptable (3.0–3.9 pts)
              </span>
              <span className="text-xs px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold">
                🔴 {countCritico} Crítico (&lt; 3.0 pts)
              </span>
            </div>
          </div>

          {/* Right: Circular Gauge with exact Traffic Light Color */}
          <div className="flex items-center gap-4 shrink-0 bg-white/5 border border-white/10 p-4 rounded-xl backdrop-blur-sm self-start md:self-auto">
            <div className="relative w-28 h-28 flex items-center justify-center">
              <svg className="w-28 h-28 transform -rotate-90">
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  className="stroke-slate-700/80"
                  strokeWidth="10"
                  fill="transparent"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  stroke={overallLight.color}
                  strokeWidth="10"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black text-white tabular-nums leading-none">
                  {overallPercentage}%
                </span>
                <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold mt-1">
                  Global
                </span>
              </div>
            </div>

            <div className="text-left text-xs space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Escala Likert</span>
              <div className="text-sm font-bold text-white tabular-nums">
                {overallScore.toFixed(2)} pts
              </div>
              <div
                className="text-[11px] font-bold"
                style={{ color: overallLight.color }}
              >
                {overallLight.emoji} {overallLight.label.split('(')[0].trim()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* VIEW 1: HORIZONTAL BARS CHART WITH RED, YELLOW, GREEN RANGES */}
      {activeTab === 'bar' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-slate-700">
              Desglose de las 12 Dimensiones según Rango Semáforo (Rojo &lt; 3.0 · Amarillo 3.0–3.9 · Verde ≥ 4.0):
            </span>
            <span>0% — 100% Cumplimiento</span>
          </div>

          <div className="space-y-3">
            {enrichedDimensions.map((dim) => {
              const isHovered = hoveredDimension === dim.dimension;
              const { color, badgeClass, emoji, label } = dim.trafficInfo;

              return (
                <div
                  key={dim.dimension}
                  onMouseEnter={() => setHoveredDimension(dim.dimension)}
                  onMouseLeave={() => setHoveredDimension(null)}
                  onClick={() => onDimensionClick?.(dim.dimension)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isHovered
                      ? 'border-slate-400 bg-slate-50 shadow-sm scale-[1.005]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Traffic Light colored indicator dot */}
                      <span
                        className="w-3.5 h-3.5 rounded-md shrink-0 shadow-xs flex items-center justify-center text-[8px] text-white font-bold"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {dim.dimension}
                      </span>
                      <span className="text-[10px] text-slate-400 hidden sm:inline">
                        · {dim.focusArea}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${badgeClass}`}>
                        {emoji} {label.split('(')[0].trim()}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-800 tabular-nums">
                        {dim.score.toFixed(2)} pts
                      </span>
                      <span
                        className="text-xs font-mono font-extrabold tabular-nums w-12 text-right"
                        style={{ color }}
                      >
                        {dim.percentage}%
                      </span>
                    </div>
                  </div>

                  {/* Horizontal Bar colored strictly by Traffic Light Range (Red, Yellow, Green) */}
                  <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden p-0.5">
                    <div
                      className="h-full rounded-full transition-all duration-700 relative shadow-xs"
                      style={{
                        width: `${dim.percentage}%`,
                        backgroundColor: color,
                      }}
                    >
                      {/* Shimmer highlight */}
                      <div className="absolute inset-0 bg-white/20 rounded-full" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: DONUT & BREAKDOWN VIEW WITH TRAFFIC LIGHT COLORS */}
      {activeTab === 'donut' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Dimension Mini Donut Grid */}
          <div className="lg:col-span-12 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {enrichedDimensions.map((dim) => {
              const dimCircumference = 2 * Math.PI * 30;
              const dimOffset = dimCircumference - (dim.percentage / 100) * dimCircumference;
              const { color, emoji } = dim.trafficInfo;

              return (
                <div
                  key={dim.dimension}
                  onClick={() => onDimensionClick?.(dim.dimension)}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center hover:bg-slate-100 hover:border-slate-300 transition-all cursor-pointer space-y-2 group"
                >
                  {/* Circular progress with Red, Yellow, or Green */}
                  <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                    <svg className="w-20 h-20 transform -rotate-90">
                      <circle
                        cx="40"
                        cy="40"
                        r="30"
                        className="stroke-slate-200"
                        strokeWidth="6"
                        fill="transparent"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r="30"
                        stroke={color}
                        strokeWidth="6"
                        strokeDasharray={dimCircumference}
                        strokeDashoffset={dimOffset}
                        strokeLinecap="round"
                        fill="transparent"
                        className="transition-all duration-700"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xs font-bold text-slate-800 tabular-nums">
                        {dim.percentage}%
                      </span>
                      <span className="text-[10px]">{emoji}</span>
                    </div>
                  </div>

                  <span
                    className="block text-xs font-bold truncate group-hover:text-blue-600 transition-colors"
                    title={dim.dimension}
                  >
                    {dim.shortName}
                  </span>
                  <div className="flex items-center justify-center gap-1">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-[11px] font-mono font-semibold text-slate-600">
                      {dim.score.toFixed(2)} pts
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 3: COLOR CARDS GRID WITH TRAFFIC LIGHT ACCENTS */}
      {activeTab === 'cards' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {enrichedDimensions.map((dim) => {
            const { color, badgeClass, emoji } = dim.trafficInfo;

            return (
              <div
                key={dim.dimension}
                onClick={() => onDimensionClick?.(dim.dimension)}
                className="rounded-xl border border-slate-200 p-4 transition-all hover:shadow-md cursor-pointer flex flex-col justify-between bg-white group hover:border-slate-300"
                style={{ borderTopWidth: '4px', borderTopColor: color }}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      {dim.focusArea}
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${badgeClass}`}>
                      {emoji}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                    {dim.dimension}
                  </h3>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-end justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Promedio</span>
                    <span className="text-lg font-mono font-extrabold text-slate-900 tabular-nums">
                      {dim.score.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-400 ml-1">/ 5.0</span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Satisfacción</span>
                    <span
                      className="text-lg font-mono font-black tabular-nums"
                      style={{ color }}
                    >
                      {dim.percentage}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Legend strip clarifying the 3 ranges and colors */}
      <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          <span>Semaforización oficial de los gráficos basada estrictamente en los 3 rangos psicométricos.</span>
        </div>
        <div className="flex items-center gap-4 text-[11px] font-medium flex-wrap">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
            <strong className="text-emerald-800">Verde:</strong> Fortalecimiento (≥ 4.00 pts / ≥ 80%)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <strong className="text-amber-800">Amarillo:</strong> Aceptable (3.00 – 3.99 pts / 60–79%)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
            <strong className="text-rose-800">Rojo:</strong> Crítico (&lt; 3.00 pts / &lt; 60%)
          </span>
        </div>
      </div>
    </div>
  );
};
