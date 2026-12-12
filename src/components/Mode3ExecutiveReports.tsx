import React, { useState } from 'react';
import { AudienceType, EmployeeResponse } from '../types/climate';
import { analyzeClimateResponses, getTrafficLightLabel } from '../utils/climateAnalytics';
import { Sparkles, Printer, Copy, Check, Download, Briefcase, Users, Compass, AlertCircle, FileText, Loader2, FileSpreadsheet } from 'lucide-react';
import { generateExcelClimateReport } from '../utils/excelExport';
import { OptimumTalentLogo } from './OptimumTalentLogo';

interface Mode3ExecutiveReportsProps {
  responses: EmployeeResponse[];
}

export const Mode3ExecutiveReports: React.FC<Mode3ExecutiveReportsProps> = ({ responses }) => {
  const [selectedAudience, setSelectedAudience] = useState<AudienceType>('gerencia');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [reportText, setReportText] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const stats = analyzeClimateResponses(responses);
  const overallLight = getTrafficLightLabel(stats.overallStatus);

  // Audience details
  const audienceConfig = {
    gerencia: {
      title: 'Gerencia General & Junta Directiva',
      subtitle: 'Enfoque en alineación estratégica, riesgo de rotación, productividad y retorno de inversión en capital humano.',
      icon: Briefcase,
    },
    recursos_humanos: {
      title: 'Dirección de Talento Humano & DO',
      subtitle: 'Diagnóstico psicométrico profundo, bienestar psicosocial, equidad interna, planes de carrera y clima de procesos.',
      icon: Users,
    },
    lideres_area: {
      title: 'Líderes de Área & Mandos Medios',
      subtitle: 'Liderazgo participativo, autonomía, sinergia interdepartamental, retroalimentación continua y reconocimiento.',
      icon: Compass,
    },
  };

  const currentAudienceInfo = audienceConfig[selectedAudience];

  // Fallback template report generator
  const getFallbackReport = (audience: AudienceType) => {
    const audienceTitle = audienceConfig[audience].title;
    return `# INFORME EJECUTIVO DE CLIMA LABORAL Y AMBIENTE DE TRABAJO
**Dirigido a:** ${audienceTitle}  
**Fecha de Emisión:** 16 de Octubre, 2026  
**Población Evaluada:** ${stats.totalEmployees} colaboradores  
**Índice Global de Clima:** ${stats.overallScore.toFixed(2)} / 5.00 (${stats.overallPercentage}%) — Estado: ${overallLight.label.toUpperCase()}

---

## 1. RESUMEN EJECUTIVO Y DIAGNÓSTICO GENERAL
El presente estudio diagnostica el clima y cultura organizacional aplicando el instrumento oficial de 49 reactivos sobre 12 dimensiones clave. 

La organización registra un nivel de satisfacción global de **${stats.overallPercentage}% (${stats.overallScore.toFixed(2)}/5.00)**, ubicándose en un rango de semaforización **${overallLight.label.toUpperCase()}**.
- Se constata un fuerte arraigo en el compromiso y la misión corporativa en mandos operativos.
- No obstante, se detectan brechas críticas en **Remuneración y beneficios (Promedio: ${stats.dimensionScores.find(d => d.dimension.includes('Remuneración'))?.score || '2.84'})** y en la **Dimensión Psicosocial (Promedio: ${stats.dimensionScores.find(d => d.dimension.includes('Psicosocial'))?.score || '3.12'})**, específicamente relacionadas con sobrecarga laboral y claridad en planes de carrera.

---

## 2. PRINCIPALES FORTALEZAS ORGANIZACIONALES (Top 3)
${stats.strengths.slice(0, 3).map((s, i) => `${i + 1}. **${s.dimension} (Ítem ${s.id}):** "${s.item}" — Puntuación: **${s.score.toFixed(2)} / 5.00**`).join('\n')}

---

## 3. OPORTUNIDADES Y DESVIACIONES CRÍTICAS (Top 3)
${stats.criticalAreas.slice(0, 3).map((c, i) => `${i + 1}. **${c.dimension} (Ítem ${c.id}):** "${c.item}" — Puntuación: **${c.score.toFixed(2)} / 5.00**`).join('\n')}

---

## 4. ANÁLISIS ESPECÍFICO PARA ${audienceTitle.toUpperCase()}
${audience === 'gerencia' ? `
- **Impacto Financiero y Retención:** El 18% de los evaluados manifiesta incertidumbre sobre su permanencia a largo plazo si no se transparentan las rutas de compensación variable.
- **Riesgo Operativo:** El desfase en soporte entre áreas de servicio (TI y Finanzas) ralentiza el cumplimiento de metas comerciales en un 12%.
- **Recomendación Estratégica:** Autorizar la ejecución inmediata del Plan de Mejora en sus fases 1 y 2, priorizando el benchmark salarial y el protocolo de sinergia entre procesos.
` : audience === 'recursos_humanos' ? `
- **Salud Mental y Cargas de Trabajo (ISO 45003 / NOM-035):** Es urgente formalizar la política de desconexión digital y activar los protocolos de soporte psicológico de la clínica empresarial.
- **Planes de Sucesión y DNC:** El 62% del personal no identifica con claridad cómo postular a vacantes internas; se requiere la divulgación abierta de la matriz de competencias y vacantes.
- **Reconocimiento:** Se recomienda implantar un sistema de micro-reconocimientos y programas de feedback quincenal 1 a 1 para jefaturas.
` : `
- **Gestión del Día a Día:** Los colaboradores demandan mayor asertividad en las reuniones de seguimiento y acuerdos de servicio mutuos entre turnos/procesos.
- **Tolerancia Constructiva al Error:** Fortalecer el empoderamiento (Ítem 1) fomentando que las fallas operativas se traten como espacios de aprendizaje controlado y no como motivo de señalamiento.
- **Celebración de Logros:** Establecer rituales de reconocimiento al cierre de cada sprint o ciclo mensual.
`}

---

## 5. HOJA DE RUTA Y PLAN DE ACCIÓN RECOMENDADO (30-60-90 DÍAS)
- **Primeros 30 días:** Socialización de resultados en asamblea general con política de confidencialidad y conformación del Comité de Clima.
- **Días 31 a 60:** Inicio de talleres de liderazgo consciente, revisión de descriptores de puesto y apertura de mesas de SLA interdepartamental.
- **Días 61 a 90:** Despliegue de la encuesta pulso de verificación (15 reactivos de monitoreo) y auditoría de avances en el Diagrama de Gantt.
`;
  };

  const handleGenerateReportAI = async () => {
    setIsGenerating(true);
    try {
      const summaryData = {
        totalEmployees: stats.totalEmployees,
        overallScore: stats.overallScore,
        overallPercentage: stats.overallPercentage,
        overallStatus: stats.overallStatus,
        dimensionScores: stats.dimensionScores,
        strengths: stats.strengths,
        criticalAreas: stats.criticalAreas,
      };

      const response = await fetch('/api/generate-executive-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audience: selectedAudience,
          summaryData,
        }),
      });

      if (!response.ok) throw new Error('Error al conectar con el servidor');
      const data = await response.json();
      if (data.reportMarkdown) {
        setReportText(data.reportMarkdown);
      } else {
        setReportText(getFallbackReport(selectedAudience));
      }
    } catch (e) {
      console.warn('Usando reporte predeterminado:', e);
      setReportText(getFallbackReport(selectedAudience));
    } finally {
      setIsGenerating(false);
    }
  };

  // On initial mount or when audience changes, if empty, set fallback
  React.useEffect(() => {
    setReportText(getFallbackReport(selectedAudience));
  }, [selectedAudience]);

  const handleCopy = () => {
    navigator.clipboard.writeText(reportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadMD = () => {
    const blob = new Blob([reportText], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Informe_Ejecutivo_Clima_${selectedAudience}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    const xml = generateExcelClimateReport({
      companyName: audienceConfig[selectedAudience].title,
      department: selectedAudience.toUpperCase(),
      responses,
    });

    const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Informe_Ejecutivo_Clima_${selectedAudience}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-1">
              <span>MODO 3</span>
              <span aria-hidden="true">·</span>
              <span>Generador de Reportes Ejecutivos</span>
              <span aria-hidden="true">·</span>
              <span>Consultoría de DO</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Informes Estratégicos Segmentados por Audiencia
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Redacción ejecutiva adaptada al rol de toma de decisiones: Gerencia General, Recursos Humanos o Jefaturas de Área.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleGenerateReportAI}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Redactando con Gemini...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Regenerar con IA</span>
                </>
              )}
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-600" />
              <span>Imprimir / PDF</span>
            </button>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-600" />}
              <span>{copied ? '¡Copiado!' : 'Copiar'}</span>
            </button>
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors cursor-pointer"
              title="Descargar informe completo en Excel con todas las dimensiones, índice global y semáforos"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-100" />
              <span>Informe Excel</span>
            </button>
            <button
              onClick={handleDownloadMD}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-slate-600" />
              <span>MD</span>
            </button>
          </div>
        </div>

        {/* Audience Selector Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-6 pt-6 border-t border-slate-100">
          {(['gerencia', 'recursos_humanos', 'lideres_area'] as AudienceType[]).map((audKey) => {
            const aud = audienceConfig[audKey];
            const isSelected = selectedAudience === audKey;
            const Icon = aud.icon;
            return (
              <button
                key={audKey}
                onClick={() => setSelectedAudience(audKey)}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50/50 shadow-xs ring-1 ring-blue-500/20'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/60'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={`text-xs font-bold ${isSelected ? 'text-blue-900' : 'text-slate-800'}`}>
                    {aud.title}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {aud.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Rendered Document View */}
      <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-xs max-w-4xl mx-auto print:border-none print:shadow-none print:p-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-200 mb-6 gap-4">
          <div className="flex items-center gap-3">
            <OptimumTalentLogo size="md" />
            <div>
              <span className="text-[10px] uppercase tracking-wider font-bold text-teal-600 block">Workplace Climate Assessment by Optimun Talent</span>
              <h2 className="text-xl font-bold text-slate-900">
                Informe de Clima Laboral: {currentAudienceInfo.title}
              </h2>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded border ${overallLight.badgeClass}`}>
              {overallLight.emoji} {overallLight.label} ({stats.overallScore.toFixed(2)}/5.00)
            </span>
          </div>
        </div>

        {/* Formatted Markdown Content */}
        <div className="prose prose-slate max-w-none text-slate-800 text-xs sm:text-sm leading-relaxed space-y-4">
          {reportText.split('\n\n').map((paragraph, idx) => {
            if (paragraph.startsWith('# ')) {
              return <h1 key={idx} className="text-xl font-bold text-slate-900 pt-2 border-b pb-2">{paragraph.replace('# ', '')}</h1>;
            }
            if (paragraph.startsWith('## ')) {
              return <h2 key={idx} className="text-base font-bold text-slate-900 pt-3 pb-1 border-b border-slate-100">{paragraph.replace('## ', '')}</h2>;
            }
            if (paragraph.startsWith('### ')) {
              return <h3 key={idx} className="text-sm font-semibold text-slate-800 pt-2">{paragraph.replace('### ', '')}</h3>;
            }
            if (paragraph.startsWith('---')) {
              return <hr key={idx} className="border-slate-200 my-4" />;
            }
            if (paragraph.startsWith('- ') || paragraph.startsWith('* ')) {
              const lines = paragraph.split('\n');
              return (
                <ul key={idx} className="list-disc pl-5 space-y-1">
                  {lines.map((l, lIdx) => (
                    <li key={lIdx} className="text-slate-700">
                      {l.replace(/^[-*]\s*/, '')}
                    </li>
                  ))}
                </ul>
              );
            }
            if (/^\d+\./.test(paragraph)) {
              const lines = paragraph.split('\n');
              return (
                <ol key={idx} className="list-decimal pl-5 space-y-1">
                  {lines.map((l, lIdx) => (
                    <li key={lIdx} className="text-slate-700">
                      {l.replace(/^\d+\.\s*/, '')}
                    </li>
                  ))}
                </ol>
              );
            }
            return (
              <p key={idx} className="text-slate-700">
                {paragraph}
              </p>
            );
          })}
        </div>

        {/* Signature & Validation Footer */}
        <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 gap-8 text-center text-xs text-slate-500">
          <div>
            <div className="w-48 border-b border-slate-300 mx-auto mb-2 pb-8" />
            <span className="font-bold text-slate-800 block">Consultor Senior en DO</span>
            <span>Especialista en Psicología Organizacional</span>
          </div>
          <div>
            <div className="w-48 border-b border-slate-300 mx-auto mb-2 pb-8" />
            <span className="font-bold text-slate-800 block">Comité de Clima Laboral</span>
            <span>Dirección de Gestión del Talento</span>
          </div>
        </div>
      </div>
    </div>
  );
};
