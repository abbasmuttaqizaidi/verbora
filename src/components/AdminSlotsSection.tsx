import { useMemo, useState } from 'react'
import {
  AlertCircle,
  Calendar,
  CalendarOff,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import {
  CreateSlotRuleInput,
  SlotException,
  SlotRepeatType,
  SlotRule,
  SlotScheduleData,
  UpdateSlotRuleInput,
} from '../types/database'
import {
  addDaysToIso,
  findConflictingSlotRule,
  formatRuleRecurrence,
  formatShortDate,
  formatSlotDate,
  formatSlotTimeRange,
  getEndOfMonthIso,
  getTodayIsoDate,
  isSlotRuleExpired,
} from '../api/slots'

interface AdminSlotsSectionProps {
  schedule: SlotScheduleData
  isLoading: boolean
  dbError: string | null
  onCreateRule: (input: CreateSlotRuleInput) => Promise<{ ok: boolean; error?: string }>
  onUpdateRule: (id: string, patch: UpdateSlotRuleInput) => Promise<{ ok: boolean; error?: string }>
  onToggleRule: (rule: SlotRule) => Promise<void>
  onDeleteRule: (rule: SlotRule) => Promise<void>
  onAddException: (ruleId: string, exceptionDate: string) => Promise<{ ok: boolean; error?: string }>
  onRemoveException: (exceptionId: string) => Promise<void>
  onClearExpiredRules: (expiredRules: SlotRule[]) => Promise<void>
}

type RuleFilterMode = 'all' | 'active' | 'paused' | 'ended'
type DurationPreset = 'month-end' | '1m' | '3m' | '6m' | '1y' | 'always' | 'custom'

interface SlotFormDraft {
  startDate: string
  startTime: string
  endTime: string
  label: string
  repeatType: SlotRepeatType
  durationPreset: DurationPreset
  repeatUntil: string
  customWeekdays: number[]
}

const REPEAT_OPTIONS: { value: SlotRepeatType; label: string; hint: string }[] = [
  { value: 'once', label: 'Only One Day', hint: 'Just for a single date' },
  { value: 'daily', label: 'Every Day', hint: 'All 7 days of the week' },
  { value: 'weekdays', label: 'Mon – Fri', hint: 'Working days only' },
  { value: 'weekends', label: 'Sat – Sun', hint: 'Weekends only' },
  { value: 'custom', label: 'Custom Weekly', hint: 'e.g. Mon, Tue & Sat every week' },
]

const WEEKDAY_LABELS = [
  { day: 1, short: 'Mon' },
  { day: 2, short: 'Tue' },
  { day: 3, short: 'Wed' },
  { day: 4, short: 'Thu' },
  { day: 5, short: 'Fri' },
  { day: 6, short: 'Sat' },
  { day: 0, short: 'Sun' },
]

function addMinutesToHHMM(timeHHMM: string, minsToAdd: number): string {
  const [hStr, mStr] = timeHHMM.split(':')
  const h = Number(hStr)
  const m = Number(mStr)
  if (Number.isNaN(h) || Number.isNaN(m)) return timeHHMM
  const total = Math.min(23 * 60 + 59, Math.max(0, h * 60 + m + minsToAdd))
  const nextH = String(Math.floor(total / 60)).padStart(2, '0')
  const nextM = String(total % 60).padStart(2, '0')
  return `${nextH}:${nextM}`
}

function getDefaultSlotDraft(): SlotFormDraft {
  const now = new Date()
  const nextHour = now.getHours() + 1
  const todayIso = getTodayIsoDate()
  const date = nextHour >= 23 ? addDaysToIso(todayIso, 1) : todayIso
  const start = nextHour >= 23 ? '10:00' : `${String(Math.max(10, nextHour)).padStart(2, '0')}:00`
  return {
    startDate: date,
    startTime: start,
    endTime: addMinutesToHHMM(start, 30),
    label: '',
    repeatType: 'daily',
    durationPreset: '1m',
    repeatUntil: addDaysToIso(date, 29),
    customWeekdays: [1, 2, 3, 4, 5],
  }
}

function buildDraftFromRule(rule: SlotRule): SlotFormDraft {
  let durationPreset: DurationPreset = 'custom'
  if (rule.repeat_type !== 'once') {
    if (!rule.end_date) durationPreset = 'always'
    else if (rule.end_date === getEndOfMonthIso(rule.start_date)) durationPreset = 'month-end'
    else if (rule.end_date === addDaysToIso(rule.start_date, 29)) durationPreset = '1m'
    else if (rule.end_date === addDaysToIso(rule.start_date, 89)) durationPreset = '3m'
    else if (rule.end_date === addDaysToIso(rule.start_date, 179)) durationPreset = '6m'
    else if (rule.end_date === addDaysToIso(rule.start_date, 364)) durationPreset = '1y'
  } else {
    durationPreset = '1m'
  }

  return {
    startDate: rule.start_date,
    startTime: rule.start_time,
    endTime: rule.end_time,
    label: rule.label || '',
    repeatType: rule.repeat_type,
    durationPreset,
    repeatUntil: rule.end_date || addDaysToIso(rule.start_date, 29),
    customWeekdays: rule.weekdays.length > 0 ? [...rule.weekdays] : [1, 2, 3, 4, 5],
  }
}

function getPresetEndDate(preset: DurationPreset, baseDate: string, fallbackEnd: string): string {
  if (preset === 'month-end') return getEndOfMonthIso(baseDate)
  if (preset === '1m') return addDaysToIso(baseDate, 29)
  if (preset === '3m') return addDaysToIso(baseDate, 89)
  if (preset === '6m') return addDaysToIso(baseDate, 179)
  if (preset === '1y') return addDaysToIso(baseDate, 364)
  return fallbackEnd
}

function getFriendlyRepeatLabel(rule: Pick<SlotRule, 'repeat_type' | 'weekdays'>): string {
  if (rule.repeat_type === 'once') return 'One Day Only'
  if (rule.repeat_type === 'daily') return 'Every Day'
  if (rule.repeat_type === 'weekdays') return 'Mon – Fri'
  if (rule.repeat_type === 'weekends') return 'Sat – Sun'
  return `Every ${formatRuleRecurrence(rule)}`
}

function validateAndBuildInput(
  draft: SlotFormDraft,
  existingRules: SlotRule[],
  excludeRuleId?: string
): { input?: CreateSlotRuleInput; error?: string } {
  if (!draft.startDate) return { error: 'Please select a date.' }
  if (!draft.startTime || !draft.endTime) return { error: 'Please select both From Time and To Time.' }
  if (draft.endTime <= draft.startTime) return { error: '"To Time" must be later than "From Time".' }
  if (
    draft.repeatType !== 'once' &&
    draft.durationPreset !== 'always' &&
    (!draft.repeatUntil || draft.repeatUntil < draft.startDate)
  ) {
    return { error: 'End Date must be on or after Start Date.' }
  }
  if (draft.repeatType === 'custom' && draft.customWeekdays.length === 0) {
    return { error: 'Please tap at least one day (Mon–Sun).' }
  }

  const effectiveEndDate =
    draft.repeatType === 'once'
      ? draft.startDate
      : draft.durationPreset === 'always'
        ? null
        : draft.repeatUntil

  const input: CreateSlotRuleInput = {
    start_date: draft.startDate,
    end_date: effectiveEndDate,
    start_time: draft.startTime,
    end_time: draft.endTime,
    repeat_type: draft.repeatType,
    weekdays: draft.repeatType === 'custom' ? draft.customWeekdays : [],
    label: draft.label.trim(),
    is_active: true,
  }

  const conflict = findConflictingSlotRule(
    {
      start_date: input.start_date,
      end_date: input.end_date ?? null,
      start_time: input.start_time,
      end_time: input.end_time,
      repeat_type: input.repeat_type,
      weekdays: input.weekdays || [],
    },
    existingRules,
    excludeRuleId
  )
  if (conflict) {
    return { error: conflict.message }
  }

  return { input }
}

function buildSummarySentence(draft: SlotFormDraft): string {
  if (!draft.startDate || !draft.startTime || !draft.endTime || draft.endTime <= draft.startTime) {
    return 'Pick a valid start and end time to see how this slot will appear to students.'
  }
  const timeStr = formatSlotTimeRange(draft.startTime, draft.endTime)
  const nameStr = draft.label.trim() ? ` (${draft.label.trim()})` : ''
  if (draft.repeatType === 'once') {
    return `Students can book on ${formatSlotDate(draft.startDate)} · ${timeStr}${nameStr}`
  }
  const daysText = getFriendlyRepeatLabel({
    repeat_type: draft.repeatType,
    weekdays: draft.customWeekdays,
  })
  const untilText =
    draft.durationPreset === 'always'
      ? `Starting ${formatShortDate(draft.startDate)} (always open)`
      : `From ${formatShortDate(draft.startDate)} to ${formatSlotDate(draft.repeatUntil)}`
  return `Students can book: ${daysText} · ${timeStr}${nameStr} · ${untilText}`
}

interface SlotFormFieldsProps {
  idPrefix: string
  draft: SlotFormDraft
  minDate: string
  onChange: (updater: (prev: SlotFormDraft) => SlotFormDraft) => void
}

function SlotFormFields({ idPrefix, draft, minDate, onChange }: SlotFormFieldsProps) {
  const handleStartTimeChange = (nextStart: string) => {
    onChange(prev => ({
      ...prev,
      startTime: nextStart,
      endTime:
        nextStart && prev.endTime && prev.endTime <= nextStart
          ? addMinutesToHHMM(nextStart, 30)
          : prev.endTime,
    }))
  }

  const handleStartDateChange = (nextDate: string) => {
    onChange(prev => {
      let nextUntil = prev.repeatUntil
      if (nextDate && prev.durationPreset !== 'always' && prev.durationPreset !== 'custom') {
        nextUntil = getPresetEndDate(prev.durationPreset, nextDate, prev.repeatUntil)
      } else if (nextDate && prev.durationPreset === 'custom' && (!prev.repeatUntil || prev.repeatUntil < nextDate)) {
        nextUntil = addDaysToIso(nextDate, 29)
      }
      return { ...prev, startDate: nextDate, repeatUntil: nextUntil }
    })
  }

  const handleToggleWeekday = (day: number) => {
    onChange(prev => ({
      ...prev,
      customWeekdays: prev.customWeekdays.includes(day)
        ? prev.customWeekdays.filter(d => d !== day)
        : [...prev.customWeekdays, day],
    }))
  }

  return (
    <>
      {/* 1. Timing & Name */}
      <div className="admin-slots-simple-step">
        <div className="admin-slots-step-label">
          <span className="admin-slots-step-num">1</span>
          <span>Choose Timing</span>
        </div>

        <div className="admin-slots-time-row">
          <div className="admin-trainer-field">
            <label htmlFor={`${idPrefix}-start`}>
              From Time <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              id={`${idPrefix}-start`}
              type="time"
              required
              value={draft.startTime}
              onChange={e => handleStartTimeChange(e.target.value)}
            />
          </div>

          <div className="admin-trainer-field">
            <label htmlFor={`${idPrefix}-end`}>
              To Time <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              id={`${idPrefix}-end`}
              type="time"
              required
              value={draft.endTime}
              onChange={e => onChange(prev => ({ ...prev, endTime: e.target.value }))}
            />
          </div>

          <div className="admin-trainer-field">
            <label htmlFor={`${idPrefix}-label`}>Slot Name (Optional)</label>
            <input
              id={`${idPrefix}-label`}
              type="text"
              maxLength={60}
              value={draft.label}
              onChange={e => onChange(prev => ({ ...prev, label: e.target.value }))}
              placeholder="e.g. Morning Batch or Evening Call"
            />
          </div>
        </div>

        <div className="admin-slots-quick-durations" style={{ marginTop: 10 }}>
          <span className="admin-slots-quick-label">Session length:</span>
          {[
            { mins: 15, text: '15 min' },
            { mins: 30, text: '30 min' },
            { mins: 45, text: '45 min' },
            { mins: 60, text: '1 hour' },
          ].map(item => (
            <button
              key={item.mins}
              type="button"
              className={`admin-slots-duration-chip ${
                draft.startTime && draft.endTime === addMinutesToHHMM(draft.startTime, item.mins)
                  ? 'is-selected'
                  : ''
              }`}
              onClick={() => {
                if (draft.startTime) {
                  onChange(prev => ({
                    ...prev,
                    endTime: addMinutesToHHMM(prev.startTime, item.mins),
                  }))
                }
              }}
            >
              {item.text}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Which Days */}
      <div className="admin-slots-simple-step">
        <div className="admin-slots-step-label">
          <span className="admin-slots-step-num">2</span>
          <span>Which Days Should This Slot Be Open?</span>
        </div>

        <div className="admin-slots-repeat-pills" role="radiogroup" aria-label="Choose days">
          {REPEAT_OPTIONS.map(opt => {
            const active = draft.repeatType === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                className={`admin-slots-choice-pill ${active ? 'is-selected' : ''}`}
                onClick={() => onChange(prev => ({ ...prev, repeatType: opt.value }))}
              >
                <strong>{opt.label}</strong>
                <small>{opt.hint}</small>
              </button>
            )
          })}
        </div>

        {draft.repeatType === 'custom' && (
          <div className="admin-slots-weekdays-row" style={{ marginTop: 12 }} role="group" aria-label="Select days of week">
            <span className="admin-slots-quick-label">Repeats every week on:</span>
            {WEEKDAY_LABELS.map(({ day, short }) => {
              const active = draft.customWeekdays.includes(day)
              return (
                <button
                  key={day}
                  type="button"
                  className={`admin-slots-weekday-chip ${active ? 'is-active' : ''}`}
                  onClick={() => handleToggleWeekday(day)}
                >
                  {short}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* 3. Date Range */}
      <div className="admin-slots-simple-step">
        <div className="admin-slots-step-label">
          <span className="admin-slots-step-num">3</span>
          <span>{draft.repeatType === 'once' ? 'Pick the Date' : 'For How Long?'}</span>
        </div>

        <div className="admin-slots-dates-row">
          <div className="admin-trainer-field" style={{ maxWidth: 220 }}>
            <label htmlFor={`${idPrefix}-date`}>
              {draft.repeatType === 'once' ? 'Date' : 'Starts From'} <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              id={`${idPrefix}-date`}
              type="date"
              min={minDate}
              required
              value={draft.startDate}
              onChange={e => handleStartDateChange(e.target.value)}
            />
          </div>

          {draft.repeatType !== 'once' && (
            <div className="admin-trainer-field" style={{ flex: 1 }}>
              <label>Keep Slot Open For</label>
              <div className="admin-slots-quick-ranges">
                {(
                  [
                    { id: 'month-end', text: 'This Month' },
                    { id: '1m', text: '1 Month' },
                    { id: '3m', text: '3 Months' },
                    { id: '6m', text: '6 Months' },
                    { id: '1y', text: '1 Full Year' },
                    { id: 'always', text: 'Always (No End Date)' },
                    { id: 'custom', text: 'Custom End Date' },
                  ] as { id: DurationPreset; text: string }[]
                ).map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`admin-slots-duration-chip ${draft.durationPreset === preset.id ? 'is-selected' : ''}`}
                    onClick={() =>
                      onChange(prev => ({
                        ...prev,
                        durationPreset: preset.id,
                        repeatUntil: getPresetEndDate(preset.id, prev.startDate, prev.repeatUntil),
                      }))
                    }
                  >
                    {preset.text}
                  </button>
                ))}
              </div>
            </div>
          )}

          {draft.repeatType !== 'once' && draft.durationPreset === 'custom' && (
            <div className="admin-trainer-field" style={{ maxWidth: 220 }}>
              <label htmlFor={`${idPrefix}-until`}>
                Ends On <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                id={`${idPrefix}-until`}
                type="date"
                min={draft.startDate || minDate}
                required
                value={draft.repeatUntil}
                onChange={e => onChange(prev => ({ ...prev, repeatUntil: e.target.value }))}
              />
            </div>
          )}
        </div>
      </div>

      {/* Friendly Plain-English Summary */}
      <div className="admin-slots-summary-banner">
        <Calendar size={16} />
        <span>{buildSummarySentence(draft)}</span>
      </div>
    </>
  )
}

export function AdminSlotsSection({
  schedule,
  isLoading,
  dbError,
  onCreateRule,
  onUpdateRule,
  onToggleRule,
  onDeleteRule,
  onAddException,
  onRemoveException,
  onClearExpiredRules,
}: AdminSlotsSectionProps) {
  const todayIso = getTodayIsoDate()
  const [addDraft, setAddDraft] = useState<SlotFormDraft>(getDefaultSlotDraft)
  const [formError, setFormError] = useState<string | null>(null)
  const [formSuccess, setFormSuccess] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Edit modal state
  const [editingRule, setEditingRule] = useState<SlotRule | null>(null)
  const [editDraft, setEditDraft] = useState<SlotFormDraft | null>(null)
  const [editError, setEditError] = useState<string | null>(null)
  const [savingEdit, setSavingEdit] = useState(false)

  const [busyRuleId, setBusyRuleId] = useState<string | null>(null)
  const [clearingExpired, setClearingExpired] = useState(false)
  const [filterMode, setFilterMode] = useState<RuleFilterMode>('all')

  // Inline holiday / off-day picker
  const [blockingRuleId, setBlockingRuleId] = useState<string | null>(null)
  const [blockDateInput, setBlockDateInput] = useState(todayIso)
  const [busyExceptionId, setBusyExceptionId] = useState<string | null>(null)

  const { rules, exceptions } = schedule

  const exceptionsByRule = useMemo(() => {
    const map = new Map<string, SlotException[]>()
    for (const exc of exceptions) {
      if (exc.exception_date < todayIso) continue
      const list = map.get(exc.rule_id) || []
      list.push(exc)
      map.set(exc.rule_id, list)
    }
    return map
  }, [exceptions, todayIso])

  const { liveCount, pausedCount, endedRules } = useMemo(() => {
    let live = 0
    let paused = 0
    const ended: SlotRule[] = []
    for (const r of rules) {
      if (isSlotRuleExpired(r)) {
        ended.push(r)
      } else if (r.is_active) {
        live += 1
      } else {
        paused += 1
      }
    }
    return { liveCount: live, pausedCount: paused, endedRules: ended }
  }, [rules])

  const filteredRules = useMemo(() => {
    return rules.filter(rule => {
      const ended = isSlotRuleExpired(rule)
      if (filterMode === 'active') return rule.is_active && !ended
      if (filterMode === 'paused') return !rule.is_active && !ended
      if (filterMode === 'ended') return ended
      return true
    })
  }, [rules, filterMode])

  // Live duplicate/overlap check while filling Add form (skip immediately after a successful save)
  const liveAddConflict = useMemo(() => {
    if (formSuccess) return null
    if (!addDraft.startDate || !addDraft.startTime || !addDraft.endTime || addDraft.endTime <= addDraft.startTime) {
      return null
    }
    return findConflictingSlotRule(
      {
        start_date: addDraft.startDate,
        end_date:
          addDraft.repeatType === 'once'
            ? addDraft.startDate
            : addDraft.durationPreset === 'always'
              ? null
              : addDraft.repeatUntil,
        start_time: addDraft.startTime,
        end_time: addDraft.endTime,
        repeat_type: addDraft.repeatType,
        weekdays: addDraft.repeatType === 'custom' ? addDraft.customWeekdays : [],
      },
      rules
    )
  }, [addDraft, rules, formSuccess])

  const updateAddDraft = (updater: (prev: SlotFormDraft) => SlotFormDraft) => {
    setAddDraft(updater)
    if (formError) setFormError(null)
    if (formSuccess) setFormSuccess(null)
  }

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    setFormError(null)
    setFormSuccess(null)

    const { input, error } = validateAndBuildInput(addDraft, rules)
    if (error || !input) {
      setFormError(error || 'Invalid time slot.')
      return
    }

    setSubmitting(true)
    try {
      const res = await onCreateRule(input)
      if (!res.ok) {
        setFormError(res.error || 'Could not save time slot. Please try again.')
        return
      }
      setAddDraft(prev => {
        const nextStart = prev.endTime && prev.endTime < '22:30' ? prev.endTime : prev.startTime
        const nextEnd = nextStart !== prev.startTime ? addMinutesToHHMM(nextStart, 30) : prev.endTime
        return {
          ...prev,
          startTime: nextStart,
          endTime: nextEnd > nextStart ? nextEnd : prev.endTime,
          label: '',
        }
      })
      setFormSuccess('Saved! Students can now select this time slot when booking on the website.')
    } finally {
      setSubmitting(false)
    }
  }

  const openEditModal = (rule: SlotRule) => {
    setEditingRule(rule)
    setEditDraft(buildDraftFromRule(rule))
    setEditError(null)
  }

  const closeEditModal = () => {
    if (savingEdit) return
    setEditingRule(null)
    setEditDraft(null)
    setEditError(null)
  }

  const updateEditDraft = (updater: (prev: SlotFormDraft) => SlotFormDraft) => {
    setEditDraft(prev => (prev ? updater(prev) : prev))
    if (editError) setEditError(null)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingRule || !editDraft || savingEdit) return
    setEditError(null)

    const { input, error } = validateAndBuildInput(editDraft, rules, editingRule.id)
    if (error || !input) {
      setEditError(error || 'Invalid time slot.')
      return
    }

    setSavingEdit(true)
    try {
      const res = await onUpdateRule(editingRule.id, {
        start_date: input.start_date,
        end_date: input.end_date ?? null,
        start_time: input.start_time,
        end_time: input.end_time,
        repeat_type: input.repeat_type,
        weekdays: input.weekdays,
        label: input.label,
      })
      if (!res.ok) {
        setEditError(res.error || 'Could not update time slot.')
        return
      }
      setEditingRule(null)
      setEditDraft(null)
    } finally {
      setSavingEdit(false)
    }
  }

  const handleToggle = async (rule: SlotRule) => {
    if (busyRuleId) return
    setBusyRuleId(rule.id)
    try {
      await onToggleRule(rule)
    } finally {
      setBusyRuleId(null)
    }
  }

  const handleDelete = async (rule: SlotRule) => {
    if (busyRuleId) return
    setBusyRuleId(rule.id)
    try {
      await onDeleteRule(rule)
    } finally {
      setBusyRuleId(null)
    }
  }

  const handleConfirmBlockDate = async (rule: SlotRule) => {
    if (!blockDateInput || busyExceptionId) return
    setBusyExceptionId(rule.id)
    try {
      const res = await onAddException(rule.id, blockDateInput)
      if (res.ok) {
        setBlockingRuleId(null)
      }
    } finally {
      setBusyExceptionId(null)
    }
  }

  const handleRemoveExc = async (excId: string) => {
    if (busyExceptionId) return
    setBusyExceptionId(excId)
    try {
      await onRemoveException(excId)
    } finally {
      setBusyExceptionId(null)
    }
  }

  const handleClearEnded = async () => {
    if (clearingExpired || endedRules.length === 0) return
    setClearingExpired(true)
    try {
      await onClearExpiredRules(endedRules)
    } finally {
      setClearingExpired(false)
    }
  }

  return (
    <>
      <div className="admin-section-header">
        <div>
          <h2 className="admin-section-title">Demo &amp; Call Time Slots</h2>
          <p className="admin-section-subtitle">
            Set the days and timings when students can book a free demo or call with your team.
          </p>
        </div>

        <div className="admin-slots-summary-pills">
          <span className="admin-slots-stat-pill is-live">
            {liveCount} Live on Website
          </span>
          {pausedCount > 0 && (
            <span className="admin-slots-stat-pill">
              {pausedCount} Paused
            </span>
          )}
        </div>
      </div>

      {dbError && (
        <div className="admin-trainer-db-alert" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Sync Notice:</strong> {dbError} — Showing locally saved slots.
          </div>
        </div>
      )}

      {/* Step-by-step Friendly Slot Creator */}
      <div className="admin-trainer-card" style={{ marginBottom: 22 }}>
        <h3 className="admin-trainer-section-title" style={{ marginBottom: 16 }}>
          Add Available Time Slot
        </h3>

        <form className="admin-trainer-form" onSubmit={handleAddSubmit}>
          <SlotFormFields
            idPrefix="admin-slot-add"
            draft={addDraft}
            minDate={todayIso}
            onChange={updateAddDraft}
          />

          {(formError || liveAddConflict) && (
            <div className="admin-error-box" style={{ marginBottom: 0 }}>
              <AlertCircle size={16} />
              <span>{formError || liveAddConflict?.message}</span>
            </div>
          )}

          {formSuccess && (
            <div className="admin-slots-success-box" role="status">
              <CheckCircle2 size={16} />
              <span>{formSuccess}</span>
            </div>
          )}

          <div className="admin-trainer-footer" style={{ paddingTop: 14, marginTop: 0 }}>
            <span className="admin-trainer-hint" style={{ marginTop: 0 }}>
              Duplicate or overlapping slots on the same days are automatically prevented.
            </span>
            <button
              type="submit"
              className="admin-trainer-save-btn"
              disabled={submitting || Boolean(liveAddConflict)}
            >
              <Plus size={15} />
              <span>{submitting ? 'Saving...' : 'Save Time Slot'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Saved Time Slots List */}
      <div className="admin-trainer-card">
        <div className="admin-slots-list-header">
          <div>
            <h3 className="admin-trainer-section-title" style={{ marginBottom: 3 }}>
              Your Saved Time Slots ({filteredRules.length})
            </h3>
            <span className="admin-trainer-hint" style={{ marginTop: 0 }}>
              Everything marked &ldquo;Live&rdquo; is visible to students when booking.
            </span>
          </div>

          <div className="admin-slots-list-controls">
            <div className="admin-slots-filter-tabs" role="tablist" aria-label="Filter time slots">
              <button
                type="button"
                className={`admin-slots-filter-btn ${filterMode === 'all' ? 'is-active' : ''}`}
                onClick={() => setFilterMode('all')}
              >
                All ({rules.length})
              </button>
              <button
                type="button"
                className={`admin-slots-filter-btn ${filterMode === 'active' ? 'is-active' : ''}`}
                onClick={() => setFilterMode('active')}
              >
                Showing on Website ({liveCount})
              </button>
              <button
                type="button"
                className={`admin-slots-filter-btn ${filterMode === 'paused' ? 'is-active' : ''}`}
                onClick={() => setFilterMode('paused')}
              >
                Paused ({pausedCount})
              </button>
              <button
                type="button"
                className={`admin-slots-filter-btn ${filterMode === 'ended' ? 'is-active' : ''}`}
                onClick={() => setFilterMode('ended')}
              >
                Ended ({endedRules.length})
              </button>
            </div>

            {endedRules.length > 0 && (
              <button
                type="button"
                className="admin-course-cover-remove-btn"
                disabled={clearingExpired}
                onClick={handleClearEnded}
                title="Delete old ended time slots"
              >
                <Trash2 size={12} />
                <span>{clearingExpired ? 'Clearing...' : `Clear Ended (${endedRules.length})`}</span>
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="skeleton-shimmer" style={{ height: 68, borderRadius: 10 }} />
            ))}
          </div>
        ) : filteredRules.length === 0 ? (
          <p className="admin-trainer-empty-note">
            {rules.length === 0
              ? 'No time slots added yet. Use the form above to add your first available timing.'
              : 'No time slots in this view.'}
          </p>
        ) : (
          <div className="admin-slots-list">
            {filteredRules.map(rule => {
              const ended = isSlotRuleExpired(rule)
              const isBusy = busyRuleId === rule.id
              const ruleExceptions = exceptionsByRule.get(rule.id) || []
              const isBlockingThis = blockingRuleId === rule.id
              const isRecurring = rule.repeat_type !== 'once'

              const dateText = !isRecurring
                ? `On ${formatSlotDate(rule.start_date)}`
                : rule.end_date
                  ? `${formatSlotDate(rule.start_date)} to ${formatSlotDate(rule.end_date)}`
                  : `Starting ${formatSlotDate(rule.start_date)} · Always open`

              return (
                <div
                  key={rule.id}
                  className={`admin-slot-rule-card ${!rule.is_active ? 'is-disabled' : ''} ${ended ? 'is-past' : ''}`}
                >
                  <div className="admin-slot-row-top">
                    <div className="admin-slot-row-main">
                      <div className="admin-slot-time-block">
                        <Clock size={16} style={{ color: '#0284c7' }} />
                        <strong style={{ fontSize: 15, color: '#0f172a' }}>
                          {formatSlotTimeRange(rule.start_time, rule.end_time)}
                        </strong>
                        <span className={`admin-slot-badge ${ended ? 'is-past' : isRecurring ? 'is-upcoming' : 'is-today'}`}>
                          {getFriendlyRepeatLabel(rule)}
                        </span>
                        {rule.label ? (
                          <span className="admin-slot-label-chip">{rule.label}</span>
                        ) : null}
                      </div>

                      <div className="admin-slot-date-block">
                        <Calendar size={14} />
                        <span>{dateText}</span>
                        {ended && <span className="admin-slot-badge is-past">Ended</span>}
                      </div>
                    </div>

                    <div className="admin-slot-row-actions">
                      <button
                        type="button"
                        className="admin-slot-block-date-btn"
                        disabled={isBusy}
                        onClick={() => openEditModal(rule)}
                        title="Edit timing, days, or dates"
                      >
                        <Edit3 size={13} />
                        <span>Edit</span>
                      </button>

                      {isRecurring && !ended && (
                        <button
                          type="button"
                          className="admin-slot-block-date-btn"
                          onClick={() => {
                            setBlockingRuleId(isBlockingThis ? null : rule.id)
                            setBlockDateInput(rule.start_date > todayIso ? rule.start_date : todayIso)
                          }}
                          title="Mark a holiday or day when you are unavailable"
                        >
                          <CalendarOff size={13} />
                          <span>Mark Off-Day</span>
                        </button>
                      )}

                      <button
                        type="button"
                        className={`admin-slot-status-btn ${rule.is_active ? 'is-active' : 'is-off'}`}
                        disabled={isBusy}
                        onClick={() => handleToggle(rule)}
                        title={rule.is_active ? 'Click to pause this time slot' : 'Click to make this time slot live'}
                      >
                        <span className="admin-slot-status-dot" aria-hidden="true" />
                        <span>{rule.is_active ? 'Live' : 'Paused'}</span>
                      </button>

                      <button
                        type="button"
                        className="admin-course-cover-remove-btn"
                        disabled={isBusy}
                        onClick={() => handleDelete(rule)}
                        title="Delete this time slot"
                      >
                        <Trash2 size={13} />
                        <span>{isBusy ? 'Deleting...' : 'Delete'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Holiday / Off-Day Picker & Marked Chips */}
                  {(isBlockingThis || ruleExceptions.length > 0) && (
                    <div className="admin-slot-exceptions-bar">
                      {ruleExceptions.length > 0 && (
                        <div className="admin-slot-exception-chips">
                          <span className="admin-slots-quick-label">Closed on (Holidays):</span>
                          {ruleExceptions.map(exc => (
                            <span key={exc.id} className="admin-slot-exception-chip">
                              <span>{formatShortDate(exc.exception_date)}</span>
                              <button
                                type="button"
                                aria-label={`Re-open ${exc.exception_date}`}
                                disabled={busyExceptionId === exc.id}
                                onClick={() => handleRemoveExc(exc.id)}
                                title="Remove off-day"
                              >
                                <X size={11} />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      {isBlockingThis && (
                        <div className="admin-slot-block-inline-form">
                          <span className="admin-slots-quick-label">Pick holiday date:</span>
                          <input
                            type="date"
                            min={rule.start_date > todayIso ? rule.start_date : todayIso}
                            max={rule.end_date || undefined}
                            value={blockDateInput}
                            onChange={e => setBlockDateInput(e.target.value)}
                          />
                          <button
                            type="button"
                            className="admin-slots-duration-chip is-selected"
                            disabled={!blockDateInput || busyExceptionId === rule.id}
                            onClick={() => handleConfirmBlockDate(rule)}
                          >
                            {busyExceptionId === rule.id ? 'Saving...' : 'Mark Holiday'}
                          </button>
                          <button
                            type="button"
                            className="admin-slots-duration-chip"
                            onClick={() => setBlockingRuleId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Edit Time Slot Modal */}
      {editingRule && editDraft && (
        <div className="admin-modal-overlay" onClick={closeEditModal}>
          <div
            className="admin-modal-dialog admin-slot-edit-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Edit Time Slot"
            onClick={e => e.stopPropagation()}
          >
            <div className="admin-modal-header" style={{ marginBottom: 16, paddingBottom: 12 }}>
              <div className="admin-modal-title-group">
                <div>
                  <h3 className="admin-modal-title" style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>
                    Edit Time Slot
                  </h3>
                  <p className="admin-modal-sub" style={{ margin: '3px 0 0 0', fontSize: 12.5, color: '#64748b' }}>
                    Update timing, weekly days, or end date. Changes reflect immediately on the website.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={closeEditModal}
                aria-label="Close edit modal"
              >
                <X size={18} />
              </button>
            </div>

            <form className="admin-trainer-form" onSubmit={handleEditSubmit}>
              <SlotFormFields
                idPrefix="admin-slot-edit"
                draft={editDraft}
                minDate={editingRule.start_date < todayIso ? editingRule.start_date : todayIso}
                onChange={updateEditDraft}
              />

              {editError && (
                <div className="admin-error-box" style={{ marginBottom: 0 }}>
                  <AlertCircle size={16} />
                  <span>{editError}</span>
                </div>
              )}

              <div className="admin-trainer-footer" style={{ paddingTop: 14, marginTop: 0 }}>
                <button
                  type="button"
                  className="admin-btn-secondary"
                  disabled={savingEdit}
                  onClick={closeEditModal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-trainer-save-btn"
                  disabled={savingEdit}
                >
                  <span>{savingEdit ? 'Saving Changes...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
