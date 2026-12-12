import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, X, Bot, User, Copy, Check, RefreshCw, MessageSquare } from 'lucide-react';
import { OptimumTalentLogo } from './OptimumTalentLogo';
import { EmployeeResponse } from '../types/climate';
import { analyzeClimateResponses } from '../utils/climateAnalytics';

interface AIConsultantModalProps {
  isOpen: boolean;
  onClose: () => void;
  responses: EmployeeResponse[];
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export const AIConsultantModal: React.FC<AIConsultantModalProps> = ({
  isOpen,
  onClose,
  responses,
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `¡Hola! Soy tu Consultor Senior en Desarrollo Organizacional y Clima Laboral. He analizado el instrumento oficial de 49 ítems y los datos consolidados de tu empresa.

¿En qué puedo orientarte hoy? Puedo ayudarte a:
1. Interpretar las dimensiones críticas y riesgos de rotación.
2. Formular planes de acción con indicadores KPI medibles.
3. Programar talleres de liderazgo y sinergia interdepartamental.
4. Redactar comunicados oficiales para la Gerencia o los Colaboradores.`,
    },
  ]);
  const [input, setInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const stats = analyzeClimateResponses(responses);

  const quickPrompts = [
    '¿Cómo atender el estrés y sobrecarga del Ítem 17?',
    'Estrategias para mejorar la comunicación interprocesos (Ítem 15)',
    'Plan de acción para compensaciones y beneficios (Ítems 42-44)',
    '¿Cómo estructurar planes de carrera y sucesión para el Ítem 30?',
    'Redactar comunicado de lanzamiento de resultados a colaboradores',
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || isLoading) return;

    const newMessages: Message[] = [...messages, { role: 'user', content: text.trim() }];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const climateContext = {
        totalEmployees: stats.totalEmployees,
        overallScore: stats.overallScore,
        overallPercentage: stats.overallPercentage,
        criticalDimensions: stats.criticalAreas.map((c) => `${c.dimension} (Ítem ${c.id})`),
        strengths: stats.strengths.map((s) => `${s.dimension} (Ítem ${s.id})`),
      };

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages,
          climateContext,
        }),
      });

      if (!res.ok) throw new Error('Error al conectar con el asistente');
      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply || 'He procesado tu consulta. ¿Deseas profundizar en algún KPI o fase específica?',
        },
      ]);
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'No fue posible conectar con el servidor en este momento. Por favor verifica la conexión o intenta con otra consulta.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full h-[85vh] flex flex-col border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <OptimumTalentLogo size="sm" showText={false} variant="dark" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold">Consultor Senior en DO · Optimun Talent</h3>
                <span className="text-[10px] bg-teal-500/30 text-teal-300 font-mono px-1.5 py-0.2 rounded">
                  Gemini 3.8 Flash
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Workplace Climate Assessment by Optimun Talent · 49 Reactivos Oficiales
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Climate Brief Pill Strip */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex items-center justify-between text-xs text-slate-600 shrink-0">
          <div className="flex items-center gap-2">
            <span>Contexto Empresa: <strong>{stats.totalEmployees} empleados</strong></span>
            <span aria-hidden="true">·</span>
            <span>Promedio: <strong className="font-mono text-slate-900">{stats.overallScore.toFixed(2)}/5.0</strong></span>
          </div>
          <span className="text-[11px] text-slate-400">Umbral confidencialidad activo</span>
        </div>

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3 ${
                m.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {m.role === 'assistant' && (
                <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-xl p-3.5 text-xs sm:text-sm leading-relaxed relative group ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white rounded-tr-none'
                    : 'bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200/60'
                }`}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>

                {m.role === 'assistant' && (
                  <button
                    onClick={() => handleCopy(m.content, idx)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-slate-700 bg-white/80 rounded transition-opacity"
                    title="Copiar texto"
                  >
                    {copiedIdx === idx ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                )}
              </div>

              {m.role === 'user' && (
                <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center text-white shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-slate-100 border border-slate-200/60 rounded-xl p-3 text-xs text-slate-500 flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                <span>El Consultor de DO está analizando la solicitud...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Pills */}
        <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/50 flex items-center gap-1.5 overflow-x-auto text-[11px] shrink-0">
          <span className="text-slate-400 font-medium whitespace-nowrap">Sugerencias:</span>
          {quickPrompts.map((q, i) => (
            <button
              key={i}
              onClick={() => handleSendMessage(q)}
              className="px-2.5 py-1 bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-600 text-slate-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-3 bg-white border-t border-slate-200 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Haz una consulta de DO, planes de acción o análisis psicométrico..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
