import React, { useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, Clock } from 'lucide-react';
import type { ProjectDiscipline } from '../../types';
import { formatDisplayDate } from '../../utils/formatters';
import { InfoPopover } from '../../../components/ui/InfoPopover';
import { ToggleSwitch } from './ToggleSwitch';
import { playUiMotionSound } from '../../utils/uiMotionSound';

export interface ProjectFieldsValue {
  title: string;
  requestNo: string;
  coordinatorDepartment: string;
  clientName: string;
  clientPhone: string;
  receivedDate: string;
  requiredDate: string;
  shootingDate: string;
  shootingStartTime: string;
  shootingEndTime: string;
  calendarCoordination: boolean;
  discipline: ProjectDiscipline;
  changeNotes: string;
}

interface ProjectFieldsFormProps {
  value: ProjectFieldsValue;
  onChange: (patch: Partial<ProjectFieldsValue>) => void;
  titleError?: boolean;
  showRoutingHint?: boolean;
  compact?: boolean;
  lockWorkType?: boolean;
}

const WORK_TYPES: ProjectDiscipline[] = ['Shooting', 'Editing', 'Installasi'];

const INPUT_BASE =
  'w-full h-10 px-3.5 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[13px] text-[#1C1D21] dark:text-gray-100 placeholder:text-[#8E93A0] dark:placeholder:text-gray-500 focus:outline-none focus:border-[#ee2e65] transition-colors';

const LABEL_BASE =
  'block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5';

interface PickerInputProps {
  type: 'date' | 'time';
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  ariaLabel: string;
}

const NativeFormattedPicker: React.FC<PickerInputProps> = ({
  type,
  value,
  onChange,
  placeholder,
  ariaLabel,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const display = type === 'date' ? (value ? formatDisplayDate(value) : '') : value;

  const openPicker = () => {
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    try {
      if (typeof (el as HTMLInputElement & { showPicker?: () => void }).showPicker === 'function') {
        (el as HTMLInputElement & { showPicker: () => void }).showPicker();
      }
    } catch {
      // Fallback: native click handles it
    }
  };

  return (
    <div
      onClick={openPicker}
      className="relative h-10 w-full rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] hover:border-black/[0.22] dark:hover:border-white/[0.22] focus-within:border-[#ee2e65] transition-colors flex items-center justify-between px-3.5 cursor-pointer"
    >
      <span
        className={`text-[13px] select-none truncate ${
          display
            ? 'text-[#1C1D21] dark:text-gray-100 font-medium'
            : 'text-[#8E93A0] dark:text-gray-500'
        }`}
      >
        {display || placeholder}
      </span>
      {type === 'date' ? (
        <Calendar className="w-4 h-4 text-[#6E717A] dark:text-gray-400 shrink-0 pointer-events-none" />
      ) : (
        <Clock className="w-4 h-4 text-[#6E717A] dark:text-gray-400 shrink-0 pointer-events-none" />
      )}
      <input
        ref={inputRef}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
    </div>
  );
};

export const ProjectFieldsForm: React.FC<ProjectFieldsFormProps> = ({
  value,
  onChange,
  titleError = false,
  showRoutingHint = false,
  compact = false,
  lockWorkType = false,
}) => {
  const isShooting = value.discipline === 'Shooting';
  const spaceY = compact ? 'space-y-4' : 'space-y-4';

  return (
    <div className={spaceY}>
      {/* Tipe Pekerjaan */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300">
            Tipe Pekerjaan <span className="text-[#ee2e65]">*</span>
          </label>
          {showRoutingHint && (
            <span className="text-[11px] text-[#6E717A] dark:text-gray-400">
              → {value.discipline === 'Installasi' ? 'Tech Support' : 'Video Prod.'}
            </span>
          )}
        </div>
        <div
          role="tablist"
          aria-label="Tipe pekerjaan"
          className="grid grid-cols-3 gap-1 p-1 bg-[#F4F5F8] dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.10] rounded-xl"
        >
          {WORK_TYPES.map((wt) => {
            const active = value.discipline === wt;
            return (
              <button
                key={wt}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={lockWorkType}
                onClick={() => {
                  if (lockWorkType) return;
                  playUiMotionSound('tick');
                  if (wt !== 'Shooting') {
                    onChange({
                      discipline: wt,
                      shootingDate: '',
                      shootingStartTime: '',
                      shootingEndTime: '',
                    });
                  } else {
                    onChange({ discipline: wt });
                  }
                }}
                className={`py-2 px-3 rounded-lg text-[12.5px] transition-all ${
                  lockWorkType ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                } ${
                  active
                    ? 'bg-white dark:bg-[#262B36] text-[#1C1D21] dark:text-white font-semibold shadow-2xs'
                    : 'text-[#6E717A] dark:text-gray-400 hover:text-[#1C1D21] dark:hover:text-gray-200 font-medium'
                }`}
              >
                {wt}
              </button>
            );
          })}
        </div>
      </div>

      {/* Judul Project */}
      <div>
        <label className={LABEL_BASE}>
          Judul Project <span className="text-[#ee2e65]">*</span>
        </label>
        <input
          type="text"
          value={value.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="Contoh: Video Profil Perusahaan"
          className={`${INPUT_BASE} ${
            titleError ? '!border-[#ee2e65] ring-2 ring-[#ee2e65]/15' : ''
          }`}
        />
      </div>

      {/* No Request & Departemen */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className={LABEL_BASE}>No. Request</label>
          <input
            type="text"
            value={value.requestNo}
            onChange={(e) => onChange({ requestNo: e.target.value })}
            placeholder="REQ-001"
            className={INPUT_BASE}
          />
        </div>
        <div>
          <label className={LABEL_BASE}>Departemen Koordinator</label>
          <input
            type="text"
            value={value.coordinatorDepartment}
            onChange={(e) => onChange({ coordinatorDepartment: e.target.value })}
            placeholder="Marketing"
            className={INPUT_BASE}
          />
        </div>
      </div>

      {/* Klien & No. Telepon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className={LABEL_BASE}>Klien</label>
          <input
            type="text"
            value={value.clientName}
            onChange={(e) => onChange({ clientName: e.target.value })}
            placeholder="Nama klien"
            className={INPUT_BASE}
          />
        </div>
        <div>
          <label className={LABEL_BASE}>No. Telepon</label>
          <input
            type="tel"
            value={value.clientPhone}
            onChange={(e) => onChange({ clientPhone: e.target.value })}
            placeholder="081234567890"
            className={INPUT_BASE}
          />
        </div>
      </div>

      {/* Tanggal Masuk & Digunakan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className={LABEL_BASE}>Tanggal Masuk</label>
          <NativeFormattedPicker
            type="date"
            value={value.receivedDate}
            onChange={(receivedDate) => onChange({ receivedDate })}
            placeholder="Pilih tanggal"
            ariaLabel="Tanggal masuk"
          />
        </div>
        <div>
          <label className={LABEL_BASE}>Tanggal Digunakan</label>
          <NativeFormattedPicker
            type="date"
            value={value.requiredDate}
            onChange={(requiredDate) => onChange({ requiredDate })}
            placeholder="Pilih tanggal"
            ariaLabel="Tanggal digunakan"
          />
        </div>
      </div>

      {/* Jadwal Shooting (Kondisional) */}
      <AnimatePresence initial={false}>
        {isShooting && (
          <motion.div
            key="shooting-schedule-fields"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-0.5">
              <div>
                <label className={LABEL_BASE}>Tanggal Shooting</label>
                <NativeFormattedPicker
                  type="date"
                  value={value.shootingDate}
                  onChange={(shootingDate) => onChange({ shootingDate })}
                  placeholder="Pilih tanggal"
                  ariaLabel="Tanggal shooting"
                />
              </div>
              <div>
                <label className={LABEL_BASE}>Jam Mulai</label>
                <NativeFormattedPicker
                  type="time"
                  value={value.shootingStartTime}
                  onChange={(shootingStartTime) => onChange({ shootingStartTime })}
                  placeholder="Mulai"
                  ariaLabel="Jam mulai shooting"
                />
              </div>
              <div>
                <label className={LABEL_BASE}>Jam Selesai</label>
                <NativeFormattedPicker
                  type="time"
                  value={value.shootingEndTime}
                  onChange={(shootingEndTime) => onChange({ shootingEndTime })}
                  placeholder="Selesai"
                  ariaLabel="Jam selesai shooting"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Koordinasi Kalender */}
      <div className="rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-[#FAFBFD] dark:bg-white/[0.03] px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[13px] font-medium text-[#1C1D21] dark:text-gray-100">
            Koordinasi Kalender
          </span>
          <InfoPopover
            label="Info Koordinasi Kalender"
            content="Tampilkan jadwal project ini pada Kalender Produksi terpadu dan ekspor jadwal tim (.ICS)."
          />
        </div>
        <ToggleSwitch
          checked={value.calendarCoordination}
          onChange={(calendarCoordination) => onChange({ calendarCoordination })}
          color="dark"
          size="sm"
          ariaLabel="Koordinasi Kalender"
        />
      </div>

      {/* Catatan */}
      <div>
        <label className={LABEL_BASE}>Catatan (Opsional)</label>
        <textarea
          rows={2}
          value={value.changeNotes}
          onChange={(e) => onChange({ changeNotes: e.target.value })}
          placeholder="Catatan brief atau revisi jadwal..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[13px] text-[#1C1D21] dark:text-gray-100 placeholder:text-[#8E93A0] dark:placeholder:text-gray-500 focus:outline-none focus:border-[#ee2e65] transition-colors resize-none"
        />
      </div>
    </div>
  );
};
