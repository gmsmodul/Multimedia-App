import React from 'react';
import { MotionConfig, motion } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { ToastContainer } from './components/ui/ToastContainer';
import { ModalsContainer } from './components/modals/ModalsContainer';

import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { ElasticPullToRefresh } from './components/ui/ElasticPullToRefresh';
import { PageTransition, getOrderedDirection } from './components/ui/PageTransition';
import { apiService } from './services/api';
import { WORKSPACE_ORDER } from './constants/workspaces';
import {
  MENU_SHELL_TINTS,
  PROFILE_SHELL_TINT,
  SERVOLUTION_SHELL_TINTS,
  EDITING_PROJECT_SHELL_TINTS,
  WORKSPACE_SHELL_TINTS,
  SHELL_TINT_MASK_LIGHT,
  SHELL_TINT_MASK_DARK,
} from './constants/shellThemes';

// Modular Page Components
import { OverviewPage } from './components/pages/OverviewPage';
import { MaterialsPage } from './components/pages/MaterialsPage';
import { ClassPrepPage } from './components/pages/ClassPrepPage';
import { AttendancePage } from './components/pages/AttendancePage';
import { ExamsPage } from './components/pages/ExamsPage';
import { AssignmentsPage } from './components/pages/AssignmentsPage';
import { LiveQuizPage } from './components/pages/LiveQuizPage';
import { SchedulePage } from './components/pages/SchedulePage';
import { StudentsPage } from './components/pages/StudentsPage';
import { TrainersPage } from './components/pages/TrainersPage';
import { AnalyticsPage } from './components/pages/AnalyticsPage';
import { ReportsPage } from './components/pages/ReportsPage';
import { SettingsPage } from './components/pages/SettingsPage';
import { UiKitPage } from './components/pages/UiKitPage';
import { HomePage } from './components/pages/HomePage';
import { LibraryPage } from './components/pages/LibraryPage';
import { FileManagerPage } from './components/pages/FileManagerPage';
import { EmptyWorkspacePage } from './components/pages/EmptyWorkspacePage';
import { ProfilePage } from './components/pages/ProfilePage';
import { QrDisplayPage } from './components/schedule/QrDisplayPage';
import { LiveQuizHostTabPage } from './components/livequiz/LiveQuizHostTabPage';
import { LiveQuizParticipantTabPage } from './components/livequiz/LiveQuizParticipantTabPage';
import {
  WorkspaceProvider as EditingProjectProvider,
  useWorkspace as useEditingProject,
} from './editingProject/context/WorkspaceContext';
import { EditingProjectWorkspacePage } from './editingProject/EditingProjectWorkspacePage';

function MainLayout() {
  const {
    activeWorkspace,
    prevWorkspace,
    activeModulePage,
    activePage,
    prevPage,
    uiCategory,
    isProfileOpen,
    theme,
    triggerToast,
  } = useApp();

  const { refreshWorkspace: refreshEditingProject } = useEditingProject();

  const handleWorkspaceRefresh = async () => {
    if (activeWorkspace === 'editing-project') {
      await refreshEditingProject();
      triggerToast('Data Diperbarui', 'Workspace Editing Project telah disinkronkan.', 'success');
      return;
    }
    await Promise.all([
      apiService.getExams(),
      apiService.getAssignments(),
      apiService.getNotifications(),
    ]).catch(() => null);
    triggerToast('Data Diperbarui', 'Tampilan & ringkasan terbaru telah disinkronkan.', 'success');
  };

  const renderServolutionPage = () => {
    switch (activePage) {
      case 'overview':
        return <OverviewPage />;
      case 'materials':
        return <MaterialsPage />;
      case 'prep':
        return <ClassPrepPage />;
      case 'attendance':
        return <AttendancePage />;
      case 'exams':
        return <ExamsPage />;
      case 'assignments':
        return <AssignmentsPage />;
      case 'livequiz':
        return <LiveQuizPage />;
      case 'schedule':
        return <SchedulePage />;
      case 'students':
        return <StudentsPage />;
      case 'trainers':
        return <TrainersPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'uikit':
        return <UiKitPage />;
      default:
        return <OverviewPage />;
    }
  };

  const transitionKey = isProfileOpen
    ? 'account:profile'
    : activeWorkspace === 'servolution'
    ? `servolution:${activePage}`
    : `${activeWorkspace}:${activeModulePage}`;

  const workspaceDirection =
    isProfileOpen || (activeWorkspace === 'servolution' && prevWorkspace === 'servolution')
      ? undefined
      : getOrderedDirection(prevWorkspace, activeWorkspace, WORKSPACE_ORDER);

  const activeShellTint = isProfileOpen
    ? PROFILE_SHELL_TINT
    : activeWorkspace === 'servolution' && activePage === 'uikit'
    ? MENU_SHELL_TINTS[uiCategory] || MENU_SHELL_TINTS.utilities
    : activeWorkspace === 'servolution'
    ? SERVOLUTION_SHELL_TINTS[activePage] || WORKSPACE_SHELL_TINTS.servolution
    : activeWorkspace === 'editing-project'
    ? EDITING_PROJECT_SHELL_TINTS[activeModulePage] || WORKSPACE_SHELL_TINTS['editing-project']
    : WORKSPACE_SHELL_TINTS[activeWorkspace] || WORKSPACE_SHELL_TINTS.home;

  const isDark = theme === 'dark';

  return (
    <div
      className="h-dvh md:h-screen overflow-hidden bg-white dark:bg-[#121418] md:bg-[#E8E9F0] md:dark:bg-[#0B0D10] p-0 md:p-4 lg:p-5 font-sans text-[#1C1D21] dark:text-[#F3F4F6] flex items-stretch selection:bg-[#D6D4FF] selection:text-[#1C1D21] dark:selection:bg-[#ee2e65]/30 dark:selection:text-white transition-colors duration-200"
    >
      {/* Main Container Shell (Full-bleed on Mobile; Concentric Rounded Frame on md+) */}
      <div className="app-shell-container w-full h-full bg-white dark:bg-[#121418] md:dark:bg-[#16191F] rounded-none md:rounded-[28px] shadow-none md:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)] md:dark:shadow-[0_24px_70px_-15px_rgba(0,0,0,0.65)] border-0 md:border md:border-white/80 md:dark:border-white/[0.08] flex overflow-hidden relative min-w-0 min-h-0 transition-colors duration-200">
        {/* Animated Ultra-Light Sidebar Color Wash (Desktop only) */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{
            backgroundColor: isDark ? activeShellTint.dark : activeShellTint.light,
          }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="hidden md:block pointer-events-none absolute inset-0 z-0"
          style={{
            WebkitMaskImage: isDark ? SHELL_TINT_MASK_DARK : SHELL_TINT_MASK_LIGHT,
            maskImage: isDark ? SHELL_TINT_MASK_DARK : SHELL_TINT_MASK_LIGHT,
          }}
        />

        <Sidebar />

        {/* Content Surface (Full-width edge-to-edge on Mobile; Concentric 18px Frame on md+) */}
        <main className="app-main-surface relative z-10 flex-1 bg-white dark:bg-[#121418] m-0 md:m-2.5 rounded-none md:rounded-[18px] shadow-none md:shadow-[0_2px_20px_rgba(0,0,0,0.02)] md:dark:shadow-none border-0 md:border md:border-[#E4E7EE] md:dark:border-white/[0.10] isolate bg-clip-padding flex flex-col min-w-0 min-h-0 overflow-hidden pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-0 transition-colors duration-200">
          <Header />

          <ElasticPullToRefresh onRefresh={handleWorkspaceRefresh}>
            <PageTransition
              activePage={isProfileOpen ? 'profile' : activePage}
              prevPage={prevPage}
              transitionKey={transitionKey}
              directionOverride={workspaceDirection}
            >
              {isProfileOpen ? (
                <ProfilePage />
              ) : activeWorkspace === 'servolution' ? (
                renderServolutionPage()
              ) : activeWorkspace === 'editing-project' ? (
                <EditingProjectWorkspacePage />
              ) : activeWorkspace === 'home' && activeModulePage === 'main' ? (
                <HomePage />
              ) : activeWorkspace === 'library' && activeModulePage !== 'settings' ? (
                <LibraryPage />
              ) : activeWorkspace === 'file-manager' && activeModulePage !== 'settings' ? (
                <FileManagerPage />
              ) : (
                <EmptyWorkspacePage />
              )}
            </PageTransition>
          </ElasticPullToRefresh>
        </main>
      </div>

      <MobileBottomNav />
      <ModalsContainer />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isQrDisplayTab = params?.get('qrDisplay') === '1';
  const isLiveQuizHostTab = params?.get('liveQuizHost') === '1';
  const isLiveQuizJoinTab = params?.get('liveQuizJoin') === '1';

  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        {isLiveQuizHostTab ? (
          <>
            <LiveQuizHostTabPage />
            <ToastContainer />
          </>
        ) : isLiveQuizJoinTab ? (
          <>
            <LiveQuizParticipantTabPage />
            <ToastContainer />
          </>
        ) : isQrDisplayTab ? (
          <>
            <QrDisplayPage />
            <ToastContainer />
          </>
        ) : (
          <EditingProjectProvider>
            <MainLayout />
          </EditingProjectProvider>
        )}
      </AppProvider>
    </MotionConfig>
  );
}
