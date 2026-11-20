import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Users,
  Shield,
  ChevronRight,
  X,
  Mail,
  Briefcase,
  Clock,
  CheckCircle2,
  AlertTriangle,
  PenLine,
  Trash2,
  UserCheck,
  Film,
  Wrench,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { InfoPopover } from '../../../components/ui/InfoPopover';
import { SplitFilterButton } from '../../../components/ui/SplitFilterButton';
import {
  ACTION_BTN_PRIMARY,
  ACTION_BTN_SECONDARY,
  ACTION_BTN_DANGER_SOFT,
  ACTION_BTN_SOFT_PRIMARY,
} from '../../../constants/buttonStyles';
import { ACCESS_ROLE_META, getWorkBarColor } from '../../constants/theme';
import { CustomSelect } from '../ui/CustomSelect';
import { useBottomSheetMotion } from '../../hooks/useBottomSheetMotion';
import { isCrewAssignedToItem } from '../../utils/formatters';
import { playUiMotionSound } from '../../utils/uiMotionSound';
import type { AccessRole, CrewMember } from '../../types';

type DivisionFilter = 'All' | CrewMember['division'];
type RoleFilter = 'All' | AccessRole;

interface CrewFormState {
  name: string;
  role: string;
  email: string;
  division: CrewMember['division'];
  accessRole: AccessRole;
  maxWeeklyHours: number;
}

const DEFAULT_FORM: CrewFormState = {
  name: '',
  role: '',
  email: '',
  division: 'Editing',
  accessRole: 'crew',
  maxWeeklyHours: 40,
};

function getDivisionBadgeClass(div: CrewMember['division']): string {
  switch (div) {
    case 'Shooting':
      return 'bg-[#FEF1F5] text-[#9D113C]';
    case 'Editing':
      return 'bg-[#F0EFFC] text-[#3F3B99]';
    case 'Installasi':
      return 'bg-[#E0F2FE] text-[#0369A1]';
    default:
      return 'bg-[#E6F9F0] text-[#146C43]';
  }
}

interface CrewFormModalProps {
  initial?: CrewMember | null;
  onClose: () => void;
  onSubmit: (form: CrewFormState) => Promise<void>;
}

const CrewFormModal: React.FC<CrewFormModalProps> = ({ initial, onClose, onSubmit }) => {
  const [form, setForm] = useState<CrewFormState>(() =>
    initial
      ? {
          name: initial.name,
          role: initial.role,
          email: initial.email,
          division: initial.division,
          accessRole: initial.accessRole,
          maxWeeklyHours: initial.maxWeeklyHours,
        }
      : DEFAULT_FORM
  );
  const [saving, setSaving] = useState(false);

  const { setSheetElement, backdropRef, animateClose, sheetGestureProps } = useBottomSheetMotion({
    onClose,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || saving) return;
    setSaving(true);
    try {
      playUiMotionSound('success');
      await onSubmit(form);
      animateClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      ref={backdropRef}
      data-modal-sheet-backdrop="true"
      onClick={animateClose}
      className="fixed inset-0 z-50 bg-black/35 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-ui-fade"
    >
      <div
        ref={setSheetElement}
        {...sheetGestureProps}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={initial ? 'Edit Crew' : 'Tambah Crew'}
        className="w-full sm:max-w-lg bg-white dark:bg-[#15181E] rounded-t-[28px] sm:rounded-[24px] border-t sm:border border-black/[0.12] dark:border-white/[0.12] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.28)] overflow-hidden animate-bottom-sheet max-h-[90dvh] flex flex-col"
      >
        <div
          data-sheet-handle="true"
          className="sm:hidden flex justify-center py-2.5 cursor-grab touch-none shrink-0"
        >
          <span className="w-10 h-1 rounded-full bg-black/20 dark:bg-white/25" />
        </div>

        <div className="px-5 sm:px-6 py-4 border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <h2 className="text-[16px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6]">
            {initial ? 'Edit Data Crew' : 'Tambah Crew Baru'}
          </h2>
          <button
            type="button"
            onClick={animateClose}
            aria-label="Tutup modal"
            className="w-8 h-8 rounded-full hover:bg-[#F4F5F8] dark:hover:bg-white/[0.08] flex items-center justify-center text-[#525660] dark:text-gray-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                  Nama Lengkap <span className="text-[#ee2e65]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Contoh: Reza Pratama"
                  className="w-full h-10 px-3.5 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[13px] text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                  Jabatan / Spesialisasi
                </label>
                <input
                  type="text"
                  value={form.role}
                  onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                  placeholder="Contoh: Video Editor"
                  className="w-full h-10 px-3.5 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[13px] text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="nama@multimedia.gms"
                className="w-full h-10 px-3.5 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[13px] text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                  Divisi
                </label>
                <CustomSelect
                  value={form.division}
                  onChange={(val) =>
                    setForm((p) => ({ ...p, division: val as CrewMember['division'] }))
                  }
                  ariaLabel="Divisi Crew"
                  rounded="xl"
                  className="w-full"
                  options={[
                    { value: 'Shooting', label: 'Shooting' },
                    { value: 'Editing', label: 'Editing' },
                    { value: 'Installasi', label: 'Installasi' },
                    { value: 'Operasional', label: 'Operasional' },
                  ]}
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                  Peran Akses
                </label>
                <CustomSelect
                  value={form.accessRole}
                  onChange={(val) => setForm((p) => ({ ...p, accessRole: val as AccessRole }))}
                  ariaLabel="Peran Akses"
                  rounded="xl"
                  className="w-full"
                  options={[
                    { value: 'crew', label: 'Crew Pelaksana' },
                    { value: 'video_manager', label: 'Video Prod. Manager' },
                    { value: 'tech_manager', label: 'Tech Support Manager' },
                    { value: 'admin_project', label: 'Admin Project' },
                  ]}
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                Kapasitas Maksimal Mingguan (Jam)
              </label>
              <input
                type="number"
                min={10}
                max={80}
                value={form.maxWeeklyHours}
                onChange={(e) => setForm((p) => ({ ...p, maxWeeklyHours: Number(e.target.value) }))}
                className="w-full h-10 px-3.5 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[13px] font-mono tabular-nums text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
              />
            </div>
          </div>

          <div className="px-5 sm:px-6 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] sm:pb-3.5 border-t border-black/[0.08] dark:border-white/[0.08] bg-[#FAFBFD] dark:bg-[#121418] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 shrink-0">
            <button type="button" onClick={animateClose} className={`${ACTION_BTN_SECONDARY} w-full sm:w-auto`}>
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || !form.name.trim()}
              className={`${ACTION_BTN_PRIMARY} w-full sm:w-auto`}
            >
              {saving ? 'Menyimpan...' : initial ? 'Simpan Perubahan' : 'Tambah Crew'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface CrewDetailModalProps {
  member: CrewMember;
  onClose: () => void;
  onEdit: () => void;
}

const CrewDetailModal: React.FC<CrewDetailModalProps> = ({ member, onClose, onEdit }) => {
  const {
    workspace,
    crewWorkloads,
    currentCrewId,
    setCurrentCrewId,
    setSelectedWorkItemId,
    deleteCrewMember,
  } = useWorkspace();

  const [confirmDelete, setConfirmDelete] = useState(false);

  const { setSheetElement, backdropRef, animateClose, sheetGestureProps } = useBottomSheetMotion({
    onClose,
  });

  if (!workspace) return null;

  const wl = crewWorkloads.find((w) => w.crew.id === member.id);
  const roleMeta = ACCESS_ROLE_META[member.accessRole];
  const isCurrentUser = currentCrewId === member.id;

  const assignedItems = workspace.workItems.filter(
    (w) =>
      isCrewAssignedToItem(w, member.id) &&
      w.status !== 'Selesai' &&
      w.workflowStage !== 'rejected_manager'
  );

  return (
    <div
      ref={backdropRef}
      data-modal-sheet-backdrop="true"
      onClick={animateClose}
      className="fixed inset-0 z-50 bg-black/35 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-ui-fade"
    >
      <div
        ref={setSheetElement}
        {...sheetGestureProps}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Detail ${member.name}`}
        className="w-full sm:max-w-lg bg-white dark:bg-[#15181E] rounded-t-[28px] sm:rounded-[24px] border-t sm:border border-black/[0.12] dark:border-white/[0.12] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.28)] overflow-hidden animate-bottom-sheet max-h-[88dvh] flex flex-col"
      >
        <div
          data-sheet-handle="true"
          className="sm:hidden flex justify-center py-2.5 cursor-grab touch-none shrink-0"
        >
          <span className="w-10 h-1 rounded-full bg-black/20 dark:bg-white/25" />
        </div>

        <div className="px-5 sm:px-6 py-4 border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span
              data-dark-preserve="true"
              className={`w-11 h-11 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 ${member.avatarBg} ${member.avatarText}`}
            >
              {member.initials}
            </span>
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6] truncate">
                {member.name}
              </h2>
              <p className="text-[12px] text-[#6E717A] dark:text-gray-400 truncate">
                {member.role} · {roleMeta.shortLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={animateClose}
            aria-label="Tutup detail crew"
            className="w-8 h-8 rounded-full hover:bg-[#F4F5F8] dark:hover:bg-white/[0.08] flex items-center justify-center text-[#525660] dark:text-gray-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {/* Contact & Division Summary */}
          <div className="grid grid-cols-2 gap-3 text-[12.5px]">
            <div className="p-3 rounded-xl bg-[#FAFBFD] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08]">
              <div className="text-[11px] text-[#6E717A] dark:text-gray-400 flex items-center gap-1">
                <Mail className="w-3 h-3" /> Email
              </div>
              <div className="font-medium text-[#1C1D21] dark:text-gray-100 truncate mt-0.5">
                {member.email}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#FAFBFD] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08]">
              <div className="text-[11px] text-[#6E717A] dark:text-gray-400 flex items-center gap-1">
                <Briefcase className="w-3 h-3" /> Divisi
              </div>
              <div className="font-medium text-[#1C1D21] dark:text-gray-100 mt-0.5">
                {member.division}
              </div>
            </div>
          </div>

          {/* Workload Bar */}
          {wl && (
            <div className="p-4 rounded-2xl bg-[#FAFBFD] dark:bg-white/[0.04] border border-black/[0.07] dark:border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="font-medium text-[#525660] dark:text-gray-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#ee2e65]" />
                  Beban Mingguan
                </span>
                <span
                  className={`font-mono tabular-nums font-semibold ${
                    wl.isOverloaded
                      ? 'text-[#C11448]'
                      : wl.isNearLimit
                        ? 'text-[#B45309]'
                        : 'text-[#146C43]'
                  }`}
                >
                  {wl.totalActiveHours}/{member.maxWeeklyHours}j ({wl.utilizationPct}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-black/[0.07] dark:bg-white/[0.10] overflow-hidden flex">
                <div
                  style={{
                    width: `${(wl.projectHours / Math.max(member.maxWeeklyHours, wl.totalActiveHours)) * 100}%`,
                  }}
                  className="h-full bg-[#ee2e65]"
                />
                <div
                  style={{
                    width: `${(wl.routineHours / Math.max(member.maxWeeklyHours, wl.totalActiveHours)) * 100}%`,
                  }}
                  className="h-full bg-[#10B981]"
                />
                <div
                  style={{
                    width: `${(wl.flexibleHours / Math.max(member.maxWeeklyHours, wl.totalActiveHours)) * 100}%`,
                  }}
                  className="h-full bg-[#F59E0B]"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#6E717A] dark:text-gray-400 font-mono tabular-nums">
                <span>Project {wl.projectHours}j</span>
                <span>Rutin {wl.routineHours}j</span>
                <span>Fleksibel {wl.flexibleHours}j</span>
              </div>
            </div>
          )}

          {/* Active Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-[#1C1D21] dark:text-gray-100">
                Pekerjaan Aktif ({assignedItems.length})
              </span>
            </div>
            {assignedItems.length > 0 ? (
              <div className="rounded-xl border border-black/[0.08] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.07] overflow-hidden">
                {assignedItems.slice(0, 6).map((item) => {
                  const bar = getWorkBarColor(item.category, item.discipline);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        animateClose();
                        setSelectedWorkItemId(item.id);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#FAFBFD] dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[#1C1D21] dark:text-gray-100 truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[#6E717A] dark:text-gray-400 font-mono">
                          {item.requestNo || item.code} ·{' '}
                          <span className={`font-sans font-medium ${bar.textClass}`}>{bar.label}</span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#8A8D98] shrink-0" />
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="py-5 text-center text-[12px] text-[#8A8D98] rounded-xl border border-dashed border-black/[0.10] dark:border-white/[0.10]">
                Tidak ada pekerjaan aktif.
              </div>
            )}
          </div>
        </div>

        <div className="px-5 sm:px-6 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] sm:pb-3.5 border-t border-black/[0.08] dark:border-white/[0.08] bg-[#FAFBFD] dark:bg-[#121418] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {!isCurrentUser && (
              <button
                type="button"
                onClick={() => {
                  playUiMotionSound('tick');
                  setCurrentCrewId(member.id);
                  animateClose();
                }}
                className={ACTION_BTN_SOFT_PRIMARY}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Pakai Peran
              </button>
            )}
            <button type="button" onClick={onEdit} className={ACTION_BTN_SECONDARY}>
              <PenLine className="w-3.5 h-3.5" />
              Edit
            </button>
          </div>

          {workspace.crew.length > 1 &&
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
                    void deleteCrewMember(member.id);
                    animateClose();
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

export const CrewPage: React.FC = () => {
  const {
    workspace,
    crewWorkloads,
    currentCrewId,
    setCurrentCrewId,
    createCrewMember,
    updateCrewMember,
  } = useWorkspace();

  const [searchQuery, setSearchQuery] = useState('');
  const [divisionFilter, setDivisionFilter] = useState<DivisionFilter>('All');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('All');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<CrewMember | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const crewList = workspace?.crew || [];

  const filteredCrew = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return crewList.filter((m) => {
      if (divisionFilter !== 'All' && m.division !== divisionFilter) return false;
      if (roleFilter !== 'All' && m.accessRole !== roleFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.division.toLowerCase().includes(q)
      );
    });
  }, [crewList, divisionFilter, roleFilter, searchQuery]);

  const selectedMember = useMemo(
    () => crewList.find((c) => c.id === selectedMemberId) || null,
    [crewList, selectedMemberId]
  );

  if (!workspace) return null;

  const videoCount = crewList.filter(
    (c) => c.division === 'Shooting' || c.division === 'Editing'
  ).length;
  const techCount = crewList.filter((c) => c.division === 'Installasi').length;
  const overloadedCount = crewWorkloads.filter((w) => w.isOverloaded).length;

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-7 space-y-5 sm:space-y-6 w-full ui-stagger">
      {/* Servolution Unified Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 md:pb-6 border-b border-black/[0.05] dark:border-white/[0.08]">
        <div className="hidden md:flex items-center gap-2">
          <h1 className="text-[24px] font-semibold tracking-tight text-[#1C1D21] dark:text-[#F3F4F6]">
            Crew
          </h1>
          <InfoPopover
            label="Info Crew"
            content="Daftar seluruh crew Editing Project beserta divisi, peran akses, dan kapasitas jam mingguan."
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 sm:flex-initial min-w-[180px]">
            <Search className="w-4 h-4 text-[#8A8D98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, peran, email..."
              className="w-full sm:w-56 h-9 pl-9 pr-4 rounded-full border border-black/[0.12] dark:border-white/[0.14] text-[13px] bg-white dark:bg-[#15181E] text-[#1C1D21] dark:text-gray-100 placeholder:text-[#8A8D98] outline-none focus:border-[#ee2e65]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              playUiMotionSound('pop');
              setIsAddOpen(true);
            }}
            className={ACTION_BTN_PRIMARY}
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">Tambah</span>
            <span className="hidden sm:inline">Tambah Crew</span>
          </button>
        </div>
      </div>

      {/* Servolution 4-Column Pastel KPI Strip */}
      <div className="kpi-container grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-black/[0.08] border border-black/[0.12] rounded-2xl overflow-hidden bg-white">
        <div className="p-4 sm:p-5 bg-[#E6F9F0]/80 text-left">
          <div className="flex items-center justify-between gap-2 text-[12px] font-semibold text-[#146C43]">
            <span>Total Crew</span>
            <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="kpi-value text-[26px] font-bold text-[#1C1D21] tabular-nums">
              {crewList.length}
            </span>
            <span className="text-[11.5px] font-medium text-[#146C43]">Aktif</span>
          </div>
        </div>

        <div className="p-4 sm:p-5 bg-[#FEF1F5]/80 text-left border-l border-black/[0.08] lg:border-l-0">
          <div className="flex items-center justify-between gap-2 text-[12px] font-semibold text-[#9D113C]">
            <span>Video Prod.</span>
            <Film className="w-3.5 h-3.5 text-[#ee2e65] shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="kpi-value text-[26px] font-bold text-[#1C1D21] tabular-nums">
              {videoCount}
            </span>
            <span className="text-[11.5px] font-medium text-[#9D113C]">Shoot &amp; Edit</span>
          </div>
        </div>

        <div className="p-4 sm:p-5 bg-[#F0EFFC]/80 text-left">
          <div className="flex items-center justify-between gap-2 text-[12px] font-semibold text-[#3F3B99]">
            <span>Tech Support</span>
            <Wrench className="w-3.5 h-3.5 text-[#6C5DD3] shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="kpi-value text-[26px] font-bold text-[#1C1D21] tabular-nums">
              {techCount}
            </span>
            <span className="text-[11.5px] font-medium text-[#3F3B99]">Installasi</span>
          </div>
        </div>

        <div className="p-4 sm:p-5 bg-[#FFF5E6]/80 text-left border-l border-black/[0.08] lg:border-l-0">
          <div className="flex items-center justify-between gap-2 text-[12px] font-semibold text-[#8C5811]">
            <span>Status Beban</span>
            {overloadedCount > 0 ? (
              <AlertTriangle className="w-3.5 h-3.5 text-[#ee2e65] shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            )}
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="kpi-value text-[26px] font-bold text-[#1C1D21] tabular-nums">
              {overloadedCount}
            </span>
            <span className="text-[11.5px] font-medium text-[#8C5811]">
              {overloadedCount > 0 ? 'Overload' : 'Seimbang'}
            </span>
          </div>
        </div>
      </div>

      {/* Servolution SplitFilterButton Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <SplitFilterButton
          value={divisionFilter}
          onChange={(v) => setDivisionFilter(v as DivisionFilter)}
          prefix="Divisi"
          icon={Users}
          variant="surface"
          ariaLabel="Filter divisi crew"
          options={[
            { value: 'All', label: 'Semua Divisi', mobileLabel: 'Semua', badge: crewList.length },
            {
              value: 'Shooting',
              label: 'Shooting',
              badge: crewList.filter((c) => c.division === 'Shooting').length,
            },
            {
              value: 'Editing',
              label: 'Editing',
              badge: crewList.filter((c) => c.division === 'Editing').length,
            },
            {
              value: 'Installasi',
              label: 'Installasi',
              badge: crewList.filter((c) => c.division === 'Installasi').length,
            },
            {
              value: 'Operasional',
              label: 'Operasional',
              badge: crewList.filter((c) => c.division === 'Operasional').length,
            },
          ]}
        />

        <SplitFilterButton
          value={roleFilter}
          onChange={(v) => setRoleFilter(v as RoleFilter)}
          prefix="Peran"
          icon={Shield}
          variant="primary"
          align="right"
          ariaLabel="Filter peran crew"
          options={[
            { value: 'All', label: 'Semua Peran', mobileLabel: 'Semua', badge: crewList.length },
            {
              value: 'crew',
              label: 'Crew',
              badge: crewList.filter((c) => c.accessRole === 'crew').length,
            },
            {
              value: 'video_manager',
              label: 'Video Manager',
              mobileLabel: 'Video',
              badge: crewList.filter((c) => c.accessRole === 'video_manager').length,
            },
            {
              value: 'tech_manager',
              label: 'Tech Manager',
              mobileLabel: 'Tech',
              badge: crewList.filter((c) => c.accessRole === 'tech_manager').length,
            },
            {
              value: 'admin_project',
              label: 'Admin Project',
              mobileLabel: 'Admin',
              badge: crewList.filter((c) => c.accessRole === 'admin_project').length,
            },
          ]}
        />
      </div>

      {/* Crew Directory List / Table */}
      {filteredCrew.length === 0 ? (
        <div className="bg-white dark:bg-[#15181E] rounded-2xl border border-black/[0.12] dark:border-white/[0.10] py-12 px-6 text-center space-y-1.5">
          <div className="text-[15px] font-semibold text-[#1C1D21] dark:text-gray-100">
            Crew tidak ditemukan
          </div>
          <p className="text-[12.5px] text-[#8A8D98]">Coba ubah kata kunci atau filter divisi.</p>
        </div>
      ) : (
        <>
          {/* Mobile Hairline List */}
          <div className="md:hidden bg-white dark:bg-[#15181E] rounded-2xl border border-black/[0.12] dark:border-white/[0.10] divide-y divide-black/[0.08] dark:divide-white/[0.08] overflow-hidden">
            {filteredCrew.map((member) => {
              const wl = crewWorkloads.find((w) => w.crew.id === member.id);
              const roleMeta = ACCESS_ROLE_META[member.accessRole];
              const isCurrent = currentCrewId === member.id;
              return (
                <div
                  key={member.id}
                  onClick={() => setSelectedMemberId(member.id)}
                  className="p-4 hover:bg-[#FAFBFD] dark:hover:bg-white/[0.03] transition-colors cursor-pointer space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        data-dark-preserve="true"
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-[12px] font-bold shrink-0 ${member.avatarBg} ${member.avatarText}`}
                      >
                        {member.initials}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-[14px] font-semibold text-[#1C1D21] dark:text-gray-100 truncate">
                            {member.name}
                          </h3>
                          {isCurrent && (
                            <span className="w-2 h-2 rounded-full bg-[#ee2e65] shrink-0" />
                          )}
                        </div>
                        <p className="text-[11.5px] text-[#8A8D98] truncate">
                          {member.role} · {roleMeta.shortLabel}
                        </p>
                      </div>
                    </div>
                    <span
                      data-dark-preserve="true"
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold shrink-0 ${getDivisionBadgeClass(
                        member.division
                      )}`}
                    >
                      {member.division}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[12px] tabular-nums text-[#6E717A] dark:text-gray-400">
                    <span>
                      Beban{' '}
                      <strong
                        className={
                          wl?.isOverloaded
                            ? 'text-[#C11448]'
                            : 'text-[#1C1D21] dark:text-gray-100'
                        }
                      >
                        {wl?.totalActiveHours || 0}/{member.maxWeeklyHours}j
                      </strong>{' '}
                      ({wl?.utilizationPct || 0}%)
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#8A8D98]" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Clean Table (Servolution Style) */}
          <div className="hidden md:block bg-white dark:bg-[#15181E] rounded-2xl border border-black/[0.12] dark:border-white/[0.10] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] dark:bg-white/[0.03] border-b border-black/[0.08] dark:border-white/[0.08] text-[11px] font-semibold uppercase tracking-wider text-[#6E717A] dark:text-gray-400">
                    <th className="py-3 pl-5 pr-3">Crew</th>
                    <th className="py-3 px-3">Divisi</th>
                    <th className="py-3 px-3">Peran</th>
                    <th className="py-3 px-3">Beban Mingguan</th>
                    <th className="py-3 px-3 text-right">Item Aktif</th>
                    <th className="py-3 pl-3 pr-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                  {filteredCrew.map((member) => {
                    const wl = crewWorkloads.find((w) => w.crew.id === member.id);
                    const roleMeta = ACCESS_ROLE_META[member.accessRole];
                    const isCurrent = currentCrewId === member.id;
                    const pct = Math.min(100, wl?.utilizationPct || 0);
                    const activeCount = workspace.workItems.filter(
                      (w) =>
                        isCrewAssignedToItem(w, member.id) &&
                        w.status !== 'Selesai' &&
                        w.workflowStage !== 'rejected_manager'
                    ).length;

                    return (
                      <tr
                        key={member.id}
                        onClick={() => setSelectedMemberId(member.id)}
                        className="group hover:bg-[#FAFBFD] dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 pl-5 pr-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              data-dark-preserve="true"
                              className={`w-9 h-9 rounded-full flex items-center justify-center text-[11.5px] font-bold shrink-0 ${member.avatarBg} ${member.avatarText}`}
                            >
                              {member.initials}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-[13.5px] font-semibold text-[#1C1D21] dark:text-gray-100 group-hover:text-[#ee2e65] transition-colors truncate">
                                  {member.name}
                                </span>
                                {isCurrent && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#FEF1F5] text-[#9D113C] text-[10px] font-semibold">
                                    Aktif
                                  </span>
                                )}
                              </div>
                              <div className="text-[11.5px] text-[#6E717A] dark:text-gray-400 truncate">
                                {member.role} · {member.email}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            data-dark-preserve="true"
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${getDivisionBadgeClass(
                              member.division
                            )}`}
                          >
                            {member.division}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 text-[12.5px] text-[#525660] dark:text-gray-300 whitespace-nowrap">
                          {roleMeta.shortLabel}
                        </td>

                        <td className="py-3.5 px-3 w-[200px]">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11.5px] font-mono tabular-nums">
                              <span className="text-[#525660] dark:text-gray-300">
                                {wl?.totalActiveHours || 0}/{member.maxWeeklyHours}j
                              </span>
                              <span
                                className={`font-semibold ${
                                  wl?.isOverloaded
                                    ? 'text-[#C11448]'
                                    : wl?.isNearLimit
                                      ? 'text-[#B45309]'
                                      : 'text-[#146C43]'
                                }`}
                              >
                                {wl?.utilizationPct || 0}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                              <div
                                style={{ width: `${pct}%` }}
                                className={`h-full rounded-full ${
                                  wl?.isOverloaded
                                    ? 'bg-[#ee2e65]'
                                    : wl?.isNearLimit
                                      ? 'bg-[#F59E0B]'
                                      : 'bg-[#10B981]'
                                }`}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[12.5px] font-semibold text-[#1C1D21] dark:text-gray-100 whitespace-nowrap">
                          {activeCount}
                        </td>

                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {!isCurrent && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  playUiMotionSound('tick');
                                  setCurrentCrewId(member.id);
                                }}
                                className="px-2.5 py-1 rounded-full text-[11.5px] font-medium text-[#525660] dark:text-gray-300 hover:bg-[#FEF1F5] hover:text-[#9D113C] transition-colors cursor-pointer"
                              >
                                Pakai
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedMemberId(member.id);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-black/[0.10] dark:border-white/[0.12] bg-white dark:bg-[#1B1E24] hover:border-[#ee2e65] hover:text-[#ee2e65] text-[11.5px] font-medium text-[#525660] dark:text-gray-200 transition-colors cursor-pointer"
                            >
                              Detail
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modals */}
      {isAddOpen && (
        <CrewFormModal
          onClose={() => setIsAddOpen(false)}
          onSubmit={async (form) => {
            await createCrewMember(form);
          }}
        />
      )}

      {editingMember && (
        <CrewFormModal
          initial={editingMember}
          onClose={() => setEditingMember(null)}
          onSubmit={async (form) => {
            await updateCrewMember(editingMember.id, form);
          }}
        />
      )}

      {selectedMember && (
        <CrewDetailModal
          member={selectedMember}
          onClose={() => setSelectedMemberId(null)}
          onEdit={() => {
            const target = selectedMember;
            setSelectedMemberId(null);
            setEditingMember(target);
          }}
        />
      )}
    </div>
  );
};
