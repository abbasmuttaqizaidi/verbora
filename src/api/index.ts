import * as leads from './leads'
import * as testimonials from './testimonials'
import * as courses from './courses'
import * as home from './home'
import * as trainer from './trainer'
import * as contest from './contest'
import * as studentRating from './studentRating'
import * as portalCourses from './portalCourses'
import * as slots from './slots'
import * as offers from './offers'

export * from './leads'
export * from './testimonials'
export * from './courses'
export * from './home'
export * from './trainer'
export * from './contest'
export * from './studentRating'
export * from './portalCourses'
export * from './slots'
export * from './offers'
export * from './client'

export const api = {
  leads,
  testimonials,
  courses,
  home,
  trainer,
  contest,
  studentRating,
  portalCourses,
  slots,
  offers,
}

export default api
