import React, { useState, useEffect } from 'react';
import { AuthSession } from './types/auth';
import { getCurrentSession, setAuthSession, getStoredClients, MASTER_ADMIN_CREDENTIALS } from './utils/authStore';
import { AdminPortal } from './components/AdminPortal';
import { ClientPortal } from './components/ClientPortal';
import { PortalAuth } from './components/PortalAuth';
import { EmployeeSurveyView } from './components/EmployeeSurveyView';
import { EmployeeResponse } from './types/climate';
import { generarMuestraCorporativa } from './data/instrumentoOficial';
import { useFirebase } from './contexts/FirebaseContext';
import { Lock } from 'lucide-react';

export type PortalType = 'admin' | 'client' | 'survey';

function detectPortalFromUrl(): PortalType {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const search = window.location.search.toLowerCase();

  if (path.includes('encuesta') || hash.includes('encuesta') || search.includes('token=')) {
    return 'survey';
  }
  if (path.includes('admin') || hash.includes('admin')) {
    return 'admin';
  }
  return 'client';
}

function getUrlToken(): string {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('token') || '';
}

export default function App() {
  const { authReady, firebaseUser, isMasterAdmin, cloudClients, cloudLoaded, signOutFirebase } = useFirebase();
  const [currentPortal, setCurrentPortal] = useState<PortalType>(() => detectPortalFromUrl());
  const [session, setSession] = useState<AuthSession | null>(() => getCurrentSession());
  const [responses, setResponses] = useState<EmployeeResponse[]>(() => generarMuestraCorporativa());
  const [surveyToken, setSurveyToken] = useState<string>(() => getUrlToken());

  // Listen to browser navigation (back/forward or URL changes)
  useEffect(() => {
    const handleUrlChange = () => {
      const portal = detectPortalFromUrl();
      setCurrentPortal(portal);
      setSurveyToken(getUrlToken());
    };

    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, []);

  // Automatically hydrate portal session when Firebase Auth resolves
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified || !firebaseUser.email) return;
    const emailLower = firebaseUser.email.toLowerCase();

    if (currentPortal === 'admin' && isMasterAdmin && session?.user.role !== 'master_admin') {
      const adminSession: AuthSession = {
        user: {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || MASTER_ADMIN_CREDENTIALS.name,
          email: firebaseUser.email,
          role: 'master_admin',
          avatarUrl: firebaseUser.photoURL || undefined,
        },
        token: `firebase-admin-${firebaseUser.uid}`,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      };
      setSession(adminSession);
      setAuthSession(adminSession);
    } else if (currentPortal === 'client' && cloudLoaded && session === null) {
      const matched =
        cloudClients.find((c) => c.email.toLowerCase() === emailLower || c.ownerUid === firebaseUser.uid) ||
        (isMasterAdmin ? cloudClients[0] : undefined);
      if (matched) {
        const clientSession: AuthSession = {
          user: {
            id: firebaseUser.uid,
            name: matched.contactName,
            email: matched.email,
            role: 'client',
            companyName: matched.companyName,
            clientId: matched.id,
            avatarUrl: matched.avatarUrl || firebaseUser.photoURL || undefined,
          },
          token: `firebase-client-${firebaseUser.uid}`,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        };
        setSession(clientSession);
        setAuthSession(clientSession);
      }
    }
  }, [authReady, firebaseUser, isMasterAdmin, currentPortal, cloudLoaded, cloudClients, session]);

  // Update browser URL when portal changes
  const switchPortal = (newPortal: PortalType, specificClientId?: string, token?: string) => {
    setCurrentPortal(newPortal);
    let targetPath = '/cliente';
    if (newPortal === 'admin') {
      targetPath = '/admin';
    } else if (newPortal === 'survey') {
      targetPath = token ? `/encuesta?token=${token}` : '/encuesta';
    }

    try {
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    } catch (e) {
      window.location.hash = targetPath;
    }

    if (token) {
      setSurveyToken(token);
    }

    if (newPortal === 'client' && specificClientId) {
      const clients = cloudClients.length > 0 ? cloudClients : getStoredClients();
      const targetClient = clients.find((c) => c.id === specificClientId);
      if (targetClient) {
        const clientSession: AuthSession = {
          user: {
            id: targetClient.id,
            name: targetClient.contactName,
            email: targetClient.email,
            role: 'client',
            companyName: targetClient.companyName,
            clientId: targetClient.id,
            avatarUrl: targetClient.avatarUrl,
          },
          token: `client-token-${Date.now()}`,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        };
        setSession(clientSession);
        setAuthSession(clientSession);
      }
    }
  };

  const handleLoginSuccess = (newSession: AuthSession) => {
    setSession(newSession);
    setAuthSession(newSession);
  };

  const handleLogout = async () => {
    setSession(null);
    setAuthSession(null);
    if (firebaseUser) {
      try {
        await signOutFirebase();
      } catch (e) {
        console.error('Error signing out of Firebase:', e);
      }
    }
  };

  const handleRegenerateData = () => {
    setResponses(generarMuestraCorporativa());
  };

  // 1. Employee Survey View (/encuesta or token invitation)
  if (currentPortal === 'survey') {
    return (
      <div className="relative">
        {/* Floating Quick Switcher to return to Admin or Client */}
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 bg-slate-900/90 border border-slate-700 backdrop-blur-md px-3 py-2 rounded-xl text-xs text-white shadow-2xl">
          <span className="text-[11px] text-slate-400 font-medium">Modo de Vista:</span>
          <button
            onClick={() => switchPortal('admin')}
            className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold rounded-lg border border-amber-500/40 text-[11px] transition-colors cursor-pointer"
          >
            /admin
          </button>
          <button
            onClick={() => switchPortal('client')}
            className="px-2.5 py-1 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 font-bold rounded-lg border border-blue-500/40 text-[11px] transition-colors cursor-pointer"
          >
            /cliente
          </button>
        </div>

        <EmployeeSurveyView
          initialToken={surveyToken}
          onExit={() => switchPortal('client')}
        />
      </div>
    );
  }

  // Determine if session matches currently selected portal
  const isAuthenticatedForCurrentPortal =
    session !== null &&
    ((currentPortal === 'admin' && session.user.role === 'master_admin') ||
      (currentPortal === 'client' && session.user.role === 'client'));

  // If not authenticated for this portal, render the portal's login view
  if (!isAuthenticatedForCurrentPortal) {
    return (
      <div className="relative">
        {/* Portal switcher helper at the top */}
        <div className="bg-slate-950 border-b border-slate-800 text-[11px] text-slate-400 px-4 py-1.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Workplace Climate Assessment by Optimun Talent</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => switchPortal('client')}
              className={`hover:text-white transition-colors cursor-pointer ${
                currentPortal === 'client' ? 'text-teal-400 font-bold' : ''
              }`}
            >
              Portal Clientes (/cliente)
            </button>
            <span>·</span>
            <button
              onClick={() => switchPortal('survey')}
              className="hover:text-white transition-colors text-blue-400 cursor-pointer"
            >
              Cuestionario Colaborador (/encuesta)
            </button>
          </div>
        </div>

        <PortalAuth
          portal={currentPortal}
          onLoginSuccess={handleLoginSuccess}
          onSwitchPortal={(p) => switchPortal(p)}
        />

        <button
          type="button"
          onClick={() => switchPortal(currentPortal === 'admin' ? 'client' : 'admin')}
          aria-label={currentPortal === 'admin' ? 'Ir a Portal Clientes' : 'Acceso restringido'}
          title={currentPortal === 'admin' ? 'Volver a /cliente' : 'Acceso restringido'}
          className={`fixed bottom-4 right-4 z-50 p-2.5 rounded-full border backdrop-blur-md shadow-lg transition-all cursor-pointer ${
            currentPortal === 'admin'
              ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30'
              : 'bg-slate-900/80 border-slate-700/80 text-slate-400 hover:text-white hover:border-slate-500'
          }`}
        >
          <Lock className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // Master Admin Portal View (/admin)
  if (currentPortal === 'admin' && session?.user.role === 'master_admin') {
    return (
      <AdminPortal
        onLogout={handleLogout}
        onNavigateToClientPortal={(clientId) => switchPortal('client', clientId)}
        responses={responses}
        onRegenerateData={handleRegenerateData}
      />
    );
  }

  // Client Corporate Portal View (/cliente)
  return (
    <ClientPortal
      session={session!}
      onLogout={handleLogout}
      responses={responses}
      onRegenerateData={handleRegenerateData}
      onNavigateToAdmin={() => switchPortal('admin')}
    />
  );
}
