import React from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BarChart2,
  Bookmark,
  Calendar as CalendarIcon,
  Check,
  FileCheck,
  LayoutGrid,
  RotateCcw,
  SlidersHorizontal,
  X,
  Zap,
} from 'lucide-react';
import { useBottomSheetMotion } from '../../hooks/useBottomSheetMotion';
import { ACTION_BTN_PRIMARY, ACTION_BTN_SECONDARY } from '../../constants/buttonStyles';
import { playUiMotionSound } from '../../utils/uiMotionSound';

export type ServolutionViewerRole = 'admin' | 'trainer' | 'crew';

export type OverviewBlockId =
  | 'kpi_strip'
  | 'livequiz_join'
  | 'active_assignments'
  | 'weekly_schedule'
  | 'class_performance_chart'
  | 'attention_queue'
  | 'upcoming_exams';

export type OverviewBlockRoleMap = Record<OverviewBlockId, Record<ServolutionViewerRole, boolean>>;

export const SERVOLUTION_ROLES: Array<{
  id: ServolutionViewerRole;
  label: string;
  shortLabel: string;
}> = [
  { id: 'admin', label: 'Admin', shortLabel: 'Admin' },
  { id: 'trainer', label: 'Trainer', shortLabel: 'Trainer' },
  { id: 'crew', label: 'Servolution Crew', shortLabel: 'Crew' },
];

export const OVERVIEW_BLOCK_ITEMS: Array<{
  id: OverviewBlockId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'kpi_strip',
    label: 'Ringkasan KPI',
    description: 'Kartu statistik Kehadiran, Ujian, Penilaian & Kesiapan Kelas.',
    icon: LayoutGrid,
  },
  {
    id: 'livequiz_join',
    label: 'Gabung LiveQuiz',
    description: 'Panel cepat memasukkan kode ruangan & nama peserta LiveQuiz.',
    icon: Zap,
  },
  {
    id: 'active_assignments',
    label: 'Tugas Aktif',
    description: 'Grid kartu tugas yang sedang berlangsung beserta sisa waktu.',
    icon: Bookmark,
  },
  {
    id: 'weekly_schedule',
    label: 'Jadwal Mingguan',
    description: 'Daftar jadwal kelas & praktikum mingguan beserta lokasi ruangan.',
    icon: CalendarIcon,
  },
  {
    id: 'class_performance_chart',
    label: 'Grafik Kehadiran & Tugas',
    description: 'Perbandingan persentase kehadiran dan pengumpulan tugas per kelas.',
    icon: BarChart2,
  },
  {
    id: 'attention_queue',
    label: 'Perlu Tindakan',
    description: 'Antrean prioritas penilaian, kesiapan modul, dan absensi crew.',
    icon: AlertTriangle,
  },
  {
    id: 'upcoming_exams',
    label: 'Ujian Mendatang',
    description: 'Pratinjau jadwal sesi ujian berikutnya yang akan berlangsung.',
    icon: FileCheck,
  },
];

export const DEFAULT_OVERVIEW_BLOCK_ROLES: OverviewBlockRoleMap = {
  kpi_strip: { admin: true, trainer: true, crew: false },
  livequiz_join: { admin: true, trainer: true, crew: true },
  active_assignments: { admin: true, trainer: true, crew: true },
  weekly_schedule: { admin: true, trainer: true, crew: true },
  class_performance_chart: { admin: true, trainer: true, crew: false },
  attention_queue: { admin: true, trainer: true, crew: false },
  upcoming_exams: { admin: true, trainer: true, crew: true },
};

const STORAGE_KEY = 'servolution_overview_blocks_by_role_v1';

export function cloneDefaultOverviewBlockRoles(): OverviewBlockRoleMap {
  return {
    kpi_strip: { ...DEFAULT_OVERVIEW_BLOCK_ROLES.kpi_strip },
    livequiz_join: { ...DEFAULT_OVERVIEW_BLOCK_ROLES.livequiz_join },
    active_assignments: { ...DEFAULT_OVERVIEW_BLOCK_ROLES.active_assignments },
    weekly_schedule: { ...DEFAULT_OVERVIEW_BLOCK_ROLES.weekly_schedule },
    class_performance_chart: { ...DEFAULT_OVERVIEW_BLOCK_ROLES.class_performance_chart },
    attention_queue: { ...DEFAULT_OVERVIEW_BLOCK_ROLES.attention_queue },
    upcoming_exams: { ...DEFAULT_OVERVIEW_BLOCK_ROLES.upcoming_exams },
  };
}

export function loadOverviewBlockRoles(): OverviewBlockRoleMap {
  const fallback = cloneDefaultOverviewBlockRoles();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<
      Record<OverviewBlockId, Partial<Record<ServolutionViewerRole, boolean>>>
    >;
    const merged = cloneDefaultOverviewBlockRoles();
    (Object.keys(merged) as OverviewBlockId[]).forEach((blockId) => {
      const entry = parsed?.[blockId];
      if (!entry || typeof entry !== 'object') return;
      (['admin', 'trainer', 'crew'] as ServolutionViewerRole[]).forEach((role) => {
        if (typeof entry[role] === 'boolean') {
          merged[blockId][role] = entry[role] as boolean;
        }
      });
    });
    return merged;
  } catch {
    return fallback;
  }
}

export function saveOverviewBlockRoles(map: OverviewBlockRoleMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

interface OverviewBlockManagerModalProps {
  open: boolean;
  onClose: () => void;
  activeRole: ServolutionViewerRole;
  onChangeActiveRole: (role: ServolutionViewerRole) => void;
  blockRoles: OverviewBlockRoleMap;
  onToggleBlockRole: (blockId: OverviewBlockId, role: ServolutionViewerRole) => void;
  onResetDefaults: () => void;
}

export const OverviewBlockManagerModal: React.FC<OverviewBlockManagerModalProps> = ({
  open,
  onClose,
  activeRole,
  onChangeActiveRole,
  blockRoles,
  onToggleBlockRole,
  onResetDefaults,
}) => {
  const { setSheetElement, backdropRef, animateClose, sheetGestureProps } = useBottomSheetMotion({
    onClose,
  });

  if (!open || typeof document === 'undefined') return null;

  const activeRoleVisibleCount = OVERVIEW_BLOCK_ITEMS.filter(
    (item) => blockRoles[item.id]?.[activeRole]
  ).length;

  return createPortal(
    <div
      ref={backdropRef}
      data-modal-sheet-backdrop="true"
      data-ui-portal="true"
      onClick={() => animateClose()}
      className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4 animate-ui-fade"
    >
      <div
        ref={setSheetElement}
        {...sheetGestureProps}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[540px] max-h-[88dvh] bg-white dark:bg-[#15181E] rounded-t-[28px] sm:rounded-3xl border border-black/[0.12] dark:border-white/[0.12] shadow-[0_24px_60px_-14px_rgba(15,23,42,0.32)] dark:shadow-[0_24px_64px_-14px_rgba(0,0,0,0.78)] flex flex-col overflow-hidden animate-bottom-sheet sm:animate-modal-sheet"
      >
        {/* Mobile Sheet Handle */}
        <div
          data-sheet-handle="true"
          className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0 cursor-grab active:cursor-grabbing"
        >
          <span className="w-10 h-1 rounded-full bg-black/[0.15] dark:bg-white/[0.20] animate-sheet-handle" />
        </div>

        {/* Header */}
        <div className="px-5 pt-3 sm:pt-5 pb-4 border-b border-black/[0.08] dark:border-white/[0.08] flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#FEF1F5] dark:bg-[#ee2e65]/15 text-[#9D113C] dark:text-[#fbc2d4] flex items-center justify-center shrink-0 mt-0.5">
              <SlidersHorizontal className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6] leading-snug">
                Kelola Blok Overview
              </h2>
              <p className="text-[12px] text-[#646772] dark:text-gray-400 mt-0.5">
                Pilih blok mana yang tampil untuk masing-masing peran di Servolution.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => animateClose()}
            aria-label="Tutup"
            className="w-8 h-8 rounded-full hover:bg-[#F4F5F8] dark:hover:bg-white/[0.08] text-[#646772] dark:text-gray-400 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Role Preview Switcher */}
        <div className="px-5 py-3 bg-[#FAFBFD] dark:bg-[#121418] border-b border-black/[0.07] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="text-[11.5px] font-medium text-[#646772] dark:text-gray-400">
            Pratinjau peran aktif{' '}
            <span className="font-semibold text-[#1C1D21] dark:text-gray-200 tabular-nums">
              ({activeRoleVisibleCount}/{OVERVIEW_BLOCK_ITEMS.length} blok)
            </span>
          </div>
          <div className="inline-flex items-center gap-1 p-0.5 rounded-full bg-white dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.10]">
            {SERVOLUTION_ROLES.map((role) => {
              const isSelected = activeRole === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => {
                    playUiMotionSound('tick');
                    onChangeActiveRole(role.id);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#ee2e65] text-white shadow-2xs'
                      : 'text-[#646772] dark:text-gray-400 hover:text-[#1C1D21] dark:hover:text-white'
                  }`}
                >
                  {role.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Block Matrix */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-2.5 overscroll-contain">
          {OVERVIEW_BLOCK_ITEMS.map((block) => {
            const Icon = block.icon;
            const roleState = blockRoles[block.id];
            return (
              <div
                key={block.id}
                className="rounded-2xl border border-black/[0.09] dark:border-white/[0.09] bg-white dark:bg-[#181B21] p-3.5 space-y-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-[#F4F5F8] dark:bg-white/[0.06] text-[#1C1D21] dark:text-gray-200 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6] leading-snug">
                      {block.label}
                    </div>
                    <p className="text-[11.5px] text-[#646772] dark:text-gray-400 mt-0.5 leading-relaxed">
                      {block.description}
                    </p>
                  </div>
                </div>

                {/* Role Visibility Toggles */}
                <div className="grid grid-cols-3 gap-2">
                  {SERVOLUTION_ROLES.map((role) => {
                    const enabled = Boolean(roleState?.[role.id]);
                    const isCurrentPreview = activeRole === role.id;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        aria-pressed={enabled}
                        onClick={() => {
                          playUiMotionSound('tick');
                          onToggleBlockRole(block.id, role.id);
                        }}
                        className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          enabled
                            ? 'bg-[#FEF1F5] dark:bg-[#ee2e65]/20 border-[#FBC2D4] dark:border-[#ee2e65]/45 text-[#9D113C] dark:text-[#fbc2d4]'
                            : 'bg-[#FAFBFD] dark:bg-[#121418] border-black/[0.08] dark:border-white/[0.08] text-[#8A8D98] dark:text-gray-500 hover:text-[#1C1D21] dark:hover:text-gray-300'
                        } ${isCurrentPreview ? 'ring-1 ring-[#ee2e65]/30' : ''}`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            enabled
                              ? 'bg-[#ee2e65] text-white'
                              : 'border border-black/[0.18] dark:border-white/[0.20] bg-transparent'
                          }`}
                        >
                          {enabled && <Check className="w-2.5 h-2.5 stroke-[3px]" />}
                        </span>
                        <span className="truncate">{role.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] sm:pb-3.5 border-t border-black/[0.08] dark:border-white/[0.08] bg-[#FAFBFD] dark:bg-[#121418] flex items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              playUiMotionSound('pop');
              onResetDefaults();
            }}
            className={ACTION_BTN_SECONDARY}
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Reset Default</span>
          </button>

          <button
            type="button"
            onClick={() => animateClose()}
            className={ACTION_BTN_PRIMARY}
          >
            Selesai
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
