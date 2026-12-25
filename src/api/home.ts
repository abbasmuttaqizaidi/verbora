import { ContestConfig, Course, OffersConfig, SlotScheduleData, StudentRatingImage, Testimonial, TrainerProfile } from '../types/database'
import { mergeVisibleCourseRows, getVisibleCourses } from './courses'
import { getActiveTestimonials } from './testimonials'
import {
  DEFAULT_TRAINER_PROFILE,
  getTrainerProfile,
  mapTrainerRow,
} from './trainer'
import {
  DEFAULT_CONTEST_CONFIG,
  getContestConfig,
  mapContestRow,
} from './contest'
import {
  getStudentRatingImages,
  mapStudentRatingRow,
} from './studentRating'
import {
  getActiveSlotSchedule,
  isSlotRuleExpired,
  mapSlotExceptionRow,
  mapSlotRuleRow,
} from './slots'
import {
  DEFAULT_OFFERS_CONFIG,
  getOffersConfig,
  mapOffersRow,
} from './offers'
import {
  writeCachedContestConfig,
  writeCachedCourses,
  writeCachedOffersConfig,
  writeCachedTestimonials,
  writeCachedTrainerProfile,
} from '../lib/homeCache'

export interface PublicHomeData {
  courses: Course[]
  testimonials: Testimonial[]
  trainerProfile: TrainerProfile
  contestConfig: ContestConfig
  studentRatingImages: StudentRatingImage[]
  slotSchedule: SlotScheduleData
  offersConfig: OffersConfig
}

let inflightHomeRequest: Promise<PublicHomeData> | null = null
let inflightFreshHomeRequest: Promise<PublicHomeData> | null = null

/**
 * Fetches visible Home courses, active testimonials, trainer profile, and contest config
 * in a single edge-cached /api/home-data request, falling back seamlessly to direct Supabase queries.
 */
export async function getPublicHomeData(bypassCache = false): Promise<PublicHomeData> {
  if (!bypassCache && inflightHomeRequest) {
    return inflightHomeRequest
  }
  if (bypassCache && inflightFreshHomeRequest) {
    return inflightFreshHomeRequest
  }

  const run = async (): Promise<PublicHomeData> => {
    try {
      const endpoint = bypassCache ? '/api/home-data?fresh=1' : '/api/home-data'
      const res = await fetch(endpoint, { headers: { Accept: 'application/json' } })
      const contentType = res.headers.get('content-type') || ''

      if (res.ok && contentType.includes('application/json')) {
        const json = await res.json()
        const rawCourses = Array.isArray(json?.courses) ? json.courses : null
        const rawTestimonials = Array.isArray(json?.testimonials) ? json.testimonials : []
        const rawTrainer = json?.trainerProfile ?? undefined
        const rawContest = json?.contestConfig ?? undefined

        if (rawCourses !== null) {
          const visibleCourses = mergeVisibleCourseRows(rawCourses)
          let trainerProfile: TrainerProfile
          if (rawTrainer) {
            trainerProfile = mapTrainerRow(rawTrainer)
          } else {
            const directTrainer = await getTrainerProfile().catch(() => null)
            trainerProfile = directTrainer?.data || { ...DEFAULT_TRAINER_PROFILE }
          }

          let contestConfig: ContestConfig
          if (rawContest) {
            contestConfig = mapContestRow(rawContest)
          } else {
            const directContest = await getContestConfig().catch(() => null)
            contestConfig = directContest?.data || { ...DEFAULT_CONTEST_CONFIG }
          }

          let studentRatingImages: StudentRatingImage[]
          if (Array.isArray(json?.studentRatingImages)) {
            studentRatingImages = json.studentRatingImages
              .map(mapStudentRatingRow)
              .filter((item: StudentRatingImage) => Boolean(item.image_url))
          } else {
            const directRatingImages = await getStudentRatingImages().catch(() => null)
            studentRatingImages = directRatingImages?.data || []
          }

          let slotSchedule: SlotScheduleData
          if (json?.slotSchedule && Array.isArray(json.slotSchedule.rules)) {
            slotSchedule = {
              rules: json.slotSchedule.rules
                .map(mapSlotRuleRow)
                .filter((r: any) => Boolean(r.start_date && r.start_time && r.end_time && r.is_active && !isSlotRuleExpired(r))),
              exceptions: Array.isArray(json.slotSchedule.exceptions)
                ? json.slotSchedule.exceptions.map(mapSlotExceptionRow)
                : [],
            }
          } else {
            const directSchedule = await getActiveSlotSchedule().catch(() => null)
            slotSchedule = directSchedule?.data || { rules: [], exceptions: [] }
          }

          let offersConfig: OffersConfig
          if (json?.offersConfig) {
            offersConfig = mapOffersRow(json.offersConfig)
          } else {
            const directOffers = await getOffersConfig().catch(() => null)
            offersConfig = directOffers?.data || { ...DEFAULT_OFFERS_CONFIG }
          }

          writeCachedCourses(visibleCourses)
          if (rawTestimonials.length > 0) {
            writeCachedTestimonials(rawTestimonials)
          }
          writeCachedTrainerProfile(trainerProfile)
          writeCachedContestConfig(contestConfig)
          writeCachedOffersConfig(offersConfig)

          return {
            courses: visibleCourses,
            testimonials: rawTestimonials,
            trainerProfile,
            contestConfig,
            studentRatingImages,
            slotSchedule,
            offersConfig,
          }
        }
      }
    } catch {
      // Fallback to direct Supabase queries below
    }

    const [coursesRes, testiRes, trainerRes, contestRes, ratingImagesRes, slotScheduleRes, offersRes] = await Promise.all([
      getVisibleCourses(),
      getActiveTestimonials(),
      getTrainerProfile(),
      getContestConfig(),
      getStudentRatingImages(),
      getActiveSlotSchedule(),
      getOffersConfig(),
    ])

    const courses = coursesRes.data || []
    const testimonials = testiRes.data || []
    const trainerProfile = trainerRes.data || { ...DEFAULT_TRAINER_PROFILE }
    const contestConfig = contestRes.data || { ...DEFAULT_CONTEST_CONFIG }
    const studentRatingImages = ratingImagesRes.data || []
    const slotSchedule = slotScheduleRes.data || { rules: [], exceptions: [] }
    const offersConfig = offersRes.data || { ...DEFAULT_OFFERS_CONFIG }

    writeCachedCourses(courses)
    if (testimonials.length > 0) writeCachedTestimonials(testimonials)
    writeCachedTrainerProfile(trainerProfile)
    writeCachedContestConfig(contestConfig)
    writeCachedOffersConfig(offersConfig)

    return { courses, testimonials, trainerProfile, contestConfig, studentRatingImages, slotSchedule, offersConfig }
  }

  const promise = run().finally(() => {
    if (inflightHomeRequest === promise) {
      inflightHomeRequest = null
    }
    if (inflightFreshHomeRequest === promise) {
      inflightFreshHomeRequest = null
    }
  })

  if (bypassCache) {
    inflightFreshHomeRequest = promise
  } else {
    inflightHomeRequest = promise
  }

  return promise
}
