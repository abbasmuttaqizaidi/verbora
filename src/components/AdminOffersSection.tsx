import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Check } from 'lucide-react'
import { COMM_GYM_TRACKS } from '../lib/commGymTracks'
import { AdminOfferMode, Course, OffersConfig } from '../types/database'

interface AdminOffersSectionProps {
  offersConfig: OffersConfig
  courses: Course[]
  isLoading: boolean
  isSaving: boolean
  dbError: string | null
  onSave: (payload: {
    config: OffersConfig
    courseDiscounts?: Record<string, number>
  }) => Promise<void>
}

export function AdminOffersSection({
  offersConfig,
  courses,
  isLoading,
  isSaving,
  dbError,
  onSave,
}: AdminOffersSectionProps) {
  const activeCourses = useMemo(
    () => courses.filter(c => c.is_visible !== false && !c.is_upcoming),
    [courses]
  )

  const [isActive, setIsActive] = useState<boolean>(offersConfig.is_active)
  const [bulkDiscountPercent, setBulkDiscountPercent] = useState<number>(
    offersConfig.global_discount_percent || 20
  )
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [coursePercents, setCoursePercents] = useState<Record<string, number>>({})
  const [gymChecked, setGymChecked] = useState<boolean>(
    offersConfig.is_active &&
      (offersConfig.offer_mode === 'comm-gym' || offersConfig.comm_gym_offer_active)
  )
  const [gymDiscountPercent, setGymDiscountPercent] = useState<number>(() => {
    if (offersConfig.comm_gym_discount_percent > 0) {
      return offersConfig.comm_gym_discount_percent
    }
    if (
      offersConfig.comm_gym_original_price > offersConfig.comm_gym_monthly_price &&
      offersConfig.comm_gym_original_price > 0
    ) {
      return Math.round(
        ((offersConfig.comm_gym_original_price - offersConfig.comm_gym_monthly_price) /
          offersConfig.comm_gym_original_price) *
          100
      )
    }
    return 20
  })

  useEffect(() => {
    setIsActive(offersConfig.is_active)
  }, [offersConfig.is_active])

  useEffect(() => {
    const discounted = activeCourses.filter(c => (Number(c.discount_percent) || 0) > 0)
    const fallbackPct = offersConfig.global_discount_percent || 20

    if (offersConfig.comm_gym_discount_percent > 0) {
      setGymDiscountPercent(offersConfig.comm_gym_discount_percent)
    } else if (
      offersConfig.comm_gym_original_price > offersConfig.comm_gym_monthly_price &&
      offersConfig.comm_gym_original_price > 0
    ) {
      setGymDiscountPercent(
        Math.round(
          ((offersConfig.comm_gym_original_price - offersConfig.comm_gym_monthly_price) /
            offersConfig.comm_gym_original_price) *
            100
        )
      )
    }

    const nextPercents: Record<string, number> = {}
    for (const c of activeCourses) {
      nextPercents[c.id] = Math.min(95, Math.max(0, Math.round(Number(c.discount_percent) || 0)))
    }

    setGymChecked(offersConfig.offer_mode === 'comm-gym' || offersConfig.comm_gym_offer_active)

    if (offersConfig.offer_mode === 'comm-gym') {
      setSelectedIds([])
      setBulkDiscountPercent(fallbackPct)
      setCoursePercents(nextPercents)
    } else if (offersConfig.offer_mode === 'all-courses') {
      const allIds = activeCourses.map(c => c.id)
      const uniformPct = Math.round(offersConfig.global_discount_percent || 20)
      for (const id of allIds) {
        if ((nextPercents[id] ?? 0) <= 0) {
          nextPercents[id] = uniformPct
        }
      }
      setSelectedIds(allIds)
      setBulkDiscountPercent(uniformPct)
      setCoursePercents(nextPercents)
    } else if (offersConfig.offer_mode === 'single-course') {
      const singleCourse = activeCourses.find(c => c.id === offersConfig.single_course_id)
      const pct = Math.round(singleCourse?.discount_percent || fallbackPct)
      setSelectedIds(singleCourse ? [singleCourse.id] : [])
      setBulkDiscountPercent(pct)
      if (singleCourse) {
        nextPercents[singleCourse.id] = pct
      }
      setCoursePercents(nextPercents)
    } else if (offersConfig.offer_mode === 'selected-courses') {
      const ids =
        offersConfig.selected_course_ids.length > 0
          ? offersConfig.selected_course_ids
          : discounted.map(c => c.id)
      setSelectedIds(ids)
      const firstMatch = activeCourses.find(c => ids.includes(c.id))
      const firstPct = Math.round(firstMatch?.discount_percent || fallbackPct)
      setBulkDiscountPercent(firstPct)
      for (const id of ids) {
        if ((nextPercents[id] ?? 0) <= 0) {
          nextPercents[id] = fallbackPct
        }
      }
      setCoursePercents(nextPercents)
    } else {
      // 'auto'
      setSelectedIds(discounted.map(c => c.id))
      const firstPct = discounted[0]?.discount_percent || fallbackPct
      setBulkDiscountPercent(Math.round(firstPct))
      setCoursePercents(nextPercents)
    }
  }, [offersConfig, activeCourses])

  const handleToggleCourse = (id: string) => {
    const isRemoving = selectedIds.includes(id)
    setSelectedIds(prev =>
      isRemoving ? prev.filter(item => item !== id) : [...prev, id]
    )
    if (!isRemoving) {
      setCoursePercents(prev => ({
        ...prev,
        [id]: (prev[id] ?? 0) > 0 ? prev[id] : bulkDiscountPercent || 20,
      }))
    }
  }

  const handleApplyToAllCourses = () => {
    const cleanPct = Math.min(95, Math.max(1, Math.round(bulkDiscountPercent || 20)))
    setBulkDiscountPercent(cleanPct)
    setSelectedIds(activeCourses.map(c => c.id))
    setCoursePercents(prev => {
      const next = { ...prev }
      for (const c of activeCourses) {
        next[c.id] = cleanPct
      }
      return next
    })
  }

  const buildSavePayload = (nextActive: boolean) => {
    const cleanBulkPct = Math.min(95, Math.max(0, Math.round(bulkDiscountPercent || 0)))
    const discountMap: Record<string, number> = {}
    const chosenSet = new Set(selectedIds)
    const chosenCourses = activeCourses.filter(c => chosenSet.has(c.id))

    for (const c of activeCourses) {
      const perCourse = Math.min(95, Math.max(0, Math.round(coursePercents[c.id] || cleanBulkPct || 20)))
      discountMap[c.id] = chosenSet.has(c.id) ? perCourse : 0
    }

    const chosenPercents = chosenCourses.map(c => discountMap[c.id])
    const allCoursesChosen = activeCourses.length > 0 && chosenCourses.length === activeCourses.length
    const allSamePct =
      chosenPercents.length > 0 && chosenPercents.every(pct => pct === chosenPercents[0])

    let nextMode: AdminOfferMode = 'comm-gym'
    let resolvedGlobalPct = cleanBulkPct

    if (allCoursesChosen && allSamePct) {
      nextMode = 'all-courses'
      resolvedGlobalPct = chosenPercents[0]
    } else if (chosenCourses.length === 1) {
      nextMode = 'single-course'
      resolvedGlobalPct = chosenPercents[0]
    } else if (chosenCourses.length > 1) {
      nextMode = 'selected-courses'
    } else {
      nextMode = 'comm-gym'
    }

    const cleanGymPct = gymChecked
      ? Math.min(95, Math.max(0, Math.round(gymDiscountPercent || 0)))
      : 0
    const studentsRegular = COMM_GYM_TRACKS.students.regularPrice
    const studentsDiscounted =
      cleanGymPct > 0
        ? Math.round(studentsRegular * (1 - cleanGymPct / 100))
        : studentsRegular

    return {
      config: {
        ...offersConfig,
        is_active: nextActive,
        offer_mode: nextMode,
        global_discount_percent: resolvedGlobalPct,
        selected_course_ids: chosenCourses.map(c => c.id),
        single_course_id: chosenCourses[0]?.id || offersConfig.single_course_id,
        custom_headline: '',
        comm_gym_offer_active: gymChecked,
        comm_gym_discount_percent: cleanGymPct,
        comm_gym_monthly_price: studentsDiscounted,
        comm_gym_original_price: cleanGymPct > 0 ? studentsRegular : 0,
        comm_gym_badge_text: cleanGymPct > 0 ? `${cleanGymPct}% OFF` : 'Founding Offer',
      },
      courseDiscounts: discountMap,
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedIds.length === 0 && !gymChecked) {
      alert('Please select at least 1 course or check Communication Gym.')
      return
    }
    setIsActive(true)
    await onSave(buildSavePayload(true))
  }

  const handleToggleSwitch = async () => {
    if (isSaving || isLoading) return
    const nextActive = !isActive
    if (nextActive && selectedIds.length === 0 && !gymChecked) {
      alert('Please select at least 1 course or check Communication Gym before starting offers.')
      return
    }
    setIsActive(nextActive)
    await onSave(buildSavePayload(nextActive))
  }

  const cleanGymPctPreview = Math.min(95, Math.max(0, Math.round(gymDiscountPercent || 0)))
  const studentGymOfferPrice = Math.round(
    COMM_GYM_TRACKS.students.regularPrice * (1 - cleanGymPctPreview / 100)
  )
  const proGymOfferPrice = Math.round(
    COMM_GYM_TRACKS.professionals.regularPrice * (1 - cleanGymPctPreview / 100)
  )

  return (
    <>
      <div className="admin-section-header">
        <div>
          <div className="admin-offers-title-row">
            <h2 className="admin-section-title">Offers</h2>
            <span className={`admin-offers-live-badge ${isActive ? 'is-live' : 'is-inactive'}`}>
              {isActive ? 'Live on Website' : 'No Active Offer'}
            </span>
          </div>
          <p className="admin-section-subtitle">
            Check the courses and/or Communication Gym to include in your live offer, then click Save Offer.
          </p>
        </div>

        <div className="admin-offers-header-actions">
          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            aria-label={isActive ? 'Stop offers on website' : 'Start offers on website'}
            className={`admin-offers-switch-control ${isActive ? 'is-on' : 'is-off'}`}
            onClick={handleToggleSwitch}
            disabled={isSaving || isLoading}
          >
            <span className="admin-offers-switch-track" aria-hidden="true">
              <span className="admin-offers-switch-thumb" />
            </span>
            <span className="admin-offers-switch-text">
              {isActive ? 'Live' : 'Stopped'}
            </span>
          </button>

          <button
            type="submit"
            form="admin-offers-form"
            className="admin-trainer-save-btn admin-offers-save-btn"
            disabled={isSaving || isLoading}
          >
            <Check size={15} />
            <span>{isSaving ? 'Saving...' : 'Save Offer'}</span>
          </button>
        </div>
      </div>

      {dbError && (
        <div className="admin-trainer-db-alert" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Supabase Notice:</strong> {dbError}
          </div>
        </div>
      )}

      <div className="admin-trainer-card">
        <form id="admin-offers-form" className="admin-trainer-form" onSubmit={handleSubmit}>
          {/* Section 1: Courses Card List */}
          <div className="admin-offers-select-block">
            <span className="admin-offers-select-label">
              1. Courses ({selectedIds.length} selected)
            </span>
            <div className="admin-offers-simple-pills">
              {activeCourses.map(c => {
                const checked = selectedIds.includes(c.id)
                const pct = checked ? coursePercents[c.id] ?? bulkDiscountPercent ?? 0 : 0
                const discounted = Math.round(c.fee_amount * (1 - pct / 100))
                return (
                  <div
                    key={c.id}
                    className={`admin-offers-simple-pill ${checked ? 'is-checked' : ''}`}
                  >
                    <label className="admin-offers-pill-check">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleCourse(c.id)}
                      />
                      <span className="admin-offers-pill-copy">
                        <strong>{c.title}</strong>
                        <small>
                          {checked
                            ? `₹${discounted.toLocaleString('en-IN')} (was ₹${c.fee_amount.toLocaleString('en-IN')})`
                            : `₹${c.fee_amount.toLocaleString('en-IN')}`}
                        </small>
                      </span>
                    </label>

                    {checked && (
                      <div className="admin-offers-card-pct">
                        <input
                          type="number"
                          min={1}
                          max={95}
                          aria-label={`${c.title} discount percent`}
                          value={pct}
                          onChange={e => {
                            const val = Math.min(95, Math.max(0, Number(e.target.value) || 0))
                            setCoursePercents(prev => ({ ...prev, [c.id]: val }))
                          }}
                        />
                        <span>%</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Section 2: Communication Gym */}
          <div className="admin-offers-select-block admin-offers-section-divider">
            <span className="admin-offers-select-label">2. Communication Gym</span>
            <div className={`admin-offers-simple-pill is-gym-card ${gymChecked ? 'is-checked' : ''}`}>
              <label className="admin-offers-pill-check">
                <input
                  type="checkbox"
                  checked={gymChecked}
                  onChange={e => setGymChecked(e.target.checked)}
                />
                <span className="admin-offers-pill-copy">
                  <strong>Communication Gym Offer</strong>
                  <small>
                    {gymChecked
                      ? `Students ₹${studentGymOfferPrice.toLocaleString('en-IN')} (was ₹${COMM_GYM_TRACKS.students.regularPrice.toLocaleString('en-IN')}) · Professionals ₹${proGymOfferPrice.toLocaleString('en-IN')} (was ₹${COMM_GYM_TRACKS.professionals.regularPrice.toLocaleString('en-IN')})`
                      : `Students ₹${COMM_GYM_TRACKS.students.regularPrice.toLocaleString('en-IN')}/mo · Professionals ₹${COMM_GYM_TRACKS.professionals.regularPrice.toLocaleString('en-IN')}/mo`}
                  </small>
                </span>
              </label>

              {gymChecked && (
                <div className="admin-offers-card-pct">
                  <input
                    type="number"
                    min={1}
                    max={95}
                    aria-label="Communication Gym discount percent"
                    value={cleanGymPctPreview}
                    onChange={e =>
                      setGymDiscountPercent(Math.min(95, Math.max(0, Number(e.target.value) || 0)))
                    }
                  />
                  <span>%</span>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Apply to All Courses */}
          <div className="admin-offers-select-block admin-offers-section-divider">
            <span className="admin-offers-select-label">3. Apply to All Courses</span>
            <div className="admin-offers-apply-all-row">
              <div className="admin-offers-apply-all-copy">
                <strong>Set the same discount across all {activeCourses.length} courses</strong>
                <small>Checks every course card above with this discount percentage.</small>
              </div>
              <div className="admin-offers-apply-all-controls">
                <label className="admin-offers-inline-num">
                  <input
                    type="number"
                    min={1}
                    max={95}
                    aria-label="Discount percent for all courses"
                    value={bulkDiscountPercent}
                    onChange={e =>
                      setBulkDiscountPercent(Math.min(95, Math.max(0, Number(e.target.value) || 0)))
                    }
                  />
                  <span>%</span>
                </label>
                <button
                  type="button"
                  className="admin-offers-apply-all-btn"
                  onClick={handleApplyToAllCourses}
                >
                  Apply to All
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  )
}
