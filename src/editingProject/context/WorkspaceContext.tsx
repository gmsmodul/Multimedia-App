import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../services/api';
import {
  EDITING_AUTO_STOP_LABEL,
  computeEditingAutoStopIso,
  computeCrewWorkload,
  type CrewWorkloadSummary,
} from '../utils/formatters';
import type {
  AppNotification,
  AutoReportSettings,
  CrewMember,
  ManagerDivision,
  PageId,
  ProjectWorkflowActionPayload,
  ToastMessage,
  UserDashboardConfig,
  WorkCategory,
  WorkItem,
  WorkspaceState,
} from '../types';

export const VALID_EDITING_PAGES = new Set<string>([
  'overview',
  'project_manager',
  'kanban_video',
  'gantt',
  'tasks',
  'calendar',
  'workload',
  'crew',
  'analytics',
]);

export function normalizeEditingPageId(raw: string): PageId {
  if (raw === 'main' || raw === 'intake') return 'overview';
  if (
    raw === 'approval' ||
    raw === 'approval_video' ||
    raw === 'approval_tech' ||
    raw === 'handover' ||
    raw === 'handover_video' ||
    raw === 'handover_tech'
  ) {
    return 'project_manager';
  }
  if (raw === 'kanban' || raw === 'kanban_tech') return 'kanban_video';
  if (VALID_EDITING_PAGES.has(raw)) return raw as PageId;
  return 'overview';
}

interface WorkspaceContextValue {
  workspace: WorkspaceState | null;
  loading: boolean;
  wsConnected: boolean;
  nowMs: number;
  activePage: PageId;
  prevPage: PageId;
  setActivePage: (page: PageId) => void;
  kanbanDivisionFilter: 'all' | ManagerDivision;
  setKanbanDivisionFilter: (filter: 'all' | ManagerDivision) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  currentCrewId: string;
  setCurrentCrewId: (crewId: string) => void;
  currentCrew: CrewMember | null;
  isAdminProject: boolean;
  isVideoManager: boolean;
  isTechManager: boolean;
  isManager: boolean;
  isProjectLead: boolean;
  crewWorkloads: CrewWorkloadSummary[];
  unreadNotifCount: number;
  browserPushEnabled: boolean;
  toggleBrowserPush: () => Promise<void>;
  toasts: ToastMessage[];
  triggerToast: (title: string, message: string, type?: ToastMessage['type']) => void;

  // Modal / Drawer controls
  selectedWorkItemId: string | null;
  setSelectedWorkItemId: (id: string | null) => void;
  createModalOpen: boolean;
  createDefaultCategory: WorkCategory;
  createDefaultDate: string | null;
  openCreateModal: (category?: WorkCategory, defaultDate?: string) => void;
  closeCreateModal: () => void;

  // Server mutations
  refreshWorkspace: () => Promise<void>;
  createWorkItem: (
    payload: Omit<WorkItem, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'loggedSeconds'>
  ) => Promise<void>;
  updateWorkItem: (id: string, patch: Partial<WorkItem>) => Promise<void>;
  deleteWorkItem: (id: string) => Promise<void>;
  transitionProjectWorkflow: (id: string, payload: ProjectWorkflowActionPayload) => Promise<void>;
  startTimer: (workItemId: string, crewId?: string, note?: string) => Promise<void>;
  stopTimer: (timerId: string) => Promise<void>;
  addManualTimeLog: (payload: {
    workItemId: string;
    crewId?: string;
    hours: number;
    startTime?: string;
    endTime?: string;
    note?: string;
    date?: string;
  }) => Promise<void>;
  updateCrewCapacity: (crewId: string, maxWeeklyHours: number) => Promise<void>;
  createCrewMember: (payload: {
    name: string;
    role: string;
    accessRole: CrewMember['accessRole'];
    division: CrewMember['division'];
    maxWeeklyHours?: number;
    email?: string;
  }) => Promise<void>;
  updateCrewMember: (
    crewId: string,
    patch: Partial<Pick<CrewMember, 'name' | 'role' | 'accessRole' | 'division' | 'maxWeeklyHours' | 'email'>>
  ) => Promise<void>;
  deleteCrewMember: (crewId: string) => Promise<void>;
  updateDashboardConfig: (patch: Partial<UserDashboardConfig>) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  sendUrgentBroadcast: (workItem: WorkItem, customNote?: string) => Promise<void>;
  updateAutoReportSettings: (patch: Partial<AutoReportSettings>) => Promise<void>;
  generateMonthlyReportNow: (monthKey?: string) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeWorkspace,
    activeModulePage,
    setActiveModulePage,
    enterWorkspace,
    theme,
    toggleTheme,
    sidebarOpen,
    setSidebarOpen: appSetSidebarOpen,
    triggerToast: appTriggerToast,
  } = useApp();

  const setSidebarOpen = useCallback<React.Dispatch<React.SetStateAction<boolean>>>(
    (next) => {
      appSetSidebarOpen(typeof next === 'function' ? next(sidebarOpen) : next);
    },
    [appSetSidebarOpen, sidebarOpen]
  );

  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [loading, setLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [internalActivePage, setInternalActivePage] = useState<PageId>('overview');
  const [prevPage, setPrevPage] = useState<PageId>('overview');
  const [currentCrewId, setCurrentCrewIdState] = useState<string>('crew-laras');
  const [kanbanDivisionFilter, setKanbanDivisionFilter] = useState<'all' | ManagerDivision>('all');

  // Sync activePage with Multimedia's activeModulePage when inside editing-project workspace
  const activePage: PageId =
    activeWorkspace === 'editing-project' && activeModulePage !== 'settings'
      ? normalizeEditingPageId(activeModulePage)
      : internalActivePage;

  useEffect(() => {
    if (activeWorkspace === 'editing-project' && activeModulePage !== 'settings') {
      const normalized = normalizeEditingPageId(activeModulePage);
      setInternalActivePage((curr) => {
        if (curr !== normalized) setPrevPage(curr);
        return normalized;
      });
    }
  }, [activeWorkspace, activeModulePage]);

  const setActivePage = useCallback(
    (next: PageId) => {
      const raw = next as string;
      if (raw === 'kanban_tech') {
        setKanbanDivisionFilter('technical_support');
      }
      const normalized = normalizeEditingPageId(raw);
      setInternalActivePage((curr) => {
        if (curr !== normalized) setPrevPage(curr);
        return normalized;
      });
      if (activeWorkspace !== 'editing-project') {
        enterWorkspace('editing-project');
      }
      setActiveModulePage(normalized);
    },
    [activeWorkspace, enterWorkspace, setActiveModulePage]
  );

  const setCurrentCrewId = useCallback(
    (crewId: string) => {
      setCurrentCrewIdState(crewId);
      const nextMember = workspace?.crew.find((c) => c.id === crewId);
      if (!nextMember) return;
      if (nextMember.accessRole === 'tech_manager') {
        setKanbanDivisionFilter('technical_support');
      } else if (nextMember.accessRole === 'video_manager') {
        setKanbanDivisionFilter('video_production');
      }
    },
    [workspace]
  );

  const [selectedWorkItemId, setSelectedWorkItemId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createDefaultCategory, setCreateDefaultCategory] = useState<WorkCategory>('project');
  const [createDefaultDate, setCreateDefaultDate] = useState<string | null>(null);

  const [browserPushEnabled, setBrowserPushEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    return Notification.permission === 'granted';
  });

  const wsRef = useRef<WebSocket | null>(null);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const autoStoppingTimerIdsRef = useRef<Set<string>>(new Set());

  const triggerToast = useCallback(
    (title: string, message: string, type: ToastMessage['type'] = 'info') => {
      appTriggerToast(title, message, type);
    },
    [appTriggerToast]
  );

  const fireBrowserNotification = useCallback(
    (notif: AppNotification) => {
      if (!browserPushEnabled) return;
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission !== 'granted') return;
      try {
        new Notification(notif.title, {
          body: notif.message,
          tag: notif.id,
        });
      } catch {
        // Ignore sandbox iframe notification errors
      }
    },
    [browserPushEnabled]
  );

  const handleIncomingNotification = useCallback(
    (notif: AppNotification) => {
      if (seenNotifIdsRef.current.has(notif.id)) return;
      seenNotifIdsRef.current.add(notif.id);
      const toastType: ToastMessage['type'] =
        notif.type === 'urgent' || notif.type === 'overload'
          ? 'warning'
          : notif.type === 'report'
            ? 'success'
            : 'info';
      triggerToast(notif.title, notif.message, toastType);
      fireBrowserNotification(notif);
    },
    [fireBrowserNotification, triggerToast]
  );

  const refreshWorkspace = useCallback(async () => {
    try {
      const data = await api.getWorkspace();
      data.notifications.forEach((n) => seenNotifIdsRef.current.add(n.id));
      setWorkspace(data);
    } catch (err) {
      console.error('Failed loading editing project workspace:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load + WebSocket real-time synchronization
  useEffect(() => {
    void refreshWorkspace();

    let reconnectTimer: number | null = null;
    let disposed = false;

    const connectWs = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/editing-project`;
      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          setWsConnected(true);
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data) as {
              type: string;
              data?: WorkspaceState;
              notification?: AppNotification;
            };
            if (msg.type === 'workspace:sync' && msg.data) {
              setWorkspace(msg.data);
              setLoading(false);
            } else if (msg.type === 'notification:push' && msg.notification) {
              handleIncomingNotification(msg.notification);
            }
          } catch {
            // ignore malformed ws message
          }
        };

        ws.onclose = () => {
          setWsConnected(false);
          if (!disposed) {
            reconnectTimer = window.setTimeout(connectWs, 2500);
          }
        };

        ws.onerror = () => {
          ws.close();
        };
      } catch {
        reconnectTimer = window.setTimeout(connectWs, 3500);
      }
    };

    connectWs();

    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [refreshWorkspace, handleIncomingNotification]);

  // 1-second tick for live active timers
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Client-side exact 16:30 auto-stop enforcement for Editing project timers
  useEffect(() => {
    if (!workspace || workspace.activeTimers.length === 0) return;
    const dueTimers = workspace.activeTimers.filter((t) => {
      const item = workspace.workItems.find((w) => w.id === t.workItemId);
      if (!item || item.category !== 'project' || item.discipline !== 'Editing') return false;
      const cutoffIso = t.autoStopAt || computeEditingAutoStopIso(new Date(t.startedAt));
      const cutoffMs = new Date(cutoffIso).getTime();
      return !Number.isNaN(cutoffMs) && nowMs >= cutoffMs;
    });

    dueTimers.forEach((timer) => {
      if (autoStoppingTimerIdsRef.current.has(timer.id)) return;
      autoStoppingTimerIdsRef.current.add(timer.id);
      const cutoffIso = timer.autoStopAt || computeEditingAutoStopIso(new Date(timer.startedAt));
      void api
        .stopTimer(timer.id, { autoStopped: true, endedAt: cutoffIso })
        .then((res) => {
          setWorkspace(res.state);
        })
        .catch(() => {
          // Will retry on next tick or server sync
        })
        .finally(() => {
          autoStoppingTimerIdsRef.current.delete(timer.id);
        });
    });
  }, [nowMs, workspace]);

  const toggleBrowserPush = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      triggerToast('Browser Tidak Mendukung', 'Notifikasi in-app tetap aktif secara real-time.', 'info');
      return;
    }
    if (browserPushEnabled) {
      setBrowserPushEnabled(false);
      triggerToast('Push Browser Dimatikan', 'Anda tetap menerima notifikasi mendesak di dalam aplikasi.', 'info');
      return;
    }
    if (Notification.permission === 'granted') {
      setBrowserPushEnabled(true);
      triggerToast('Push Browser Aktif', 'Pembaruan mendesak & overload akan muncul seketika.', 'success');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setBrowserPushEnabled(true);
      triggerToast('Push Browser Diaktifkan', 'Notifikasi desktop real-time kini aktif.', 'success');
    } else {
      triggerToast('Izin Ditolak', 'Aktifkan izin notifikasi pada pengaturan browser Anda.', 'warning');
    }
  }, [browserPushEnabled, triggerToast]);

  const openCreateModal = useCallback((category: WorkCategory = 'project', defaultDate?: string) => {
    setCreateDefaultCategory(category);
    setCreateDefaultDate(defaultDate || null);
    setCreateModalOpen(true);
  }, []);

  const closeCreateModal = useCallback(() => {
    setCreateModalOpen(false);
    setCreateDefaultDate(null);
  }, []);

  const currentCrew = useMemo(
    () => workspace?.crew.find((c) => c.id === currentCrewId) || workspace?.crew[0] || null,
    [workspace, currentCrewId]
  );

  const isAdminProject = currentCrew?.accessRole === 'admin_project';
  const isVideoManager = currentCrew?.accessRole === 'video_manager';
  const isTechManager = currentCrew?.accessRole === 'tech_manager';
  const isManager = isVideoManager || isTechManager;
  const isProjectLead = isAdminProject;

  const createWorkItem = useCallback(
    async (payload: Omit<WorkItem, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'loggedSeconds'>) => {
      const res = await api.createWorkItem({
        ...payload,
        actorCrewId: currentCrewId,
      });
      setWorkspace(res.state);
      const isProject = res.item.category === 'project';
      const targetMgr =
        res.item.routedManager === 'technical_support'
          ? 'Technical Support Manager'
          : 'Video Production Manager';
      triggerToast(
        isProject ? 'Project Dikirim ke Manager' : 'Tugas Ditambahkan',
        isProject
          ? `${res.item.code} · ${res.item.title} menunggu persetujuan ${targetMgr}.`
          : `${res.item.code} · ${res.item.title} telah ditambahkan.`,
        'success'
      );
    },
    [currentCrewId, triggerToast]
  );

  const updateWorkItem = useCallback(async (id: string, patch: Partial<WorkItem>) => {
    const res = await api.updateWorkItem(id, patch);
    setWorkspace(res.state);
  }, []);

  const deleteWorkItem = useCallback(
    async (id: string) => {
      const res = await api.deleteWorkItem(id);
      setWorkspace(res.state);
      setSelectedWorkItemId((curr) => (curr === id ? null : curr));
      triggerToast('Pekerjaan Dihapus', 'Item pekerjaan telah dihapus dari workspace.', 'info');
    },
    [triggerToast]
  );

  const transitionProjectWorkflow = useCallback(
    async (id: string, payload: ProjectWorkflowActionPayload) => {
      const res = await api.transitionProjectWorkflow(id, payload);
      setWorkspace(res.state);
      const toastMap: Record<
        ProjectWorkflowActionPayload['action'],
        { title: string; msg: string; type: ToastMessage['type'] }
      > = {
        resubmit_to_manager: {
          title: 'Revisi Dikirim ke Manager',
          msg: `${res.item.code} telah diperbarui dan dikirim ulang untuk persetujuan Manager.`,
          type: 'success',
        },
        return_to_admin: {
          title: 'Dikembalikan ke Admin Project',
          msg: `${res.item.code} dikembalikan ke Admin Project dengan catatan revisi.`,
          type: 'warning',
        },
        reject_project: {
          title: 'Project Ditolak Manager',
          msg: `${res.item.code} ditolak beserta alasan penolakan yang tercatat.`,
          type: 'error',
        },
        approve_assign: {
          title: 'Project Disetujui & Ditugaskan',
          msg: `${res.item.code} telah disetujui dan masuk ke antrean kerja Crew.`,
          type: 'success',
        },
        submit_to_manager: {
          title: 'Diserahkan ke Manager',
          msg: `${res.item.code} selesai dikerjakan Crew dan menunggu QC Manager.`,
          type: 'info',
        },
        request_crew_revision: {
          title: 'Revisi Dikembalikan ke Crew',
          msg: `${res.item.code} dikembalikan ke Crew untuk perbaikan.`,
          type: 'warning',
        },
        deliver_to_client: {
          title: 'Project Diberikan ke Klien',
          msg: `${res.item.code} resmi selesai dan diserahkan ke ${res.item.clientName || 'Klien'}.`,
          type: 'success',
        },
      };
      const t = toastMap[payload.action];
      triggerToast(t.title, t.msg, t.type);
    },
    [triggerToast]
  );

  const startTimer = useCallback(
    async (workItemId: string, crewId?: string, note?: string) => {
      const targetCrew = crewId || currentCrewId;
      const targetItem = workspace?.workItems.find((w) => w.id === workItemId);
      const isEditingProj =
        targetItem?.category === 'project' && targetItem?.discipline === 'Editing';
      const nowDate = new Date();
      const res = await api.startTimer(workItemId, targetCrew, note, {
        autoStopAt: isEditingProj ? computeEditingAutoStopIso(nowDate) : undefined,
        timezoneOffsetMinutes: nowDate.getTimezoneOffset(),
      });
      setWorkspace(res.state);
      const item = res.state.workItems.find((w) => w.id === workItemId);
      const editingNote =
        item?.category === 'project' && item?.discipline === 'Editing'
          ? ` (otomatis stop pukul ${EDITING_AUTO_STOP_LABEL})`
          : '';
      triggerToast(
        'Timer Dimulai',
        `Melacak waktu nyata untuk ${item?.requestNo || item?.code || 'tugas'}${editingNote}.`,
        'info'
      );
    },
    [currentCrewId, workspace, triggerToast]
  );

  const stopTimer = useCallback(
    async (timerId: string) => {
      const res = await api.stopTimer(timerId);
      setWorkspace(res.state);
      const mins = Math.max(1, Math.round(res.durationSeconds / 60));
      triggerToast(
        res.autoStopped ? `Auto-Stop ${EDITING_AUTO_STOP_LABEL}` : 'Timer Disimpan',
        res.autoStopped
          ? `Timer Editing otomatis berhenti pukul ${EDITING_AUTO_STOP_LABEL} (${mins} menit tersimpan).`
          : `Durasi ${mins} menit telah tercatat pada log waktu tim.`,
        'success'
      );
    },
    [triggerToast]
  );

  const addManualTimeLog = useCallback(
    async (payload: {
      workItemId: string;
      crewId?: string;
      hours: number;
      startTime?: string;
      endTime?: string;
      note?: string;
      date?: string;
    }) => {
      const res = await api.addManualTimeLog({
        ...payload,
        workDate: payload.date,
        crewId: payload.crewId || currentCrewId,
      });
      setWorkspace(res.state);
      const rangeText =
        payload.startTime && payload.endTime
          ? ` (${payload.startTime}–${payload.endTime})`
          : '';
      triggerToast(
        'Log Manual Disimpan',
        `Durasi ${payload.hours} jam${rangeText} telah ditambahkan ke log pekerjaan.`,
        'success'
      );
    },
    [currentCrewId, triggerToast]
  );

  const updateCrewCapacity = useCallback(
    async (crewId: string, maxWeeklyHours: number) => {
      const res = await api.updateCrewCapacity(crewId, maxWeeklyHours);
      setWorkspace(res.state);
      triggerToast(
        'Batas Kapasitas Diperbarui',
        `Batas beban mingguan diatur ke ${maxWeeklyHours} jam.`,
        'success'
      );
    },
    [triggerToast]
  );

  const createCrewMember = useCallback(
    async (payload: {
      name: string;
      role: string;
      accessRole: CrewMember['accessRole'];
      division: CrewMember['division'];
      maxWeeklyHours?: number;
      email?: string;
    }) => {
      const res = await api.createCrewMember(payload);
      setWorkspace(res.state);
      triggerToast('Crew Ditambahkan', `${payload.name.trim()} bergabung ke daftar crew.`, 'success');
    },
    [triggerToast]
  );

  const updateCrewMember = useCallback(
    async (
      crewId: string,
      patch: Partial<Pick<CrewMember, 'name' | 'role' | 'accessRole' | 'division' | 'maxWeeklyHours' | 'email'>>
    ) => {
      const res = await api.updateCrewMember(crewId, patch);
      setWorkspace(res.state);
      triggerToast('Data Crew Diperbarui', 'Perubahan profil crew berhasil disimpan.', 'success');
    },
    [triggerToast]
  );

  const deleteCrewMember = useCallback(
    async (crewId: string) => {
      const res = await api.deleteCrewMember(crewId);
      setWorkspace(res.state);
      if (currentCrewId === crewId && res.state.crew.length > 0) {
        setCurrentCrewIdState(res.state.crew[0].id);
      }
      triggerToast('Crew Dihapus', 'Anggota crew telah dihapus dari daftar.', 'info');
    },
    [currentCrewId, triggerToast]
  );

  const updateDashboardConfig = useCallback(
    async (patch: Partial<UserDashboardConfig>) => {
      const res = await api.updateDashboardConfig(currentCrewId, patch);
      setWorkspace(res.state);
    },
    [currentCrewId]
  );

  const markNotificationRead = useCallback(async (id: string) => {
    const res = await api.markNotificationRead(id);
    setWorkspace(res.state);
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const res = await api.markAllNotificationsRead();
    setWorkspace(res.state);
    triggerToast('Notifikasi Dibaca', 'Semua notifikasi telah ditandai sudah dibaca.', 'info');
  }, [triggerToast]);

  const sendUrgentBroadcast = useCallback(async (workItem: WorkItem, customNote?: string) => {
    const isTechProject =
      workItem.routedManager === 'technical_support' || workItem.discipline === 'Installasi';
    const res = await api.pushUrgentNotification({
      type: 'urgent',
      title: `Push Mendesak: ${workItem.code} · ${workItem.title}`,
      message:
        customNote ||
        `Pembaruan status mendesak (${workItem.status} · ${workItem.progress}%) oleh kru. Mohon tindak lanjut segera.`,
      workItemId: workItem.id,
      crewId: workItem.assigneeId,
      targetPage:
        workItem.category === 'project'
          ? isTechProject
            ? 'kanban_tech'
            : 'kanban_video'
          : 'tasks',
    });
    setWorkspace(res.state);
  }, []);

  const updateAutoReportSettings = useCallback(
    async (patch: Partial<AutoReportSettings>) => {
      const res = await api.updateAutoReportSettings(patch);
      setWorkspace(res.state);
      triggerToast(
        'Jadwal Laporan Diperbarui',
        'Pengaturan laporan otomatis akhir bulan telah disimpan.',
        'success'
      );
    },
    [triggerToast]
  );

  const generateMonthlyReportNow = useCallback(async (monthKey?: string) => {
    const res = await api.generateMonthlyReport(monthKey || '2026-11', false);
    setWorkspace(res.state);
  }, []);

  const crewWorkloads = useMemo(() => {
    if (!workspace) return [];
    return computeCrewWorkload(
      workspace.crew,
      workspace.workItems,
      workspace.activeTimers,
      nowMs,
      workspace.timeLogs
    );
  }, [workspace, nowMs]);

  const unreadNotifCount = useMemo(() => {
    if (!workspace) return 0;
    return workspace.notifications.filter((n) => !n.read).length;
  }, [workspace]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspace,
      loading,
      wsConnected,
      nowMs,
      activePage,
      prevPage,
      setActivePage,
      kanbanDivisionFilter,
      setKanbanDivisionFilter,
      theme,
      toggleTheme,
      sidebarOpen,
      setSidebarOpen,
      currentCrewId,
      setCurrentCrewId,
      currentCrew,
      isAdminProject,
      isVideoManager,
      isTechManager,
      isManager,
      isProjectLead,
      crewWorkloads,
      unreadNotifCount,
      browserPushEnabled,
      toggleBrowserPush,
      toasts: [],
      triggerToast,
      selectedWorkItemId,
      setSelectedWorkItemId,
      createModalOpen,
      createDefaultCategory,
      createDefaultDate,
      openCreateModal,
      closeCreateModal,
      refreshWorkspace,
      createWorkItem,
      updateWorkItem,
      deleteWorkItem,
      transitionProjectWorkflow,
      startTimer,
      stopTimer,
      addManualTimeLog,
      updateCrewCapacity,
      createCrewMember,
      updateCrewMember,
      deleteCrewMember,
      updateDashboardConfig,
      markNotificationRead,
      markAllNotificationsRead,
      sendUrgentBroadcast,
      updateAutoReportSettings,
      generateMonthlyReportNow,
    }),
    [
      workspace,
      loading,
      wsConnected,
      nowMs,
      activePage,
      prevPage,
      setActivePage,
      kanbanDivisionFilter,
      theme,
      toggleTheme,
      sidebarOpen,
      setSidebarOpen,
      currentCrewId,
      setCurrentCrewId,
      currentCrew,
      isAdminProject,
      isVideoManager,
      isTechManager,
      isManager,
      isProjectLead,
      crewWorkloads,
      unreadNotifCount,
      browserPushEnabled,
      toggleBrowserPush,
      triggerToast,
      selectedWorkItemId,
      createModalOpen,
      createDefaultCategory,
      createDefaultDate,
      openCreateModal,
      closeCreateModal,
      refreshWorkspace,
      createWorkItem,
      updateWorkItem,
      deleteWorkItem,
      transitionProjectWorkflow,
      startTimer,
      stopTimer,
      addManualTimeLog,
      updateCrewCapacity,
      createCrewMember,
      updateCrewMember,
      deleteCrewMember,
      updateDashboardConfig,
      markNotificationRead,
      markAllNotificationsRead,
      sendUrgentBroadcast,
      updateAutoReportSettings,
      generateMonthlyReportNow,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
}
