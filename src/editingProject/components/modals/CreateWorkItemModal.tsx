import React, { useEffect, useMemo, useState } from 'react';
import { X, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { InfoPopover } from '../../../components/ui/InfoPopover';
import { ACTION_BTN_PRIMARY, ACTION_BTN_SECONDARY } from '../../../constants/buttonStyles';
import { getRoutedManagerForDiscipline } from '../../constants/theme';
import { REFERENCE_TODAY, addDays } from '../../utils/formatters';
import { CustomSelect } from '../ui/CustomSelect';
import { ProjectFieldsForm, type ProjectFieldsValue } from '../ui/ProjectFieldsForm';
import { useBottomSheetMotion } from '../../hooks/useBottomSheetMotion';
import type {
  DifficultyLevel,
  PriorityLevel,
  RecurrenceType,
  WorkCategory,
} from '../../types';

function makeDefaultProjectForm(baseDate: string): ProjectFieldsValue {
  return {
    title: '',
    requestNo: '',
    coordinatorDepartment: '',
    clientName: '',
    clientPhone: '',
    receivedDate: baseDate,
    requiredDate: addDays(baseDate, 3),
    shootingDate: '',
    shootingStartTime: '',
    shootingEndTime: '',
    calendarCoordination: false,
    discipline: 'Shooting',
    changeNotes: '',
  };
}

export const CreateWorkItemModal: React.FC = () => {
  const {
    createModalOpen,
    closeCreateModal,
    createDefaultCategory,
    createDefaultDate,
    workspace,
    currentCrew,
    currentCrewId,
    crewWorkloads,
    createWorkItem,
  } = useWorkspace();

  const [category, setCategory] = useState<WorkCategory>('project');
  const [projectForm, setProjectForm] = useState<ProjectFieldsValue>(() =>
    makeDefaultProjectForm(REFERENCE_TODAY)
  );
  const [titleError, setTitleError] = useState(false);

  // Crew Routine / Flexible task states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('Sedang');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Mudah');
  const [estimatedHours, setEstimatedHours] = useState<number>(3);
  const [startDate, setStartDate] = useState<string>(REFERENCE_TODAY);
  const [dueDate, setDueDate] = useState<string>(addDays(REFERENCE_TODAY, 1));
  const [dueTime, setDueTime] = useState<string>('17:00');
  const [location, setLocation] = useState<string>('Ruang Operasional');
  const [recurrence, setRecurrence] = useState<RecurrenceType>('Mingguan');
  const [submitting, setSubmitting] = useState(false);

  const isProjectMode = createDefaultCategory === 'project';

  useEffect(() => {
    if (createModalOpen) {
      const nextCat: WorkCategory = isProjectMode
        ? 'project'
        : createDefaultCategory === 'flexible'
          ? 'flexible'
          : 'routine';
      const baseStart = createDefaultDate || REFERENCE_TODAY;
      setCategory(nextCat);
      setTitleError(false);

      if (nextCat === 'project') {
        setProjectForm(makeDefaultProjectForm(baseStart));
      } else {
        setTitle('');
        setDescription('');
        setPriority('Sedang');
        setDifficulty('Mudah');
        setEstimatedHours(3);
        setStartDate(baseStart);
        setDueDate(addDays(baseStart, 1));
        setDueTime('17:00');
        setLocation('Ruang Operasional');
      }
    }
  }, [createModalOpen, createDefaultCategory, createDefaultDate, isProjectMode]);

  const myProjectedWorkload = useMemo(() => {
    if (isProjectMode) return null;
    const wl = crewWorkloads.find((w) => w.crew.id === currentCrewId);
    if (!wl) return null;
    const nextHours = Number((wl.totalActiveHours + Number(estimatedHours || 0)).toFixed(1));
    const nextPct = Math.round((nextHours / wl.crew.maxWeeklyHours) * 100);
    return {
      crew: wl.crew,
      nextHours,
      nextPct,
      willOverload: nextHours > wl.crew.maxWeeklyHours,
    };
  }, [crewWorkloads, currentCrewId, estimatedHours, isProjectMode]);

  const { setSheetElement, backdropRef, animateClose, sheetGestureProps } = useBottomSheetMotion({
    onClose: closeCreateModal,
  });

  if (!createModalOpen || !workspace) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (isProjectMode) {
      if (!projectForm.title.trim()) {
        setTitleError(true);
        return;
      }
      setSubmitting(true);
      try {
        const isShooting = projectForm.discipline === 'Shooting';
        const routedManager = getRoutedManagerForDiscipline(projectForm.discipline);
        const managerMember = workspace.crew.find((c) =>
          routedManager === 'technical_support'
            ? c.accessRole === 'tech_manager'
            : c.accessRole === 'video_manager'
        );
        const received = projectForm.receivedDate || REFERENCE_TODAY;
        const required = projectForm.requiredDate || received;
        const effectiveStart = (isShooting && projectForm.shootingDate) || received;
        const effectiveDue = required < effectiveStart ? effectiveStart : required;

        await createWorkItem({
          title: projectForm.title.trim(),
          description: projectForm.changeNotes.trim() || 'Brief project klien.',
          category: 'project',
          discipline: projectForm.discipline,
          priority: 'Tinggi',
          difficulty: 'Menengah',
          estimatedHours: projectForm.discipline === 'Installasi' ? 10 : 8,
          assigneeId: managerMember?.id || currentCrewId,
          kanbanStage: 'backlog',
          status: 'Belum Mulai',
          startDate: effectiveStart,
          dueDate: effectiveDue,
          dueTime: isShooting && projectForm.shootingEndTime ? projectForm.shootingEndTime : '17:00',
          recurrence: 'Sekali',
          progress: 0,
          checklist: [],
          requestNo: projectForm.requestNo.trim() || undefined,
          coordinatorDepartment: projectForm.coordinatorDepartment.trim() || 'Marketing',
          clientName: projectForm.clientName.trim() || 'Klien Umum',
          clientPhone: projectForm.clientPhone.trim() || undefined,
          clientContact: projectForm.clientPhone.trim() || undefined,
          receivedDate: received,
          shootingDate: isShooting ? projectForm.shootingDate || undefined : undefined,
          shootingStartTime: isShooting ? projectForm.shootingStartTime || undefined : undefined,
          shootingEndTime: isShooting ? projectForm.shootingEndTime || undefined : undefined,
          calendarCoordination: projectForm.calendarCoordination,
          changeNotes: projectForm.changeNotes.trim() || undefined,
          workflowStage: 'pending_review',
          routedManager,
          createdByAdminId: currentCrewId,
        });
        animateClose();
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await createWorkItem({
        title: title.trim(),
        description: description.trim() || 'Tercatat melalui Multimedia Editing Project.',
        category,
        priority,
        difficulty,
        estimatedHours: Math.max(0.5, Number(estimatedHours) || 1),
        assigneeId: currentCrewId,
        assigneeIds: [currentCrewId],
        kanbanStage: 'preprod',
        status: 'Belum Mulai',
        startDate,
        dueDate: dueDate < startDate ? startDate : dueDate,
        dueTime,
        location: location.trim() || undefined,
        recurrence: category === 'routine' ? recurrence : 'Sekali',
        progress: 0,
        checklist: [],
      });
      animateClose();
    } finally {
      setSubmitting(false);
    }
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
        className={`w-full ${
          isProjectMode ? 'sm:max-w-[600px]' : 'sm:max-w-[540px]'
        } bg-white dark:bg-[#15181E] rounded-t-[28px] sm:rounded-[24px] border-t sm:border border-black/[0.12] dark:border-white/[0.12] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.28)] overflow-hidden animate-bottom-sheet max-h-[90dvh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          data-sheet-handle="true"
          className="sm:hidden flex justify-center py-2.5 cursor-grab active:cursor-grabbing touch-none shrink-0"
        >
          <span className="w-10 h-1 rounded-full bg-black/20 dark:bg-white/25 animate-sheet-handle" />
        </div>

        {/* Clean Airy Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-[16px] font-semibold text-[#1C1D21] dark:text-[#F3F4F6] truncate">
              {isProjectMode ? 'Project Baru' : 'Tugas Mandiri'}
            </h2>
            <InfoPopover
              label="Info Form"
              content={
                isProjectMode
                  ? 'Project baru otomatis diteruskan ke Manager divisi terkait untuk review dan penugasan crew.'
                  : `Dicatat mandiri oleh ${currentCrew?.name || 'Crew'} dan langsung tersinkron ke Schedule & Calendar.`
              }
            />
          </div>
          <button
            type="button"
            onClick={animateClose}
            aria-label="Tutup form"
            className="w-8 h-8 rounded-full hover:bg-[#F4F5F8] dark:hover:bg-white/[0.08] flex items-center justify-center text-[#525660] dark:text-gray-300 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
            {isProjectMode ? (
              <ProjectFieldsForm
                value={projectForm}
                titleError={titleError}
                showRoutingHint
                compact
                onChange={(patch) => {
                  if (patch.title !== undefined && patch.title.trim()) {
                    setTitleError(false);
                  }
                  setProjectForm((prev) => ({ ...prev, ...patch }));
                }}
              />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4F5F8] dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.10] rounded-xl">
                  {(
                    [
                      { id: 'routine', label: 'Tugas Rutin' },
                      { id: 'flexible', label: 'Tugas Fleksibel' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCategory(opt.id)}
                      className={`py-2 text-[12.5px] rounded-lg transition-colors cursor-pointer ${
                        category === opt.id
                          ? 'bg-white dark:bg-[#262B36] text-[#1C1D21] dark:text-white font-semibold shadow-2xs'
                          : 'text-[#6E717A] dark:text-gray-400 hover:text-[#1C1D21] font-medium'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                    Judul Pekerjaan <span className="text-[#ee2e65]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      category === 'routine'
                        ? 'Contoh: Backup Storage NAS Mingguan'
                        : 'Contoh: Dokumentasi Kunjungan Tamu'
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[13px] text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                      Prioritas
                    </label>
                    <CustomSelect
                      value={priority}
                      onChange={(val) => setPriority(val as PriorityLevel)}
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
                      value={difficulty}
                      onChange={(val) => setDifficulty(val as DifficultyLevel)}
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
                      value={estimatedHours}
                      onChange={(e) => setEstimatedHours(Number(e.target.value))}
                      className="w-full h-9 px-3 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[13px] font-mono tabular-nums text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                      Mulai
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[12.5px] font-mono text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                      Tenggat
                    </label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[12.5px] font-mono text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
                    />
                  </div>
                  {category === 'routine' ? (
                    <div>
                      <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                        Frekuensi
                      </label>
                      <CustomSelect
                        value={recurrence}
                        onChange={(val) => setRecurrence(val as RecurrenceType)}
                        ariaLabel="Frekuensi"
                        rounded="xl"
                        size="sm"
                        className="w-full"
                        options={[
                          { value: 'Harian', label: 'Harian' },
                          { value: 'Mingguan', label: 'Mingguan' },
                          { value: 'Bulanan', label: 'Bulanan' },
                        ]}
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                        Jam Tenggat
                      </label>
                      <input
                        type="time"
                        value={dueTime}
                        onChange={(e) => setDueTime(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[12.5px] font-mono text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                      Lokasi
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Studio / Ruang Operasional"
                      className="w-full h-10 px-3.5 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[13px] text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65]"
                    />
                  </div>
                  {myProjectedWorkload && (
                    <div>
                      <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                        Proyeksi Beban ({myProjectedWorkload.crew.name.split(' ')[0]})
                      </label>
                      <div
                        className={`h-10 px-3 rounded-xl border flex items-center justify-between gap-2 text-[12px] font-mono tabular-nums ${
                          myProjectedWorkload.willOverload
                            ? 'bg-[#FFECEB] border-[#F5B7B1] text-[#942922]'
                            : 'bg-[#E6F9F0] border-[#A3E4C6] text-[#146C43]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 font-sans font-medium">
                          {myProjectedWorkload.willOverload ? (
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          )}
                          {myProjectedWorkload.willOverload ? 'Overload' : 'Aman'}
                        </span>
                        <span className="font-semibold">
                          {myProjectedWorkload.nextHours}/{myProjectedWorkload.crew.maxWeeklyHours}j (
                          {myProjectedWorkload.nextPct}%)
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#525660] dark:text-gray-300 mb-1.5">
                    Catatan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Detail singkat kebutuhan teknis..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#14171D] text-[13px] text-[#1C1D21] dark:text-gray-100 focus:outline-none focus:border-[#ee2e65] resize-none"
                  />
                </div>
              </>
            )}
          </div>

          <div className="px-5 sm:px-6 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] sm:pb-3.5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 border-t border-black/[0.08] dark:border-white/[0.08] bg-[#FAFBFD] dark:bg-[#121418] shrink-0">
            <button
              type="button"
              onClick={animateClose}
              className={`${ACTION_BTN_SECONDARY} w-full sm:w-auto`}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`${ACTION_BTN_PRIMARY} w-full sm:w-auto`}
            >
              {submitting
                ? 'Menyimpan...'
                : isProjectMode
                  ? 'Kirim Project'
                  : 'Simpan Tugas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
