import React from 'react';
import {
  LayoutGrid,
  Library,
  Clock,
  Zap,
  Calendar as CalendarIcon,
  Bookmark,
  FileCheck,
  Folder,
  PlayCircle,
  BookOpen,
  Clapperboard,
  ClipboardCheck,
  Kanban,
  GanttChart,
  ListChecks,
  Timer,
  Users,
  BarChart3,
  Camera,
  HardDrive,
  Wrench,
  Code2,
  Database,
} from 'lucide-react';
import { PageId as ServolutionPageId, PastelThemeKey, WorkspaceId } from '../types';
import type { AccessRole, PageId as EditingPageId } from '../editingProject/types';

export type HomeRoleKey =
  | 'teacher'
  | 'admin_project'
  | 'video_manager'
  | 'tech_manager'
  | 'crew'
  | 'student';

export type RoleShortcutIconComponent = React.ComponentType<{ className?: string }>;

export interface RoleQuickShortcut {
  id: string;
  label: string;
  subtitle: string;
  workspaceId: WorkspaceId;
  servolutionPage?: ServolutionPageId;
  editingPage?: EditingPageId;
  theme: PastelThemeKey;
  icon: RoleShortcutIconComponent;
  defaultPinned?: boolean;
  /** Optional dynamic count key evaluated against live app + editing project state */
  metricKey?:
    | 'servolution_schedules'
    | 'servolution_materials'
    | 'servolution_assignments_pending'
    | 'servolution_exams'
    | 'servolution_livequiz'
    | 'editing_revision'
    | 'editing_manager_queue'
    | 'editing_video_queue'
    | 'editing_tech_queue'
    | 'editing_active_exec'
    | 'editing_my_tasks'
    | 'editing_crew_count'
    | 'editing_active_timers';
}

export interface HomeRoleProfile {
  key: HomeRoleKey;
  label: string;
  shortLabel: string;
  profileRoleValue: string;
  scheduleDomain: 'servolution' | 'editing';
  scheduleSubtitle: string;
  editingAccessRole?: AccessRole;
  materialRole: 'admin' | 'trainer' | 'crew';
  shortcuts: RoleQuickShortcut[];
}

export const HOME_ROLE_PROFILES: Record<HomeRoleKey, HomeRoleProfile> = {
  teacher: {
    key: 'teacher',
    label: 'Teacher / Trainer',
    shortLabel: 'Teacher',
    profileRoleValue: 'Teacher',
    scheduleDomain: 'servolution',
    scheduleSubtitle: 'Jadwal mengajar kelas, ujian & tenggat penilaian',
    materialRole: 'trainer',
    shortcuts: [
      {
        id: 'tc-schedule',
        label: 'Jadwal Kelas',
        subtitle: 'Servolution · Schedule',
        workspaceId: 'servolution',
        servolutionPage: 'schedule',
        theme: 'mint',
        icon: CalendarIcon,
        defaultPinned: true,
        metricKey: 'servolution_schedules',
      },
      {
        id: 'tc-attendance',
        label: 'Absensi & QR',
        subtitle: 'Servolution · Attendance',
        workspaceId: 'servolution',
        servolutionPage: 'attendance',
        theme: 'periwinkle',
        icon: Clock,
        defaultPinned: true,
      },
      {
        id: 'tc-assignments',
        label: 'Review Tugas',
        subtitle: 'Servolution · Assignment',
        workspaceId: 'servolution',
        servolutionPage: 'assignments',
        theme: 'peach',
        icon: Bookmark,
        defaultPinned: true,
        metricKey: 'servolution_assignments_pending',
      },
      {
        id: 'tc-materials',
        label: 'Materi Kelas',
        subtitle: 'Servolution · Materials',
        workspaceId: 'servolution',
        servolutionPage: 'materials',
        theme: 'periwinkle',
        icon: Library,
        defaultPinned: true,
        metricKey: 'servolution_materials',
      },
      {
        id: 'tc-livequiz',
        label: 'Host LiveQuiz',
        subtitle: 'Servolution · LiveQuiz',
        workspaceId: 'servolution',
        servolutionPage: 'livequiz',
        theme: 'coral',
        icon: Zap,
        metricKey: 'servolution_livequiz',
      },
      {
        id: 'tc-exams',
        label: 'Jadwal Ujian',
        subtitle: 'Servolution · Exams',
        workspaceId: 'servolution',
        servolutionPage: 'exams',
        theme: 'coral',
        icon: FileCheck,
        metricKey: 'servolution_exams',
      },
      {
        id: 'tc-library',
        label: 'Library Media',
        subtitle: 'Ministry · Referensi',
        workspaceId: 'library',
        theme: 'periwinkle',
        icon: PlayCircle,
      },
      {
        id: 'tc-files',
        label: 'File Manager',
        subtitle: 'Data · Berkas Ajar',
        workspaceId: 'file-manager',
        theme: 'peach',
        icon: Folder,
      },
    ],
  },

  admin_project: {
    key: 'admin_project',
    label: 'Admin Project',
    shortLabel: 'Admin Project',
    profileRoleValue: 'Admin Project',
    scheduleDomain: 'editing',
    scheduleSubtitle: 'Intake baru, revisi admin & jadwal koordinasi klien',
    editingAccessRole: 'admin_project',
    materialRole: 'admin',
    shortcuts: [
      {
        id: 'ap-dashboard',
        label: 'Intake & Revisi',
        subtitle: 'Editing Project · Dashboard',
        workspaceId: 'editing-project',
        editingPage: 'overview',
        theme: 'coral',
        icon: Clapperboard,
        defaultPinned: true,
        metricKey: 'editing_revision',
      },
      {
        id: 'ap-manager',
        label: 'Antrean Manager',
        subtitle: 'Editing Project · Project Manager',
        workspaceId: 'editing-project',
        editingPage: 'project_manager',
        theme: 'peach',
        icon: ClipboardCheck,
        defaultPinned: true,
        metricKey: 'editing_manager_queue',
      },
      {
        id: 'ap-calendar',
        label: 'Kalender Produksi',
        subtitle: 'Editing Project · Calendar',
        workspaceId: 'editing-project',
        editingPage: 'calendar',
        theme: 'mint',
        icon: CalendarIcon,
        defaultPinned: true,
      },
      {
        id: 'ap-crew',
        label: 'Daftar Crew',
        subtitle: 'Editing Project · Crew',
        workspaceId: 'editing-project',
        editingPage: 'crew',
        theme: 'periwinkle',
        icon: Users,
        defaultPinned: true,
        metricKey: 'editing_crew_count',
      },
      {
        id: 'ap-gantt',
        label: 'Timeline Gantt',
        subtitle: 'Editing Project · Schedule',
        workspaceId: 'editing-project',
        editingPage: 'gantt',
        theme: 'periwinkle',
        icon: GanttChart,
      },
      {
        id: 'ap-report',
        label: 'Laporan Bulanan',
        subtitle: 'Editing Project · Report',
        workspaceId: 'editing-project',
        editingPage: 'analytics',
        theme: 'peach',
        icon: BarChart3,
      },
      {
        id: 'ap-office-cal',
        label: 'Calendar Office',
        subtitle: 'Office · Koordinasi',
        workspaceId: 'calendar',
        theme: 'mint',
        icon: CalendarIcon,
      },
      {
        id: 'ap-files',
        label: 'File Manager',
        subtitle: 'Data · Berkas Project',
        workspaceId: 'file-manager',
        theme: 'peach',
        icon: Folder,
      },
    ],
  },

  video_manager: {
    key: 'video_manager',
    label: 'Video Production Manager',
    shortLabel: 'Video Prod Mgr',
    profileRoleValue: 'Video Production Manager',
    scheduleDomain: 'editing',
    scheduleSubtitle: 'Approval & QC Video, jadwal shooting & deadline editing',
    editingAccessRole: 'video_manager',
    materialRole: 'admin',
    shortcuts: [
      {
        id: 'vm-approval',
        label: 'Approval & QC Video',
        subtitle: 'Editing Project · Project Manager',
        workspaceId: 'editing-project',
        editingPage: 'project_manager',
        theme: 'coral',
        icon: ClipboardCheck,
        defaultPinned: true,
        metricKey: 'editing_video_queue',
      },
      {
        id: 'vm-kanban',
        label: 'Progress Produksi',
        subtitle: 'Editing Project · Kanban',
        workspaceId: 'editing-project',
        editingPage: 'kanban_video',
        theme: 'periwinkle',
        icon: Kanban,
        defaultPinned: true,
        metricKey: 'editing_active_exec',
      },
      {
        id: 'vm-gantt',
        label: 'Jadwal Gantt',
        subtitle: 'Editing Project · Schedule',
        workspaceId: 'editing-project',
        editingPage: 'gantt',
        theme: 'mint',
        icon: GanttChart,
        defaultPinned: true,
      },
      {
        id: 'vm-load',
        label: 'Beban Kru Video',
        subtitle: 'Editing Project · Load',
        workspaceId: 'editing-project',
        editingPage: 'workload',
        theme: 'peach',
        icon: Timer,
        defaultPinned: true,
        metricKey: 'editing_active_timers',
      },
      {
        id: 'vm-crew',
        label: 'Daftar Crew',
        subtitle: 'Editing Project · Crew',
        workspaceId: 'editing-project',
        editingPage: 'crew',
        theme: 'periwinkle',
        icon: Users,
        metricKey: 'editing_crew_count',
      },
      {
        id: 'vm-camera',
        label: 'Live Camera',
        subtitle: 'Ministry · Broadcast',
        workspaceId: 'live-camera',
        theme: 'periwinkle',
        icon: Camera,
      },
      {
        id: 'vm-hdd',
        label: 'HDD List',
        subtitle: 'Office · Arsip Footage',
        workspaceId: 'hdd-list',
        theme: 'peach',
        icon: HardDrive,
      },
      {
        id: 'vm-report',
        label: 'Analitik & Laporan',
        subtitle: 'Editing Project · Report',
        workspaceId: 'editing-project',
        editingPage: 'analytics',
        theme: 'mint',
        icon: BarChart3,
      },
    ],
  },

  tech_manager: {
    key: 'tech_manager',
    label: 'Technical Support Manager',
    shortLabel: 'Tech Support Mgr',
    profileRoleValue: 'Technical Support Manager',
    scheduleDomain: 'editing',
    scheduleSubtitle: 'Approval installasi, jadwal teknis & perawatan sistem',
    editingAccessRole: 'tech_manager',
    materialRole: 'admin',
    shortcuts: [
      {
        id: 'tm-approval',
        label: 'Approval Installasi',
        subtitle: 'Editing Project · Project Manager',
        workspaceId: 'editing-project',
        editingPage: 'project_manager',
        theme: 'coral',
        icon: ClipboardCheck,
        defaultPinned: true,
        metricKey: 'editing_tech_queue',
      },
      {
        id: 'tm-kanban',
        label: 'Progress Installasi',
        subtitle: 'Editing Project · Kanban',
        workspaceId: 'editing-project',
        editingPage: 'kanban_video',
        theme: 'periwinkle',
        icon: Kanban,
        defaultPinned: true,
        metricKey: 'editing_active_exec',
      },
      {
        id: 'tm-support',
        label: 'Technical Support',
        subtitle: 'Ministry · Bantuan Teknis',
        workspaceId: 'technical-support',
        theme: 'peach',
        icon: Wrench,
        defaultPinned: true,
      },
      {
        id: 'tm-load',
        label: 'Beban Kru Teknis',
        subtitle: 'Editing Project · Load',
        workspaceId: 'editing-project',
        editingPage: 'workload',
        theme: 'mint',
        icon: Timer,
        defaultPinned: true,
        metricKey: 'editing_active_timers',
      },
      {
        id: 'tm-dev',
        label: 'Development',
        subtitle: 'Ministry · Sistem & App',
        workspaceId: 'development',
        theme: 'periwinkle',
        icon: Code2,
      },
      {
        id: 'tm-crew',
        label: 'Daftar Crew',
        subtitle: 'Editing Project · Crew',
        workspaceId: 'editing-project',
        editingPage: 'crew',
        theme: 'mint',
        icon: Users,
        metricKey: 'editing_crew_count',
      },
      {
        id: 'tm-hdd',
        label: 'HDD List',
        subtitle: 'Office · Storage',
        workspaceId: 'hdd-list',
        theme: 'peach',
        icon: HardDrive,
      },
      {
        id: 'tm-data',
        label: 'Data Manager',
        subtitle: 'Data · Master Data',
        workspaceId: 'data-manager',
        theme: 'periwinkle',
        icon: Database,
      },
    ],
  },

  crew: {
    key: 'crew',
    label: 'Multimedia Crew',
    shortLabel: 'Crew',
    profileRoleValue: 'Crew',
    scheduleDomain: 'editing',
    scheduleSubtitle: 'Jadwal shooting, proyek ditugaskan & tugas rutin Anda',
    editingAccessRole: 'crew',
    materialRole: 'crew',
    shortcuts: [
      {
        id: 'cr-kanban',
        label: 'Proyek Saya',
        subtitle: 'Editing Project · Progress',
        workspaceId: 'editing-project',
        editingPage: 'kanban_video',
        theme: 'coral',
        icon: Kanban,
        defaultPinned: true,
        metricKey: 'editing_my_tasks',
      },
      {
        id: 'cr-tasks',
        label: 'Tugas Rutin',
        subtitle: 'Editing Project · Task',
        workspaceId: 'editing-project',
        editingPage: 'tasks',
        theme: 'mint',
        icon: ListChecks,
        defaultPinned: true,
      },
      {
        id: 'cr-load',
        label: 'Timer & Jam Kerja',
        subtitle: 'Editing Project · Load',
        workspaceId: 'editing-project',
        editingPage: 'workload',
        theme: 'peach',
        icon: Timer,
        defaultPinned: true,
        metricKey: 'editing_active_timers',
      },
      {
        id: 'cr-calendar',
        label: 'Kalender Jadwal',
        subtitle: 'Editing Project · Calendar',
        workspaceId: 'editing-project',
        editingPage: 'calendar',
        theme: 'periwinkle',
        icon: CalendarIcon,
        defaultPinned: true,
      },
      {
        id: 'cr-camera',
        label: 'Live Camera',
        subtitle: 'Ministry · Broadcast',
        workspaceId: 'live-camera',
        theme: 'periwinkle',
        icon: Camera,
      },
      {
        id: 'cr-library',
        label: 'Library',
        subtitle: 'Ministry · Aset & Video',
        workspaceId: 'library',
        theme: 'periwinkle',
        icon: PlayCircle,
      },
      {
        id: 'cr-files',
        label: 'File Manager',
        subtitle: 'Data · Upload & Aset',
        workspaceId: 'file-manager',
        theme: 'peach',
        icon: Folder,
      },
      {
        id: 'cr-attendance',
        label: 'Presensi QR',
        subtitle: 'Servolution · Attendance',
        workspaceId: 'servolution',
        servolutionPage: 'attendance',
        theme: 'mint',
        icon: Clock,
      },
    ],
  },

  student: {
    key: 'student',
    label: 'Student / Peserta',
    shortLabel: 'Student',
    profileRoleValue: 'Student',
    scheduleDomain: 'servolution',
    scheduleSubtitle: 'Jadwal kelas, tenggat pengumpulan tugas & jadwal ujian',
    materialRole: 'crew',
    shortcuts: [
      {
        id: 'st-schedule',
        label: 'Jadwal Kelas',
        subtitle: 'Servolution · Schedule',
        workspaceId: 'servolution',
        servolutionPage: 'schedule',
        theme: 'mint',
        icon: CalendarIcon,
        defaultPinned: true,
        metricKey: 'servolution_schedules',
      },
      {
        id: 'st-materials',
        label: 'Materi Belajar',
        subtitle: 'Servolution · Materials',
        workspaceId: 'servolution',
        servolutionPage: 'materials',
        theme: 'periwinkle',
        icon: Library,
        defaultPinned: true,
        metricKey: 'servolution_materials',
      },
      {
        id: 'st-assignments',
        label: 'Tugas Saya',
        subtitle: 'Servolution · Assignment',
        workspaceId: 'servolution',
        servolutionPage: 'assignments',
        theme: 'peach',
        icon: Bookmark,
        defaultPinned: true,
        metricKey: 'servolution_assignments_pending',
      },
      {
        id: 'st-livequiz',
        label: 'Gabung LiveQuiz',
        subtitle: 'Servolution · LiveQuiz',
        workspaceId: 'servolution',
        servolutionPage: 'livequiz',
        theme: 'coral',
        icon: Zap,
        defaultPinned: true,
        metricKey: 'servolution_livequiz',
      },
      {
        id: 'st-attendance',
        label: 'Check-In QR',
        subtitle: 'Servolution · Attendance',
        workspaceId: 'servolution',
        servolutionPage: 'attendance',
        theme: 'mint',
        icon: Clock,
      },
      {
        id: 'st-exams',
        label: 'Jadwal Ujian',
        subtitle: 'Servolution · Exams',
        workspaceId: 'servolution',
        servolutionPage: 'exams',
        theme: 'coral',
        icon: FileCheck,
        metricKey: 'servolution_exams',
      },
      {
        id: 'st-library',
        label: 'Library',
        subtitle: 'Ministry · Modul & Video',
        workspaceId: 'library',
        theme: 'periwinkle',
        icon: PlayCircle,
      },
      {
        id: 'st-workspace',
        label: 'Workspace',
        subtitle: 'Ministry · Catatan',
        workspaceId: 'workspace',
        theme: 'mint',
        icon: BookOpen,
      },
    ],
  },
};

export const HOME_ROLE_LIST: HomeRoleProfile[] = [
  HOME_ROLE_PROFILES.teacher,
  HOME_ROLE_PROFILES.admin_project,
  HOME_ROLE_PROFILES.video_manager,
  HOME_ROLE_PROFILES.tech_manager,
  HOME_ROLE_PROFILES.crew,
  HOME_ROLE_PROFILES.student,
];

export function resolveHomeRoleKey(rawRole: string | undefined | null): HomeRoleKey {
  const normalized = (rawRole || '').trim().toLowerCase();
  if (!normalized) return 'teacher';
  if (
    normalized.includes('admin') ||
    normalized.includes('coordinator') ||
    normalized.includes('koordinator')
  ) {
    return 'admin_project';
  }
  if (
    normalized.includes('video') ||
    normalized.includes('prod') ||
    normalized.includes('director')
  ) {
    return 'video_manager';
  }
  if (
    normalized.includes('tech') ||
    normalized.includes('support') ||
    normalized.includes('install') ||
    normalized.includes('engineer') ||
    normalized === 'it'
  ) {
    return 'tech_manager';
  }
  if (
    normalized.includes('crew') ||
    normalized.includes('kru') ||
    normalized.includes('editor') ||
    normalized.includes('camera') ||
    normalized.includes('staff')
  ) {
    return 'crew';
  }
  if (
    normalized.includes('student') ||
    normalized.includes('peserta') ||
    normalized.includes('siswa') ||
    normalized.includes('murid') ||
    normalized.includes('trainee')
  ) {
    return 'student';
  }
  return 'teacher';
}

export const DAY_ORDER_INDEX: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

export const DAY_LABEL_ID: Record<string, string> = {
  Mon: 'Sen',
  Tue: 'Sel',
  Wed: 'Rab',
  Thu: 'Kam',
  Fri: 'Jum',
  Sat: 'Sab',
  Sun: 'Min',
};

export const EXAM_DAY_LABEL_ID: Record<number, string> = {
  1: 'Sen',
  2: 'Sel',
  3: 'Rab',
  4: 'Kam',
  5: 'Jum',
  6: 'Sab',
  7: 'Min',
};

export const DEFAULT_WORKSPACE_ICON = LayoutGrid;
