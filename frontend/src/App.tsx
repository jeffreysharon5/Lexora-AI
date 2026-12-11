import { useState, useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import type { NavTab } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import type { SystemStatusType } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { CasesView } from './components/CasesView';
import { NewCaseView } from './components/NewCaseView';
import { CaseWorkspaceView } from './components/CaseWorkspaceView';
import { CaseReportView } from './components/CaseReportView';
import { KnowledgeBaseView } from './components/KnowledgeBaseView';
import { SettingsView } from './components/SettingsView';
import { LegalChatAssistant } from './components/LegalChatAssistant';
import { fetchCases, fetchDashboardStats, fetchSystemHealth } from './services/api';
import type { CaseItem, CaseStats } from './services/api';
import { ToastProvider, useToast } from './context/ToastContext';

function MainApp() {
  const { showError, showWarning } = useToast();
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [stats, setStats] = useState<CaseStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Real System Status
  const [systemStatus, setSystemStatus] = useState<SystemStatusType>('connecting');
  const [statusTooltip, setStatusTooltip] = useState<string>('Connecting to local runtime...');
  const prevStatusRef = useRef<SystemStatusType>('connecting');

  const checkHealth = async () => {
    try {
      const data = await fetchSystemHealth();
      const ollama = data.ollama;

      if (ollama && (ollama.status === 'healthy' || (ollama.ollama_connected && ollama.models_ready))) {
        setSystemStatus('active');
        setStatusTooltip('Local engine and all required models connected and active');
      } else if (ollama && ollama.ollama_connected) {
        setSystemStatus('attention');
        const missing = Object.entries(ollama.configured_models || {})
          .filter(([_, m]) => !m.available)
          .map(([name]) => name);
        const tip = missing.length > 0 
          ? `Ollama connected, but required models missing: ${missing.join(', ')}`
          : 'Ollama is in degraded state';
        setStatusTooltip(tip);
        if (prevStatusRef.current === 'active') {
          showWarning('Attention Required', tip);
        }
      } else {
        setSystemStatus('attention');
        setStatusTooltip('Ollama service unreachable. Ensure Ollama is running.');
        if (prevStatusRef.current === 'active') {
          showWarning('Ollama Disconnected', 'Local AI engine is unavailable. Check that Ollama is running.');
        }
      }
      prevStatusRef.current = 'active';
    } catch (err: any) {
      setSystemStatus('offline');
      const tip = 'LEXORA backend is unavailable. Make sure the local application is running.';
      setStatusTooltip(tip);
      if (prevStatusRef.current !== 'offline') {
        showError('Backend Unavailable', tip);
      }
      prevStatusRef.current = 'offline';
    }
  };

  const loadData = async () => {
    try {
      const [casesData, statsData] = await Promise.all([
        fetchCases(),
        fetchDashboardStats(),
      ]);
      setCases(casesData);
      setStats(statsData);

      // Auto-select latest case if none selected
      if (!activeCaseId && casesData.length > 0) {
        setActiveCaseId(casesData[0].id);
      }
    } catch (err: any) {
      console.error("Error loading application state:", err);
      showError('Connection Error', err.message || 'Unable to connect to LEXORA backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
    loadData();

    // Poll health periodically every 12 seconds
    const healthInterval = setInterval(() => {
      checkHealth();
    }, 12000);

    return () => clearInterval(healthInterval);
  }, []);

  const handleOpenCase = (caseId: string) => {
    setActiveCaseId(caseId);
    setCurrentTab('workspace');
  };

  const handleCaseCreated = (caseId: string) => {
    setActiveCaseId(caseId);
    setCurrentTab('workspace');
    loadData();
  };

  const activeCaseTitle = cases.find(c => c.id === activeCaseId)?.title;

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden">
      {/* Left Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={(tab) => {
          setCurrentTab(tab);
          if (tab === 'dashboard' || tab === 'cases') {
            loadData();
          }
          checkHealth();
        }}
        activeCaseId={activeCaseId}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar with dynamic real status */}
        <TopBar
          activeCaseTitle={activeCaseTitle}
          systemStatus={systemStatus}
          statusTooltip={statusTooltip}
        />

        {/* View Container */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          {currentTab === 'dashboard' && (
            <DashboardView
              stats={stats}
              cases={cases}
              loading={loading}
              onNewCase={() => setCurrentTab('new-case')}
              onOpenCase={handleOpenCase}
              onViewAllCases={() => setCurrentTab('cases')}
            />
          )}

          {currentTab === 'cases' && (
            <CasesView
              cases={cases}
              loading={loading}
              onNewCase={() => setCurrentTab('new-case')}
              onOpenCase={handleOpenCase}
            />
          )}

          {currentTab === 'new-case' && (
            <NewCaseView
              onCaseCreated={handleCaseCreated}
              onCancel={() => setCurrentTab('dashboard')}
            />
          )}

          {currentTab === 'workspace' && activeCaseId && (
            <CaseWorkspaceView
              caseId={activeCaseId}
              onBackToCases={() => setCurrentTab('cases')}
            />
          )}

          {currentTab === 'report' && activeCaseId && (
            <CaseReportView
              caseId={activeCaseId}
              onBackToWorkspace={() => setCurrentTab('workspace')}
            />
          )}

          {currentTab === 'knowledge' && (
            <KnowledgeBaseView />
          )}

          {currentTab === 'settings' && (
            <SettingsView />
          )}
        </main>
      </div>

      {/* Floating Legal Chat Assistant ("Ask LEXORA") */}
      <LegalChatAssistant
        activeCaseId={activeCaseId}
        activeCaseTitle={activeCaseTitle}
      />
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <MainApp />
    </ToastProvider>
  );
}

export default App;
