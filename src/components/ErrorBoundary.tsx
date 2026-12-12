import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, ShieldAlert } from 'lucide-react';
import { FirestoreErrorInfo } from '../firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
  parsedFirestoreError: FirestoreErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
    parsedFirestoreError: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    let parsed: FirestoreErrorInfo | null = null;
    try {
      const candidate = JSON.parse(error.message);
      if (candidate && typeof candidate.operationType === 'string' && 'authInfo' in candidate) {
        parsed = candidate as FirestoreErrorInfo;
      }
    } catch {
      parsed = null;
    }

    return {
      hasError: true,
      errorMessage: error.message || 'Ha ocurrido un error inesperado.',
      parsedFirestoreError: parsed,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ hasError: false, errorMessage: '', parsedFirestoreError: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      const fsErr = this.state.parsedFirestoreError;
      const isQuotaError =
        this.state.errorMessage.includes('Quota exceeded') ||
        this.state.errorMessage.includes('resource-exhausted');

      return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 text-white">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-400 flex items-center justify-center">
              {fsErr ? <ShieldAlert className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
            </div>

            <div>
              <h2 className="text-lg font-bold text-white">
                {isQuotaError
                  ? 'Límite diario de Firestore alcanzado'
                  : fsErr
                  ? 'Error de permisos o sincronización en Firestore'
                  : 'Ocurrió un problema en la aplicación'}
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {isQuotaError
                  ? 'Se alcanzó la cuota gratuita diaria de Firestore (se restablece a la medianoche hora del Pacífico).'
                  : fsErr
                  ? `Operación "${fsErr.operationType}" sobre "${fsErr.path || 'recurso'}" rechazada: ${fsErr.error}`
                  : this.state.errorMessage}
              </p>
            </div>

            {fsErr && (
              <div className="p-3 bg-slate-900/70 border border-slate-700 rounded-xl text-[11px] font-mono text-slate-400 space-y-1">
                <div>Usuario Auth: {fsErr.authInfo.email || 'No autenticado'}</div>
                <div>Verificado: {String(Boolean(fsErr.authInfo.emailVerified))}</div>
              </div>
            )}

            <button
              type="button"
              onClick={this.handleReload}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reintentar / Recargar</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
