export interface ApiResponse<T> {
  data: T | null
  error: string | null
  success: boolean
}

export type LeadType = 'demo-booking' | 'contact-enquiry' | 'comm-gym' | 'contest'
export type LeadStatus = 'new' | 'contacted' | 'scheduled' | 'completed' | 'cancelled'

export interface LeadSummary {
  id: string
  created_at: string
  lead_type: LeadType
  name: string
  email?: string | null
  phone?: string | null
  course: string
  time_slot?: string | null
  source?: string | null
  status: LeadStatus
}

export interface Lead extends LeadSummary {
  goal?: string | null
  message?: string | null
  notes?: string | null
}

export interface LeadsPageResult {
  items: LeadSummary[]
  totalCount: number
  page: number
  pageSize: number
}

export interface LeadStats {
  totalLeads: number
  totalBookings: number
  totalContacts: number
  totalCommGym: number
  totalContest: number
  newLeadsCount: number
  newBookingsCount: number
  newContactsCount: number
  newCommGymCount: number
  newContestCount: number
  contactedLeadsCount: number
  leadActionRate: number
}

export type CreateLeadInput = {
  lead_type: LeadType
  name: string
  email?: string | null
  phone?: string | null
  course: string
  time_slot?: string | null
  goal?: string | null
  message?: string | null
  source?: string | null
  notes?: string | null
  status?: LeadStatus
}

export interface Testimonial {
  id: string
  created_at: string
  name: string
  role: string
  image: string
  video?: string | null
  text: string
  badge?: string | null
  is_active: boolean
  is_spotlight?: boolean
  display_order?: number
  video_size_bytes?: number | null
  image_size_bytes?: number | null
}

export type CreateTestimonialInput = {
  name: string
  role: string
  image: string
  video?: string | null
  text: string
  badge?: string | null
  is_active?: boolean
  is_spotlight?: boolean
  display_order?: number
  video_size_bytes?: number | null
  image_size_bytes?: number | null
}

export type UpdateTestimonialInput = Partial<CreateTestimonialInput>

// -------------------------------------------------------------------------
// Courses
// -------------------------------------------------------------------------

export type CourseId =
  | 'spoken-english'
  | 'business-english'
  | 'public-speaking'
  | 'interview-preparation'
  | 'personality-development'
  | 'executive-communication'

export interface Course {
  id: CourseId
  created_at?: string
  updated_at?: string
  title: string
  tagline: string
  short: string
  summary: string
  topics?: string[]
  iconClass: string
  banner?: string | null
  banner_size_bytes?: number | null
  cover: string
  cover_size_bytes?: number | null
  video?: string | null
  video_size_bytes?: number | null
  fee_amount: number // e.g. 4999 (original base price in INR)
  discount_percent: number // e.g. 20 (20% OFF)
  display_order?: number
  is_visible?: boolean
  is_upcoming?: boolean
}

export type UpdateCourseInput = {
  title?: string
  summary?: string
  tagline?: string
  short?: string
  cover?: string
  cover_size_bytes?: number | null
  banner?: string | null
  banner_size_bytes?: number | null
  video?: string | null
  video_size_bytes?: number | null
  fee_amount?: number
  discount_percent?: number
  display_order?: number
  is_visible?: boolean
  is_upcoming?: boolean
}

// -------------------------------------------------------------------------
// Trainer Profile
// -------------------------------------------------------------------------

export interface TrainerStatItem {
  number: string
  label: string
  sub: string
}

export interface TrainerProfile {
  id: string
  updated_at?: string
  hero_kicker: string
  name: string
  role_title: string
  quote: string
  bio: string
  photo_url?: string | null
  photo_size_bytes?: number | null
  credential_label: string
  experience_label: string
  learners_label: string
  rating_label: string
  story_heading: string
  story_body: string
  stats: TrainerStatItem[]
}

export type UpdateTrainerProfileInput = Partial<Omit<TrainerProfile, 'id' | 'updated_at'>>

// -------------------------------------------------------------------------
// Contest
// -------------------------------------------------------------------------

export interface ContestPrizeItem {
  rank: string
  title: string
  detail: string
}

export interface ContestStepItem {
  step: string
  title: string
  desc: string
}

export interface ContestConfig {
  id: string
  updated_at?: string
  is_active: boolean
  badge_text: string
  hero_pill_text: string
  title: string
  subtitle: string
  topic: string
  gmeet_url: string
  start_date: string
  end_date: string
  description: string
  deadline_label: string
  entry_fee_label: string
  show_prizes: boolean
  show_steps: boolean
  prizes: ContestPrizeItem[]
  steps: ContestStepItem[]
  rules: string[]
}

export type UpdateContestConfigInput = Partial<Omit<ContestConfig, 'id' | 'updated_at'>>

export interface ContestEntry {
  id: string
  created_at: string
  name: string
  email: string
  phone: string
  category: string
  city_or_role?: string | null
  time_slot?: string | null
  notes?: string | null
  status?: string
}

export type CreateContestEntryInput = {
  name: string
  email: string
  phone: string
  category: string
  city_or_role?: string
  time_slot?: string
  notes?: string
}

// -------------------------------------------------------------------------
// Student Rating Images
// -------------------------------------------------------------------------

export interface StudentRatingImage {
  id: string
  created_at: string
  image_url: string
  image_size_bytes?: number | null
  label?: string | null
  display_order?: number
}

export type CreateStudentRatingImageInput = {
  image_url: string
  image_size_bytes?: number | null
  label?: string | null
  display_order?: number
}

// -------------------------------------------------------------------------
// Portal Courses & Video Mapping (stored in public.portal_videos)
// -------------------------------------------------------------------------

export interface PortalCourse {
  id: string
  name: string
  parts: number[]
  created_at: string
  updated_at: string
}

export interface PortalVideo {
  id: string
  name: string
  link: string
  course_id: string | null
  part_no: number | null
  created_at: string
  updated_at: string
}

export interface PortalCoursesData {
  courses: PortalCourse[]
  videos: PortalVideo[]
  r2Configured?: boolean
  r2MissingKeys?: string[]
}

// -------------------------------------------------------------------------
// Rule-Based Booking Date & Time Slots (Admin-managed)
// -------------------------------------------------------------------------

export type SlotRepeatType = 'once' | 'daily' | 'weekdays' | 'weekends' | 'custom'

export interface SlotRule {
  id: string
  created_at: string
  start_date: string // YYYY-MM-DD
  end_date: string | null // YYYY-MM-DD or null for ongoing (no end date)
  start_time: string // HH:MM
  end_time: string // HH:MM
  repeat_type: SlotRepeatType
  weekdays: number[] // 0=Sun..6=Sat (for repeat_type='custom')
  label?: string | null
  is_active: boolean
}

export interface SlotException {
  id: string
  created_at: string
  rule_id: string
  exception_date: string // YYYY-MM-DD
}

export interface SlotScheduleData {
  rules: SlotRule[]
  exceptions: SlotException[]
}

export type CreateSlotRuleInput = {
  start_date: string
  end_date?: string | null
  start_time: string
  end_time: string
  repeat_type: SlotRepeatType
  weekdays?: number[]
  label?: string | null
  is_active?: boolean
}

export type UpdateSlotRuleInput = Partial<CreateSlotRuleInput>

export interface ExpandedBookingSlot {
  key: string
  rule_id: string
  slot_date: string
  start_time: string
  end_time: string
  label?: string | null
}

// -------------------------------------------------------------------------
// Admin-Managed Offers Configuration (stored in public.offers_config)
// -------------------------------------------------------------------------

export type AdminOfferMode =
  | 'auto'
  | 'all-courses'
  | 'selected-courses'
  | 'single-course'
  | 'comm-gym'

export interface OffersConfig {
  id: string
  updated_at?: string
  is_active: boolean
  offer_mode: AdminOfferMode
  global_discount_percent: number
  selected_course_ids: string[]
  single_course_id: string
  custom_headline: string
  comm_gym_offer_active: boolean
  comm_gym_discount_percent: number
  comm_gym_monthly_price: number
  comm_gym_original_price: number
  comm_gym_badge_text: string
  comm_gym_title: string
  comm_gym_subtitle: string
}

export type UpdateOffersConfigInput = Partial<Omit<OffersConfig, 'id' | 'updated_at'>>
