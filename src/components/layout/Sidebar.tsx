import React, { useRef, useState, useLayoutEffect } from 'react';
import {
  LayoutGrid,
  Library,
  BookOpen,
  Clock,
  FileCheck,
  Bookmark,
  Calendar as CalendarIcon,
  Users,
  BarChart2,
  FileText,
  Settings,
  PanelLeft,
  Layers,
  GraduationCap,
  Zap,
  ArrowLeft,
  ChevronDown,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageId } from '../../types';
import { HOME_SIDEBAR_GROUPS, WORKSPACES_REGISTRY } from '../../constants/workspaces';
import { useWorkspace as useEditingProject } from '../../editingProject/context/WorkspaceContext';
import {
  ACCESS_ROLE_META,
  getRoutedManagerForDiscipline,
} from '../../editingProject/constants/theme';
import { playUiMotionSound } from '../../utils/uiMotionSound';

export const Sidebar: React.FC = () => {
  const {
    activeWorkspace,
    activeModulePage,
    setActiveModulePage,
    enterWorkspace,
    goBackToHome,
    activePage,
    setActivePage,
    sidebarOpen,
    setSidebarOpen,
    materialsList,
    isProfileOpen,
    openProfile,
    userProfile,
  } = useApp();

  const [avatarError, setAvatarError] = useState(false);
  const [editingCrewMenuOpen, setEditingCrewMenuOpen] = useState(false);

  const {
    workspace: editingWorkspace,
    currentCrew: editingCurrentCrew,
    currentCrewId: editingCurrentCrewId,
    setCurrentCrewId: setEditingCurrentCrewId,
    crewWorkloads: editingCrewWorkloads,
  } = useEditingProject();

  const editingOverloadedCount = editingCrewWorkloads.filter((w) => w.isOverloaded).length;
  const editingActiveTimerCount = editingWorkspace?.activeTimers.length || 0;
  const editingProjects = (editingWorkspace?.workItems || []).filter((w) => w.category === 'project');

  const editingCounts = editingProjects.reduce(
    (acc, item) => {
      const routed = item.routedManager || getRoutedManagerForDiscipline(item.discipline);
      if (item.workflowStage === 'revision_admin') acc.revision += 1;
      if (item.workflowStage === 'pending_review') {
        if (routed === 'technical_support') acc.techReview += 1;
        else acc.videoReview += 1;
      }
      if (item.workflowStage === 'in_execution') {
        if (routed === 'technical_support') acc.techExec += 1;
        else acc.videoExec += 1;
      }
      if (item.workflowStage === 'pending_handover') {
        if (routed === 'technical_support') acc.techHandover += 1;
        else acc.videoHandover += 1;
      }
      return acc;
    },
    {
      revision: 0,
      videoReview: 0,
      techReview: 0,
      videoExec: 0,
      techExec: 0,
      videoHandover: 0,
      techHandover: 0,
    }
  );

  const getEditingBadge = (
    id: string
  ): { text: string; isTag?: boolean; title?: string } | null => {
    const totalManagerQueue =
      editingCounts.videoReview +
      editingCounts.techReview +
      editingCounts.videoHandover +
      editingCounts.techHandover;
    const totalExec = editingCounts.videoExec + editingCounts.techExec;

    if (id === 'overview' && editingCounts.revision > 0) {
      return {
        text: `${editingCounts.revision} rev`,
        isTag: true,
        title: `${editingCounts.revision} project menunggu revisi`,
      };
    }
    if (id === 'project_manager' && totalManagerQueue > 0) {
      return {
        text: String(totalManagerQueue),
        title: `${totalManagerQueue} antrian tinjauan & handover manager`,
      };
    }
    if (id === 'kanban_video' && totalExec > 0) {
      return {
        text: String(totalExec),
        title: `${totalExec} project dalam eksekusi`,
      };
    }
    if (id === 'workload' && editingOverloadedCount > 0) {
      return {
        text: String(editingOverloadedCount),
        title: `${editingOverloadedCount} kru melebihi batas beban kerja`,
      };
    }
    if (id === 'workload' && editingActiveTimerCount > 0) {
      return {
        text: `${editingActiveTimerCount} aktif`,
        isTag: true,
        title: `${editingActiveTimerCount} timer aktif berjalan`,
      };
    }
    return null;
  };

  const servolutionMainMenu = [
    { id: 'overview' as PageId, label: 'Overview', icon: LayoutGrid, badge: '⌘ M', isTag: true },
    { id: 'materials' as PageId, label: 'Materials', icon: Library, badge: materialsList.length > 0 ? String(materialsList.length) : null },
    { id: 'prep' as PageId, label: 'Class Preparation', icon: BookOpen },
    { id: 'attendance' as PageId, label: 'Attendance', icon: Clock },
    { id: 'exams' as PageId, label: 'Exams', icon: FileCheck },
    { id: 'assignments' as PageId, label: 'Assignment', icon: Bookmark },
    { id: 'livequiz' as PageId, label: 'LiveQuiz', icon: Zap },
    { id: 'schedule' as PageId, label: 'Schedule', icon: CalendarIcon },
    { id: 'students' as PageId, label: 'Students', icon: Users },
    { id: 'trainers' as PageId, label: 'Trainer', icon: GraduationCap },
    { id: 'analytics' as PageId, label: 'Analytics', icon: BarChart2 },
    { id: 'reports' as PageId, label: 'Reports', icon: FileText },
  ];

  const servolutionSettingsMenu = [
    { id: 'uikit' as PageId, label: 'UI Design System', icon: Layers, highlight: true },
  ];

  const mainMenuRef = useRef<HTMLDivElement>(null);
  const scrollWrapperRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeMenuBtnRef = useRef<HTMLButtonElement | null>(null);
  const [menuIndicator, setMenuIndicator] = useState({ top: 0, height: 0, visible: false });
  const [peekMaxHeight, setPeekMaxHeight] = useState<number | null>(null);

  const editingMenuRef = useRef<HTMLDivElement>(null);
  const activeEditingBtnRef = useRef<HTMLButtonElement | null>(null);
  const [editingMenuIndicator, setEditingMenuIndicator] = useState({
    top: 0,
    height: 0,
    visible: false,
  });

  useLayoutEffect(() => {
    const updateMenuIndicator = () => {
      if (activeWorkspace === 'servolution' && !isProfileOpen) {
        const container = mainMenuRef.current;
        const activeBtn = activeMenuBtnRef.current;
        const isMainActive = servolutionMainMenu.some((m) => m.id === activePage);
        if (!container || !activeBtn || !isMainActive) {
          setMenuIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        } else {
          const cRect = container.getBoundingClientRect();
          const bRect = activeBtn.getBoundingClientRect();
          if (bRect.height > 0) {
            setMenuIndicator({
              top: bRect.top - cRect.top,
              height: bRect.height,
              visible: true,
            });
          }
        }
      } else {
        setMenuIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      }

      if (activeWorkspace === 'editing-project' && !isProfileOpen && activeModulePage !== 'settings') {
        const container = editingMenuRef.current;
        const activeBtn = activeEditingBtnRef.current;
        if (!container || !activeBtn) {
          setEditingMenuIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        } else {
          const cRect = container.getBoundingClientRect();
          const bRect = activeBtn.getBoundingClientRect();
          if (bRect.height > 0) {
            setEditingMenuIndicator({
              top: bRect.top - cRect.top,
              height: bRect.height,
              visible: true,
            });
          }
        }
      } else {
        setEditingMenuIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      }
    };

    updateMenuIndicator();
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateMenuIndicator) : null;
    if (ro && mainMenuRef.current) ro.observe(mainMenuRef.current);
    if (ro && editingMenuRef.current) ro.observe(editingMenuRef.current);
    return () => ro?.disconnect();
  }, [activeWorkspace, activePage, activeModulePage, isProfileOpen, sidebarOpen]);

  // Size scroll viewport so the last visible boundary item shows half its text when scrollable
  useLayoutEffect(() => {
    const computePeekHeight = () => {
      const wrapper = scrollWrapperRef.current;
      const scroller = scrollContainerRef.current;
      if (!wrapper || !scroller) return;

      const availableHeight = wrapper.clientHeight;
      const totalHeight = scroller.scrollHeight;

      if (availableHeight <= 0 || totalHeight <= availableHeight + 2) {
        setPeekMaxHeight((prev) => (prev !== null ? null : prev));
        return;
      }

      const scrollerRect = scroller.getBoundingClientRect();
      const items = Array.from(
        scroller.querySelectorAll<HTMLElement>('[data-sidebar-item="true"]')
      );

      let targetMid: number | null = null;
      for (const item of items) {
        const rect = item.getBoundingClientRect();
        const topInContent = rect.top - scrollerRect.top + scroller.scrollTop;
        const midInContent = topInContent + rect.height * 0.5;
        if (midInContent <= availableHeight) {
          targetMid = Math.round(midInContent);
        } else {
          break;
        }
      }

      setPeekMaxHeight((prev) => (prev !== targetMid ? targetMid : prev));
    };

    computePeekHeight();
    const wrapper = scrollWrapperRef.current;
    const scroller = scrollContainerRef.current;
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(computePeekHeight) : null;
    if (ro && wrapper) ro.observe(wrapper);
    if (ro && scroller) ro.observe(scroller);
    window.addEventListener('resize', computePeekHeight);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', computePeekHeight);
    };
  }, [activeWorkspace, sidebarOpen, materialsList.length]);

  const currentWorkspace = WORKSPACES_REGISTRY[activeWorkspace] || WORKSPACES_REGISTRY.home;
  const BrandIcon = currentWorkspace.icon;

  const isSettingsActive =
    !isProfileOpen &&
    (activeWorkspace === 'servolution'
      ? activePage === 'settings'
      : activeModulePage === 'settings');

  const handleSettingsClick = () => {
    if (activeWorkspace === 'servolution') {
      setActivePage('settings');
    } else {
      setActiveModulePage('settings');
    }
  };

  return (
    <aside
      className={`hidden md:flex md:static inset-y-0 left-0 z-10 h-full max-h-full overflow-hidden shrink-0 flex-col transition-all duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] bg-transparent border-r border-black/[0.08] dark:border-white/[0.08] ${
        sidebarOpen ? 'w-[260px]' : 'w-[84px]'
      } p-4 select-none`}
    >
      {/* Brand Logo Header */}
      <div className="shrink-0 flex items-center justify-between px-2 pt-1 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full bg-[#ee2e65] flex items-center justify-center text-white shadow-[0_4px_12px_-3px_rgba(238,46,101,0.45)] shrink-0">
            <BrandIcon className="w-4 h-4 text-white" />
          </div>
          {sidebarOpen && (
            <span className="font-semibold text-[16px] tracking-tight text-[#1C1D21] dark:text-[#F3F4F6] truncate">
              {currentWorkspace.brandName}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          title="Toggle Sidebar"
          className="hidden md:flex w-8 h-8 rounded-lg hover:bg-black/5 dark:hover:bg-white/[0.08] items-center justify-center text-[#6E717A] dark:text-gray-400 transition-colors shrink-0 cursor-pointer"
        >
          <PanelLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Top-most Back to Home Action (when inside any sub-workspace) */}
      {activeWorkspace !== 'home' && (
        <div className="shrink-0 pb-2.5 mb-2.5 border-b border-black/[0.08] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={goBackToHome}
            title={!sidebarOpen ? 'Back to Home' : undefined}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-[#ee2e65] dark:hover:text-[#f895b5] transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0 text-gray-600 dark:text-gray-400 group-hover:text-[#ee2e65] dark:group-hover:text-[#f895b5] transition-colors" />
            {sidebarOpen && <span className="truncate">Back to Home</span>}
          </button>
        </div>
      )}

      {/* Scrollable Navigation Region (scrollbar hidden, boundary menu text peeks at 50%) */}
      <div ref={scrollWrapperRef} className="flex-1 min-h-0 flex flex-col">
        <div
          ref={scrollContainerRef}
          className="overflow-y-auto no-scrollbar"
          style={peekMaxHeight !== null ? { maxHeight: `${peekMaxHeight}px` } : undefined}
        >
          {/* 1. MULTIMEDIA MAIN HOME SIDEBAR */}
          {activeWorkspace === 'home' && (
            <div className="space-y-4 pb-2">
              {HOME_SIDEBAR_GROUPS.map((group, groupIdx) => {
                const isSubSection = group.collapsible;
                return (
                  <div key={group.id} className="space-y-1">
                    {sidebarOpen ? (
                      <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        {group.label}
                      </div>
                    ) : (
                      groupIdx > 0 && <div className="mx-2 my-2 border-t border-black/[0.08] dark:border-white/[0.08]" />
                    )}

                    <div
                      className={`space-y-1 ${
                        sidebarOpen && isSubSection
                          ? 'ml-3 pl-2.5 border-l border-black/[0.10] dark:border-white/[0.10] mt-0.5'
                          : ''
                      }`}
                    >
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const isActive =
                          !isProfileOpen &&
                          item.workspaceId === 'home' &&
                          activeModulePage === 'main';
                        return (
                          <button
                            key={item.workspaceId}
                            type="button"
                            data-sidebar-item="true"
                            title={!sidebarOpen ? item.label : undefined}
                            onClick={() => {
                              if (item.workspaceId === 'home') {
                                setActiveModulePage('main');
                              } else if (item.workspaceId === 'servolution') {
                                enterWorkspace('servolution', { servolutionPage: 'overview' });
                              } else {
                                enterWorkspace(item.workspaceId);
                              }
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group cursor-pointer ${
                              isActive
                                ? 'bg-white dark:bg-[#121418] text-gray-900 dark:text-[#F3F4F6] font-semibold shadow-xs dark:ring-1 dark:ring-white/[0.08]'
                                : 'text-gray-700 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-white/[0.06] hover:text-gray-950 dark:hover:text-white font-medium'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <Icon
                                className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
                                  isActive
                                    ? 'text-[#ee2e65]'
                                    : 'text-gray-500 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-gray-100'
                                }`}
                              />
                              {sidebarOpen && <span className="truncate">{item.label}</span>}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 2. SERVOLUTION DEDICATED SIDEBAR (EXISTING FULL MENU) */}
          {activeWorkspace === 'servolution' && (
            <>
              <div ref={mainMenuRef} className="relative space-y-1">
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-0 right-0 top-0 rounded-lg bg-white dark:bg-[#121418] shadow-xs dark:ring-1 dark:ring-white/[0.08] transition-[transform,height,opacity] duration-[220ms] ease-[cubic-bezier(0.23,1,0.32,1)] ${
                    menuIndicator.visible ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{
                    height: `${menuIndicator.height}px`,
                    transform: `translate3d(0, ${menuIndicator.top}px, 0)`,
                  }}
                />
                {sidebarOpen && (
                  <div className="relative z-10 px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Main menu
                  </div>
                )}
                {servolutionMainMenu.map((item) => {
                  const Icon = item.icon;
                  const isActive = !isProfileOpen && activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-sidebar-item="true"
                      title={!sidebarOpen ? item.label : undefined}
                      ref={isActive ? activeMenuBtnRef : undefined}
                      onClick={() => setActivePage(item.id)}
                      className={`relative z-10 w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group cursor-pointer ${
                        isActive
                          ? `text-gray-900 dark:text-[#F3F4F6] font-semibold ${menuIndicator.visible ? '' : 'bg-white dark:bg-[#121418] shadow-xs'}`
                          : 'text-gray-700 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-white/[0.06] hover:text-gray-950 dark:hover:text-white font-medium'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
                            isActive
                              ? 'text-[#ee2e65]'
                              : 'text-gray-500 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-gray-100'
                          }`}
                        />
                        {sidebarOpen && <span className="truncate">{item.label}</span>}
                      </div>
                      {sidebarOpen &&
                        item.badge &&
                        (item.isTag ? (
                          <span className="text-xs font-semibold bg-[#F0EFFC] dark:bg-indigo-500/20 text-[#3F3B99] dark:text-indigo-200 px-1.5 py-0.5 rounded-md">
                            {item.badge}
                          </span>
                        ) : (
                          <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#FEF1F5] dark:bg-[#ee2e65]/20 text-[#9D113C] dark:text-[#f895b5] text-xs font-semibold flex items-center justify-center">
                            {item.badge}
                          </span>
                        ))}
                    </button>
                  );
                })}
              </div>

              {/* System & UI Kit Group */}
              <div className="mt-5 pb-2 space-y-1">
                {sidebarOpen && (
                  <div className="px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    System & UI Kit
                  </div>
                )}
                {servolutionSettingsMenu.map((item) => {
                  const Icon = item.icon;
                  const isActive = !isProfileOpen && activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-sidebar-item="true"
                      title={!sidebarOpen ? item.label : undefined}
                      onClick={() => setActivePage(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] cursor-pointer ${
                        isActive
                          ? 'bg-[#ee2e65] text-white font-semibold shadow-xs'
                          : item.highlight
                          ? 'bg-primary-50 dark:bg-[#ee2e65]/15 text-primary-700 dark:text-[#fbc2d4] font-semibold hover:bg-primary-100 dark:hover:bg-[#ee2e65]/25'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-white/[0.06] hover:text-gray-950 dark:hover:text-white font-medium'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        {sidebarOpen && <span className="truncate">{item.label}</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* 3. EDITING PROJECT DEDICATED SIDEBAR (SLIDING PILL + LIVE WORKFLOW BADGES) */}
          {activeWorkspace === 'editing-project' && (
            <div ref={editingMenuRef} className="relative space-y-1 pb-2">
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-0 right-0 top-0 rounded-lg bg-white dark:bg-[#121418] shadow-xs dark:ring-1 dark:ring-white/[0.08] transition-[transform,height,opacity] duration-[220ms] ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  editingMenuIndicator.visible ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  height: `${editingMenuIndicator.height}px`,
                  transform: `translate3d(0, ${editingMenuIndicator.top}px, 0)`,
                }}
              />
              {sidebarOpen && (
                <div className="relative z-10 px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Main menu
                </div>
              )}
              {currentWorkspace.sidebarItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  !isProfileOpen &&
                  (activeModulePage === item.id ||
                    (activeModulePage === 'main' && item.id === 'overview'));
                const badge = getEditingBadge(item.id);

                return (
                  <button
                    key={item.id}
                    type="button"
                    data-sidebar-item="true"
                    title={!sidebarOpen ? item.label : undefined}
                    ref={isActive ? activeEditingBtnRef : undefined}
                    onClick={() => setActiveModulePage(item.id)}
                    className={`relative z-10 w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group cursor-pointer ${
                      isActive
                        ? `text-gray-900 dark:text-[#F3F4F6] font-semibold ${
                            editingMenuIndicator.visible ? '' : 'bg-white dark:bg-[#121418] shadow-xs'
                          }`
                        : 'text-gray-700 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-white/[0.06] hover:text-gray-950 dark:hover:text-white font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
                          isActive
                            ? 'text-[#ee2e65]'
                            : 'text-gray-500 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-gray-100'
                        }`}
                      />
                      {sidebarOpen && <span className="truncate">{item.label}</span>}
                    </div>
                    {sidebarOpen &&
                      badge &&
                      (badge.isTag ? (
                        <span
                          title={badge.title}
                          className="text-xs font-semibold bg-[#F0EFFC] dark:bg-indigo-500/20 text-[#3F3B99] dark:text-indigo-200 px-1.5 py-0.5 rounded-md shrink-0"
                        >
                          {badge.text}
                        </span>
                      ) : (
                        <span
                          title={badge.title}
                          className="min-w-5 h-5 px-1.5 rounded-full bg-[#FEF1F5] dark:bg-[#ee2e65]/20 text-[#9D113C] dark:text-[#f895b5] text-xs font-semibold flex items-center justify-center tabular-nums shrink-0"
                        >
                          {badge.text}
                        </span>
                      ))}
                  </button>
                );
              })}
            </div>
          )}

          {/* 4. DEDICATED SIDEBAR FOR EACH OTHER SEPARATE MODULE WORKSPACE */}
          {activeWorkspace !== 'home' &&
            activeWorkspace !== 'servolution' &&
            activeWorkspace !== 'editing-project' && (
              <div className="space-y-1 pb-2">
                {sidebarOpen && (
                  <div className="px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Main menu
                  </div>
                )}
                {currentWorkspace.sidebarItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = !isProfileOpen && activeModulePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-sidebar-item="true"
                      title={!sidebarOpen ? item.label : undefined}
                      onClick={() => setActiveModulePage(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group cursor-pointer ${
                        isActive
                          ? 'bg-white dark:bg-[#121418] text-gray-900 dark:text-[#F3F4F6] font-semibold shadow-xs dark:ring-1 dark:ring-white/[0.08]'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-white/[0.06] hover:text-gray-950 dark:hover:text-white font-medium'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
                            isActive
                              ? 'text-[#ee2e65]'
                              : 'text-gray-500 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-gray-100'
                          }`}
                        />
                        {sidebarOpen && <span className="truncate">{item.label}</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
        </div>
      </div>

      {/* Active Role & Crew Switcher (Editing Project Workflow) */}
      {activeWorkspace === 'editing-project' && editingCurrentCrew && editingWorkspace && (
        <div className="shrink-0 pt-2.5 mt-1 border-t border-black/[0.08] dark:border-white/[0.08] relative">
          {sidebarOpen && (
            <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#6B7280] dark:text-gray-400">
              Active Role
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              playUiMotionSound('pop');
              setEditingCrewMenuOpen((o) => !o);
            }}
            className={`w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/75 dark:hover:bg-white/[0.06] transition-colors cursor-pointer ${
              !sidebarOpen ? 'justify-center' : ''
            }`}
            title="Ganti Profil & Role Editing Project"
          >
            <div
              data-dark-preserve="true"
              className={`w-8 h-8 rounded-full flex items-center justify-center text-[11.5px] font-bold shrink-0 ${editingCurrentCrew.avatarBg} ${editingCurrentCrew.avatarText}`}
            >
              {editingCurrentCrew.initials}
            </div>
            {sidebarOpen && (
              <>
                <div className="min-w-0 flex-1 text-left">
                  <div className="text-[12.5px] font-semibold text-[#1C1D21] dark:text-gray-100 truncate">
                    {editingCurrentCrew.name}
                  </div>
                  <div className="text-[11px] text-[#646772] dark:text-gray-400 truncate">
                    {ACCESS_ROLE_META[editingCurrentCrew.accessRole]?.shortLabel ||
                      editingCurrentCrew.role}
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-[#646772] dark:text-gray-400 shrink-0 transition-transform ${
                    editingCrewMenuOpen ? 'rotate-180 text-[#ee2e65]' : ''
                  }`}
                />
              </>
            )}
          </button>

          {editingCrewMenuOpen && (
            <div
              className={`absolute bottom-full mb-2 ${
                sidebarOpen ? 'left-0 right-0' : 'left-2 w-72'
              } bg-white/95 dark:bg-[#15181E]/95 backdrop-blur-sm rounded-xl border border-gray-300 dark:border-white/[0.14] shadow-[0_16px_38px_-10px_rgba(15,23,42,0.18)] dark:shadow-[0_18px_42px_-10px_rgba(0,0,0,0.75)] p-1.5 z-50 animate-ui-pop-up`}
            >
              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Ganti Peran / Profil Aktif
              </div>
              <div className="space-y-0.5 max-h-72 overflow-y-auto">
                {editingWorkspace.crew.map((member) => {
                  const wl = editingCrewWorkloads.find((w) => w.crew.id === member.id);
                  const selected = member.id === editingCurrentCrewId;
                  const roleMeta = ACCESS_ROLE_META[member.accessRole];
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => {
                        playUiMotionSound('tick');
                        setEditingCurrentCrewId(member.id);
                        setEditingCrewMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#FEF1F5] dark:bg-[#ee2e65]/20 text-[#9D113C] dark:text-[#fbc2d4]'
                          : 'hover:bg-gray-50 dark:hover:bg-white/[0.06] text-[#1C1D21] dark:text-gray-200'
                      }`}
                    >
                      <span
                        data-dark-preserve="true"
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${member.avatarBg} ${member.avatarText}`}
                      >
                        {member.initials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12.5px] font-semibold truncate">{member.name}</div>
                        <div className="text-[11px] text-[#646772] dark:text-gray-400 truncate">
                          <span className={`font-semibold ${roleMeta?.accentText || ''}`}>
                            {roleMeta?.shortLabel || member.role}
                          </span>
                          {' · '}
                          <span className="font-mono tabular-nums">
                            {wl ? `${wl.totalActiveHours}/${member.maxWeeklyHours}j` : member.division}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Settings & Account Profile */}
      <div className="shrink-0 pt-3 mt-2 border-t border-black/[0.08] dark:border-white/[0.08] space-y-2">
        <div className="space-y-1">
          <button
            type="button"
            onClick={handleSettingsClick}
            title={!sidebarOpen ? 'Settings' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] cursor-pointer ${
              isSettingsActive
                ? 'bg-white dark:bg-[#121418] text-gray-900 dark:text-[#F3F4F6] font-semibold shadow-xs dark:ring-1 dark:ring-white/[0.08]'
                : 'font-medium text-gray-700 dark:text-gray-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Settings
              className={`w-4 h-4 shrink-0 ${
                isSettingsActive ? 'text-[#ee2e65]' : 'text-gray-600 dark:text-gray-400'
              }`}
            />
            {sidebarOpen && <span>Settings</span>}
          </button>
        </div>

        <div className="pt-0.5">
          {sidebarOpen && (
            <div className="px-2.5 pt-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#6B7280] dark:text-gray-400">
              Account
            </div>
          )}
          <button
            type="button"
            onClick={openProfile}
            aria-current={isProfileOpen ? 'page' : undefined}
            title={!sidebarOpen ? `${userProfile.name} — ${userProfile.role}` : undefined}
            className={`w-full flex items-center ${
              sidebarOpen ? 'gap-3 px-2' : 'justify-center mt-2 px-0'
            } py-1.5 rounded-xl transition-colors text-left cursor-pointer ${
              isProfileOpen
                ? 'bg-white dark:bg-[#121418] shadow-xs ring-1 ring-black/[0.06] dark:ring-white/[0.08]'
                : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
            }`}
          >
            {avatarError ? (
              <div className="w-9 h-9 rounded-full bg-[#E9EEF5] dark:bg-[#232730] text-[#1C1D21] dark:text-white text-xs font-bold flex items-center justify-center shrink-0 ring-1 ring-black/[0.08] dark:ring-white/[0.12]">
                {userProfile.initials}
              </div>
            ) : (
              <img
                src={userProfile.avatarSrc}
                alt={userProfile.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-9 h-9 rounded-full object-cover shrink-0 ring-1 ring-black/[0.08] dark:ring-white/[0.12]"
              />
            )}
            {sidebarOpen && (
              <div className="min-w-0">
                <div className="text-[13.5px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6] leading-snug truncate">
                  {userProfile.name}
                </div>
                <div className="text-[11.5px] font-normal text-[#6B7280] dark:text-gray-400 leading-snug truncate">
                  {userProfile.role}
                </div>
              </div>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
};
