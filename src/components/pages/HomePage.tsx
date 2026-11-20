import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowUpRight,
  Calendar as CalendarIcon,
  ChevronRight,
  Pin,
  Plus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HOME_SIDEBAR_GROUPS, WORKSPACES_REGISTRY } from '../../constants/workspaces';
import { PASTEL_THEMES } from '../../constants/theme';
import { WorkspaceId } from '../../types';
import { playUiMotionSound } from '../../utils/uiMotionSound';
import { useWorkspace as useEditingProject } from '../../editingProject/context/WorkspaceContext';
import {
  getRoutedManagerForDiscipline,
  WORKFLOW_STAGE_META,
} from '../../editingProject/constants/theme';
import {
  formatShortDateId,
  getWorkItemAssigneeIds,
  isCrewAssignedToItem,
} from '../../editingProject/utils/formatters';
import {
  DAY_LABEL_ID,
  DAY_ORDER_INDEX,
  EXAM_DAY_LABEL_ID,
  HOME_ROLE_PROFILES,
  HomeRoleKey,
  RoleQuickShortcut,
  resolveHomeRoleKey,
} from '../../utils/homeRoleConfig';

type QuickAccessTab = 'role' | 'pinned' | 'all';
type ScheduleFilterKey = 'all' | 'primary' | 'secondary' | 'tertiary';

interface UserScheduleEntry {
  id: string;
  filterGroup: Exclude<ScheduleFilterKey, 'all'>;
  dateLabel: string;
  timeLabel: string;
  title: string;
  meta: string;
  statusLabel: string;
  statusTone: 'neutral' | 'accent' | 'warning' | 'success';
  sortRank: number;
  onClick: () => void;
}

const PINNED_STORAGE_KEY_PREFIX = 'multimedia_home_role_pins_v2_';

const DARK_ICON_TILE_STYLES: Record<string, string> = {
  periwinkle: 'dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/25',
  peach: 'dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/25',
  coral: 'dark:bg-[#ee2e65]/15 dark:text-[#fbc2d4] dark:border-[#ee2e65]/30',
  mint: 'dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/25',
};

const STATUS_TEXT_TONES: Record<UserScheduleEntry['statusTone'], string> = {
  neutral: 'text-[#646772] dark:text-gray-400',
  accent: 'text-[#9D113C] dark:text-[#fbc2d4]',
  warning: 'text-[#8C5811] dark:text-amber-300',
  success: 'text-[#146C43] dark:text-emerald-300',
};

function loadPinnedShortcuts(roleKey: HomeRoleKey): string[] {
  const defaults = HOME_ROLE_PROFILES[roleKey].shortcuts
    .filter((s) => s.defaultPinned)
    .map((s) => s.id);
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(`${PINNED_STORAGE_KEY_PREFIX}${roleKey}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const validIds = new Set(HOME_ROLE_PROFILES[roleKey].shortcuts.map((s) => s.id));
      return parsed.filter((id): id is string => typeof id === 'string' && validIds.has(id));
    }
  } catch {
    // ignore storage errors
  }
  return defaults;
}

export const HomePage: React.FC = () => {
  const {
    userProfile,
    enterWorkspace,
    schedules,
    exams,
    assignments,
    materialsList,
    liveQuizzes,
    setIsAddScheduleOpen,
    setActiveTakeAssignment,
  } = useApp();

  const {
    workspace: editingWorkspace,
    currentCrew: editingCurrentCrew,
    setActivePage: setEditingActivePage,
    setSelectedWorkItemId: setEditingSelectedWorkItemId,
    openCreateModal: openEditingCreateModal,
  } = useEditingProject();

  const roleKey = useMemo(() => resolveHomeRoleKey(userProfile.role), [userProfile.role]);
  const roleProfile = HOME_ROLE_PROFILES[roleKey];

  const [quickAccessTab, setQuickAccessTab] = useState<QuickAccessTab>('role');
  const [scheduleFilter, setScheduleFilter] = useState<ScheduleFilterKey>('all');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadPinnedShortcuts(roleKey));

  // Reload pinned shortcuts & reset schedule sub-filter when role changes
  useEffect(() => {
    setPinnedIds(loadPinnedShortcuts(roleKey));
    setScheduleFilter('all');
  }, [roleKey]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        `${PINNED_STORAGE_KEY_PREFIX}${roleKey}`,
        JSON.stringify(pinnedIds)
      );
    } catch {
      // ignore storage errors
    }
  }, [pinnedIds, roleKey]);


  // Resolve active crew member for Editing Project role views
  const effectiveCrew = useMemo(() => {
    if (!editingWorkspace?.crew.length) return editingCurrentCrew;
    if (roleProfile.editingAccessRole) {
      if (editingCurrentCrew?.accessRole === roleProfile.editingAccessRole) {
        return editingCurrentCrew;
      }
      return (
        editingWorkspace.crew.find((c) => c.accessRole === roleProfile.editingAccessRole) ||
        editingCurrentCrew
      );
    }
    return editingCurrentCrew;
  }, [editingWorkspace, editingCurrentCrew, roleProfile.editingAccessRole]);

  // Live metrics map for unboxed quiet cues on role shortcuts
  const shortcutMetrics = useMemo<Record<NonNullable<RoleQuickShortcut['metricKey']>, string>>(() => {
    const workItems = editingWorkspace?.workItems || [];
    const projects = workItems.filter((w) => w.category === 'project');
    const revisionCount = projects.filter((w) => w.workflowStage === 'revision_admin').length;
    const videoQueueCount = projects.filter(
      (w) =>
        (w.workflowStage === 'pending_review' || w.workflowStage === 'pending_handover') &&
        (w.routedManager || getRoutedManagerForDiscipline(w.discipline)) === 'video_production'
    ).length;
    const techQueueCount = projects.filter(
      (w) =>
        (w.workflowStage === 'pending_review' || w.workflowStage === 'pending_handover') &&
        (w.routedManager || getRoutedManagerForDiscipline(w.discipline)) === 'technical_support'
    ).length;
    const activeExecCount = projects.filter((w) => w.workflowStage === 'in_execution').length;
    const myTasksCount = effectiveCrew
      ? workItems.filter(
          (w) => w.status !== 'Selesai' && isCrewAssignedToItem(w, effectiveCrew.id)
        ).length
      : 0;
    const pendingAssignmentsCount = assignments.filter((a) => a.status !== 'Completed').length;

    return {
      servolution_schedules: `${schedules.length} sesi`,
      servolution_materials: `${materialsList.length} materi`,
      servolution_assignments_pending: `${pendingAssignmentsCount} aktif`,
      servolution_exams: `${exams.length} ujian`,
      servolution_livequiz: `${liveQuizzes.length} kuis`,
      editing_revision: revisionCount > 0 ? `${revisionCount} revisi` : `${projects.length} project`,
      editing_manager_queue: `${videoQueueCount + techQueueCount} antrean`,
      editing_video_queue: `${videoQueueCount} antrean`,
      editing_tech_queue: `${techQueueCount} antrean`,
      editing_active_exec: `${activeExecCount} berjalan`,
      editing_my_tasks: `${myTasksCount} tugas`,
      editing_crew_count: `${editingWorkspace?.crew.length || 0} kru`,
      editing_active_timers: `${editingWorkspace?.activeTimers.length || 0} aktif`,
    };
  }, [
    assignments,
    editingWorkspace,
    effectiveCrew,
    exams.length,
    liveQuizzes.length,
    materialsList.length,
    schedules.length,
  ]);

  const handleOpenShortcut = (shortcut: RoleQuickShortcut) => {
    playUiMotionSound('pop');
    if (shortcut.workspaceId === 'servolution') {
      enterWorkspace('servolution', {
        servolutionPage: shortcut.servolutionPage || 'overview',
      });
      return;
    }
    if (shortcut.workspaceId === 'editing-project') {
      enterWorkspace('editing-project');
      if (shortcut.editingPage) {
        setEditingActivePage(shortcut.editingPage);
      }
      return;
    }
    enterWorkspace(shortcut.workspaceId);
  };

  const handleOpenWorkspace = (workspaceId: WorkspaceId) => {
    playUiMotionSound('pop');
    if (workspaceId === 'servolution') {
      enterWorkspace('servolution', { servolutionPage: 'overview' });
    } else {
      enterWorkspace(workspaceId);
    }
  };

  const togglePinShortcut = (shortcutId: string) => {
    playUiMotionSound('tick');
    setPinnedIds((prev) =>
      prev.includes(shortcutId) ? prev.filter((id) => id !== shortcutId) : [...prev, shortcutId]
    );
  };

  const displayedShortcuts = useMemo(() => {
    if (quickAccessTab === 'pinned') {
      return roleProfile.shortcuts.filter((s) => pinnedIds.includes(s.id));
    }
    // In 'role' view, float pinned shortcuts first while keeping role order clean
    return [...roleProfile.shortcuts].sort((a, b) => {
      const aPin = pinnedIds.includes(a.id) ? 0 : 1;
      const bPin = pinnedIds.includes(b.id) ? 0 : 1;
      return aPin - bPin;
    });
  }, [pinnedIds, quickAccessTab, roleProfile.shortcuts]);

  const workspaceGroups = useMemo(
    () => HOME_SIDEBAR_GROUPS.filter((group) => group.id !== 'main'),
    []
  );

  // Build role-tailored user schedule from live Servolution or Editing Project data
  const userScheduleEntries = useMemo<UserScheduleEntry[]>(() => {
    if (roleProfile.scheduleDomain === 'servolution') {
      const isStudent = roleKey === 'student';
      const items: UserScheduleEntry[] = [];

      schedules.forEach((sch) => {
        const dayOrder = DAY_ORDER_INDEX[sch.day] ?? 9;
        const hourNum = Number((sch.startHour || '08:00').split(':')[0]) || 8;
        items.push({
          id: `sch-${sch.id}`,
          filterGroup: 'primary',
          dateLabel: `${DAY_LABEL_ID[sch.day] || sch.day}, ${sch.date}`,
          timeLabel: `${sch.startHour}–${sch.endHour}`,
          title: sch.subject,
          meta: `Class ${sch.classCode} · ${sch.room} · ${sch.type}`,
          statusLabel: isStudent ? 'Wajib Hadir' : `${sch.students} peserta`,
          statusTone: 'neutral',
          sortRank: dayOrder * 100 + hourNum,
          onClick: () => enterWorkspace('servolution', { servolutionPage: 'schedule' }),
        });
      });

      exams.forEach((ex) => {
        items.push({
          id: `ex-${ex.id}`,
          filterGroup: 'secondary',
          dateLabel: `${EXAM_DAY_LABEL_ID[ex.day] || `Hari ${ex.day}`}`,
          timeLabel: ex.time,
          title: ex.title,
          meta: `Class ${ex.classCode} · ${ex.grade} · ${ex.students} peserta`,
          statusLabel: ex.status === 'Confirmed' ? 'Terjadwal' : ex.status,
          statusTone: 'accent',
          sortRank: ex.day * 100 + 50,
          onClick: () => enterWorkspace('servolution', { servolutionPage: 'exams' }),
        });
      });

      assignments
        .filter((asg) => asg.status !== 'Completed')
        .forEach((asg, idx) => {
          const needsReviewCount = asg.submissions.filter(
            (s) => s.status === 'Needs Review'
          ).length;
          items.push({
            id: `asg-${asg.id}`,
            filterGroup: 'tertiary',
            dateLabel: 'Tenggat',
            timeLabel: asg.dueDate,
            title: asg.title,
            meta: `${asg.classCode} · ${asg.subject} · ${asg.submitted}/${asg.total} terkumpul`,
            statusLabel: isStudent
              ? 'Kerjakan'
              : needsReviewCount > 0
                ? `${needsReviewCount} perlu nilai`
                : 'Aktif',
            statusTone: isStudent || needsReviewCount > 0 ? 'warning' : 'neutral',
            sortRank: 800 + idx,
            onClick: () => {
              enterWorkspace('servolution', { servolutionPage: 'assignments' });
              if (isStudent) {
                setActiveTakeAssignment(asg);
              }
            },
          });
        });

      return items.sort((a, b) => a.sortRank - b.sortRank);
    }

    // Editing Project role-specific schedule
    const allWorkItems = editingWorkspace?.workItems || [];
    const activeTimers = editingWorkspace?.activeTimers || [];
    const relevantItems = allWorkItems.filter((item) => {
      if (item.status === 'Selesai' || item.workflowStage === 'delivered_client') return false;

      if (roleKey === 'admin_project') {
        return (
          item.category === 'project' ||
          item.calendarCoordination ||
          (effectiveCrew ? isCrewAssignedToItem(item, effectiveCrew.id) : false)
        );
      }
      if (roleKey === 'video_manager') {
        if (item.category === 'project') {
          return (
            (item.routedManager || getRoutedManagerForDiscipline(item.discipline)) ===
            'video_production'
          );
        }
        return effectiveCrew ? isCrewAssignedToItem(item, effectiveCrew.id) : false;
      }
      if (roleKey === 'tech_manager') {
        if (item.category === 'project') {
          return (
            (item.routedManager || getRoutedManagerForDiscipline(item.discipline)) ===
            'technical_support'
          );
        }
        return effectiveCrew ? isCrewAssignedToItem(item, effectiveCrew.id) : true;
      }
      // Crew role: items assigned directly to active crew (fallback to active execution items if none assigned)
      if (effectiveCrew) {
        return isCrewAssignedToItem(item, effectiveCrew.id);
      }
      return true;
    });

    return relevantItems
      .map<UserScheduleEntry>((item) => {
        const isShooting = item.category === 'project' && item.discipline === 'Shooting';
        const isProject = item.category === 'project';
        const scheduleDateStr = isShooting && item.shootingDate ? item.shootingDate : item.dueDate;
        const timeStr =
          isShooting && item.shootingStartTime
            ? `${item.shootingStartTime}${item.shootingEndTime ? `–${item.shootingEndTime}` : ''}`
            : item.dueTime
              ? `Batas ${item.dueTime}`
              : item.discipline === 'Editing'
                ? 'Stop 16:30'
                : 'Seharian';

        const runningTimer = activeTimers.find((t) => t.workItemId === item.id);
        const assigneeCount = getWorkItemAssigneeIds(item).length;
        const stageLabel = item.workflowStage
          ? WORKFLOW_STAGE_META[item.workflowStage]?.label
          : item.status;

        const statusLabel = runningTimer
          ? 'Timer Aktif'
          : item.workflowStage === 'revision_admin'
            ? 'Revisi Admin'
            : item.workflowStage === 'pending_review'
              ? 'Perlu Approval'
              : item.workflowStage === 'pending_handover'
                ? 'Perlu QC'
                : item.priority === 'Mendesak'
                  ? 'Mendesak'
                  : `${item.progress}%`;

        const statusTone: UserScheduleEntry['statusTone'] = runningTimer
          ? 'success'
          : item.priority === 'Mendesak' ||
              item.workflowStage === 'revision_admin' ||
              item.workflowStage === 'pending_review' ||
              item.workflowStage === 'pending_handover'
            ? 'accent'
            : 'neutral';

        const metaParts = [
          item.requestNo || item.code,
          item.discipline || (item.category === 'routine' ? 'Tugas Rutin' : 'Tugas Fleksibel'),
          item.location || item.clientName || (assigneeCount > 1 ? `${assigneeCount} kru` : stageLabel),
        ].filter(Boolean);

        const parsedDate = new Date(`${scheduleDateStr}T00:00:00`).getTime();

        return {
          id: `ep-${item.id}`,
          filterGroup: isShooting ? 'secondary' : isProject ? 'primary' : 'tertiary',
          dateLabel: formatShortDateId(scheduleDateStr),
          timeLabel: timeStr,
          title: item.title,
          meta: metaParts.join(' · '),
          statusLabel,
          statusTone,
          sortRank: Number.isNaN(parsedDate) ? Number.MAX_SAFE_INTEGER : parsedDate,
          onClick: () => {
            enterWorkspace('editing-project');
            setEditingActivePage(isProject ? 'calendar' : 'tasks');
            setEditingSelectedWorkItemId(item.id);
          },
        };
      })
      .sort((a, b) => a.sortRank - b.sortRank);
  }, [
    assignments,
    editingWorkspace,
    effectiveCrew,
    enterWorkspace,
    exams,
    roleKey,
    roleProfile.scheduleDomain,
    schedules,
    setActiveTakeAssignment,
    setEditingActivePage,
    setEditingSelectedWorkItemId,
  ]);

  const scheduleFilterTabs = useMemo<Array<{ id: ScheduleFilterKey; label: string }>>(() => {
    if (roleProfile.scheduleDomain === 'servolution') {
      return [
        { id: 'all', label: 'Semua' },
        { id: 'primary', label: 'Kelas' },
        { id: 'secondary', label: 'Ujian' },
        { id: 'tertiary', label: 'Tugas' },
      ];
    }
    return [
      { id: 'all', label: 'Semua' },
      { id: 'primary', label: 'Project' },
      { id: 'secondary', label: 'Shooting' },
      { id: 'tertiary', label: 'Tugas' },
    ];
  }, [roleProfile.scheduleDomain]);

  const filteredSchedule = useMemo(() => {
    if (scheduleFilter === 'all') return userScheduleEntries;
    return userScheduleEntries.filter((entry) => entry.filterGroup === scheduleFilter);
  }, [scheduleFilter, userScheduleEntries]);

  const handleOpenFullSchedule = () => {
    playUiMotionSound('pop');
    if (roleProfile.scheduleDomain === 'servolution') {
      enterWorkspace('servolution', { servolutionPage: 'schedule' });
    } else {
      enterWorkspace('editing-project');
      setEditingActivePage('calendar');
    }
  };

  const handleQuickAddSchedule = () => {
    playUiMotionSound('pop');
    if (roleProfile.scheduleDomain === 'servolution') {
      enterWorkspace('servolution', { servolutionPage: 'schedule' });
      setIsAddScheduleOpen(true);
    } else {
      enterWorkspace('editing-project');
      openEditingCreateModal(roleKey === 'crew' ? 'routine' : 'project');
    }
  };

  const renderRoleShortcutTile = (shortcut: RoleQuickShortcut) => {
    const Icon = shortcut.icon;
    const theme = PASTEL_THEMES[shortcut.theme] || PASTEL_THEMES.periwinkle;
    const isPinned = pinnedIds.includes(shortcut.id);
    const metricText = shortcut.metricKey ? shortcutMetrics[shortcut.metricKey] : null;

    return (
      <div
        key={shortcut.id}
        className="group relative rounded-2xl border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#15181E] hover:border-[#ee2e65]/45 dark:hover:border-[#ee2e65]/50 transition-colors duration-150"
      >
        <button
          type="button"
          onClick={() => handleOpenShortcut(shortcut)}
          className="w-full text-left flex items-center gap-3 sm:gap-3.5 p-3.5 pr-12 sm:pr-11 rounded-2xl active:scale-[0.985] transition-transform cursor-pointer"
        >
          <div
            className={`w-10 h-10 rounded-xl ${theme.bg} ${theme.text} border ${theme.border} ${
              DARK_ICON_TILE_STYLES[shortcut.theme] || DARK_ICON_TILE_STYLES.periwinkle
            } flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}
          >
            <Icon className="w-4 h-4" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[13.5px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6] group-hover:text-[#ee2e65] dark:group-hover:text-[#f895b5] transition-colors truncate">
                {shortcut.label}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#8A8D98] dark:text-gray-500 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-[#ee2e65] dark:group-hover:text-[#f895b5] transition-all duration-150 shrink-0" />
            </div>
            <div className="text-[11.5px] text-[#646772] dark:text-gray-400 truncate mt-0.5 tabular-nums">
              <span>{shortcut.subtitle}</span>
              {metricText && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-medium text-[#1C1D21] dark:text-gray-200">
                    {metricText}
                  </span>
                </>
              )}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => togglePinShortcut(shortcut.id)}
          title={isPinned ? 'Lepas pin pintasan' : 'Sematkan pintasan'}
          aria-label={isPinned ? `Unpin ${shortcut.label}` : `Pin ${shortcut.label}`}
          className={`absolute top-2.5 right-2.5 sm:top-3 sm:right-3 w-9 h-9 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            isPinned
              ? 'bg-[#FEF1F5] dark:bg-[#ee2e65]/20 text-[#ee2e65] dark:text-[#f895b5]'
              : 'text-gray-400 dark:text-gray-500 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-gray-100 dark:hover:bg-[#232730] hover:text-gray-700 dark:hover:text-gray-200'
          }`}
        >
          <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-current' : ''}`} />
        </button>
      </div>
    );
  };

  return (
    <div className="flex-1 min-h-0 w-full overflow-y-auto">
      <div className="px-5 py-5 sm:p-7 space-y-6 w-full max-w-[1440px] mx-auto ui-stagger">
      {/* Main Asymmetric 2-Column Layout: Role Quick Access (Left) + Role Schedule (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
        {/* LEFT COLUMN: Quick Access (Role-Aware + Pinning + All Workspaces) */}
        <section className="xl:col-span-7 space-y-4.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3.5">
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6]">
                Quick Access
              </h2>
              <p className="text-[12px] text-[#646772] dark:text-gray-400 mt-0.5 tabular-nums">
                Pintasan untuk {roleProfile.shortLabel} · {pinnedIds.length} disematkan
              </p>
            </div>

            <div className="flex sm:inline-flex w-full sm:w-auto items-center gap-1 bg-gray-100/90 dark:bg-[#1B1E24] p-1 rounded-xl border border-black/[0.06] dark:border-white/[0.08]">
              {(
                [
                  { id: 'role', label: 'Sesuai Role' },
                  { id: 'pinned', label: 'Disematkan' },
                  { id: 'all', label: 'Semua Menu' },
                ] as const
              ).map((tab) => {
                const isActive = quickAccessTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playUiMotionSound('tick');
                      setQuickAccessTab(tab.id);
                    }}
                    className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-white dark:bg-[#121418] text-gray-900 dark:text-[#F3F4F6] font-semibold shadow-2xs'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {quickAccessTab !== 'all' ? (
            <>
              {displayedShortcuts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {displayedShortcuts.map((shortcut) => renderRoleShortcutTile(shortcut))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-black/[0.14] dark:border-white/[0.14] bg-[#FAFBFD] dark:bg-[#15181E] p-8 text-center space-y-2.5">
                  <p className="text-sm font-medium text-[#1C1D21] dark:text-[#F3F4F6]">
                    Belum ada pintasan yang disematkan
                  </p>
                  <p className="text-xs text-[#646772] dark:text-gray-400">
                    Klik ikon pin pada kartu Quick Access untuk menampilkan pintasan favorit di sini.
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuickAccessTab('role')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1C1D21] dark:bg-white text-white dark:text-[#121418] text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity"
                  >
                    <span>Lihat Pintasan Role</span>
                  </button>
                </div>
              )}

              {/* Subtle quick link to view every Multimedia workspace */}
              <div className="pt-1 flex items-center justify-between text-xs text-[#646772] dark:text-gray-400 border-t border-black/[0.06] dark:border-white/[0.06]">
                <span>Butuh membuka modul Multimedia lainnya?</span>
                <button
                  type="button"
                  onClick={() => setQuickAccessTab('all')}
                  className="inline-flex items-center gap-1 font-semibold text-[#9D113C] dark:text-[#fbc2d4] hover:underline whitespace-nowrap cursor-pointer py-2"
                >
                  <span>Lihat semua workspace</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-5">
              {workspaceGroups.map((group) => (
                <div key={group.id} className="space-y-2.5">
                  <div className="flex items-center justify-between border-b border-black/[0.07] dark:border-white/[0.08] pb-1.5">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      {group.label}
                    </h3>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500 tabular-nums">
                      {group.items.length} menu
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {group.items.map((item) => {
                      const ws = WORKSPACES_REGISTRY[item.workspaceId];
                      const Icon = item.icon;
                      const theme = PASTEL_THEMES[ws.theme] || PASTEL_THEMES.periwinkle;
                      return (
                        <button
                          key={item.workspaceId}
                          type="button"
                          onClick={() => handleOpenWorkspace(item.workspaceId)}
                          className="group w-full text-left flex items-center gap-3 p-3 rounded-2xl border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#15181E] hover:border-[#ee2e65]/45 dark:hover:border-[#ee2e65]/50 transition-colors cursor-pointer"
                        >
                          <div
                            className={`w-9 h-9 rounded-xl ${theme.bg} ${theme.text} border ${theme.border} ${
                              DARK_ICON_TILE_STYLES[ws.theme] || DARK_ICON_TILE_STYLES.periwinkle
                            } flex items-center justify-center shrink-0`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6] group-hover:text-[#ee2e65] dark:group-hover:text-[#f895b5] truncate transition-colors">
                              {ws.label}
                            </div>
                            <div className="text-[11px] text-[#646772] dark:text-gray-400 truncate">
                              {ws.groupLabel}
                            </div>
                          </div>
                          <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#ee2e65] shrink-0 transition-colors" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Role-Filtered User Schedule Panel */}
        <section className="xl:col-span-5 min-w-0">
          <div className="rounded-2xl border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#15181E] overflow-hidden">
            {/* Schedule Header */}
            <div className="p-4 sm:p-5 border-b border-black/[0.07] dark:border-white/[0.08] space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[16px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6]">
                    Jadwal Anda
                  </h2>
                  <p className="text-[12px] text-[#646772] dark:text-gray-400 mt-0.5">
                    {roleProfile.scheduleSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenFullSchedule}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#9D113C] dark:text-[#fbc2d4] hover:underline whitespace-nowrap shrink-0 cursor-pointer pt-0.5"
                >
                  <span>Buka Semua</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Interactive Category Filter */}
              <div className="flex items-center gap-1 bg-gray-100/90 dark:bg-[#1B1E24] p-1 rounded-xl border border-black/[0.05] dark:border-white/[0.08]">
                {scheduleFilterTabs.map((tab) => {
                  const isActive = scheduleFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        playUiMotionSound('tick');
                        setScheduleFilter(tab.id);
                      }}
                      className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-white dark:bg-[#121418] text-gray-900 dark:text-[#F3F4F6] font-semibold shadow-2xs'
                          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chronological Schedule Rows (Hairline Dividers, Zero Nested Cards) */}
            {filteredSchedule.length > 0 ? (
              <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06] max-h-[520px] overflow-y-auto ui-scrollbar">
                {filteredSchedule.slice(0, 10).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={entry.onClick}
                    className="w-full text-left px-4 sm:px-5 py-3.5 hover:bg-[#FAFBFD] dark:hover:bg-white/[0.03] transition-colors flex items-start gap-2.5 sm:gap-3.5 group cursor-pointer"
                  >
                    <div className="w-[74px] sm:w-[82px] shrink-0 pt-0.5">
                      <div className="text-[12px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6] font-mono tabular-nums truncate">
                        {entry.dateLabel}
                      </div>
                      <div className="text-[11px] text-[#646772] dark:text-gray-400 font-mono tabular-nums truncate mt-0.5">
                        {entry.timeLabel}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6] group-hover:text-[#ee2e65] dark:group-hover:text-[#f895b5] transition-colors truncate">
                        {entry.title}
                      </div>
                      <div className="text-[11.5px] text-[#646772] dark:text-gray-400 truncate mt-0.5">
                        {entry.meta}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                      <span
                        className={`text-[11.5px] font-semibold whitespace-nowrap tabular-nums ${
                          STATUS_TEXT_TONES[entry.statusTone]
                        }`}
                      >
                        {entry.statusLabel}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 opacity-60 group-hover:opacity-100 group-hover:text-[#ee2e65] dark:group-hover:text-[#f895b5] transition-all" />
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-5 py-10 text-center space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-[#1B1E24] text-gray-500 dark:text-gray-400 flex items-center justify-center mx-auto">
                  <CalendarIcon className="w-4 h-4" />
                </div>
                <div className="text-sm font-semibold text-[#1C1D21] dark:text-[#F3F4F6]">
                  Tidak ada jadwal pada kategori ini
                </div>
                <p className="text-xs text-[#646772] dark:text-gray-400 max-w-xs mx-auto">
                  Jadwal yang sesuai dengan peran {roleProfile.shortLabel} akan otomatis muncul di sini.
                </p>
                {scheduleFilter !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => setScheduleFilter('all')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-black/[0.12] dark:border-white/[0.12] text-xs font-semibold text-[#1C1D21] dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/[0.06] cursor-pointer"
                  >
                    <span>Tampilkan Semua</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleQuickAddSchedule}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ee2e65] text-white text-xs font-semibold hover:brightness-105 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Jadwal</span>
                  </button>
                )}
              </div>
            )}

            {/* Schedule Footer Strip */}
            <div className="px-4 sm:px-5 py-3 border-t border-black/[0.07] dark:border-white/[0.08] bg-[#FAFBFD] dark:bg-[#121418]/60 flex items-center justify-between gap-2 text-xs">
              <span className="text-[#646772] dark:text-gray-400 tabular-nums">
                {filteredSchedule.length} agenda aktif
              </span>
              {roleKey !== 'student' && (
                <button
                  type="button"
                  onClick={handleQuickAddSchedule}
                  className="inline-flex items-center gap-1 font-semibold text-[#1C1D21] dark:text-gray-200 hover:text-[#ee2e65] dark:hover:text-[#f895b5] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {roleProfile.scheduleDomain === 'servolution' ? 'Tambah Jadwal' : 'Buat Agenda'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
    </div>
  );
};
