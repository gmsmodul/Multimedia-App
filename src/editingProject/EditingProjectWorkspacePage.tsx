import React, { Suspense, lazy } from 'react';
import {
  BellRing,
  CheckCircle2,
  Clock,
  FileBarChart2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useWorkspace } from './context/WorkspaceContext';
import { InfoPopover } from '../components/ui/InfoPopover';
import { ACCESS_ROLE_META } from './constants/theme';
import { ToggleSwitch } from './components/ui/ToggleSwitch';
import { CustomSelect } from './components/ui/CustomSelect';
import { ACTION_BTN_PRIMARY } from '../constants/buttonStyles';
import { playUiMotionSound } from './utils/uiMotionSound';

// Lazy-loaded Editing Project pages (all original features & logic preserved)
const OverviewPage = lazy(() =>
  import('./components/pages/OverviewPage').then((m) => ({ default: m.OverviewPage }))
);
const ProjectManagerPage = lazy(() =>
  import('./components/pages/ProjectManagerPage').then((m) => ({
    default: m.ProjectManagerPage,
  }))
);
const KanbanPage = lazy(() =>
  import('./components/pages/KanbanPage').then((m) => ({ default: m.KanbanPage }))
);
const GanttPage = lazy(() =>
  import('./components/pages/GanttPage').then((m) => ({ default: m.GanttPage }))
);
const RoutineFlexiblePage = lazy(() =>
  import('./components/pages/RoutineFlexiblePage').then((m) => ({
    default: m.RoutineFlexiblePage,
  }))
);
const CalendarPage = lazy(() =>
  import('./components/pages/CalendarPage').then((m) => ({ default: m.CalendarPage }))
);
const WorkloadPage = lazy(() =>
  import('./components/pages/WorkloadPage').then((m) => ({ default: m.WorkloadPage }))
);
const CrewPage = lazy(() =>
  import('./components/pages/CrewPage').then((m) => ({ default: m.CrewPage }))
);
const AnalyticsReportsPage = lazy(() =>
  import('./components/pages/AnalyticsReportsPage').then((m) => ({
    default: m.AnalyticsReportsPage,
  }))
);
const CreateWorkItemModal = lazy(() =>
  import('./components/modals/CreateWorkItemModal').then((m) => ({
    default: m.CreateWorkItemModal,
  }))
);
const WorkItemDetailDrawer = lazy(() =>
  import('./components/modals/WorkItemDetailDrawer').then((m) => ({
    default: m.WorkItemDetailDrawer,
  }))
);

const PageLoadingFallback: React.FC = () => (
  <div className="p-5 sm:p-7 space-y-6 w-full">
    <div className="flex items-center justify-between gap-4 pb-4 border-b border-black/[0.05] dark:border-white/[0.08]">
      <div className="h-7 w-44 rounded-lg bg-gray-100 dark:bg-[#1B1E24] animate-pulse" />
      <div className="h-9 w-28 rounded-full bg-gray-100 dark:bg-[#1B1E24] animate-pulse" />
    </div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-24 rounded-2xl bg-gray-100 dark:bg-[#1B1E24] animate-pulse"
        />
      ))}
    </div>
    <div className="h-64 rounded-2xl bg-gray-100 dark:bg-[#1B1E24] animate-pulse" />
  </div>
);

const EditingProjectSettingsView: React.FC = () => {
  const {
    workspace,
    currentCrewId,
    setCurrentCrewId,
    crewWorkloads,
    browserPushEnabled,
    toggleBrowserPush,
    updateCrewCapacity,
    updateAutoReportSettings,
    generateMonthlyReportNow,
  } = useWorkspace();

  if (!workspace) return <PageLoadingFallback />;

  const autoSettings = workspace.autoReportSettings;

  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 w-full">
      {/* Servolution Unified Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 md:pb-6 border-b border-black/[0.05] dark:border-white/[0.08]">
        <div className="hidden md:flex items-center gap-2">
          <h1 className="text-[24px] font-semibold tracking-tight text-[#1C1D21] dark:text-[#F3F4F6]">
            Settings
          </h1>
          <InfoPopover
            label="Info Pengaturan"
            content="Atur peran aktif alur kerja, kapasitas jam mingguan crew, notifikasi push, dan jadwal laporan otomatis."
          />
        </div>
        <button
          type="button"
          onClick={() => {
            playUiMotionSound('pop');
            void generateMonthlyReportNow('2026-11');
          }}
          className={ACTION_BTN_PRIMARY}
        >
          <FileBarChart2 className="w-4 h-4 shrink-0" />
          <span>Buat Laporan</span>
        </button>
      </div>

      {/* Role Switcher Card */}
      <section className="rounded-2xl border border-black/[0.12] dark:border-white/[0.10] bg-white dark:bg-[#15181E] p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#FEF1F5] dark:bg-[#ee2e65]/15 text-[#ee2e65] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <h2 className="text-[15px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6]">
            Peran Aktif
          </h2>
          <InfoPopover
            label="Info Peran"
            content="Pilih profil crew untuk mengoperasikan alur Admin Project, Video Manager, Tech Manager, atau Crew."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {workspace.crew.map((member) => {
            const selected = member.id === currentCrewId;
            const roleMeta = ACCESS_ROLE_META[member.accessRole];
            const wl = crewWorkloads.find((w) => w.crew.id === member.id);
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => {
                  playUiMotionSound('tick');
                  setCurrentCrewId(member.id);
                }}
                className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  selected
                    ? 'border-[#ee2e65] bg-[#FEF1F5]/70 dark:bg-[#ee2e65]/15 shadow-xs'
                    : 'border-black/[0.08] dark:border-white/[0.08] bg-[#FAFBFD] dark:bg-[#181B21] hover:border-black/[0.18] dark:hover:border-white/[0.18]'
                }`}
              >
                <div
                  data-dark-preserve="true"
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${member.avatarBg} ${member.avatarText}`}
                >
                  {member.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#1C1D21] dark:text-gray-100 truncate">
                      {member.name}
                    </span>
                    {selected && <CheckCircle2 className="w-4 h-4 text-[#ee2e65] shrink-0" />}
                  </div>
                  <div className="text-[11.5px] text-[#646772] dark:text-gray-400 truncate">
                    {roleMeta?.shortLabel || member.role} ·{' '}
                    <span className="font-mono tabular-nums">
                      {wl ? `${wl.totalActiveHours}/${member.maxWeeklyHours}j` : `${member.maxWeeklyHours}j`}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Auto Report & Notification Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-black/[0.12] dark:border-white/[0.10] bg-white dark:bg-[#15181E] p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#F0EFFC] dark:bg-indigo-500/15 text-[#3F3B99] dark:text-indigo-300 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <h2 className="text-[15px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6]">
              Laporan Otomatis
            </h2>
          </div>

          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-[#FAFBFD] dark:bg-[#181B21] border border-black/[0.06] dark:border-white/[0.08]">
              <ToggleSwitch
                checked={autoSettings.enabled}
                onChange={(checked) => void updateAutoReportSettings({ enabled: checked })}
                color="primary"
                size="sm"
                onLabel="ON"
                offLabel="OFF"
                label="Aktifkan Jadwal Otomatis"
              />
            </div>

            <div className="p-3 rounded-xl bg-[#FAFBFD] dark:bg-[#181B21] border border-black/[0.06] dark:border-white/[0.08]">
              <ToggleSwitch
                checked={autoSettings.includeRoutineAndFlexible}
                onChange={(checked) =>
                  void updateAutoReportSettings({ includeRoutineAndFlexible: checked })
                }
                color="emerald"
                size="sm"
                onLabel="YA"
                offLabel="TDK"
                label="Sertakan Tugas Rutin & Fleksibel"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[#5A5D67] dark:text-gray-300 mb-1.5">
                  Tanggal Eksekusi
                </label>
                <CustomSelect
                  value={autoSettings.dayOfMonth}
                  onChange={(val) =>
                    void updateAutoReportSettings({
                      dayOfMonth: val as 'last_day' | '28' | '1',
                    })
                  }
                  options={[
                    { value: 'last_day', label: 'Hari Terakhir Bulan' },
                    { value: '28', label: 'Setiap Tanggal 28' },
                    { value: '1', label: 'Setiap Tanggal 1' },
                  ]}
                  size="sm"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#5A5D67] dark:text-gray-300 mb-1.5">
                  Jam Eksekusi
                </label>
                <input
                  type="time"
                  value={autoSettings.runTime}
                  onChange={(e) => void updateAutoReportSettings({ runTime: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-black/[0.12] dark:border-white/[0.14] bg-white dark:bg-[#121418] text-[13px] text-[#1C1D21] dark:text-gray-100 font-mono tabular-nums"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-black/[0.12] dark:border-white/[0.10] bg-white dark:bg-[#15181E] p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#E6F9F0] dark:bg-emerald-500/15 text-[#146C43] dark:text-emerald-300 flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" />
            </div>
            <h2 className="text-[15px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6]">
              Notifikasi &amp; Kapasitas
            </h2>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFBFD] dark:bg-[#181B21] border border-black/[0.06] dark:border-white/[0.08]">
            <ToggleSwitch
              checked={browserPushEnabled}
              onChange={() => void toggleBrowserPush()}
              color="primary"
              size="sm"
              onLabel="ON"
              offLabel="OFF"
              label="Push Notifikasi Browser"
            />
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {workspace.crew.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-[#FAFBFD] dark:bg-[#181B21] border border-black/[0.06] dark:border-white/[0.06]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Users className="w-3.5 h-3.5 text-[#646772] dark:text-gray-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[#1C1D21] dark:text-gray-100 truncate">
                      {member.name}
                    </div>
                    <div className="text-[11px] text-[#646772] dark:text-gray-400 truncate">
                      {member.division}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="number"
                    min={10}
                    max={80}
                    defaultValue={member.maxWeeklyHours}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (val >= 10 && val <= 80 && val !== member.maxWeeklyHours) {
                        void updateCrewCapacity(member.id, val);
                      }
                    }}
                    className="w-16 h-8 px-2 rounded-lg border border-black/[0.12] dark:border-white/[0.14] bg-white dark:bg-[#121418] text-xs font-mono tabular-nums text-right text-[#1C1D21] dark:text-gray-100"
                  />
                  <span className="text-[11px] text-[#646772] dark:text-gray-400">j/mgg</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export const EditingProjectWorkspacePage: React.FC = () => {
  const { activeModulePage } = useApp();
  const { activePage, createModalOpen, selectedWorkItemId } = useWorkspace();

  const renderPage = () => {
    if (activeModulePage === 'settings') {
      return <EditingProjectSettingsView />;
    }

    switch (activePage) {
      case 'intake':
      case 'overview':
        return <OverviewPage />;
      case 'project_manager':
      case 'approval_video':
      case 'approval_tech':
      case 'handover_video':
      case 'handover_tech':
        return <ProjectManagerPage />;
      case 'kanban_video':
      case 'kanban_tech':
        return <KanbanPage />;
      case 'gantt':
        return <GanttPage />;
      case 'tasks':
        return <RoutineFlexiblePage />;
      case 'calendar':
        return <CalendarPage />;
      case 'workload':
        return <WorkloadPage />;
      case 'crew':
        return <CrewPage />;
      case 'analytics':
        return <AnalyticsReportsPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <div className="ui-kit-root flex-1 min-h-0 flex flex-col min-w-0">
      <Suspense fallback={<PageLoadingFallback />}>{renderPage()}</Suspense>
      {createModalOpen && (
        <Suspense fallback={null}>
          <CreateWorkItemModal />
        </Suspense>
      )}
      {selectedWorkItemId && (
        <Suspense fallback={null}>
          <WorkItemDetailDrawer />
        </Suspense>
      )}
    </div>
  );
};
