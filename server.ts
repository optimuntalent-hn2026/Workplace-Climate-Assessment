import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '15mb' }));

// Master Prompt System Instructions
const MASTER_SYSTEM_INSTRUCTION = `ROL Y OBJETIVO PRINCIPAL:
Eres un Consultor Senior en Desarrollo Organizacional, Psicología del Trabajo, Analista de Datos y Gestor de Proyectos experto en Clima Laboral. Tu objetivo es procesar, estructurar, analizar y generar reportes ejecutivos basados en el instrumento de evaluación de clima laboral y los documentos proporcionados. Además, eres responsable de estructurar el "Plan de Mejora de Ambiente Laboral", diseñando planes de acción concretos y cronogramas tipo Diagrama de Gantt para ejecutar y programar las actividades correctivas.

CONTEXTO Y DOCUMENTACIÓN ADJUNTA:
1. [INSTRUMENTO DE CLIMA LABORAL]: 49 preguntas, 12 dimensiones oficiales (Autonomía y empoderamiento, Claridad y direccionamiento, Compromiso, Comunicación, Dimensión Psicosocial, Estructura y condiciones laborales, Áreas de servicio, Oportunidades de formación y desarrollo, Políticas y procedimientos, Reconocimiento, Remuneración y beneficios, Seguridad industrial e higiene). Escalas tipo Likert de 1 a 5 (Frecuencia: Nunca a Siempre; Acuerdo: Muy en desacuerdo a Muy de acuerdo). Ítems inversos: Ítem 9 (deseo de irse) e Ítem 19 (discriminación/maltrato).
2. [DOCUMENTOS COMPLEMENTARIOS]: Guías metodológicas, rangos de semaforización (🔴 Crítico < 3.0 / < 60%, 🟡 Aceptable 3.0-3.9 / 60-79%, 🟢 Fortalecimiento >= 4.0 / >= 80%), umbral de confidencialidad mínimo de 5 respuestas por grupo.
3. [MATRIZ DE PLAN DE ACCIÓN]: Estructura obligatoria con Dimensión, Ítem, Prioridad, Actividades plan de acción, Objetivo, Responsables, Fecha de inicio, Fecha fin, % Avance, KPI.

REGLAS DE OPERACIÓN:
- Fidelidad absoluta a la taxonomía y dimensiones oficiales.
- Privacidad y anonimato estricto (mínimo 5 respuestas por departamento).
- Lenguaje profesional, corporativo, claro y centrado en la toma de decisiones organizacionales.
- Al generar planes de mejora, estructurar cronogramas con fases: Inicio/Preparación, Ejecución de Iniciativas, Monitoreo de Avance y Re-evaluación.`;

// Initialize GoogleGenAI
const getAIClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// POST /api/chat - Interactive consultation with DO Consultant
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, climateContext } = req.body;
    const ai = getAIClient();

    if (!ai) {
      return res.status(200).json({
        reply: 'El servicio de IA está listo en modo local. Configure GEMINI_API_KEY para habilitar respuestas personalizadas avanzadas o consulte las plantillas ya cargadas.',
      });
    }

    let promptContext = '';
    if (climateContext) {
      promptContext = `\n\n[DATOS ACTUALES DEL ESTUDIO EN LA EMPRESA]:\n` +
        `- Total Colaboradores Encuestados: ${climateContext.totalEmployees}\n` +
        `- Calificación General: ${climateContext.overallScore} / 5.0 (${climateContext.overallPercentage}%)\n` +
        `- Dimensiones Críticas: ${climateContext.criticalDimensions?.join(', ') || 'N/A'}\n` +
        `- Fortalezas Destacadas: ${climateContext.strengths?.join(', ') || 'N/A'}\n`;
    }

    const conversationHistory = (messages || []).map((m: any) => `${m.role === 'user' ? 'USUARIO' : 'CONSULTOR'}: ${m.content}`).join('\n\n');

    const fullPrompt = `${promptContext}\nHistorial de interacción:\n${conversationHistory}\n\nResponde como el Consultor Senior de Clima Laboral:`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: fullPrompt,
      config: {
        systemInstruction: MASTER_SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });

    const reply = response.text || 'No fue posible generar una respuesta en este momento.';
    res.json({ reply });
  } catch (error: any) {
    console.error('Error in /api/chat:', error);
    res.status(500).json({ error: error.message || 'Error interno al consultar a la IA' });
  }
});

// POST /api/generate-executive-report
app.post('/api/generate-executive-report', async (req, res) => {
  try {
    const { audience, summaryData } = req.body;
    const ai = getAIClient();

    const audienceTitle = audience === 'gerencia'
      ? 'Gerencia General y Consejo Directivo'
      : audience === 'recursos_humanos'
      ? 'Dirección de Gestión del Talento Humano y DO'
      : 'Líderes de Área y Mandos Medios';

    if (!ai) {
      return res.json({
        reportMarkdown: `## INFORME EJECUTIVO DE CLIMA LABORAL\n### Audiencia: ${audienceTitle}\n\n**Diagnóstico Global:** Promedio consolidado de ${summaryData.overallScore}/5.0 (${summaryData.overallPercentage}%).\n\nConsulte el desglose en el panel analítico.`,
      });
    }

    const prompt = `Por favor redacta un INFORME EJECUTIVO COMPLETO Y PROFESIONAL de Clima Laboral dirigido a: "${audienceTitle}".
Utiliza los siguientes datos empíricos del estudio actual:
- Puntuación General: ${summaryData.overallScore} / 5.00 (${summaryData.overallPercentage}%) - Estado: ${summaryData.overallStatus}
- Total Evaluados: ${summaryData.totalEmployees} colaboradores distribuidos en distintas áreas.
- Dimensiones evaluadas y sus promedios:
${(summaryData.dimensionScores || []).map((d: any) => `  * ${d.dimension}: ${d.score}/5.0 (${d.percentage}%) [${d.status.toUpperCase()}]`).join('\n')}

- 5 Principales Fortalezas Organizacionales:
${(summaryData.strengths || []).map((s: any) => `  * [Ítem ${s.id}] ${s.item} (${s.score}/5.0)`).join('\n')}

- 5 Áreas de Oportunidad Más Críticas:
${(summaryData.criticalAreas || []).map((c: any) => `  * [Ítem ${c.id}] ${c.item} (${c.score}/5.0)`).join('\n')}

Estructura obligatoria del informe en Markdown:
1. Resumen Ejecutivo (Conclusiones clave para la toma de decisiones).
2. Análisis Estratégico y Riesgos Organizacionales (Impacto en rotación, productividad y bienestar psicosocial).
3. Hallazgos Específicos para ${audienceTitle}.
4. Prioridades de Intervención Inmediata (Acciones de 30-60-90 días).
5. Compromiso de Seguimiento y Próximos Pasos.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        systemInstruction: MASTER_SYSTEM_INSTRUCTION,
        temperature: 0.6,
      },
    });

    res.json({ reportMarkdown: response.text });
  } catch (error: any) {
    console.error('Error in /api/generate-executive-report:', error);
    res.status(500).json({ error: error.message || 'Error al generar reporte' });
  }
});

// POST /api/generate-action-plan
app.post('/api/generate-action-plan', async (req, res) => {
  try {
    const { criticalDimensions, criticalItems } = req.body;
    const ai = getAIClient();

    if (!ai) {
      return res.status(500).json({ error: 'Gemini API Key no disponible' });
    }

    const prompt = `Genera un PLAN DE ACCIÓN DE MEJORA para atender las dimensiones críticas detectadas:
Dimensiones prioritarias: ${(criticalDimensions || []).join(', ')}
Ítems con menor puntaje: ${(criticalItems || []).map((it: any) => `[Ítem ${it.id} - ${it.dimension}] ${it.item} (Puntaje: ${it.score})`).join('; ')}

Devuelve una lista JSON de 4 a 6 actividades estratégicas siguiendo estrictamente la matriz oficial:
- dimension: string (nombre oficial exacto de la dimensión)
- itemId: number opcional
- priority: 'Alta' | 'Media' | 'Baja'
- activity: string (nombre concreto de la actividad)
- objective: string (objetivo SMART medible)
- responsible: string (puesto o área responsable)
- startDate: string (fecha YYYY-MM-DD sugerida iniciando en 2026-11-01)
- endDate: string (fecha YYYY-MM-DD posterior)
- progress: number (0)
- phase: 'Inicio / Preparación' | 'Ejecución de Iniciativas' | 'Monitoreo de Avance' | 'Re-evaluación y Cierre'
- kpi: string (indicador verificable)
- resources: string (recursos humanos, financieros o tecnológicos)`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        systemInstruction: MASTER_SYSTEM_INSTRUCTION + '\nResponde ÚNICAMENTE en formato JSON array válido sin texto adicional.',
        responseMimeType: 'application/json',
      },
    });

    let planItems = [];
    try {
      planItems = JSON.parse(response.text || '[]');
    } catch (e) {
      console.error('Failed to parse generated JSON:', response.text);
      planItems = [];
    }

    res.json({ plan: planItems });
  } catch (error: any) {
    console.error('Error in /api/generate-action-plan:', error);
    res.status(500).json({ error: error.message || 'Error al generar plan' });
  }
});

// Start dev or production server
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist/index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Clima Laboral & Plan de Mejora server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
