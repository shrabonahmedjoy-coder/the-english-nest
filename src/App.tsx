/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useCallback, useEffect, useState } from 'react';
import { AchievementsPage } from './components/AchievementsPage';
import { AdmissionFormView } from './components/AdmissionFormView';
import { BatchDetailPage } from './components/BatchDetailPage';
import { OwnerDashboard } from './components/dashboard/OwnerDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { Navbar } from './components/Navbar';
import { NoticesPage } from './components/NoticesPage';
import { StudentPortal } from './components/StudentPortal';
import {
  AppStoreProvider,
  OWNER_SECRET_ROUTE_CODE,
  parseOwnerRoute,
  useAppStore,
} from './services/store';
import { AdmissionFormSubmission, AppView } from './types';

function resolveInitialView(): AppView {
  if (typeof window === 'undefined') return 'landing';
  const route = parseOwnerRoute(window.location.pathname);
  return route.isOwnerRoute ? 'owner-dashboard' : 'landing';
}

function resolveInitialBypassAuth(): boolean {
  if (typeof window === 'undefined') return false;
  const route = parseOwnerRoute(window.location.pathname);
  return Boolean(route.isOwnerRoute && route.code === OWNER_SECRET_ROUTE_CODE);
}

function AppContent() {
  const { logoutOwner } = useAppStore();
  const [currentView, setCurrentView] = useState<AppView>(resolveInitialView);
  const [bypassAuthForCode, setBypassAuthForCode] = useState<boolean>(resolveInitialBypassAuth);
  const [previousView, setPreviousView] = useState<AppView>('landing');
  const [preselectedClass, setPreselectedClass] = useState<string>('');
  const [editingSubmission, setEditingSubmission] = useState<AdmissionFormSubmission | null>(null);
  const [selectedDetailBatchId, setSelectedDetailBatchId] = useState<string>('ssc-27');

  const evaluateOwnerRoute = useCallback(() => {
    const route = parseOwnerRoute(window.location.pathname);
    if (!route.isOwnerRoute) return;

    const hasBypassCode = route.code === OWNER_SECRET_ROUTE_CODE;
    setBypassAuthForCode(hasBypassCode);
    setCurrentView('owner-dashboard');
    if (!hasBypassCode && window.location.pathname !== route.basePath) {
      window.history.replaceState(null, '', route.basePath);
    }
  }, []);

  useEffect(() => {
    evaluateOwnerRoute();
    const handlePopState = () => {
      const route = parseOwnerRoute(window.location.pathname);
      if (route.isOwnerRoute) {
        evaluateOwnerRoute();
      } else {
        setCurrentView('landing');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [evaluateOwnerRoute]);

  const openAdmissionForm = (
    classLabel = '',
    existingSubmission: AdmissionFormSubmission | null = null,
  ) => {
    setPreviousView(currentView === 'admission-form' ? 'landing' : currentView);
    setPreselectedClass(classLabel);
    setEditingSubmission(existingSubmission);
    setCurrentView('admission-form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigate = (view: AppView) => {
    if (view === 'admission-form') {
      openAdmissionForm('');
      return;
    }
    if (view === 'landing' && parseOwnerRoute(window.location.pathname).isOwnerRoute) {
      window.history.replaceState(null, '', '/');
    }
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOwnerLogout = async () => {
    setBypassAuthForCode(false);
    await logoutOwner();
    window.history.replaceState(null, '', '/');
    setCurrentView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openBatchDetail = (batchId: string) => {
    setSelectedDetailBatchId(batchId);
    setCurrentView('batch-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showOwnerDashboard = currentView === 'owner-dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {!showOwnerDashboard && (
        <Navbar
          currentView={currentView}
          onNavigate={navigate}
          onOpenNotices={() => navigate('notices')}
        />
      )}

      {currentView === 'landing' && (
        <LandingPage
          onOpenAdmissionForm={(cls) => openAdmissionForm(cls || '')}
          onOpenNotices={() => navigate('notices')}
          onOpenAchievements={() => navigate('achievements')}
          onOpenBatchDetail={openBatchDetail}
        />
      )}

      {currentView === 'batch-detail' && (
        <BatchDetailPage
          batchId={selectedDetailBatchId}
          onSelectBatch={openBatchDetail}
          onBack={() => navigate('landing')}
          onOpenAdmissionForm={(cls) => openAdmissionForm(cls || '')}
        />
      )}

      {currentView === 'notices' && (
        <NoticesPage
          onBack={() => navigate('landing')}
          onOpenAchievements={() => navigate('achievements')}
        />
      )}

      {currentView === 'achievements' && (
        <AchievementsPage
          onBack={() => navigate('landing')}
          onOpenNotices={() => navigate('notices')}
        />
      )}

      {currentView === 'admission-form' && (
        <AdmissionFormView
          preselectedClass={preselectedClass}
          initialSubmission={editingSubmission}
          onBack={() => navigate(previousView)}
        />
      )}

      {currentView === 'student-portal' && (
        <StudentPortal
          onBack={() => navigate('landing')}
          onOpenAdmissionForm={(cls) => openAdmissionForm(cls || '')}
        />
      )}

      {showOwnerDashboard && (
        <OwnerDashboard
          bypassAuthForCode={bypassAuthForCode}
          onBackToSite={() => navigate('landing')}
          onLogout={handleOwnerLogout}
          onOpenAdmissionForm={(cls, existing) =>
            openAdmissionForm(cls || '', existing || null)
          }
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppStoreProvider>
        <AppContent />
      </AppStoreProvider>
    </ErrorBoundary>
  );
}
