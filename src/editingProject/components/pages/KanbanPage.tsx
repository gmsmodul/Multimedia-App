import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Search,
  AlertTriangle,
  Clock,
  Send,
  Film,
  Wrench,
  Layers,
} from 'lucide-react';
import { InfoPopover } from '../../../components/ui/InfoPopover';
import { SplitFilterButton } from '../../../components/ui/SplitFilterButton';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  KANBAN_COLUMNS,
  PRIORITY_STYLE,
  getRoutedManagerForDiscipline,
  getWorkBarColor,
} from '../../constants/theme';
import {
  formatHoursCompact,
  formatShootingSchedule,
  getDeadlineStatus,
  getLiveLoggedSeconds,
  getWorkItemAssignees,
  isCrewAssignedToItem,
} from '../../utils/formatters';
import { HorizontalSlideTrack } from '../ui/HorizontalSlideTrack';
import { LazyLoadSentinel } from '../ui/LazyLoadSentinel';
import { playUiMotionSound } from '../../utils/uiMotionSound';
import type { KanbanStage, PriorityLevel, ProjectDiscipline, WorkItem } from '../../types';

const KANBAN_COLUMN_BATCH = 10;

export const KanbanPage: React.FC = () => {
  const {
    workspace,
    nowMs,
    currentCrewId,
    crewWorkloads,
    kanbanDivisionFilter,
    setKanbanDivisionFilter,
    updateWorkItem,
    transitionProjectWorkflow,
    setSelectedWorkItemId,
    triggerToast,
  } = useWorkspace();

  const isAll = kanbanDivisionFilter === 'all';
  const isTech = kanbanDivisionFilter === 'technical_support';

  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [disciplineFilter, setDisciplineFilter] = useState<'Semua' | ProjectDiscipline>('Semua');
  const [priorityFilter, setPriorityFilter] = useState<'Semua' | PriorityLevel>('Semua');
  const [crewFilter, setCrewFilter] = useState<string>('Semua');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<KanbanStage | null>(null);
  const [mobileStage, setMobileStage] = useState<KanbanStage>('production');
  const [columnLimits, setColumnLimits] = useState<Partial<Record<KanbanStage, number>>>({});

  // Reset local filters when switching division tab
  useEffect(() => {
    setDisciplineFilter('Semua');
    setCrewFilter('Semua');
    setColumnLimits({});
  }, [kanbanDivisionFilter]);

  useEffect(() => {
    setColumnLimits({});
  }, [deferredSearch, disciplineFilter, priorityFilter, crewFilter]);

  const allKanbanProjects = useMemo(() => {
    if (!workspace) return [];
    return workspace.workItems.filter((item) => {
      if (item.category !== 'project') return false;
      if (
        item.workflowStage === 'pending_review' ||
        item.workflowStage === 'revision_admin' ||
        item.workflowStage === 'rejected_manager'
      ) {
        return false;
      }
      return true;
    });
  }, [workspace]);

  const videoTabCount = useMemo(
    () =>
      allKanbanProjects.filter(
        (item) =>
          (item.routedManager || getRoutedManagerForDiscipline(item.discipline)) ===
          'video_production'
      ).length,
    [allKanbanProjects]
  );

  const techTabCount = useMemo(
    () =>
      allKanbanProjects.filter(
        (item) =>
          (item.routedManager || getRoutedManagerForDiscipline(item.discipline)) ===
          'technical_support'
      ).length,
    [allKanbanProjects]
  );

  const projectItems = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return allKanbanProjects.filter((item) => {
      const routed = item.routedManager || getRoutedManagerForDiscipline(item.discipline);
      if (!isAll && routed !== kanbanDivisionFilter) return false;
      if (!isTech && disciplineFilter !== 'Semua' && item.discipline !== disciplineFilter) {
        return false;
      }
      if (priorityFilter !== 'Semua' && item.priority !== priorityFilter) return false;
      if (crewFilter !== 'Semua' && !isCrewAssignedToItem(item, crewFilter)) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.code.toLowerCase().includes(q) &&
        !(item.requestNo || '').toLowerCase().includes(q) &&
        !(item.coordinatorDepartment || '').toLowerCase().includes(q) &&
        !(item.clientName || '').toLowerCase().includes(q) &&
        !(item.clientPhone || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    allKanbanProjects,
    isAll,
    kanbanDivisionFilter,
    isTech,
    deferredSearch,
    disciplineFilter,
    priorityFilter,
    crewFilter,
  ]);

  const cardsByStage = useMemo(() => {
    const grouped = {} as Record<KanbanStage, WorkItem[]>;
    for (const col of KANBAN_COLUMNS) {
      grouped[col.id] = [];
    }
    for (const item of projectItems) {
      const list = grouped[item.kanbanStage];
      if (list) list.push(item);
    }
    return grouped;
  }, [projectItems]);

  const divisionCrewOptions = useMemo(() => {
    if (!workspace) return [];
    if (isAll) return workspace.crew;
    const filtered = workspace.crew.filter((c) =>
      isTech
        ? c.division === 'Installasi' || c.accessRole === 'tech_manager'
        : c.division === 'Shooting' || c.division === 'Editing' || c.accessRole === 'video_manager'
    );
    return filtered.length > 0 ? filtered : workspace.crew;
  }, [workspace, isAll, isTech]);

  if (!workspace) return null;

  const moveCard = async (itemId: string, targetStage: KanbanStage) => {
    const item = workspace.workItems.find((w) => w.id === itemId);
    if (!item || item.kanbanStage === targetStage) return;

    if (targetStage === 'review' && item.workflowStage === 'in_execution') {
      await transitionProjectWorkflow(item.id, {
        action: 'submit_to_manager',
        actorCrewId: currentCrewId,
        handoverNote: 'Project selesai dikerjakan dan dikembalikan ke Manager.',
      });
      return;
    }

    const colTitle = KANBAN_COLUMNS.find((c) => c.id === targetStage)?.title || targetStage;
    await updateWorkItem(itemId, { kanbanStage: targetStage });
    triggerToast('Status Project Diperbarui', `${item.code} → ${colTitle}`, 'info');
  };

  const handleSubmitToManager = async (item: WorkItem) => {
    playUiMotionSound('success');
    await transitionProjectWorkflow(item.id, {
      action: 'submit_to_manager',
      actorCrewId: currentCrewId,
      handoverNote: 'Selesai dikerjakan Crew, siap ditinjau Manager.',
    });
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-7 space-y-4 sm:space-y-5 md:h-full flex flex-col w-full ui-stagger">
      {/* Servolution Unified Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 md:pb-5 border-b border-black/[0.06] dark:border-white/[0.08]">
        <div className="hidden md:flex items-center gap-2">
          <h1 className="text-[24px] font-semibold tracking-tight text-[#1C1D21] dark:text-[#F3F4F6]">
            Progress
          </h1>
          <InfoPopover
            label="Info Progress"
            content="Papan Kanban eksekusi project. Seret kartu antar tahap atau gunakan tombol panah untuk memindahkan progres pekerjaan."
          />
        </div>

        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 w-full md:w-auto">
          <div className="grid grid-cols-3 sm:inline-grid sm:grid-cols-3 gap-1 p-1 bg-[#F4F5F8] dark:bg-white/[0.06] rounded-full border border-black/[0.08] dark:border-white/[0.08] w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                playUiMotionSound('tick');
                setKanbanDivisionFilter('all');
              }}
              className={`py-1.5 px-3 rounded-full text-[12px] transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                isAll
                  ? 'bg-white dark:bg-[#1E222B] text-[#1C1D21] dark:text-white font-semibold shadow-2xs'
                  : 'text-[#6E717A] dark:text-gray-400 hover:text-[#1C1D21] dark:hover:text-gray-200 font-medium'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Semua ({allKanbanProjects.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playUiMotionSound('tick');
                setKanbanDivisionFilter('video_production');
              }}
              className={`py-1.5 px-3 rounded-full text-[12px] transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                kanbanDivisionFilter === 'video_production'
                  ? 'bg-white dark:bg-[#1E222B] text-[#9D113C] dark:text-[#fbc2d4] font-semibold shadow-2xs'
                  : 'text-[#6E717A] dark:text-gray-400 hover:text-[#1C1D21] dark:hover:text-gray-200 font-medium'
              }`}
            >
              <Film className="w-3.5 h-3.5 shrink-0" />
              <span>Video ({videoTabCount})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playUiMotionSound('tick');
                setKanbanDivisionFilter('technical_support');
              }}
              className={`py-1.5 px-3 rounded-full text-[12px] transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                isTech
                  ? 'bg-white dark:bg-[#1E222B] text-[#0369A1] dark:text-[#7DD3FC] font-semibold shadow-2xs'
                  : 'text-[#6E717A] dark:text-gray-400 hover:text-[#1C1D21] dark:hover:text-gray-200 font-medium'
              }`}
            >
              <Wrench className="w-3.5 h-3.5 shrink-0" />
              <span>Tech ({techTabCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Servolution Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] sm:max-w-[260px]">
          <Search className="w-3.5 h-3.5 text-[#8A8D98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isAll
                ? 'Cari project...'
                : isTech
                  ? 'Cari project installasi...'
                  : 'Cari project video...'
            }
            className="w-full h-9 pl-9 pr-3 rounded-full border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#15181E] text-[12.5px] text-[#1C1D21] dark:text-gray-100 placeholder:text-[#8A8D98] focus:outline-none focus:border-[#ee2e65] transition-colors"
          />
        </div>

        {!isTech && (
          <SplitFilterButton
            value={disciplineFilter}
            onChange={(val) => setDisciplineFilter(val as 'Semua' | ProjectDiscipline)}
            prefix="Tipe"
            variant="surface"
            ariaLabel="Filter tipe"
            options={
              isAll
                ? [
                    { value: 'Semua', label: 'Semua' },
                    { value: 'Shooting', label: 'Shooting' },
                    { value: 'Editing', label: 'Editing' },
                    { value: 'Installasi', label: 'Installasi' },
                  ]
                : [
                    { value: 'Semua', label: 'Semua' },
                    { value: 'Shooting', label: 'Shooting' },
                    { value: 'Editing', label: 'Editing' },
                  ]
            }
          />
        )}

        <SplitFilterButton
          value={priorityFilter}
          onChange={(val) => setPriorityFilter(val as 'Semua' | PriorityLevel)}
          prefix="Prioritas"
          variant="surface"
          ariaLabel="Filter prioritas"
          options={[
            { value: 'Semua', label: 'Semua' },
            { value: 'Mendesak', label: 'Mendesak' },
            { value: 'Tinggi', label: 'Tinggi' },
            { value: 'Sedang', label: 'Sedang' },
            { value: 'Rendah', label: 'Rendah' },
          ]}
        />

        <SplitFilterButton
          value={crewFilter}
          onChange={setCrewFilter}
          prefix="Kru"
          variant="surface"
          ariaLabel="Filter kru"
          options={[
            { value: 'Semua', label: 'Semua' },
            ...divisionCrewOptions.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
      </div>


      {/* Mobile Stage Switcher (md:hidden) — UI-KIT HorizontalSlideTrack with moving rail */}
      <HorizontalSlideTrack
        className="md:hidden"
        accent="primary"
        visibility="mobile-only"
        activeKey={mobileStage}
        trackClassName="flex items-center gap-1.5"
      >
        {KANBAN_COLUMNS.map((col) => {
          const count = cardsByStage[col.id].length;
          const active = mobileStage === col.id;
          return (
            <button
              key={`mob-tab-${col.id}`}
              type="button"
              data-slide-active={active ? 'true' : undefined}
              onClick={() => {
                playUiMotionSound('tick');
                setMobileStage(col.id);
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-full text-[12px] whitespace-nowrap shrink-0 flex items-center gap-1.5 border transition-colors cursor-pointer ${
                active
                  ? isTech
                    ? 'bg-[#0284C7] text-white border-[#0284C7] font-semibold shadow-xs'
                    : 'bg-[#ee2e65] text-white border-[#ee2e65] font-semibold shadow-xs'
                  : 'bg-white dark:bg-[#1B1E24] text-[#525660] dark:text-gray-300 border-black/[0.12] dark:border-white/[0.12] font-medium'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-white' : col.dotColor}`} />
              <span>{col.title}</span>
              <span className="font-mono tabular-nums text-[11px] opacity-85">{count}</span>
            </button>
          );
        })}
      </HorizontalSlideTrack>

      {/* Kanban Board: Single Full-Width Column on Mobile, Horizontal 5-Column Drag-and-Drop on md+ */}
      <div
        data-no-pull="true"
        className="flex-1 min-h-0 md:overflow-x-auto pb-2 md:pb-3 ui-scrollbar-violet"
      >
        <div className="grid grid-cols-1 md:grid-flow-col md:auto-cols-[minmax(268px,1fr)] gap-3.5 md:min-h-[480px]">
          {KANBAN_COLUMNS.map((col, colIndex) => {
            const cards = cardsByStage[col.id];
            const colLimit = columnLimits[col.id] ?? KANBAN_COLUMN_BATCH;
            const visibleCards = cards.slice(0, colLimit);
            const wipExceeded = col.wipLimit !== null && cards.length > col.wipLimit;
            const isDropTarget = dragOverCol === col.id;
            const visibleOnMobile = mobileStage === col.id;

            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(col.id);
                }}
                onDragLeave={() => setDragOverCol((prev) => (prev === col.id ? null : prev))}
                onDrop={(e) => {
                  e.preventDefault();
                  const droppedId = e.dataTransfer.getData('text/plain') || draggingId;
                  setDragOverCol(null);
                  setDraggingId(null);
                  if (droppedId) void moveCard(droppedId, col.id);
                }}
                className={`${visibleOnMobile ? 'flex' : 'hidden md:flex'} rounded-2xl border p-3 flex-col transition-colors ${
                  isDropTarget
                    ? isTech
                      ? 'bg-[#E0F2FE]/70 dark:bg-sky-500/10 border-[#0284C7]/60'
                      : 'bg-[#FEF1F5]/70 dark:bg-[#ee2e65]/10 border-[#ee2e65]/60'
                    : 'bg-[#F6F7FA] dark:bg-[#111318] border-black/[0.08] dark:border-white/[0.08]'
                }`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between gap-2 px-1 pb-2.5 mb-2.5 border-b border-black/[0.06] dark:border-white/[0.08]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${col.dotColor}`} />
                    <h2 className="text-[13px] font-bold text-[#1C1D21] dark:text-gray-100 truncate">
                      {col.title}
                    </h2>
                  </div>
                  <div className="text-[11.5px] font-mono tabular-nums shrink-0 flex items-center gap-1">
                    <span
                      className={
                        wipExceeded
                          ? 'text-[#C11448] dark:text-rose-300 font-bold'
                          : 'text-[#6E717A] dark:text-gray-400'
                      }
                    >
                      {cards.length}
                    </span>
                    {wipExceeded && <AlertTriangle className="w-3.5 h-3.5 text-[#C11448]" />}
                  </div>
                </div>

                {/* Minimal Scannable Cards (Lazy-loaded 10 per batch) */}
                <div className="space-y-2.5 flex-1">
                  {visibleCards.map((item) => {
                    const assignees = getWorkItemAssignees(item, workspace.crew);
                    const bar = getWorkBarColor(item.category, item.discipline);
                    const dl = getDeadlineStatus(item.dueDate, item.status);
                    const liveSec = getLiveLoggedSeconds(item, workspace.activeTimers, nowMs);

                    return (
                      <article
                        key={item.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggingId(item.id);
                          e.dataTransfer.setData('text/plain', item.id);
                        }}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDragOverCol(null);
                        }}
                        className={`rounded-xl bg-white dark:bg-[#15181E] border border-black/[0.08] dark:border-white/[0.10] p-3.5 transition-shadow hover:shadow-[0_6px_16px_-8px_rgba(15,23,42,0.14)] cursor-grab active:cursor-grabbing ${
                          draggingId === item.id ? 'opacity-50' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono text-[#6E717A] dark:text-gray-400 truncate">
                            {item.requestNo || item.code} ·{' '}
                            <span className={`font-sans font-semibold ${bar.textClass}`}>
                              {item.discipline}
                            </span>
                          </span>
                          <span className={`shrink-0 font-semibold ${PRIORITY_STYLE[item.priority].text}`}>
                            {item.priority}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedWorkItemId(item.id)}
                          className="mt-1.5 text-[13.5px] font-bold text-[#1C1D21] dark:text-gray-100 hover:text-[#ee2e65] text-left leading-snug line-clamp-2 block w-full cursor-pointer"
                        >
                          {item.title}
                        </button>

                        {(() => {
                          const shootSched = formatShootingSchedule(item);
                          if (!shootSched) return null;
                          return (
                            <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF1F5] dark:bg-[#ee2e65]/20 text-[#9D113C] dark:text-[#fbc2d4] text-[10.5px] font-semibold max-w-full truncate">
                              <Clock className="w-3 h-3 shrink-0" />
                              <span className="truncate">Shoot {shootSched}</span>
                            </div>
                          );
                        })()}

                        {item.revisionNote && item.workflowStage === 'in_execution' && (
                          <div className="mt-2 text-[11px] text-[#942922] dark:text-rose-300 truncate">
                            Revisi: {item.revisionNote}
                          </div>
                        )}

                        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#6E717A] dark:text-gray-400">
                          <span>
                            {formatHoursCompact(liveSec)} / {item.estimatedHours}j
                          </span>
                          <span>{item.progress}%</span>
                        </div>

                        <div className="mt-1 h-1 w-full rounded-full bg-[#EFEFF4] dark:bg-white/[0.08] overflow-hidden">
                          <div
                            style={{ width: `${item.progress}%` }}
                            className={`h-full rounded-full ${bar.barClass}`}
                          />
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {assignees.length > 0 && (
                              <div
                                className="flex items-center -space-x-1.5 shrink-0"
                                title={assignees
                                  .map((member) => {
                                    const mwl = crewWorkloads.find((w) => w.crew.id === member.id);
                                    return `${member.name}${mwl?.isOverloaded ? ' (Overload)' : ''}`;
                                  })
                                  .join(', ')}
                              >
                                {assignees.slice(0, 3).map((member) => (
                                  <span
                                    key={member.id}
                                    data-dark-preserve="true"
                                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[9.5px] font-bold ring-2 ring-white dark:ring-[#1B1E24] ${member.avatarBg} ${member.avatarText}`}
                                  >
                                    {member.initials}
                                  </span>
                                ))}
                                {assignees.length > 3 && (
                                  <span className="w-6 h-6 rounded-full flex items-center justify-center text-[9.5px] font-bold bg-[#EFEFF4] text-[#525660] ring-2 ring-white dark:ring-[#1B1E24]">
                                    +{assignees.length - 3}
                                  </span>
                                )}
                              </div>
                            )}
                            <span
                              className={`text-[11px] inline-flex items-center gap-1 truncate ${
                                dl.severity === 'overdue'
                                  ? 'text-[#C11448] font-semibold'
                                  : dl.severity === 'soon'
                                    ? 'text-[#B45309] font-semibold'
                                    : 'text-[#6E717A]'
                              }`}
                            >
                              <Clock className="w-3 h-3 shrink-0" />
                              <span className="truncate">{dl.label}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-1 md:gap-0.5 shrink-0">
                            {item.workflowStage === 'in_execution' && (
                              <button
                                type="button"
                                onClick={() => void handleSubmitToManager(item)}
                                title="Selesai & Kembalikan ke Manager"
                                className="w-9 h-9 md:w-7 md:h-7 rounded-lg bg-[#FEF1F5]/70 md:bg-transparent hover:bg-[#FEF1F5] text-[#ee2e65] flex items-center justify-center cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {colIndex > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  void moveCard(item.id, KANBAN_COLUMNS[colIndex - 1].id)
                                }
                                title="Geser kiri"
                                className="w-8 h-9 md:w-6 md:h-7 rounded-lg bg-[#F6F7FA] md:bg-transparent hover:bg-[#F4F5F8] text-[#6E717A] flex items-center justify-center cursor-pointer"
                              >
                                <ArrowLeft className="w-3.5 h-3.5 md:w-3 md:h-3" />
                              </button>
                            )}
                            {colIndex < KANBAN_COLUMNS.length - 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  void moveCard(item.id, KANBAN_COLUMNS[colIndex + 1].id)
                                }
                                title="Geser kanan"
                                className="w-8 h-9 md:w-6 md:h-7 rounded-lg bg-[#F6F7FA] md:bg-transparent hover:bg-[#F4F5F8] text-[#6E717A] flex items-center justify-center cursor-pointer"
                              >
                                <ArrowRight className="w-3.5 h-3.5 md:w-3 md:h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}

                  {cards.length > visibleCards.length && (
                    <LazyLoadSentinel
                      remaining={cards.length - visibleCards.length}
                      batchSize={KANBAN_COLUMN_BATCH}
                      onLoadMore={() =>
                        setColumnLimits((prev) => ({
                          ...prev,
                          [col.id]: (prev[col.id] ?? KANBAN_COLUMN_BATCH) + KANBAN_COLUMN_BATCH,
                        }))
                      }
                      itemLabel="kartu"
                      compact
                    />
                  )}

                  {cards.length === 0 && (
                    <div className="py-8 text-center text-[12px] text-[#8C9099] dark:text-gray-500 border border-dashed border-black/[0.10] dark:border-white/[0.10] rounded-xl">
                      Kosong
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
