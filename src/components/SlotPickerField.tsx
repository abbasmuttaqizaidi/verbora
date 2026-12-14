import { useEffect, useMemo, useState } from 'react'
import { Calendar, ChevronDown, Clock } from 'lucide-react'
import { SlotScheduleData } from '../types/database'
import {
  formatShortDate,
  formatSlotOptionLabel,
  formatSlotTimeRange,
  getBookableDateBounds,
  getSlotsForDate,
  getTodayIsoDate,
  getUpcomingAvailableDates,
} from '../api/slots'

interface SlotPickerFieldProps {
  schedule: SlotScheduleData
  value: string
  onChange: (nextValue: string) => void
  variant: 'demo' | 'contact' | 'contest'
}

export function SlotPickerField({
  schedule,
  value,
  onChange,
  variant,
}: SlotPickerFieldProps) {
  const todayIso = getTodayIsoDate()
  const bounds = useMemo(() => getBookableDateBounds(schedule), [schedule])
  const quickDates = useMemo(() => getUpcomingAvailableDates(schedule, 4, 366), [schedule])
  const [selectedDate, setSelectedDate] = useState('')

  useEffect(() => {
    if (!value) {
      // Keep selectedDate if user just clicked a date with 0 slots; only reset if parent cleared externally after submit
      return
    }
  }, [value])

  const slotsForDate = useMemo(
    () => (selectedDate ? getSlotsForDate(schedule, selectedDate) : []),
    [schedule, selectedDate]
  )

  if (!bounds.hasAnySlots) return null

  const handleDateChange = (nextDate: string) => {
    setSelectedDate(nextDate)
    if (!nextDate) {
      onChange('')
      return
    }
    const matching = getSlotsForDate(schedule, nextDate)
    if (matching.length === 1) {
      onChange(formatSlotOptionLabel(matching[0]))
    } else {
      onChange('')
    }
  }

  const handleTimeChange = (formatted: string) => {
    onChange(formatted)
  }

  const renderQuickDateChips = () =>
    quickDates.length > 0 && (
      <div className="slot-picker-quick-dates" aria-label="Quick available dates">
        {quickDates.map(iso => {
          const isToday = iso === todayIso
          const active = selectedDate === iso
          return (
            <button
              key={iso}
              type="button"
              className={`slot-picker-date-chip ${active ? 'is-active' : ''}`}
              onClick={() => handleDateChange(active ? '' : iso)}
            >
              {isToday ? `Today (${formatShortDate(iso)})` : formatShortDate(iso)}
            </button>
          )
        })}
      </div>
    )

  if (variant === 'contact' || variant === 'contest') {
    const rowClass = variant === 'contest' ? 'contest-form-2col' : 'contact-form-row'
    const idPrefix = variant === 'contest' ? 'contest-slot' : 'c-slot'
    return (
      <div className="slot-picker-wrapper">
        <div className={rowClass}>
          <div className="contact-field">
            <label htmlFor={`${idPrefix}-date`}>Preferred Date (Optional)</label>
            <input
              id={`${idPrefix}-date`}
              type="date"
              min={bounds.minDate}
              max={bounds.maxDate}
              value={selectedDate}
              onChange={e => handleDateChange(e.target.value)}
            />
          </div>

          <div className="contact-field">
            <label htmlFor={`${idPrefix}-time`}>Preferred Time Slot</label>
            <select
              id={`${idPrefix}-time`}
              value={value}
              disabled={!selectedDate || slotsForDate.length === 0}
              onChange={e => handleTimeChange(e.target.value)}
            >
              <option value="">
                {!selectedDate
                  ? 'Select a date first...'
                  : slotsForDate.length === 0
                    ? 'No slots on this date'
                    : `Choose time (${slotsForDate.length} available)...`}
              </option>
              {slotsForDate.map(slot => {
                const formatted = formatSlotOptionLabel(slot)
                const timeText = `${formatSlotTimeRange(slot.start_time, slot.end_time)}${slot.label ? ` (${slot.label})` : ''}`
                return (
                  <option key={slot.key} value={formatted}>
                    {timeText}
                  </option>
                )
              })}
            </select>
          </div>
        </div>
        {renderQuickDateChips()}
      </div>
    )
  }

  return (
    <div className="slot-picker-wrapper">
      <div className="form-row-2col">
        <div className="form-field-group">
          <label className="field-label">
            Preferred Date <span className="opt">(Optional)</span>
          </label>
          <div className="modern-input-field">
            <Calendar size={17} />
            <input
              aria-label="Preferred slot date"
              type="date"
              min={bounds.minDate}
              max={bounds.maxDate}
              value={selectedDate}
              onChange={e => handleDateChange(e.target.value)}
            />
          </div>
        </div>

        <div className="form-field-group">
          <label className="field-label">
            Preferred Time Slot
          </label>
          <div className="modern-input-field field-select">
            <Clock size={17} />
            <select
              aria-label="Preferred time slot"
              value={value}
              disabled={!selectedDate || slotsForDate.length === 0}
              onChange={e => handleTimeChange(e.target.value)}
            >
              <option value="">
                {!selectedDate
                  ? 'Select date first...'
                  : slotsForDate.length === 0
                    ? 'No slots on this date'
                    : `Choose time (${slotsForDate.length})...`}
              </option>
              {slotsForDate.map(slot => {
                const formatted = formatSlotOptionLabel(slot)
                const timeText = `${formatSlotTimeRange(slot.start_time, slot.end_time)}${slot.label ? ` (${slot.label})` : ''}`
                return (
                  <option key={slot.key} value={formatted}>
                    {timeText}
                  </option>
                )
              })}
            </select>
            <ChevronDown size={15} className="select-arrow" />
          </div>
        </div>
      </div>
      {renderQuickDateChips()}
    </div>
  )
}
