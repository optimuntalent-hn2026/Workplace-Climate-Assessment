import { SurveyItem, DimensionInfo, ActionPlanItem, EmployeeResponse } from '../types/climate';

export const DIMENSIONES_OFICIALES: DimensionInfo[] = [
  {
    id: 'autonomia',
    name: 'Autonomía y empoderamiento',
    shortName: 'Autonomía',
    color: '#0284c7', // Sky Blue
    lightColor: '#e0f2fe',
    itemRange: [1, 4],
    description: 'Nivel de delegación, toma de decisiones, confianza de jefaturas y tolerancia constructiva al error.',
    scaleType: 'frecuencia',
    focusArea: 'Liderazgo & Gestión'
  },
  {
    id: 'claridad',
    name: 'Claridad y direccionamiento',
    shortName: 'Claridad Estratégica',
    color: '#2563eb', // Royal Blue
    lightColor: '#dbeafe',
    itemRange: [5, 8],
    description: 'Alineación estratégica, claridad de metas del proceso, objetivos del puesto y descriptores de cargo.',
    scaleType: 'acuerdo',
    focusArea: 'Estrategia & Organización'
  },
  {
    id: 'compromiso',
    name: 'Compromiso',
    shortName: 'Compromiso',
    color: '#4f46e5', // Indigo
    lightColor: '#e0e7ff',
    itemRange: [9, 12],
    description: 'Sentido de pertenencia, retención laboral, diversidad/inclusión y colaboración transversal.',
    scaleType: 'acuerdo',
    focusArea: 'Cultura & Retención'
  },
  {
    id: 'comunicacion',
    name: 'Comunicación',
    shortName: 'Comunicación',
    color: '#0d9488', // Deep Teal
    lightColor: '#ccfbf1',
    itemRange: [13, 16],
    description: 'Ambiente de confianza para expresarse, comunicación intra e interdepartamental y canales institucionales.',
    scaleType: 'acuerdo',
    focusArea: 'Flujo de Información'
  },
  {
    id: 'psicosocial',
    name: 'Dimensión Psicosocial',
    shortName: 'Psicosocial & Bienestar',
    color: '#7c3aed', // Purple / Violet
    lightColor: '#ede9fe',
    itemRange: [17, 20],
    description: 'Gestión del estrés laboral, balance vida-trabajo, prevención del hostigamiento/maltrato y salud mental.',
    scaleType: 'frecuencia',
    focusArea: 'Salud Ocupacional & Bienestar'
  },
  {
    id: 'estructura',
    name: 'Estructura y condiciones laborales',
    shortName: 'Estructura & Condiciones',
    color: '#059669', // Emerald Green
    lightColor: '#d1fae5',
    itemRange: [21, 24],
    description: 'Materiales y herramientas, seguridad física de instalaciones, ergonomía y espacios de desconexión.',
    scaleType: 'acuerdo',
    focusArea: 'Infraestructura & Recursos'
  },
  {
    id: 'servicios',
    name: 'Áreas de servicio',
    shortName: 'Áreas de Servicio',
    color: '#0891b2', // Cyan
    lightColor: '#cffafe',
    itemRange: [25, 29],
    description: 'Calidad de soporte interno: Clínica empresarial, Recursos Humanos, Finanzas, TI y Equipo Gerencial.',
    scaleType: 'acuerdo',
    focusArea: 'Soporte Interno'
  },
  {
    id: 'formacion',
    name: 'Oportunidades de formación y desarrollo',
    shortName: 'Formación & Desarrollo',
    color: '#d97706', // Amber Gold
    lightColor: '#fef3c7',
    itemRange: [30, 33],
    description: 'Planes de carrera y sucesión, programas de capacitación, transparencia de vacantes y pertinencia de la DNC.',
    scaleType: 'acuerdo',
    focusArea: 'Desarrollo de Talento'
  },
  {
    id: 'politicas',
    name: 'Políticas y procedimientos',
    shortName: 'Políticas & Normas',
    color: '#475569', // Slate
    lightColor: '#f1f5f9',
    itemRange: [34, 37],
    description: 'Justicia disciplinaria, identificación con visión/valores, acceso al reglamento y apego a normas.',
    scaleType: 'frecuencia',
    focusArea: 'Gobernanza & Cumplimiento'
  },
  {
    id: 'reconocimiento',
    name: 'Reconocimiento',
    shortName: 'Reconocimiento',
    color: '#ea580c', // Warm Orange
    lightColor: '#ffedd5',
    itemRange: [38, 41],
    description: 'Valoración del esfuerzo extraordinario, estabilidad por antigüedad, celebraciones y retroalimentación oportuna.',
    scaleType: 'frecuencia',
    focusArea: 'Recompensa & Agradecimiento'
  },
  {
    id: 'remuneracion',
    name: 'Remuneración y beneficios',
    shortName: 'Remuneración & Beneficios',
    color: '#e11d48', // Rose / Red
    lightColor: '#ffe4e6',
    itemRange: [42, 44],
    description: 'Equidad interna salarial, paquete de beneficios adicionales y competitividad salarial de mercado.',
    scaleType: 'acuerdo',
    focusArea: 'Compensación Total'
  },
  {
    id: 'seguridad',
    name: 'Seguridad industrial e higiene',
    shortName: 'Seguridad & Higiene',
    color: '#16a34a', // Bright Green
    lightColor: '#dcfce7',
    itemRange: [45, 49],
    description: 'Promoción de salud integral, higiene de servicios sanitarios, EPP, señalética de evacuación y simulacros.',
    scaleType: 'acuerdo',
    focusArea: 'Seguridad e Higiene'
  }
];

export const ITEMS_OFICIALES: SurveyItem[] = [
  // 1. Autonomía y empoderamiento
  {
    id: 1,
    dimension: 'Autonomía y empoderamiento',
    item: 'En la compañía se promueve el empoderamiento para la toma de decisiones y proporciona un ambiente de riesgos controlado en el que los errores son parte de un aprendizaje',
    scaleType: 'frecuencia'
  },
  {
    id: 2,
    dimension: 'Autonomía y empoderamiento',
    item: 'Mis ideas y propuestas de innovación son escuchadas y tomadas en cuenta por mi jefe inmediato',
    scaleType: 'frecuencia'
  },
  {
    id: 3,
    dimension: 'Autonomía y empoderamiento',
    item: 'Mi jefe inmediato transmite confianza en mis competencias para el desempeño de mis labores',
    scaleType: 'frecuencia'
  },
  {
    id: 4,
    dimension: 'Autonomía y empoderamiento',
    item: 'Conozco los indicadores de desempeño bajo mi responsabilidad y doy la rendición de cuentas de su cumplimiento',
    scaleType: 'frecuencia'
  },

  // 2. Claridad y direccionamiento
  {
    id: 5,
    dimension: 'Claridad y direccionamiento',
    item: 'Comprendo y estoy comprometido con los objetivos estratégicos de la compañía',
    scaleType: 'acuerdo'
  },
  {
    id: 6,
    dimension: 'Claridad y direccionamiento',
    item: 'Comprendo y estoy comprometido con los objetivos y metas del proceso al que pertenezco.',
    scaleType: 'acuerdo'
  },
  {
    id: 7,
    dimension: 'Claridad y direccionamiento',
    item: 'Tengo definidos mis objetivos específicos del puesto y estoy comprometido con el cumplimiento de ellos',
    scaleType: 'acuerdo'
  },
  {
    id: 8,
    dimension: 'Claridad y direccionamiento',
    item: 'Mi perfil de puesto está bien explicado y tengo el respectivo descriptor a mi alcance',
    scaleType: 'acuerdo'
  },

  // 3. Compromiso
  {
    id: 9,
    dimension: 'Compromiso',
    item: 'Si fuera mi decisión, me iría de la compañía dentro de los próximos 2 años',
    scaleType: 'acuerdo',
    isInverted: true,
    notes: 'Ítem inverso: Calificación invertida en cálculo para reflejar fidelidad y retención.'
  },
  {
    id: 10,
    dimension: 'Compromiso',
    item: 'Te sientes orgulloso de pertenecer a la organización y mi trabajo contribuye a los objetivos',
    scaleType: 'acuerdo'
  },
  {
    id: 11,
    dimension: 'Compromiso',
    item: 'La compañía promueve la diversidad e inclusión y me siento partícipe de estas iniciativas',
    scaleType: 'acuerdo'
  },
  {
    id: 12,
    dimension: 'Compromiso',
    item: 'Brindo apoyo a otros procesos con los que tengo relación y busco crear sinergia',
    scaleType: 'acuerdo'
  },

  // 4. Comunicación
  {
    id: 13,
    dimension: 'Comunicación',
    item: 'En la compañía se promueve un ambiente de confianza para poder hacer consultas, sugerencias y expresar mis incomodidades',
    scaleType: 'acuerdo'
  },
  {
    id: 14,
    dimension: 'Comunicación',
    item: 'La comunicación dentro de mi proceso es asertiva y efectiva',
    scaleType: 'acuerdo'
  },
  {
    id: 15,
    dimension: 'Comunicación',
    item: 'La comunicación entre procesos es asertiva y efectiva',
    scaleType: 'acuerdo'
  },
  {
    id: 16,
    dimension: 'Comunicación',
    item: 'Los canales de comunicación organizacionales están bien definidos y estoy informado de los cambios en tiempo y forma por estos medios',
    scaleType: 'acuerdo'
  },

  // 5. Dimensión Psicosocial
  {
    id: 17,
    dimension: 'Dimensión Psicosocial',
    item: 'La organización se preocupa por mi grado de estrés y me facilita medios y herramientas para gestionarlo',
    scaleType: 'frecuencia'
  },
  {
    id: 18,
    dimension: 'Dimensión Psicosocial',
    item: 'La compañía me brinda un equilibrio de vida familiar y laboral que me permite enfocarme en mis objetivos personales y laborales',
    scaleType: 'frecuencia'
  },
  {
    id: 19,
    dimension: 'Dimensión Psicosocial',
    item: 'En mi área de trabajo, hay personas que discriminan, tratan mal o le faltan el respeto a sus compañeras/os o subordinadas/os',
    scaleType: 'frecuencia',
    isInverted: true,
    notes: 'Ítem inverso: Menor frecuencia de maltrato equivale a mayor puntuación de clima positivo.'
  },
  {
    id: 20,
    dimension: 'Dimensión Psicosocial',
    item: 'A través de la clínica empresarial se promueve y brinda charlas sobre salud mental y su importancia en el trabajo',
    scaleType: 'frecuencia'
  },

  // 6. Estructura y condiciones laborales
  {
    id: 21,
    dimension: 'Estructura y condiciones laborales',
    item: 'Cuento con los materiales, equipo y herramientas necesarias para realizar mi trabajo.',
    scaleType: 'acuerdo'
  },
  {
    id: 22,
    dimension: 'Estructura y condiciones laborales',
    item: 'El área de trabajo donde laboro es segura y con pocas posibilidades de accidentes.',
    scaleType: 'acuerdo'
  },
  {
    id: 23,
    dimension: 'Estructura y condiciones laborales',
    item: 'Mi área de trabajo cumple con las condiciones ambientales, ergonómicas y con iluminación adecuada',
    scaleType: 'acuerdo'
  },
  {
    id: 24,
    dimension: 'Estructura y condiciones laborales',
    item: 'Dispongo de espacios habilitados para liberar mi estrés y recuperar mi rendimiento',
    scaleType: 'acuerdo'
  },

  // 7. Áreas de servicio
  {
    id: 25,
    dimension: 'Áreas de servicio',
    item: 'El personal de la clínica empresarial brinda un servicio y atención médica de calidad humana (Aplica solo para ES)',
    scaleType: 'acuerdo'
  },
  {
    id: 26,
    dimension: 'Áreas de servicio',
    item: 'El equipo de Recursos Humanos atiende las solicitudes de los colaboradores y brinda soluciones en tiempo y forma',
    scaleType: 'acuerdo'
  },
  {
    id: 27,
    dimension: 'Áreas de servicio',
    item: 'El departamento de Finanzas brinda un servicio y atención de calidad a todos sus clientes internos',
    scaleType: 'acuerdo'
  },
  {
    id: 28,
    dimension: 'Áreas de servicio',
    item: 'El equipo de TI resuelve las solicitudes de sus usuarios brindando un soporte eficiente',
    scaleType: 'acuerdo'
  },
  {
    id: 29,
    dimension: 'Áreas de servicio',
    item: 'El equipo Gerencial de acuerdo al protocolo 1, 2, 3, está a disposición de los colaboradores para atender sus inquietudes',
    scaleType: 'acuerdo'
  },

  // 8. Oportunidades de formación y desarrollo
  {
    id: 30,
    dimension: 'Oportunidades de formación y desarrollo',
    item: 'La compañía cuenta con planes de carrera y sucesión que garantizan el crecimiento profesional',
    scaleType: 'acuerdo'
  },
  {
    id: 31,
    dimension: 'Oportunidades de formación y desarrollo',
    item: 'Los programas de formación que proporciona la compañía se aseguran del desarrollo de mis competencias laborales',
    scaleType: 'acuerdo'
  },
  {
    id: 32,
    dimension: 'Oportunidades de formación y desarrollo',
    item: 'Las plazas vacantes en la Compañía son comunicadas y tengo acceso a participar en los procesos de selección',
    scaleType: 'acuerdo'
  },
  {
    id: 33,
    dimension: 'Oportunidades de formación y desarrollo',
    item: 'La Detección de necesidades de capacitación (DNC) son tomadas de manera efectiva y apegadas al Descriptor de puesto que desempeño',
    scaleType: 'acuerdo'
  },

  // 9. Políticas y procedimientos
  {
    id: 34,
    dimension: 'Políticas y procedimientos',
    item: 'Los procesos disciplinarios se aplican de manera equitativa y apegado al reglamento interno',
    scaleType: 'frecuencia'
  },
  {
    id: 35,
    dimension: 'Políticas y procedimientos',
    item: 'Conozco la misión, visión y valores de la compañía, están visibles para todos los colaboradores y me identifico con ellos',
    scaleType: 'frecuencia'
  },
  {
    id: 36,
    dimension: 'Políticas y procedimientos',
    item: 'Es de mi conocimiento y fácil acceso el reglamento interno de la compañía',
    scaleType: 'frecuencia'
  },
  {
    id: 37,
    dimension: 'Políticas y procedimientos',
    item: 'Me apego a las políticas y procedimientos',
    scaleType: 'frecuencia'
  },

  // 10. Reconocimiento
  {
    id: 38,
    dimension: 'Reconocimiento',
    item: 'Se reconoce el esfuerzo por milla extra por parte de la compañía',
    scaleType: 'frecuencia'
  },
  {
    id: 39,
    dimension: 'Reconocimiento',
    item: 'La compañía promueve estabilidad laboral y se reconoce mis años de servicio',
    scaleType: 'frecuencia'
  },
  {
    id: 40,
    dimension: 'Reconocimiento',
    item: 'Las celebraciones y actividades de fechas especiales (día del padre, madre, navidad) que realiza la compañía son satisfactorias',
    scaleType: 'frecuencia'
  },
  {
    id: 41,
    dimension: 'Reconocimiento',
    item: 'Recibo feedback de mi gestión de parte de mi jefe inmediato y celebramos los logros alcanzados',
    scaleType: 'frecuencia'
  },

  // 11. Remuneración y beneficios
  {
    id: 42,
    dimension: 'Remuneración y beneficios',
    item: 'Considero que mi salario es adecuado y justo a las tareas que me corresponden',
    scaleType: 'acuerdo'
  },
  {
    id: 43,
    dimension: 'Remuneración y beneficios',
    item: 'El paquete de beneficios adicionales que brinda la compañía es adecuado a mis necesidades y es competitivo comparado con el de otras compañías',
    scaleType: 'acuerdo'
  },
  {
    id: 44,
    dimension: 'Remuneración y beneficios',
    item: 'La compañía busca mantener salarios competitivos y actualizados comparados con puestos similares en otras empresas del rubro',
    scaleType: 'acuerdo'
  },

  // 12. Seguridad industrial e higiene
  {
    id: 45,
    dimension: 'Seguridad industrial e higiene',
    item: 'La compañía promueve programas y actividades que garanticen la salud física y psicológica de los colaboradores',
    scaleType: 'acuerdo'
  },
  {
    id: 46,
    dimension: 'Seguridad industrial e higiene',
    item: 'Las instalaciones sanitarias de la empresa son adecuadas y limpias.',
    scaleType: 'acuerdo'
  },
  {
    id: 47,
    dimension: 'Seguridad industrial e higiene',
    item: 'Las herramientas e insumos de seguridad que la compañía proporciona garantizan un ambiente libre de accidentes laborales',
    scaleType: 'acuerdo'
  },
  {
    id: 48,
    dimension: 'Seguridad industrial e higiene',
    item: 'Las señalizaciones de ruta de escape y puntos de encuentro están definidos y conozco su ubicación',
    scaleType: 'acuerdo'
  },
  {
    id: 49,
    dimension: 'Seguridad industrial e higiene',
    item: 'Recibo charlas de seguridad industrial y realizo simulacros de manera programada',
    scaleType: 'acuerdo'
  }
];

export const ESCALAS_TEXTO = {
  frecuencia: ['1: Nunca', '2: Pocas veces', '3: Regularmente', '4: La mayoría de veces', '5: Siempre'],
  acuerdo: ['1: Muy en desacuerdo', '2: En desacuerdo', '3: Neutral', '4: De acuerdo', '5: Muy de acuerdo']
};

export const DEPARTAMENTOS_OFICIALES = [
  'Operaciones & Producción',
  'Comercial & Ventas',
  'Tecnología e Infraestructura TI',
  'Administración y Finanzas',
  'Gestión del Talento Humano',
  'Calidad y Procesos',
  'Auditoría Interna' // Special case: < 5 answers to demonstrate privacy lock
];

// Helper to generate realistic sample responses for 85 employees
export function generarMuestraCorporativa(): EmployeeResponse[] {
  const departmentsConfig = [
    { name: 'Operaciones & Producción', count: 28, baseBias: 3.5, role: 'Operativo' as const },
    { name: 'Comercial & Ventas', count: 18, baseBias: 3.7, role: 'Administrativo' as const },
    { name: 'Tecnología e Infraestructura TI', count: 14, baseBias: 4.1, role: 'Administrativo' as const },
    { name: 'Administración y Finanzas', count: 12, baseBias: 3.8, role: 'Administrativo' as const },
    { name: 'Gestión del Talento Humano', count: 9, baseBias: 4.3, role: 'Jefatura / Mando Medio' as const },
    { name: 'Calidad y Procesos', count: 8, baseBias: 3.9, role: 'Administrativo' as const },
    { name: 'Auditoría Interna', count: 3, baseBias: 3.6, role: 'Administrativo' as const } // Intentionally 3 respondents (< 5 threshold)
  ];

  const seniorityOptions: ('<1 año' | '1-3 años' | '3-5 años' | '>5 años')[] = ['<1 año', '1-3 años', '3-5 años', '>5 años'];
  const responses: EmployeeResponse[] = [];
  let empCounter = 101;

  for (const dep of departmentsConfig) {
    for (let i = 0; i < dep.count; i++) {
      const answers: Record<number, number> = {};
      const individualVariation = (Math.sin(empCounter * 17) * 0.4);

      ITEMS_OFICIALES.forEach(item => {
        let dimFactor = 0;
        // Introduce realistic company climate variations:
        // Psicosocial & Remuneracion tend to be lower in industry
        if (item.dimension === 'Remuneración y beneficios') dimFactor = -0.9;
        else if (item.dimension === 'Dimensión Psicosocial') dimFactor = -0.6;
        else if (item.dimension === 'Reconocimiento') dimFactor = -0.4;
        else if (item.dimension === 'Autonomía y empoderamiento') dimFactor = +0.2;
        else if (item.dimension === 'Claridad y direccionamiento') dimFactor = +0.5;
        else if (item.dimension === 'Seguridad industrial e higiene') dimFactor = +0.4;

        // Specific items: Item 15 (cross-process communication) typically lower
        if (item.id === 15) dimFactor -= 0.5;
        // Item 30 (planes de carrera) typically lower
        if (item.id === 30) dimFactor -= 0.7;

        let rawVal = Math.round(dep.baseBias + dimFactor + individualVariation + ((i % 3) - 1) * 0.3);
        if (rawVal < 1) rawVal = 1;
        if (rawVal > 5) rawVal = 5;

        // Note: For inverted items in raw responses, if the person has high satisfaction,
        // they answer 1 or 2 (low intention to leave, no discrimination)
        if (item.isInverted) {
          rawVal = 6 - rawVal;
        }

        answers[item.id] = rawVal;
      });

      responses.push({
        id: `EMP-${empCounter++}`,
        department: dep.name,
        seniority: seniorityOptions[i % seniorityOptions.length],
        gender: i % 2 === 0 ? 'F' : 'M',
        roleCategory: i === 0 ? 'Gerencial' : (i < 3 ? 'Jefatura / Mando Medio' : dep.role),
        answers,
        submittedAt: '2026-10-10'
      });
    }
  }

  return responses;
}

// Initial action plan strictly matching Document 2 structure
export const PLANES_ACCION_INICIALES: ActionPlanItem[] = [
  {
    id: 'ACT-01',
    dimension: 'Remuneración y beneficios',
    itemId: 44,
    priority: 'Alta',
    activity: 'Estudio de Equidad Salarial Interna y Benchmark Salarial con Empresas del Sector',
    objective: 'Actualizar las bandas salariales para garantizar competitividad de mercado y equidad interna en puestos clave.',
    responsible: 'Gerencia de Gestión del Talento & Dirección Financiera',
    startDate: '2026-11-01',
    endDate: '2026-12-15',
    progress: 35,
    phase: 'Inicio / Preparación',
    kpi: 'Índice de Competitividad Salarial (Compa-Ratio) >= 95% y revisión del 100% de descriptores.',
    resources: 'Consultoría externa de compensaciones salariales y presupuesto aprobado de RRHH.'
  },
  {
    id: 'ACT-02',
    dimension: 'Dimensión Psicosocial',
    itemId: 17,
    priority: 'Alta',
    activity: 'Programa Integral de Desconexión Digital, Manejo del Estrés y Clínica de Salud Mental',
    objective: 'Implementar protocolos de desconexión fuera de horario laboral y talleres vivenciales de resiliencia y salud mental.',
    responsible: 'Jefatura de Salud Ocupacional & Clínica Empresarial',
    startDate: '2026-11-15',
    endDate: '2027-01-30',
    progress: 20,
    phase: 'Ejecución de Iniciativas',
    kpi: 'Reducción de incidentes por fatiga mental en 40% y asistencia > 85% de colaboradores.',
    resources: 'Plataforma de bienestar psicológico, psicólogos ocupacionales y salas de pausa activa.'
  },
  {
    id: 'ACT-03',
    dimension: 'Oportunidades de formación y desarrollo',
    itemId: 30,
    priority: 'Alta',
    activity: 'Estructuración del Mapa de Carrera, Matriz de Competencias y Plan de Sucesión',
    objective: 'Publicar rutas de crecimiento técnico y gerencial para dar visibilidad clara de desarrollo profesional a los colaboradores.',
    responsible: 'Desarrollo Organizacional & Líderes de Procesos',
    startDate: '2026-12-01',
    endDate: '2027-02-28',
    progress: 10,
    phase: 'Ejecución de Iniciativas',
    kpi: 'Cobertura del 100% de áreas con descriptores de carrera y 60% de vacantes cubiertas por promoción interna.',
    resources: 'Software de gestión de competencias y talleres de mapeo de puestos.'
  },
  {
    id: 'ACT-04',
    dimension: 'Comunicación',
    itemId: 15,
    priority: 'Media',
    activity: 'Mesas de Trabajo de Sinergia Interprocesos y Protocolo de Acuerdos de Nivel de Servicio (SLA Internos)',
    objective: 'Erradicar silos organizacionales y mejorar la asertividad y tiempos de respuesta en la comunicación entre departamentos.',
    responsible: 'Comité de Calidad y Procesos & Jefaturas de Área',
    startDate: '2026-11-20',
    endDate: '2027-01-15',
    progress: 45,
    phase: 'Ejecución de Iniciativas',
    kpi: 'Cumplimiento de SLAs internos >= 90% y aumento de satisfacción en evaluación interdepartamental.',
    resources: 'Plataforma de tickets y facilitación de mesas de negociación interdepartamental.'
  },
  {
    id: 'ACT-05',
    dimension: 'Reconocimiento',
    itemId: 41,
    priority: 'Media',
    activity: 'Academia de Liderazgo Consciente: Programa de Feedback Continuo 1 a 1 y Reconocimiento de Milla Extra',
    objective: 'Capacitar a mandos medios en técnicas de retroalimentación constructiva quincenal y reconocimiento de méritos extraordinarios.',
    responsible: 'Gerencia General & Gestión del Talento Humano',
    startDate: '2027-01-10',
    endDate: '2027-03-20',
    progress: 0,
    phase: 'Ejecución de Iniciativas',
    kpi: '100% de jefaturas certificadas en feedback efectivo y registro bimestral de reconocimientos por área.',
    resources: 'Programa de formación ejecutiva y kit de reconocimiento institucional.'
  },
  {
    id: 'ACT-06',
    dimension: 'Dimensión Psicosocial',
    itemId: 19,
    priority: 'Alta',
    activity: 'Campaña Tolerancia Cero al Acoso, Discriminación y Fortalecimiento del Comité de Ética y Canal de Denuncias',
    objective: 'Garantizar un entorno de respeto irrestricto, confidencialidad total y respuesta expedita ante conductas inapropiadas.',
    responsible: 'Comité de Ética & Oficial de Cumplimiento',
    startDate: '2026-11-05',
    endDate: '2026-12-20',
    progress: 60,
    phase: 'Inicio / Preparación',
    kpi: '100% de casos canalizados en < 72h con resolución y divulgación del protocolo de convivencia.',
    resources: 'Línea ética anónima digital y material gráfico de concientización.'
  },
  {
    id: 'ACT-07',
    dimension: 'Claridad y direccionamiento',
    itemId: 8,
    priority: 'Baja',
    activity: 'Auditoría y Actualización de Manuales de Organización y Descriptores de Puesto',
    objective: 'Asegurar que cada colaborador tenga acceso digital inmediato a su perfil de cargo con KPIs y responsabilidades vigentes.',
    responsible: 'Gestión del Talento & Jefes Inmediatos',
    startDate: '2027-02-01',
    endDate: '2027-03-31',
    progress: 0,
    phase: 'Monitoreo de Avance',
    kpi: '100% de colaboradores con descriptor firmado y disponible en portal corporativo.',
    resources: 'Portal del empleado y asesoría en diseño organizacional.'
  },
  {
    id: 'ACT-08',
    dimension: 'Seguridad industrial e higiene',
    itemId: 49,
    priority: 'Media',
    activity: 'Jornadas de Simulacros Programados y Certificación de Brigadas de Emergencia',
    objective: 'Asegurar que el personal conozca rutas de escape, uso de extintores y primeros auxilios conforme a normativas de higiene laboral.',
    responsible: 'Comisión Mixta de Higiene y Seguridad Ocupacional',
    startDate: '2027-03-01',
    endDate: '2027-04-15',
    progress: 0,
    phase: 'Monitoreo de Avance',
    kpi: 'Tiempo de evacuación < 3 minutos y 100% de brigadistas capacitados.',
    resources: 'Equipos de simulación y apoyo del cuerpo de bomberos local.'
  },
  {
    id: 'ACT-09',
    dimension: 'Autonomía y empoderamiento',
    itemId: 1,
    priority: 'Media',
    activity: 'Re-evaluación Pulso de Clima Laboral y Medición del Impacto de las Intervenciones',
    objective: 'Evaluar la efectividad del Plan de Mejora mediante un pulso de clima de 15 ítems críticos y ajuste de acciones.',
    responsible: 'Equipo Consultor de DO & Dirección General',
    startDate: '2027-04-15',
    endDate: '2027-05-15',
    progress: 0,
    phase: 'Re-evaluación y Cierre',
    kpi: 'Incremento de al menos +0.4 puntos en el promedio general del clima laboral.',
    resources: 'Plataforma de encuesta digital y analistas de datos.'
  }
];
