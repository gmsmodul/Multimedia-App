import React, { useEffect, useState } from 'react';
import {
  X,
  Play,
  Square,
  BellRing,
  Trash2,
  Plus,
  CheckSquare,
  Square as UncheckedBox,
  AlertTriangle,
  Send,
  PenLine,
  Clock,
  CalendarCheck2,
  Check,
  Users,
  History,
  ArrowRightLeft,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  ACTION_BTN_DANGER_SOFT,
  ACTION_BTN_PRIMARY,
  ACTION_BTN_SECONDARY,
  ACTION_BTN_SOFT_PRIMARY,
} from '../../../constants/buttonStyles';
import {
  KANBAN_COLUMNS,
  MANAGER_DIVISION_META,
  WORKFLOW_STAGE_META,
  getRoutedManagerForDiscipline,
  getWorkBarColor,
} from '../../constants/theme';
import {
  EDITING_AUTO_STOP_LABEL,
  REFERENCE_TODAY,
  computeManualTimeRange,
  computeProjectCrewContributions,
  formatDisplayDate,
  formatDurationClock,
  formatHoursCompact,
  formatRelativeTimeId,
  formatShootingSchedule,
  getDeadlineStatus,
  getLiveLoggedSeconds,
  getProjectStatusBadgeClass,
  getTimerElapsedSeconds,
  getWorkItemAssigneeIds,
  isCrewAssignedToItem,
} from '../../utils/formatters';
import { CustomSelect } from '../ui/CustomSelect';
import { MultiCrewPicker } from '../ui/MultiCrewPicker';
import { ProjectFieldsForm, type ProjectFieldsValue } from '../ui/ProjectFieldsForm';
import { ToggleSwitch } from '../ui/ToggleSwitch';
import { useBottomSheetMotion } from '../../hooks/useBottomSheetMotion';
import { playUiMotionSound } from '../../utils/uiMotionSound';
import type { DifficultyLevel, KanbanStage, PriorityLevel } from '../../types';

type DetailTab = 'summary' | 'time' | 'history';

export const WorkItemDetailDrawer: React.FC = () => {
  const {
    workspace,
    selectedWorkItemId,
    setSelectedWorkItemId,
    nowMs,
    currentCrewId,
    isProjectLead,
    crewWorkloads,
    updateWorkItem,
    deleteWorkItem,
    transitionProjectWorkflow,
    startTimer,
    stopTimer,
    addManualTimeLog,
    setActivePage,
    sendUrgentBroadcast,
    triggerToast,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<DetailTab>('summary');
  const [newCheckText, setNewCheckText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [manualStartTime, setManualStartTime] = useState<string>('09:00');
  const [manualEndTime, setManualEndTime] = useState<string>('11:00');
  const [manualCrewId, setManualCrewId] = useState<string>('');
  const [manualNote, setManualNote] = useState('');
  const [savingManual, setSavingManual] = useState(false);
  const [editingProjectFields, setEditingProjectFields] = useState(false);
  const [projectDraft, setProjectDraft] = useState<ProjectFieldsValue | null>(null);
  const [savingProjectFields, setSavingProjectFields] = useState(false);

  useEffect(() => {
    setActiveTab('summary');
    setEditingProjectFields(false);
    setProjectDraft(null);
    setManualCrewId('');
  }, [selectedWorkItemId]);

  const { setSheetElement, backdropRef, animateClose, sheetGestureProps } = useBottomSheetMotion({
    onClose: () => {
      setConfirmDelete(false);
      setEditingProjectFields(false);
      setProjectDraft(null);
      setSelectedWorkItemId(null);
    },
  });

  useEffect(() => {
    if (!selectedWorkItemId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') animateClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedWorkItemId, animateClose]);

  if (!workspace || !selectedWorkItemId) return null;

  const item = workspace.workItems.find((w) => w.id === selectedWorkItemId);
  if (!item) return null;

  const color = getWorkBarColor(item.category, item.discipline);
  const itemAssigneeIds = getWorkItemAssigneeIds(item);
  const itemTimers = workspace.activeTimers.filter((t) => t.workItemId === item.id);
  const timerActorCrewId = isCrewAssignedToItem(item, currentCrewId)
    ? currentCrewId
    : item.assigneeId;
  const myRunningTimer = itemTimers.find((t) => t.crewId === timerActorCrewId);
  const liveSeconds = getLiveLoggedSeconds(item, workspace.activeTimers, nowMs);
  const deadline = getDeadlineStatus(item.dueDate, item.status);
  const overloadedAssignees = itemAssigneeIds
    .map((cid) => crewWorkloads.find((w) => w.crew.id === cid))
    .filter((w): w is NonNullable<typeof w> => Boolean(w && w.isOverloaded));
  const isTechProject =
    item.routedManager === 'technical_support' || item.discipline === 'Installasi';
  const projectAssignableCrew = workspace.crew.filter((c) => c.accessRole === 'crew');
  const effectiveManualCrewId =
    manualCrewId && itemAssigneeIds.includes(manualCrewId) ? manualCrewId : timerActorCrewId;
  const crewContributions = computeProjectCrewContributions(
    item,
    workspace.crew,
    workspace.timeLogs,
    workspace.activeTimers,
    nowMs
  );
  const activeContributions = crewContributions.filter((c) => c.status === 'active');
  const itemLogs = workspace.timeLogs.filter((l) => l.workItemId === item.id);
  const assignmentHistory = item.assignmentHistory || [];
  const stage = WORKFLOW_STAGE_META[item.workflowStage || 'in_execution'];
  const mgr =
    MANAGER_DIVISION_META[item.routedManager || getRoutedManagerForDiscipline(item.discipline)];

  const handleToggleChecklist = (checkId: string) => {
    const nextList = item.checklist.map((c) => (c.id === checkId ? { ...c, done: !c.done } : c));
    const doneCount = nextList.filter((c) => c.done).length;
    const nextProgress =
      nextList.length > 0 ? Math.round((doneCount / nextList.length) * 100) : item.progress;
    void updateWorkItem(item.id, { checklist: nextList, progress: nextProgress });
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckText.trim()) return;
    const nextList = [
      ...item.checklist,
      { id: `chk-${Date.now()}`, text: newCheckText.trim(), done: false },
    ];
    void updateWorkItem(item.id, { checklist: nextList });
    setNewCheckText('');
  };

  const handleSendUrgentPush = async () => {
    await sendUrgentBroadcast(item);
    triggerToast(
      'Push Mendesak Terkirim',
      `Notifikasi pembaruan ${item.code} dikirim ke crew terkait.`,
      'warning'
    );
  };

  return (
    <div
      ref={backdropRef}
      data-modal-sheet-backdrop="true"
      className="fixed inset-0 z-50 bg-black/35 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-ui-fade"
      onClick={animateClose}
    >
      <div
        ref={setSheetElement}
        {...sheetGestureProps}
        role="dialog"
        aria-modal="true"
        aria-label={`Detail ${item.title}`}
        className="w-full sm:max-w-[620px] bg-white dark:bg-[#15181E] max-h-[90dvh] rounded-t-[28px] sm:rounded-[24px] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.28)] border-t sm:border border-black/[0.12] dark:border-white/[0.12] flex flex-col overflow-hidden animate-bottom-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Handle */}
        <div
          data-sheet-handle="true"
          className="sm:hidden flex justify-center py-2.5 cursor-grab active:cursor-grabbing touch-none shrink-0"
        >
          <span className="w-10 h-1 rounded-full bg-black/20 dark:bg-white/25 animate-sheet-handle" />
        </div>

        {/* Clean Header */}
        <div className="px-5 sm:px-6 pt-1 sm:pt-4 pb-3.5 border-b border-black/[0.08] dark:border-white/[0.08] space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#6E717A] dark:text-gray-400">
                <span className="font-mono font-semibold text-[#1C1D21] dark:text-gray-100">
                  {item.requestNo || item.code}
                </span>
                <span>·</span>
                <span className={`font-semibold ${color.textClass}`}>{color.label}</span>
                <span>·</span>
                <span
                  className={
                    deadline.severity === 'overdue'
                      ? 'text-[#C11448] font-semibold'
                      : deadline.severity === 'soon'
                        ? 'text-[#B45309] font-semibold'
                        : ''
                  }
                >
                  {deadline.label}
                </span>
              </div>
              <h2 className="text-[16.5px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6] mt-1 leading-snug">
                {item.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={animateClose}
              aria-label="Tutup modal detail"
              className="w-8 h-8 rounded-full hover:bg-[#F4F5F8] dark:hover:bg-white/[0.08] flex items-center justify-center text-[#525660] dark:text-gray-300 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 3-Tab Segmented Switcher — keeps modal light & uncluttered */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#F4F5F8] dark:bg-[#1B1E24] rounded-xl border border-black/[0.06] dark:border-white/[0.08]">
            {(
              [
                { id: 'summary', label: 'Ringkasan' },
                {
                  id: 'time',
                  label:
                    itemTimers.length > 0
                      ? `Waktu (${itemTimers.length})`
                      : `Waktu (${itemLogs.length})`,
                },
                { id: 'history', label: `Tim (${crewContributions.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playUiMotionSound('tick');
                  setActiveTab(t.id);
                }}
                className={`py-1.5 px-2.5 rounded-lg text-[12px] transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === t.id
                    ? 'bg-white dark:bg-[#262B36] text-[#1C1D21] dark:text-white font-semibold shadow-2xs'
                    : 'text-[#6E717A] dark:text-gray-400 hover:text-[#1C1D21] dark:hover:text-gray-200 font-medium'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {/* TAB 1: RINGKASAN */}
          {activeTab === 'summary' && (
            <>
              {item.category === 'project' && (
                <div className="p-4 rounded-2xl bg-[#FAFBFD] dark:bg-white/[0.03] border border-black/[0.08] dark:border-white/[0.08] space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-semibold ${getProjectStatusBadgeClass(
                          item.projectStatus
                        )}`}
                      >
                        {item.projectStatus || 'Waiting List'}
                      </span>
                      <span className="text-[#6E717A] dark:text-gray-400">
                        {stage.label} · {mgr.shortLabel}
                      </span>
                    </div>

                    {isProjectLead && !editingProjectFields && (
                      <button
                        type="button"
                        onClick={() => {
                          setProjectDraft({
                            title: item.title,
                            requestNo: item.requestNo || '',
                            coordinatorDepartment: item.coordinatorDepartment || '',
                            clientName: item.clientName || '',
                            clientPhone: item.clientPhone || item.clientContact || '',
                            receivedDate: item.receivedDate || item.startDate,
                            requiredDate: item.dueDate,
                            shootingDate:
                              item.discipline === 'Shooting' ? item.shootingDate || '' : '',
                            shootingStartTime:
                              item.discipline === 'Shooting' ? item.shootingStartTime || '' : '',
                            shootingEndTime:
                              item.discipline === 'Shooting' ? item.shootingEndTime || '' : '',
                            calendarCoordination: Boolean(item.calendarCoordination),
                            discipline: item.discipline || 'Shooting',
                            changeNotes: item.changeNotes ?? item.description ?? '',
                          });
                          setEditingProjectFields(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-black/[0.10] dark:border-white/[0.12] bg-white dark:bg-[#1B1E24] text-[11.5px] font-medium text-[#1C1D21] dark:text-gray-200 hover:border-[#ee2e65] cursor-pointer"
                      >
                        <PenLine className="w-3 h-3" />
                        Edit
                      </button>
                    )}
                  </div>

                  {editingProjectFields && projectDraft ? (
                    <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-4">
                      <ProjectFieldsForm
                        value={projectDraft}
                        onChange={(patch) =>
                          setProjectDraft((prev) => (prev ? { ...prev, ...patch } : prev))
                        }
                        compact
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProjectFields(false);
                            setProjectDraft(null);
                          }}
                          className={ACTION_BTN_SECONDARY}
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={savingProjectFields || !projectDraft.title.trim()}
                          onClick={async () => {
                            setSavingProjectFields(true);
                            try {
                              const isShoot = projectDraft.discipline === 'Shooting';
                              await updateWorkItem(item.id, {
                                title: projectDraft.title.trim(),
                                requestNo: projectDraft.requestNo.trim() || item.requestNo,
                                coordinatorDepartment: projectDraft.coordinatorDepartment.trim(),
                                clientName: projectDraft.clientName.trim(),
                                clientPhone: projectDraft.clientPhone.trim(),
                                clientContact: projectDraft.clientPhone.trim(),
                                receivedDate: projectDraft.receivedDate,
                                dueDate: projectDraft.requiredDate || item.dueDate,
                                startDate:
                                  (isShoot && projectDraft.shootingDate) ||
                                  projectDraft.receivedDate ||
                                  item.startDate,
                                shootingDate: isShoot ? projectDraft.shootingDate : undefined,
                                shootingStartTime: isShoot
                                  ? projectDraft.shootingStartTime
                                  : undefined,
                                shootingEndTime: isShoot ? projectDraft.shootingEndTime : undefined,
                                calendarCoordination: projectDraft.calendarCoordination,
                                discipline: projectDraft.discipline,
                                changeNotes: projectDraft.changeNotes.trim(),
                                description: projectDraft.changeNotes.trim() || item.description,
                              });
                              setEditingProjectFields(false);
                              setProjectDraft(null);
                            } finally {
                              setSavingProjectFields(false);
                            }
                          }}
                          className={ACTION_BTN_PRIMARY}
                        >
                          <Check className="w-3.5 h-3.5" />
                          {savingProjectFields ? 'Menyimpan...' : 'Simpan'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[12.5px]">
                        <div>
                          <div className="text-[11px] text-[#6E717A] dark:text-gray-400">Klien</div>
                          <div className="font-medium text-[#1C1D21] dark:text-gray-100 truncate">
                            {item.clientName || 'Internal'}
                            {item.coordinatorDepartment ? ` · ${item.coordinatorDepartment}` : ''}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#6E717A] dark:text-gray-400">Kontak</div>
                          <div className="font-mono text-[#1C1D21] dark:text-gray-100 truncate">
                            {item.clientPhone || item.clientContact || '—'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#6E717A] dark:text-gray-400">Masuk</div>
                          <div className="text-[#1C1D21] dark:text-gray-100">
                            {formatDisplayDate(item.receivedDate || item.startDate)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#6E717A] dark:text-gray-400">
                            Digunakan
                          </div>
                          <div className="font-medium text-[#1C1D21] dark:text-gray-100">
                            {formatDisplayDate(item.dueDate)}
                          </div>
                        </div>
                      </div>

                      {item.discipline === 'Shooting' && (
                        <div className="px-3 py-2 rounded-xl bg-[#FEF1F5] dark:bg-[#ee2e65]/15 flex items-center justify-between gap-2 text-[12px]">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#9D113C] dark:text-[#fbc2d4]">
                            <Clock className="w-3.5 h-3.5" />
                            Shooting
                          </span>
                          <span className="font-mono font-semibold text-[#1C1D21] dark:text-gray-100">
                            {formatShootingSchedule(item) || 'Belum dijadwalkan'}
                          </span>
                        </div>
                      )}

                      <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#525660] dark:text-gray-300">
                          <CalendarCheck2 className="w-3.5 h-3.5 text-[#0F6E4B]" />
                          Koordinasi Kalender
                        </span>
                        <ToggleSwitch
                          checked={Boolean(item.calendarCoordination)}
                          onChange={(checked) =>
                            void updateWorkItem(item.id, { calendarCoordination: checked })
                          }
                          color="dark"
                          size="sm"
                          ariaLabel="Koordinasi Kalender"
                        />
                      </div>

                      {(item.changeNotes || item.description) && (
                        <p className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] text-[12.5px] text-[#525660] dark:text-gray-300 leading-relaxed">
                          {item.changeNotes || item.description}
                        </p>
                      )}
                    </>
                  )}

                  {item.revisionNote && (
                    <div className="p-2.5 rounded-xl bg-[#FFF5E6] text-[12px] text-[#8C5811]">
                      <strong>Revisi:</strong> {item.revisionNote}
                    </div>
                  )}
                  {item.rejectionReason && (
                    <div className="p-2.5 rounded-xl bg-[#FFECEB] text-[12px] text-[#942922]">
                      <strong>Ditolak:</strong> {item.rejectionReason}
                    </div>
                  )}
                  {item.handoverNote && (
                    <div className="p-2.5 rounded-xl bg-[#E6F9F0] text-[12px] text-[#146C43]">
                      <strong>Serah Terima:</strong> {item.handoverNote}
                    </div>
                  )}
                </div>
              )}

              {item.category !== 'project' && item.description && (
                <p className="text-[13px] text-[#525660] dark:text-gray-300 leading-relaxed">
                  {item.description}
                </p>
              )}

              {/* Crew Assignment & Core Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {item.category === 'project' ? (
                  <div className="sm:col-span-2">
                    <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                      Crew Pelaksana
                    </label>
                    <MultiCrewPicker
                      crew={
                        projectAssignableCrew.length > 0 ? projectAssignableCrew : workspace.crew
                      }
                      selectedIds={itemAssigneeIds}
                      onChange={(nextIds) =>
                        void updateWorkItem(item.id, {
                          assigneeId: nextIds[0],
                          assigneeIds: nextIds,
                        })
                      }
                      crewWorkloads={crewWorkloads}
                      estimatedHours={item.estimatedHours}
                      disabled={!isProjectLead}
                      accent={isTechProject ? 'sky' : 'rose'}
                      compact
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                      Penanggung Jawab
                    </label>
                    <CustomSelect
                      value={item.assigneeId}
                      onChange={(val) =>
                        void updateWorkItem(item.id, { assigneeId: val, assigneeIds: [val] })
                      }
                      ariaLabel="Penanggung Jawab"
                      rounded="xl"
                      size="sm"
                      className="w-full"
                      options={workspace.crew.map((c) => {
                        const wl = crewWorkloads.find((w) => w.crew.id === c.id);
                        return {
                          value: c.id,
                          label: c.name,
                          meta: `${wl?.totalActiveHours || 0}/${c.maxWeeklyHours}j`,
                        };
                      })}
                    />
                  </div>
                )}

                {item.category === 'project' && (
                  <div>
                    <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                      Tahap Kanban
                    </label>
                    <CustomSelect
                      value={item.kanbanStage}
                      onChange={(val) =>
                        void updateWorkItem(item.id, { kanbanStage: val as KanbanStage })
                      }
                      ariaLabel="Tahap Kanban"
                      rounded="xl"
                      size="sm"
                      className="w-full"
                      options={KANBAN_COLUMNS.map((col) => ({ value: col.id, label: col.title }))}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                    Prioritas
                  </label>
                  <CustomSelect
                    value={item.priority}
                    onChange={(val) =>
                      void updateWorkItem(item.id, { priority: val as PriorityLevel })
                    }
                    ariaLabel="Prioritas"
                    rounded="xl"
                    size="sm"
                    className="w-full"
                    options={[
                      { value: 'Mendesak', label: 'Mendesak' },
                      { value: 'Tinggi', label: 'Tinggi' },
                      { value: 'Sedang', label: 'Sedang' },
                      { value: 'Rendah', label: 'Rendah' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                    Kesulitan
                  </label>
                  <CustomSelect
                    value={item.difficulty}
                    onChange={(val) =>
                      void updateWorkItem(item.id, { difficulty: val as DifficultyLevel })
                    }
                    ariaLabel="Kesulitan"
                    rounded="xl"
                    size="sm"
                    className="w-full"
                    options={[
                      { value: 'Mudah', label: 'Mudah' },
                      { value: 'Menengah', label: 'Menengah' },
                      { value: 'Kompleks', label: 'Kompleks' },
                      { value: 'Kritis', label: 'Kritis' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                    Estimasi (Jam)
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={80}
                    step={0.5}
                    value={item.estimatedHours}
                    onChange={(e) =>
                      void updateWorkItem(item.id, {
                        estimatedHours: Math.max(0.5, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-black/[0.12] dark:border-white/[0.12] text-[13px] font-mono tabular-nums text-[#1C1D21] dark:text-gray-100 bg-white dark:bg-[#14171D] focus:outline-none focus:border-[#ee2e65]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                    <span>Progres</span>
                    <span className="font-mono tabular-nums font-semibold text-[#1C1D21] dark:text-gray-100">
                      {item.progress}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={item.progress}
                    onChange={(e) =>
                      void updateWorkItem(item.id, { progress: Number(e.target.value) })
                    }
                    className="w-full accent-[#ee2e65] cursor-pointer"
                  />
                </div>
              </div>

              {overloadedAssignees.length > 0 && (
                <div className="p-3 rounded-xl bg-[#FFECEB] text-[#942922] text-[12px] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Overload:{' '}
                    {overloadedAssignees
                      .map((w) => `${w.crew.name} (${w.totalActiveHours}/${w.crew.maxWeeklyHours}j)`)
                      .join(', ')}
                  </span>
                </div>
              )}

              {/* Checklist */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-semibold text-[#1C1D21] dark:text-gray-100">
                    Checklist
                  </h3>
                  <span className="text-[11.5px] font-mono tabular-nums text-[#6E717A] dark:text-gray-400">
                    {item.checklist.filter((c) => c.done).length}/{item.checklist.length}
                  </span>
                </div>

                {item.checklist.length > 0 && (
                  <div className="space-y-1.5">
                    {item.checklist.map((chk) => (
                      <button
                        key={chk.id}
                        type="button"
                        onClick={() => handleToggleChecklist(chk.id)}
                        className="w-full text-left px-3 py-2 rounded-xl border border-black/[0.07] dark:border-white/[0.08] hover:bg-[#FAFBFD] dark:hover:bg-white/[0.04] flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        {chk.done ? (
                          <CheckSquare className="w-4 h-4 text-[#10B981] shrink-0" />
                        ) : (
                          <UncheckedBox className="w-4 h-4 text-[#8C9099] shrink-0" />
                        )}
                        <span
                          className={`text-[13px] ${
                            chk.done
                              ? 'line-through text-[#8C9099]'
                              : 'text-[#1C1D21] dark:text-gray-100'
                          }`}
                        >
                          {chk.text}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleAddChecklist} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newCheckText}
                    onChange={(e) => setNewCheckText(e.target.value)}
                    placeholder="Tambah checklist..."
                    className="flex-1 h-9 px-3 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[12.5px] text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
                  />
                  <button type="submit" className={ACTION_BTN_SECONDARY}>
                    <Plus className="w-3.5 h-3.5" />
                    Tambah
                  </button>
                </form>
              </div>
            </>
          )}

          {/* TAB 2: WAKTU & LOG */}
          {activeTab === 'time' && (
            <>
              <div className="p-4 rounded-2xl bg-[#FAFBFD] dark:bg-white/[0.03] border border-black/[0.08] dark:border-white/[0.08] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-[12px] text-[#6E717A] dark:text-gray-400">
                      <span>Est. {item.estimatedHours}j</span>
                      {item.category === 'project' && item.discipline === 'Editing' && (
                        <span className="px-2 py-0.5 rounded-full bg-[#F0EFFC] text-[#3F3B99] text-[10.5px] font-semibold">
                          Auto-stop {EDITING_AUTO_STOP_LABEL}
                        </span>
                      )}
                    </div>
                    <div className="text-[26px] font-bold font-mono tabular-nums text-[#1C1D21] dark:text-gray-100 mt-0.5">
                      {item.category === 'project'
                        ? formatDurationClock(liveSeconds)
                        : formatHoursCompact(liveSeconds)}
                    </div>
                  </div>
                  {item.category === 'project' &&
                    (myRunningTimer ? (
                      <button
                        type="button"
                        onClick={() => void stopTimer(myRunningTimer.id)}
                        className={ACTION_BTN_DANGER_SOFT}
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        Stop
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void startTimer(item.id, timerActorCrewId)}
                        className={ACTION_BTN_PRIMARY}
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Start Timer
                      </button>
                    ))}
                </div>

                {itemTimers.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {itemTimers.map((tmr) => {
                      const member = workspace.crew.find((c) => c.id === tmr.crewId);
                      const elapsed = getTimerElapsedSeconds(tmr, nowMs);
                      return (
                        <span
                          key={tmr.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#1B1E24] border border-black/[0.09] dark:border-white/[0.10] text-[11.5px]"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#ee2e65] animate-pulse" />
                          <span>{member?.name.split(' ')[0] || 'Crew'}</span>
                          <span className="font-mono tabular-nums text-[#ee2e65] font-semibold">
                            {formatDurationClock(elapsed)}
                          </span>
                          {tmr.id !== myRunningTimer?.id && (
                            <button
                              type="button"
                              onClick={() => void stopTimer(tmr.id)}
                              className="text-[10.5px] font-semibold text-[#942922] hover:underline cursor-pointer"
                            >
                              Stop
                            </button>
                          )}
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Manual Time Input */}
                {(() => {
                  const manualRange = computeManualTimeRange(manualStartTime, manualEndTime);
                  return (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!manualRange.valid || savingManual) return;
                        setSavingManual(true);
                        try {
                          await addManualTimeLog({
                            workItemId: item.id,
                            crewId: effectiveManualCrewId,
                            hours: manualRange.hours,
                            startTime: manualStartTime,
                            endTime: manualEndTime,
                            date: REFERENCE_TODAY,
                            note: manualNote.trim() || 'Input jam kerja manual',
                          });
                          setManualNote('');
                        } finally {
                          setSavingManual(false);
                        }
                      }}
                      className="pt-3.5 border-t border-black/[0.07] dark:border-white/[0.08] space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-medium text-[#525660] dark:text-gray-300">
                          Catat Jam Manual
                        </span>
                        <span
                          className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full ${
                            manualRange.valid
                              ? 'bg-[#E6F9F0] text-[#146C43]'
                              : 'bg-[#FFECEB] text-[#942922]'
                          }`}
                        >
                          {manualRange.valid ? manualRange.hoursLabel : 'Akhir > Awal'}
                        </span>
                      </div>

                      {itemAssigneeIds.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {itemAssigneeIds.map((cid) => {
                            const member = workspace.crew.find((c) => c.id === cid);
                            if (!member) return null;
                            const active = effectiveManualCrewId === cid;
                            return (
                              <button
                                key={cid}
                                type="button"
                                onClick={() => setManualCrewId(cid)}
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border cursor-pointer ${
                                  active
                                    ? 'bg-[#1C1D21] text-white border-[#1C1D21]'
                                    : 'bg-white dark:bg-[#1B1E24] text-[#525660] dark:text-gray-300 border-black/[0.12] dark:border-white/[0.12]'
                                }`}
                              >
                                {member.name.split(' ')[0]}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="time"
                          required
                          value={manualStartTime}
                          onChange={(e) => setManualStartTime(e.target.value)}
                          aria-label="Waktu awal"
                          className="h-9 px-3 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-xs font-mono tabular-nums text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
                        />
                        <input
                          type="time"
                          required
                          value={manualEndTime}
                          onChange={(e) => setManualEndTime(e.target.value)}
                          aria-label="Waktu akhir"
                          className="h-9 px-3 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-xs font-mono tabular-nums text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={manualNote}
                          onChange={(e) => setManualNote(e.target.value)}
                          placeholder="Catatan pengerjaan..."
                          className="flex-1 h-9 px-3 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-xs text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
                        />
                        <button
                          type="submit"
                          disabled={savingManual || !manualRange.valid}
                          className={ACTION_BTN_SECONDARY}
                        >
                          {savingManual ? '...' : '+ Catat'}
                        </button>
                      </div>
                    </form>
                  );
                })()}
              </div>

              {/* Session Logs */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1C1D21] dark:text-gray-100">
                  <History className="w-3.5 h-3.5 text-[#6E717A]" />
                  Riwayat Sesi ({itemLogs.length})
                </div>
                {itemLogs.length > 0 ? (
                  <div className="rounded-xl border border-black/[0.08] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.07] overflow-hidden">
                    {itemLogs.map((log) => {
                      const logCrew = workspace.crew.find((c) => c.id === log.crewId);
                      return (
                        <div
                          key={log.id}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-[12px]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-[#1C1D21] dark:text-gray-100">
                                {logCrew?.name || 'Crew'}
                              </span>
                              <span className="text-[10.5px] text-[#6E717A]">
                                ·{' '}
                                {log.source === 'manual'
                                  ? 'Manual'
                                  : log.autoStopped
                                    ? `Auto ${EDITING_AUTO_STOP_LABEL}`
                                    : 'Timer'}
                              </span>
                            </div>
                            {log.note && (
                              <div className="text-[11.5px] text-[#6E717A] dark:text-gray-400 truncate">
                                {log.note}
                              </div>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono tabular-nums font-semibold text-[#1C1D21] dark:text-gray-100">
                              {formatHoursCompact(log.durationSeconds)}
                            </div>
                            <div className="text-[10.5px] text-[#8C9099] tabular-nums">
                              {formatRelativeTimeId(log.endedAt)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-6 text-center text-[12px] text-[#8A8D98] rounded-xl border border-dashed border-black/[0.10] dark:border-white/[0.10]">
                    Belum ada log waktu tercatat.
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 3: TIM & RIWAYAT */}
          {activeTab === 'history' && (
            <>
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1C1D21] dark:text-gray-100">
                  <Users className="w-3.5 h-3.5 text-[#6E717A]" />
                  Kontribusi Crew
                </div>
                <div className="space-y-2">
                  {crewContributions.map((entry) => {
                    const isPrev = entry.status === 'previous';
                    const running = entry.activeTimer;
                    return (
                      <div
                        key={entry.crew.id}
                        className="p-3 rounded-xl border border-black/[0.08] dark:border-white/[0.08] bg-[#FAFBFD] dark:bg-white/[0.03] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              data-dark-preserve="true"
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-[10.5px] font-bold shrink-0 ${entry.crew.avatarBg} ${entry.crew.avatarText}`}
                            >
                              {entry.crew.initials}
                            </span>
                            <div className="min-w-0">
                              <div className="text-[13px] font-semibold text-[#1C1D21] dark:text-gray-100 truncate">
                                {entry.crew.name}
                              </div>
                              <div className="text-[11px] text-[#6E717A] dark:text-gray-400">
                                {isPrev ? 'Sebelumnya' : 'Aktif'} · {entry.sessionsCount} sesi
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-right font-mono tabular-nums">
                              <div className="text-[12.5px] font-semibold text-[#1C1D21] dark:text-gray-100">
                                {entry.loggedSeconds > 0
                                  ? formatHoursCompact(entry.loggedSeconds)
                                  : '0j'}
                              </div>
                              {entry.sharePct > 0 && (
                                <div className="text-[10.5px] text-[#6E717A]">{entry.sharePct}%</div>
                              )}
                            </div>
                            {!isPrev && activeContributions.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  running
                                    ? void stopTimer(running.id)
                                    : void startTimer(item.id, entry.crew.id)
                                }
                                className={`h-7 px-2.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                                  running
                                    ? 'bg-[#FFECEB] text-[#942922]'
                                    : 'bg-white dark:bg-[#1B1E24] border border-black/[0.10] text-[#1C1D21] dark:text-gray-200 hover:border-[#ee2e65]'
                                }`}
                              >
                                {running ? 'Stop' : 'Start'}
                              </button>
                            )}
                          </div>
                        </div>
                        {entry.sharePct > 0 && (
                          <div className="h-1.5 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                            <div
                              style={{ width: `${entry.sharePct}%` }}
                              className={`h-full rounded-full ${
                                isPrev ? 'bg-[#94A3B8]' : 'bg-[#ee2e65]'
                              }`}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {assignmentHistory.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1C1D21] dark:text-gray-100">
                    <ArrowRightLeft className="w-3.5 h-3.5 text-[#6E717A]" />
                    Riwayat Penugasan
                  </div>
                  <div className="rounded-xl border border-black/[0.08] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                    {assignmentHistory.slice(0, 6).map((hist) => (
                      <div
                        key={hist.id}
                        className="px-3.5 py-2.5 flex items-start justify-between gap-2 text-[12px]"
                      >
                        <span className="text-[#525660] dark:text-gray-300">{hist.note}</span>
                        <span className="text-[11px] text-[#8C9099] shrink-0 tabular-nums">
                          {formatRelativeTimeId(hist.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Clean Footer */}
        <div className="px-5 sm:px-6 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] sm:pb-3.5 border-t border-black/[0.08] dark:border-white/[0.08] bg-[#FAFBFD] dark:bg-[#121418] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {item.category === 'project' && item.workflowStage === 'in_execution' && (
              <button
                type="button"
                onClick={() =>
                  void transitionProjectWorkflow(item.id, {
                    action: 'submit_to_manager',
                    actorCrewId: currentCrewId,
                    handoverNote: 'Project selesai dikerjakan Crew dan dikembalikan ke Manager.',
                  })
                }
                className={ACTION_BTN_PRIMARY}
              >
                <Send className="w-3.5 h-3.5" />
                Serahkan ke Manager
              </button>
            )}
            {item.category === 'project' && item.workflowStage === 'pending_handover' && (
              <button
                type="button"
                onClick={() =>
                  void transitionProjectWorkflow(item.id, {
                    action: 'deliver_to_client',
                    actorCrewId: currentCrewId,
                  })
                }
                className={ACTION_BTN_PRIMARY}
              >
                <Send className="w-3.5 h-3.5" />
                Berikan ke Klien
              </button>
            )}
            {item.category === 'project' && item.workflowStage === 'pending_review' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedWorkItemId(null);
                  setActivePage('project_manager');
                }}
                className={ACTION_BTN_PRIMARY}
              >
                Buka Project Manager
              </button>
            )}
            {item.category === 'project' &&
              (item.workflowStage === 'revision_admin' ||
                item.workflowStage === 'rejected_manager') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedWorkItemId(null);
                    setActivePage('overview');
                  }}
                  className={ACTION_BTN_PRIMARY}
                >
                  Tindaklanjuti
                </button>
              )}
            <button
              type="button"
              onClick={() => void handleSendUrgentPush()}
              className={ACTION_BTN_SOFT_PRIMARY}
            >
              <BellRing className="w-3.5 h-3.5" />
              Push
            </button>
          </div>

          {(item.category === 'project'
            ? isProjectLead
            : item.assigneeId === currentCrewId || isProjectLead) &&
            (confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className={ACTION_BTN_SECONDARY}
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDelete(false);
                    void deleteWorkItem(item.id);
                  }}
                  className={ACTION_BTN_DANGER_SOFT}
                >
                  Hapus
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[12.5px] font-medium text-[#942922] hover:bg-[#FFECEB] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus
              </button>
            ))}
        </div>
      </div>
    </div>
  );
};
