import { useEffect, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowDown,
  ArrowUpRight,
  BadgeCheck,
  Clock,
  MoveRight,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  UsersRound,
} from 'lucide-react'
import { api } from '../api'
import { sanitizeRichHtml } from '../lib/richText'
import type { ContestConfig, StudentRatingImage, TrainerProfile } from '../types/database'
import type { ExperienceChapterId } from './designTokens'

interface ChapterContentProps {
  studentRatingImages: StudentRatingImage[]
  contestConfig: ContestConfig
  trainerProfile: TrainerProfile
  clarityBarRef: React.RefObject<HTMLDivElement | null>
  onOpenDemo: () => void
  onSelectChapter: (chapter: ExperienceChapterId) => void
}

const HOME_HIGHLIGHTS = [
  { label: 'Practical', sub: 'Skill Building' },
  { label: 'Guided', sub: 'Learning' },
  { label: 'Focused', sub: 'On Your Goals' },
]

const WHY_BELIEFS = [
  {
    num: '01',
    text: 'Our approach goes beyond teaching people how to speak. We focus on developing the individual as a whole — their ability to think independently, express ideas, listen actively, handle real-world situations and communicate with confidence.',
  },
  {
    num: '02',
    text: "Every learner is different. That's why we believe in personalised guidance, practical experiences, spontaneous speaking exercises and meaningful interactions rather than repetitive lessons.",
  },
  {
    num: '03',
    text: 'Our vision is bigger than creating fluent speakers. We aspire to build a generation of articulate, confident and independent individuals who can express themselves without fear, lead with conviction and make their voices count.',
  },
]

const ABOUT_PILLARS = [
  {
    tag: '80% Speaking Practice',
    title: 'Practice Over Theory',
    desc: 'You can never master speaking just by reading grammar rules. 80% of our session time is dedicated to active speaking drills, thought-flow exercises, and conversational practice.',
  },
  {
    tag: 'Empathy First',
    title: 'Safe, Zero-Judgment Space',
    desc: 'Hesitation stems from fear of judgment. Our trainers cultivate a welcoming, patient environment where mistakes are celebrated as milestones of progress.',
  },
  {
    tag: 'Tailored to Your Goal',
    title: 'Personalized Coaching',
    desc: 'Whether preparing for a tech interview, leading team standups, or building daily conversational fluency, your trainer aligns exercises to your exact personal targets.',
  },
  {
    tag: 'Lifelong Transformation',
    title: 'Real-World Fluency',
    desc: 'We focus on practical workplace communication, meeting vocabulary, confident body language, and voice modulation that make you stand out anywhere.',
  },
]

const FLUENCY_METHODOLOGY = [
  {
    step: '01',
    title: 'Speech & Baseline Diagnostic',
    desc: 'We evaluate your natural pacing, vocabulary range, hesitation triggers, and pronunciation to formulate your personalized improvement roadmap.',
  },
  {
    step: '02',
    title: 'Daily Interactive Drills',
    desc: 'Structured thought-flow exercises, impromptu speaking rounds, and conversational scenarios that break the mental translation habit.',
  },
  {
    step: '03',
    title: 'Simulated Real-World Scenarios',
    desc: 'Mock interviews, corporate presentations, client calls, and debate panels with live peer interaction and mentor guidance.',
  },
  {
    step: '04',
    title: 'Feedback, Polish & Mastery',
    desc: 'Actionable micro-feedback on diction, pause management, executive presence, and tonality until fluent speaking becomes second nature.',
  },
]

const TRAINER_SPEECH_PILLARS = [
  {
    tag: 'Fear-Free Zone',
    title: 'Hesitation Erasure & Psychological Ease',
    desc: 'Most learners know grammar rules in their heads, but fear of judgment freezes their tongue. We first eliminate internal hesitation through psychological ease and patient speaking drills.',
  },
  {
    tag: 'Diction & Delivery',
    title: 'Vocal Modulation & Accent Clarity',
    desc: 'Master breath control, syllable stress, pitch variation, and natural pauses. Learn to project authority and sound engaging without putting on a fake accent.',
  },
  {
    tag: 'Stop Translating',
    title: 'Structured Thought-to-Speech Flow',
    desc: 'We train your brain to think directly in English using frameworks like PREP (Point, Reason, Example, Point) so you never run out of words during spontaneous discussions.',
  },
  {
    tag: 'Practical Mastery',
    title: 'Real-World High-Stakes Simulations',
    desc: 'Mock client demos, salary negotiations, leadership standups, and stage keynotes. Live scenario practice ensures you perform seamlessly when the stakes are real.',
  },
]

export function ChapterContent({
  studentRatingImages,
  contestConfig,
  trainerProfile,
  clarityBarRef,
  onOpenDemo,
  onSelectChapter,
}: ChapterContentProps) {
  const [avatarOffset, setAvatarOffset] = useState(0)

  useEffect(() => {
    if (studentRatingImages.length <= 4) {
      setAvatarOffset(0)
      return
    }
    const timer = window.setInterval(() => {
      setAvatarOffset((prev) => (prev + 1) % studentRatingImages.length)
    }, 3000)
    return () => window.clearInterval(timer)
  }, [studentRatingImages.length])

  const visibleAvatars = useMemo(() => {
    if (studentRatingImages.length === 0) {
      return api.studentRating.DEFAULT_STUDENT_RATING_AVATARS.slice(0, 4)
    }
    if (studentRatingImages.length <= 4) {
      return studentRatingImages
    }
    return Array.from(
      { length: 4 },
      (_, idx) => studentRatingImages[(avatarOffset + idx) % studentRatingImages.length]
    )
  }, [studentRatingImages, avatarOffset])

  const showContestCta = contestConfig.is_active !== false
  const contestCtaText =
    contestConfig.hero_pill_text?.trim() || api.contest.DEFAULT_CONTEST_CONFIG.hero_pill_text
  const trainerStats = trainerProfile.stats || []
  const resolvedTrainerPhoto =
    (trainerProfile.photo_url || '').trim() || api.trainer.DEFAULT_TRAINER_PHOTO_URL

  return (
    <div className="exp-content-layer">
      <main>
        {/* ================================================================
            CHAPTER 01 — HOME
            Sculpture occupies the right / central-right spatial zone.
           ================================================================ */}
        <section
          id="chapter-home"
          data-exp-chapter="home"
          aria-label="Chapter 01: Home"
          className="exp-chapter exp-home-chapter"
        >
          {/* Dedicated open top stage for the 3D Voice Sculpture on mobile viewports */}
          <div className="exp-mobile-sculpture-window" aria-hidden="true" />

          <div className="exp-home-grid">
            <div className="exp-interactive exp-home-editorial">
              <div className="exp-kicker" data-exp-mask>
                <span className="exp-kicker-dot" aria-hidden="true" />
                <span>01 · Home — Spoken English &amp; Communication Academy</span>
              </div>

              <h1 className="exp-display-title" data-exp-mask>
                Speak Confidently.
                <br />
                Communicate <span>Professionally.</span>
              </h1>

              <p className="exp-lead" data-exp-mask>
                VERBORA helps you overcome hesitation and master fluent, persuasive speech through
                live speaking practice, 1-on-1 feedback, and real-world scenarios.
              </p>

              <div className="exp-home-actions" data-exp-reveal data-exp-delay="0.1">
                <button type="button" className="exp-btn-primary" onClick={onOpenDemo}>
                  <span>Book a Free Demo</span>
                  <MoveRight size={17} aria-hidden="true" />
                </button>

                {showContestCta && (
                  <Link to="/contest" className="exp-btn-secondary">
                    <Sparkles size={15} color="#a67b3b" aria-hidden="true" />
                    <span>{contestCtaText}</span>
                  </Link>
                )}

                <button
                  type="button"
                  className="exp-text-link-btn"
                  onClick={() => onSelectChapter('about')}
                >
                  <span>How It Works</span>
                  <ArrowDown size={14} aria-hidden="true" />
                </button>
              </div>

              <div className="exp-highlights-row" data-exp-stagger-group>
                {HOME_HIGHLIGHTS.map((item) => (
                  <div key={item.label} className="exp-highlight-item" data-exp-stagger-item>
                    <strong>{item.label}</strong>
                    <span>{item.sub}</span>
                  </div>
                ))}
              </div>

              <div
                className="exp-proof-strip"
                data-exp-reveal
                data-exp-delay="0.16"
                aria-label="4.8 out of 5 student rating across 500+ happy students"
              >
                <div className="exp-proof-row">
                  <div className="exp-avatar-stack">
                    {visibleAvatars.map((avatar, index) => (
                      <img
                        key={avatar.id}
                        src={avatar.image_url}
                        alt={avatar.label?.trim() || `VERBORA learner ${index + 1}`}
                      />
                    ))}
                  </div>
                  <div>
                    <div className="exp-stars-meta">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          size={13}
                          fill="#a67b3b"
                          color="#a67b3b"
                          aria-hidden="true"
                        />
                      ))}
                      <strong>4.8/5</strong>
                      <span>Student Rating</span>
                    </div>
                    <div className="exp-proof-sub">
                      Trusted by 500+ happy learners &amp; 12,000+ alumni
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right column leaves generous unobstructed space above for the 3D Voice Sculpture,
                anchored softly below by the Confidence Guarantee editorial statement */}
            <div className="exp-home-right-col">
              <div className="exp-sculpture-stage-spacer" aria-hidden="true" />

              <aside
                className="exp-interactive exp-guarantee-editorial"
                aria-label="Our Confidence Guarantee: 15 days, Get 15% Course Fee Refund"
                data-exp-parallax="-18"
                data-exp-reveal
                data-exp-delay="0.18"
              >
                <div className="exp-guarantee-top">
                  <span className="exp-guarantee-badge">
                    <ShieldCheck size={14} aria-hidden="true" />
                    <span>Our Confidence Guarantee</span>
                  </span>
                  <span className="exp-guarantee-tag">80% Active Speaking</span>
                </div>
                <p className="exp-guarantee-copy">
                  If you don’t feel more confident in your communication within{' '}
                  <strong>15 days</strong> — <strong>Get 15% Course Fee Refund</strong>.
                </p>
                <div className="exp-guarantee-foot">
                  <span>Your Learning. Our Responsibility.</span>
                  <button type="button" className="exp-guarantee-link" onClick={onOpenDemo}>
                    <span>Book Free 1-on-1 Assessment</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </aside>
            </div>
          </div>

          <div className="exp-scroll-cue" data-exp-reveal data-exp-delay="0.24">
            <ArrowDown size={14} aria-hidden="true" />
            <span>Scroll to follow the voice sculpture into About Us</span>
          </div>
        </section>

        {/* ================================================================
            CHAPTER 02 — ABOUT US
            Sculpture travels to the left side and transforms from scattered
            hesitation into a balanced waveform while philosophy, pillars,
            and methodology unfold on the right.
           ================================================================ */}
        <section
          id="chapter-about"
          data-exp-chapter="about"
          aria-label="Chapter 02: About Us"
          className="exp-chapter exp-about-chapter"
        >
          <div className="exp-about-layout">
            {/* Open left sculptural stage + subtle sticky Hesitation -> Clarity gauge */}
            <div className="exp-about-sculpture-lane">
              <div className="exp-sculpture-sticky-cue">
                <div className="exp-sticky-chapter-tag">
                  <span>02 · About Us</span>
                  <small>Hesitation → Clarity</small>
                </div>
                <div className="exp-sculpture-cue-labels">
                  <span>Hesitation</span>
                  <span>Clarity</span>
                </div>
                <div className="exp-sculpture-cue-track" aria-hidden="true">
                  <div ref={clarityBarRef} className="exp-sculpture-cue-fill" />
                </div>
                <p className="exp-sculpture-cue-caption">
                  Notice the voice sculpture on the left reorganizing from fragmented hesitation into
                  structured harmonic clarity as you read.
                </p>
              </div>
            </div>

            {/* Right editorial narrative column */}
            <div className="exp-interactive exp-about-editorial-col">
              <div className="exp-chapter-masthead" data-exp-reveal>
                <span className="exp-masthead-num">02</span>
                <div className="exp-masthead-meta">
                  <span className="exp-masthead-label">About Us</span>
                  <small className="exp-masthead-sub">Brand Philosophy, Pillars &amp; Fluency Framework</small>
                </div>
              </div>

              <div className="exp-kicker" data-exp-mask>
                <span className="exp-kicker-dot" aria-hidden="true" />
                <span>Why Trust VERBORA</span>
              </div>

              <h2 className="exp-chapter-heading" data-exp-mask>
                Because every voice deserves to be{' '}
                <span>heard, respected and developed.</span>
              </h2>

              <p className="exp-lead" data-exp-reveal>
                At Verbora, we believe communication is not a skill that can be mastered through
                textbooks, memorised sentences or one-size-fits-all training. It develops in an
                environment where people feel respected, encouraged to speak, comfortable making
                mistakes and confident enough to challenge themselves.
              </p>

              <blockquote className="exp-editorial-statement" data-exp-reveal data-exp-delay="0.08">
                “At Verbora, we don&apos;t just train people to communicate. We create an
                environment where they discover the power of their own voice.”
              </blockquote>

              <div className="exp-editorial-rule" data-exp-rule aria-hidden="true" />

              {/* Core Philosophy Points */}
              <div className="exp-belief-list" data-exp-stagger-group>
                {WHY_BELIEFS.map((belief) => (
                  <div key={belief.num} className="exp-belief-row" data-exp-stagger-item>
                    <span className="exp-index-num">{belief.num}</span>
                    <p>{belief.text}</p>
                  </div>
                ))}
              </div>

              <div className="exp-editorial-rule" data-exp-rule aria-hidden="true" />

              {/* The Challenge vs The VERBORA Solution */}
              <div className="exp-subsection" data-exp-reveal>
                <span className="exp-subkicker">Why We Built VERBORA</span>
                <h3 className="exp-subhead">
                  Bridging the gap between knowing English in your head and speaking it in real life.
                </h3>

                <div className="exp-contrast-split" data-exp-stagger-group>
                  <div className="exp-contrast-block" data-exp-stagger-item>
                    <span className="exp-contrast-tag">The Challenge</span>
                    <h4>The Silent Barrier Holding Learners Back</h4>
                    <p>
                      In school and college, millions of students learn grammar rules and pass written
                      exams. Yet when placed in front of an interviewer, a client, or a room of
                      colleagues, a paralyzing hesitation sets in through &ldquo;mental
                      translation&rdquo;.
                    </p>
                  </div>

                  <div className="exp-contrast-block is-solution" data-exp-stagger-item>
                    <span className="exp-contrast-tag">The VERBORA Solution</span>
                    <h4>A High-Energy Speaking Laboratory</h4>
                    <p>
                      We replaced passive lectures with active speaking routines. Learners speak
                      from day one in an encouraging, judgment-free environment that retrains the
                      brain to think and respond in English naturally.
                    </p>
                  </div>
                </div>
              </div>

              <div className="exp-editorial-rule" data-exp-rule aria-hidden="true" />

              {/* The Four Pillars of VERBORA */}
              <div className="exp-subsection">
                <span className="exp-subkicker" data-exp-reveal>
                  Our Philosophy · The Four Pillars
                </span>
                <div className="exp-pillars-list" data-exp-stagger-group>
                  {ABOUT_PILLARS.map((pillar) => (
                    <article key={pillar.title} className="exp-pillar-item" data-exp-stagger-item>
                      <div className="exp-pillar-meta">{pillar.tag}</div>
                      <h4>{pillar.title}</h4>
                      <p>{pillar.desc}</p>
                    </article>
                  ))}
                </div>
              </div>

              <div className="exp-editorial-rule" data-exp-rule aria-hidden="true" />

              {/* The 4-Step Fluency Framework */}
              <div className="exp-subsection">
                <span className="exp-subkicker" data-exp-reveal>
                  How We Train · The Fluency Framework
                </span>
                <div className="exp-framework-list" data-exp-stagger-group>
                  {FLUENCY_METHODOLOGY.map((item) => (
                    <div key={item.step} className="exp-framework-row" data-exp-stagger-item>
                      <span className="exp-index-num">{item.step}</span>
                      <div>
                        <h4>{item.title}</h4>
                        <p>{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="exp-inline-cta" data-exp-reveal>
                  <button type="button" className="exp-btn-primary" onClick={onOpenDemo}>
                    <span>Book Free 1-on-1 Assessment</span>
                    <MoveRight size={16} aria-hidden="true" />
                  </button>
                  <Link to="/about" className="exp-btn-secondary">
                    <span>Read Full About Page</span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            CHAPTER 03 — TRAINER
            Sculpture forms an architectural halo behind & around the portrait
            without obscuring the trainer's face or readable bio/methodology.
           ================================================================ */}
        <section
          id="chapter-trainer"
          data-exp-chapter="trainer"
          aria-label="Chapter 03: Trainer"
          className="exp-chapter exp-trainer-chapter"
        >
          <div className="exp-chapter-masthead exp-interactive" data-exp-reveal>
            <span className="exp-masthead-num">03</span>
            <div className="exp-masthead-meta">
              <span className="exp-masthead-label">Trainer</span>
              <small className="exp-masthead-sub">Master Coach Profile, Story &amp; Speech Mastery</small>
            </div>
          </div>

          <div className="exp-trainer-hero-grid">
            <div className="exp-interactive exp-trainer-copy">
              <div className="exp-kicker" data-exp-mask>
                <span className="exp-kicker-dot" aria-hidden="true" />
                <span>{trainerProfile.hero_kicker || 'Meet Your Master Coach'}</span>
              </div>

              <h2 className="exp-chapter-heading" data-exp-mask>
                {trainerProfile.name}
              </h2>
              <p className="exp-trainer-role" data-exp-reveal>
                {trainerProfile.role_title}
              </p>

              {trainerProfile.quote && (
                <blockquote className="exp-trainer-quote" data-exp-reveal data-exp-delay="0.06">
                  <Quote size={18} className="exp-trainer-quote-icon" aria-hidden="true" />
                  <span>“{trainerProfile.quote}”</span>
                </blockquote>
              )}

              <div
                className="exp-trainer-bio"
                data-exp-reveal
                data-exp-delay="0.1"
                dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(trainerProfile.bio) }}
              />

              <div className="exp-trainer-chips" data-exp-stagger-group>
                <span className="exp-chip" data-exp-stagger-item>
                  <BadgeCheck size={15} aria-hidden="true" />
                  <span>{trainerProfile.credential_label}</span>
                </span>
                <span className="exp-chip" data-exp-stagger-item>
                  <Clock size={15} aria-hidden="true" />
                  <span>{trainerProfile.experience_label}</span>
                </span>
                <span className="exp-chip" data-exp-stagger-item>
                  <UsersRound size={15} aria-hidden="true" />
                  <span>{trainerProfile.learners_label}</span>
                </span>
                <span className="exp-chip" data-exp-stagger-item>
                  <Star size={15} aria-hidden="true" />
                  <span>{trainerProfile.rating_label}</span>
                </span>
              </div>

              <div className="exp-home-actions" data-exp-reveal data-exp-delay="0.14">
                <button type="button" className="exp-btn-primary" onClick={onOpenDemo}>
                  <span>Book 1-on-1 Consultation</span>
                  <MoveRight size={16} aria-hidden="true" />
                </button>
                <Link to="/trainer" className="exp-btn-secondary">
                  <span>View Full Trainer Profile</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Right Portrait Stage: open space around portrait lets the 3D Voice Sculpture
                cradle behind it like a gallery halo without obstructing the trainer's face */}
            <div className="exp-interactive exp-trainer-portrait-col" data-exp-parallax="-16">
              <figure className="exp-trainer-portrait-frame" data-exp-reveal>
                <img
                  src={resolvedTrainerPhoto}
                  alt={`${trainerProfile.name} - Master Communication Coach`}
                  className="exp-trainer-portrait-img"
                  onError={(e) => {
                    const target = e.currentTarget
                    if (!target.src.endsWith(api.trainer.DEFAULT_TRAINER_PHOTO_URL)) {
                      target.src = api.trainer.DEFAULT_TRAINER_PHOTO_URL
                    }
                  }}
                />
                <figcaption className="exp-trainer-portrait-caption">
                  <strong>{trainerProfile.experience_label}</strong>
                  <span>{trainerProfile.credential_label}</span>
                </figcaption>
              </figure>
            </div>
          </div>

          {/* Verified Trainer Metrics Strip */}
          {trainerStats.length > 0 && (
            <div className="exp-trainer-stats-strip exp-interactive" data-exp-stagger-group>
              {trainerStats.map((stat, idx) => (
                <div key={`${stat.label}-${idx}`} className="exp-stat-cell" data-exp-stagger-item>
                  <strong>{stat.number}</strong>
                  <span>{stat.label}</span>
                  <small>{stat.sub}</small>
                </div>
              ))}
            </div>
          )}

          {/* Story Behind VERBORA & 4 Pillars of Speech Mastery */}
          <div className="exp-trainer-depth-grid exp-interactive">
            {(trainerProfile.story_heading || trainerProfile.story_body) && (
              <div className="exp-trainer-story-col" data-exp-reveal>
                <span className="exp-subkicker">The Story Behind VERBORA</span>
                <h3 className="exp-subhead">{trainerProfile.story_heading}</h3>
                <div
                  className="exp-trainer-story-body"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeRichHtml(trainerProfile.story_body),
                  }}
                />
              </div>
            )}

            <div className="exp-trainer-pillars-col">
              <span className="exp-subkicker" data-exp-reveal>
                Coaching Methodology · 4 Pillars of Speech Mastery
              </span>
              <div className="exp-trainer-pillars-list" data-exp-stagger-group>
                {TRAINER_SPEECH_PILLARS.map((pillar, idx) => (
                  <div key={pillar.title} className="exp-trainer-pillar-row" data-exp-stagger-item>
                    <span className="exp-index-num">0{idx + 1}</span>
                    <div>
                      <span className="exp-pillar-meta">{pillar.tag}</span>
                      <h4>{pillar.title}</h4>
                      <p>{pillar.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Calm prototype scope boundary */}
          <div className="exp-prototype-endcap exp-interactive" data-exp-reveal>
            <div>
              <span className="exp-subkicker">Initial Prototype · Chapters 01–03</span>
              <p>
                Reviewing Home, About Us &amp; Trainer choreography. Next chapters on approval:
                Courses, Contest, Success Stories &amp; Contact.
              </p>
            </div>
            <div className="exp-prototype-endcap-actions">
              <button type="button" className="exp-btn-primary" onClick={onOpenDemo}>
                <span>Book Free 1-on-1 Demo</span>
                <MoveRight size={15} aria-hidden="true" />
              </button>
              <Link to="/" className="exp-btn-secondary">
                <span>Production Site</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
