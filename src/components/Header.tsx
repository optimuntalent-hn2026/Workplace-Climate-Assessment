import React from 'react';
import { Sparkles, Download, ShieldCheck } from 'lucide-react';
import { OptimumTalentLogo } from './OptimumTalentLogo';

interface HeaderProps {
  currentTab: 'config' | 'analytics' | 'reports' | 'plan' | 'consultant';
  onSelectTab: (tab: 'config' | 'analytics' | 'reports' | 'plan' | 'consultant') => void;
  onOpenConsultant: () => void;
  onExportAll: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  onOpenConsultant,
  onExportAll,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-6 h-16">
          {/* Zone 1: Single brand wordmark with Optimum Talent Emblem */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => onSelectTab('analytics')}
              className="text-left group cursor-pointer focus:outline-none flex items-center gap-2.5"
            >
              <OptimumTalentLogo size="sm" showText={false} />
              <div className="flex flex-col text-left">
                <span className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 group-hover:text-blue-700 transition-colors whitespace-nowrap">
                  Workplace Climate Assessment
                </span>
                <span className="text-[10px] font-bold text-teal-600 tracking-wider uppercase -mt-0.5">
                  by Optimun Talent
                </span>
              </div>
            </button>
            <span className="hidden lg:inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" /> N=85 · Confidencial
            </span>
          </div>

          {/* Zone 2: Navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-xs uppercase tracking-wider font-semibold text-slate-600">
            <button
              onClick={() => onSelectTab('config')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap py-1 border-b-2 cursor-pointer ${
                currentTab === 'config'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              01. Configurador
            </button>
            <button
              onClick={() => onSelectTab('analytics')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap py-1 border-b-2 cursor-pointer ${
                currentTab === 'analytics'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              02. Análisis de Datos
            </button>
            <button
              onClick={() => onSelectTab('reports')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap py-1 border-b-2 cursor-pointer ${
                currentTab === 'reports'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              03. Reportes Ejecutivos
            </button>
            <button
              onClick={() => onSelectTab('plan')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap py-1 border-b-2 cursor-pointer ${
                currentTab === 'plan'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              04. Plan de Mejora & Gantt
            </button>
            <button
              onClick={onOpenConsultant}
              className="text-teal-700 hover:text-teal-900 transition-colors whitespace-nowrap flex items-center gap-1.5 py-1 font-bold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              Consultor IA
            </button>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onExportAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-gradient-to-r from-blue-700 to-teal-700 hover:from-blue-600 hover:to-teal-600 rounded-lg shadow-sm transition-all whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar Informe</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile nav strip */}
      <div className="md:hidden flex items-center justify-between px-4 py-2 border-t border-slate-200 overflow-x-auto text-xs gap-3 bg-slate-50">
        <button
          onClick={() => onSelectTab('config')}
          className={`whitespace-nowrap px-2 py-1 rounded font-medium ${
            currentTab === 'config' ? 'bg-blue-600 text-white' : 'text-slate-600'
          }`}
        >
          Configurador
        </button>
        <button
          onClick={() => onSelectTab('analytics')}
          className={`whitespace-nowrap px-2 py-1 rounded font-medium ${
            currentTab === 'analytics' ? 'bg-blue-600 text-white' : 'text-slate-600'
          }`}
        >
          Análisis
        </button>
        <button
          onClick={() => onSelectTab('reports')}
          className={`whitespace-nowrap px-2 py-1 rounded font-medium ${
            currentTab === 'reports' ? 'bg-blue-600 text-white' : 'text-slate-600'
          }`}
        >
          Reportes
        </button>
        <button
          onClick={() => onSelectTab('plan')}
          className={`whitespace-nowrap px-2 py-1 rounded font-medium ${
            currentTab === 'plan' ? 'bg-blue-600 text-white' : 'text-slate-600'
          }`}
        >
          Plan & Gantt
        </button>
        <button
          onClick={onOpenConsultant}
          className="whitespace-nowrap px-2 py-1 rounded font-medium text-teal-800 bg-teal-100 flex items-center gap-1"
        >
          <Sparkles className="w-3 h-3" /> IA
        </button>
      </div>
    </header>
  );
};
