export type ScaleType = 'frecuencia' | 'acuerdo';

export interface SurveyItem {
  id: number;
  dimension: string;
  item: string;
  scaleType: ScaleType;
  isInverted?: boolean;
  notes?: string;
}

export interface DimensionInfo {
  id: string;
  name: string;
  shortName?: string;
  color?: string; // Distinct corporate brand color (HEX)
  lightColor?: string; // Light background tint (HEX)
  itemRange: [number, number];
  description: string;
  scaleType: ScaleType;
  focusArea: string;
}

export type TrafficLight = 'critico' | 'aceptable' | 'fortalecimiento';

export interface DimensionScore {
  dimension: string;
  score: number; // 1.0 to 5.0
  percentage: number; // 20% to 100%
  status: TrafficLight;
  itemCount: number;
  standardDeviation: number;
}

export interface ItemScore {
  id: number;
  dimension: string;
  item: string;
  score: number;
  percentage: number;
  status: TrafficLight;
  isInverted?: boolean;
}

export interface EmployeeResponse {
  id: string;
  department: string;
  seniority: '<1 año' | '1-3 años' | '3-5 años' | '>5 años';
  gender?: 'F' | 'M' | 'Prefiero no decir';
  roleCategory: 'Operativo' | 'Administrativo' | 'Jefatura / Mando Medio' | 'Gerencial';
  answers: Record<number, number>; // itemId -> score (1 to 5)
  submittedAt: string;
}

export interface DepartmentMetric {
  department: string;
  totalResponses: number;
  meetsAnonymityThreshold: boolean; // >= 5
  overallScore: number;
  dimensionScores: Record<string, number>;
}

export interface ActionPlanItem {
  id: string;
  dimension: string;
  itemId?: number;
  priority: 'Alta' | 'Media' | 'Baja';
  activity: string;
  objective: string;
  responsible: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  progress: number; // 0 to 100
  phase: 'Inicio / Preparación' | 'Ejecución de Iniciativas' | 'Monitoreo de Avance' | 'Re-evaluación y Cierre';
  kpi: string;
  resources: string;
}

export type AudienceType = 'gerencia' | 'recursos_humanos' | 'lideres_area';
