import { EmployeeResponse, SurveyItem, DimensionScore, ItemScore, DepartmentMetric, TrafficLight } from '../types/climate';
import { ITEMS_OFICIALES, DIMENSIONES_OFICIALES } from '../data/instrumentoOficial';

export const ANONYMITY_THRESHOLD = 5;

export function getTrafficLight(score: number): TrafficLight {
  if (score < 3.0) return 'critico';
  if (score < 4.0) return 'aceptable';
  return 'fortalecimiento';
}

export function getTrafficLightLabel(light: TrafficLight): { label: string; badgeClass: string; colorHex: string; emoji: string } {
  switch (light) {
    case 'critico':
      return { label: 'Crítico', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200', colorHex: '#e11d48', emoji: '🔴' };
    case 'aceptable':
      return { label: 'Aceptable', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200', colorHex: '#d97706', emoji: '🟡' };
    case 'fortalecimiento':
      return { label: 'Fortalecimiento', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200', colorHex: '#059669', emoji: '🟢' };
  }
}

// Compute adjusted score for an item answer (handling inversions)
export function getAdjustedScore(item: SurveyItem, rawScore: number): number {
  if (!rawScore || rawScore < 1 || rawScore > 5) return 3;
  if (item.isInverted) {
    return 6 - rawScore;
  }
  return rawScore;
}

// Compute statistics across responses
export function analyzeClimateResponses(responses: EmployeeResponse[]) {
  if (responses.length === 0) {
    return {
      totalEmployees: 0,
      overallScore: 0,
      overallPercentage: 0,
      overallStatus: 'aceptable' as TrafficLight,
      dimensionScores: [] as DimensionScore[],
      itemScores: [] as ItemScore[],
      strengths: [] as ItemScore[],
      criticalAreas: [] as ItemScore[],
      departmentMetrics: [] as DepartmentMetric[],
    };
  }

  const itemsMap = new Map<number, SurveyItem>(ITEMS_OFICIALES.map(it => [it.id, it]));

  // Calculate Item Scores
  const itemScores: ItemScore[] = ITEMS_OFICIALES.map(item => {
    let sum = 0;
    let count = 0;

    for (const r of responses) {
      const raw = r.answers[item.id];
      if (raw !== undefined) {
        sum += getAdjustedScore(item, raw);
        count++;
      }
    }

    const avg = count > 0 ? Number((sum / count).toFixed(2)) : 0;
    const percentage = Number(((avg / 5) * 100).toFixed(1));

    return {
      id: item.id,
      dimension: item.dimension,
      item: item.item,
      score: avg,
      percentage,
      status: getTrafficLight(avg),
      isInverted: item.isInverted
    };
  });

  // Calculate Dimension Scores
  const dimensionScores: DimensionScore[] = DIMENSIONES_OFICIALES.map(dim => {
    const dimItems = itemScores.filter(it => it.dimension === dim.name);
    if (dimItems.length === 0) {
      return {
        dimension: dim.name,
        score: 0,
        percentage: 0,
        status: 'aceptable' as TrafficLight,
        itemCount: 0,
        standardDeviation: 0
      };
    }

    const avg = Number((dimItems.reduce((acc, it) => acc + it.score, 0) / dimItems.length).toFixed(2));
    const percentage = Number(((avg / 5) * 100).toFixed(1));

    // Standard deviation of item scores in this dimension
    const variance = dimItems.reduce((acc, it) => acc + Math.pow(it.score - avg, 2), 0) / dimItems.length;
    const stdDev = Number(Math.sqrt(variance).toFixed(2));

    return {
      dimension: dim.name,
      score: avg,
      percentage,
      status: getTrafficLight(avg),
      itemCount: dimItems.length,
      standardDeviation: stdDev
    };
  });

  // Overall Score
  const overallScore = Number((dimensionScores.reduce((acc, d) => acc + d.score, 0) / dimensionScores.length).toFixed(2));
  const overallPercentage = Number(((overallScore / 5) * 100).toFixed(1));
  const overallStatus = getTrafficLight(overallScore);

  // Top Strengths (Items with score >= 3.8 sorted descending)
  const sortedItems = [...itemScores].sort((a, b) => b.score - a.score);
  const strengths = sortedItems.slice(0, 5);
  // Critical Areas of Improvement (Items sorted ascending)
  const criticalAreas = [...itemScores].sort((a, b) => a.score - b.score).slice(0, 5);

  // Department Breakdown
  const deptGroups = new Map<string, EmployeeResponse[]>();
  for (const r of responses) {
    if (!deptGroups.has(r.department)) {
      deptGroups.set(r.department, []);
    }
    deptGroups.get(r.department)!.push(r);
  }

  const departmentMetrics: DepartmentMetric[] = [];
  deptGroups.forEach((deptResponses, deptName) => {
    const total = deptResponses.length;
    const meetsThreshold = total >= ANONYMITY_THRESHOLD;

    if (!meetsThreshold) {
      departmentMetrics.push({
        department: deptName,
        totalResponses: total,
        meetsAnonymityThreshold: false,
        overallScore: 0,
        dimensionScores: {}
      });
      return;
    }

    // Calculate department dimension scores
    const dimScores: Record<string, number> = {};
    let deptTotalScoreSum = 0;

    DIMENSIONES_OFICIALES.forEach(dim => {
      const dimItems = ITEMS_OFICIALES.filter(it => it.dimension === dim.name);
      let dimSum = 0;
      let count = 0;

      for (const resp of deptResponses) {
        for (const it of dimItems) {
          const raw = resp.answers[it.id];
          if (raw !== undefined) {
            dimSum += getAdjustedScore(it, raw);
            count++;
          }
        }
      }

      const avg = count > 0 ? Number((dimSum / count).toFixed(2)) : 0;
      dimScores[dim.name] = avg;
      deptTotalScoreSum += avg;
    });

    const deptOverall = Number((deptTotalScoreSum / DIMENSIONES_OFICIALES.length).toFixed(2));

    departmentMetrics.push({
      department: deptName,
      totalResponses: total,
      meetsAnonymityThreshold: true,
      overallScore: deptOverall,
      dimensionScores: dimScores
    });
  });

  return {
    totalEmployees: responses.length,
    overallScore,
    overallPercentage,
    overallStatus,
    dimensionScores,
    itemScores,
    strengths,
    criticalAreas,
    departmentMetrics
  };
}

// Convert items or plan to CSV format for export
export function exportItemsToCSV(items: SurveyItem[]): string {
  const headers = ['No.', 'Dimension', 'Item', 'Escala', 'Invertido', 'Notas'];
  const rows = items.map(it => [
    it.id,
    `"${it.dimension.replace(/"/g, '""')}"`,
    `"${it.item.replace(/"/g, '""')}"`,
    it.scaleType === 'frecuencia' ? 'Frecuencia (1: Nunca - 5: Siempre)' : 'Acuerdo (1: Muy en desacuerdo - 5: Muy de acuerdo)',
    it.isInverted ? 'SI' : 'NO',
    `"${(it.notes || '').replace(/"/g, '""')}"`
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

// Convert Action Plan to CSV matching Document 2 structure
export function exportActionPlanToCSV(plan: any[]): string {
  const headers = ['Dimension', 'Item', 'Prioridad', 'Actividades plan de accion', 'Objetivo', 'Responsables', 'Fecha de inicio', 'Fecha fin', '% Avance', 'KPI'];
  const rows = plan.map(a => [
    `"${(a.dimension || '').replace(/"/g, '""')}"`,
    a.itemId ? `Ítem ${a.itemId}` : 'General',
    a.priority,
    `"${(a.activity || '').replace(/"/g, '""')}"`,
    `"${(a.objective || '').replace(/"/g, '""')}"`,
    `"${(a.responsible || '').replace(/"/g, '""')}"`,
    a.startDate,
    a.endDate,
    `${a.progress}%`,
    `"${(a.kpi || '').replace(/"/g, '""')}"`
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

// Export Mermaid.js Gantt definition
export function exportGanttToMermaid(plan: any[]): string {
  let mermaid = `gantt
    title Cronograma de Implementacion - Plan de Mejora de Clima Laboral
    dateFormat YYYY-MM-DD
    axisFormat %b %d
`;

  const phases = ['Inicio / Preparación', 'Ejecución de Iniciativas', 'Monitoreo de Avance', 'Re-evaluación y Cierre'];

  phases.forEach(phase => {
    const items = plan.filter(p => p.phase === phase);
    if (items.length > 0) {
      mermaid += `\n    section ${phase}\n`;
      items.forEach((item, idx) => {
        const cleanTitle = item.activity.replace(/[:;#]/g, '-').slice(0, 45);
        mermaid += `    ${cleanTitle} :act${item.id.replace(/[^a-zA-Z0-9]/g, '')}, ${item.startDate}, ${item.endDate}\n`;
      });
    }
  });

  return mermaid;
}
