import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  ArrowUpRight,
  CalendarDays,
  Dumbbell,
  Mic,
  Search,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react'
import { COMM_GYM_TRACKS } from '../lib/commGymTracks'
import { stripHtmlToText } from '../lib/richText'
import { CourseId } from '../types/database'

export interface SearchableCourseItem {
  id: CourseId
  title: string
  tagline: string
  short: string
  summary: string
  topics?: string[]
  icon: any
  fee_amount?: number
  discount_percent?: number
}

interface SearchActionItem {
  id: string
  kind: 'course' | 'action'
  title: string
  subtitle: string
  badge: string
  Icon: any
  onSelect: () => void
  keywords: string
}

export function MovingVoiceIcon({
  listening = false,
  size = 'md',
}: {
  listening?: boolean
  size?: 'sm' | 'md' | 'lg'
}) {
  return (
    <span
      className={`verbora-voice-eq is-${size} ${listening ? 'is-listening' : ''}`}
      aria-hidden="true"
    >
      <span className="verbora-voice-pulse" />
      <span className="verbora-voice-bars">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
    </span>
  )
}

interface HeroVoiceSearchModalProps {
  open: boolean
  query: string
  onQueryChange: (val: string) => void
  autoStartVoice?: boolean
  onVoiceAutoHandled?: () => void
  courses: SearchableCourseItem[]
  showContestCta: boolean
  onClose: () => void
  onBookDemo: () => void
}

export function HeroVoiceSearchModal({
  open,
  query,
  onQueryChange,
  autoStartVoice = false,
  onVoiceAutoHandled,
  courses,
  showContestCta,
  onClose,
  onBookDemo,
}: HeroVoiceSearchModalProps) {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const cardRef = useRef<HTMLDivElement | null>(null)
  const recognitionRef = useRef<any>(null)

  const [activeIndex, setActiveIndex] = useState(0)
  const [isListening, setIsListening] = useState(false)
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null)

  const stopVoiceRecognition = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {}
      recognitionRef.current = null
    }
    setIsListening(false)
  }

  const startVoiceRecognition = () => {
    if (typeof window === 'undefined') return
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

    if (!SpeechRec) {
      setVoiceNotice('Voice recognition not supported in this browser — type to search.')
      inputRef.current?.focus()
      return
    }

    if (isListening) {
      stopVoiceRecognition()
      return
    }

    setVoiceNotice(null)
    try {
      const rec = new SpeechRec()
      rec.lang = 'en-IN'
      rec.interimResults = true
      rec.maxAlternatives = 1

      rec.onstart = () => {
        setIsListening(true)
      }

      rec.onresult = (event: any) => {
        let transcript = ''
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0]?.transcript || ''
        }
        if (transcript.trim()) {
          onQueryChange(transcript.trim())
        }
      }

      rec.onerror = () => {
        setIsListening(false)
        setVoiceNotice('Could not capture voice — please type your search.')
      }

      rec.onend = () => {
        setIsListening(false)
        recognitionRef.current = null
      }

      recognitionRef.current = rec
      rec.start()
    } catch {
      setIsListening(false)
      setVoiceNotice('Microphone permission needed for voice search.')
    }
  }

  useEffect(() => {
    if (!open) {
      stopVoiceRecognition()
      setVoiceNotice(null)
      return
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus()
      if (autoStartVoice) {
        onVoiceAutoHandled?.()
        startVoiceRecognition()
      }
    }, 60)
    return () => {
      window.clearTimeout(timer)
    }
  }, [open])

  const allItems: SearchActionItem[] = useMemo(() => {
    const courseItems: SearchActionItem[] = courses.map(c => ({
      id: `course-${c.id}`,
      kind: 'course',
      title: c.title,
      subtitle: c.tagline || stripHtmlToText(c.summary),
      badge: 'Course',
      Icon: c.icon,
      keywords: `${c.title} ${c.tagline} ${c.short} ${stripHtmlToText(c.summary)} ${(c.topics || []).join(' ')}`.toLowerCase(),
      onSelect: () => {
        onClose()
        void navigate({ to: '/courses/$courseSlug', params: { courseSlug: c.id } })
      },
    }))

    const quickItems: SearchActionItem[] = [
      {
        id: 'action-comm-gym',
        kind: 'action',
        title: 'VERBORA Communication Gym',
        subtitle: `${COMM_GYM_TRACKS.students.pill.replace(/^For /, '')} ₹${COMM_GYM_TRACKS.students.regularPrice.toLocaleString('en-IN')}/mo (${COMM_GYM_TRACKS.students.sessionsPerMonth} sessions) · ${COMM_GYM_TRACKS.professionals.pill.replace(/^For /, '')} ₹${COMM_GYM_TRACKS.professionals.regularPrice.toLocaleString('en-IN')}/mo (${COMM_GYM_TRACKS.professionals.sessionsPerMonth} sessions)`,
        badge: 'Membership',
        Icon: Dumbbell,
        keywords: 'communication gym debate role play speaking club daily practice membership',
        onSelect: () => {
          onClose()
          const el = document.getElementById('communication-gym')
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' })
          } else {
            window.location.href = '/#communication-gym'
          }
        },
      },
      ...(showContestCta
        ? [
            {
              id: 'action-contest',
              kind: 'action' as const,
              title: 'All-India Speech & Confidence Contest',
              subtitle: 'Participate live, overcome stage fear, and win prizes',
              badge: 'Live',
              Icon: Trophy,
              keywords: 'contest challenge speech competition prize live register',
              onSelect: () => {
                onClose()
                void navigate({ to: '/contest' })
              },
            },
          ]
        : []),
      {
        id: 'action-trainer',
        kind: 'action',
        title: 'Meet Master Coach — Bijay Adhikari',
        subtitle: 'Certified TESOL Coach · 12,000+ alumni',
        badge: 'Trainer',
        Icon: UserCheck,
        keywords: 'trainer coach bijay adhikari mentor profile tesol',
        onSelect: () => {
          onClose()
          void navigate({ to: '/trainer' })
        },
      },
      {
        id: 'action-demo',
        kind: 'action',
        title: 'Book Free 1-on-1 Diagnostic Demo',
        subtitle: 'Get a personalized fluency assessment and course roadmap',
        badge: 'Free',
        Icon: CalendarDays,
        keywords: 'book free demo consultation assessment call 1-on-1',
        onSelect: () => {
          onClose()
          onBookDemo()
        },
      },
    ]

    return [...courseItems, ...quickItems]
  }, [courses, showContestCta, navigate, onClose, onBookDemo])

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allItems
    const tokens = q.split(/\s+/).filter(Boolean)
    return allItems.filter(item =>
      tokens.every(tok => item.keywords.includes(tok) || item.title.toLowerCase().includes(tok))
    )
  }, [allItems, query])

  useEffect(() => {
    setActiveIndex(0)
  }, [query, open])

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex(prev => (filteredItems.length ? (prev + 1) % filteredItems.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex(prev =>
          filteredItems.length ? (prev - 1 + filteredItems.length) % filteredItems.length : 0
        )
      } else if (e.key === 'Enter' && filteredItems[activeIndex]) {
        e.preventDefault()
        filteredItems[activeIndex].onSelect()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, filteredItems, activeIndex, onClose])

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const rx = (0.5 - py) * 5
    const ry = (px - 0.5) * 6
    el.style.setProperty('--sm-rx', `${rx.toFixed(2)}deg`)
    el.style.setProperty('--sm-ry', `${ry.toFixed(2)}deg`)
    el.style.setProperty('--sm-gx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--sm-gy', `${(py * 100).toFixed(1)}%`)
  }

  const handleCardPointerLeave = () => {
    const el = cardRef.current
    if (!el) return
    el.style.setProperty('--sm-rx', '0deg')
    el.style.setProperty('--sm-ry', '0deg')
  }

  if (!open) return null

  return (
    <div
      className="hero-3d-modal-backdrop"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={cardRef}
        className="hero-3d-modal-shell"
        role="dialog"
        aria-modal="true"
        aria-label="Search VERBORA programs and coaching"
        onPointerMove={handleCardPointerMove}
        onPointerLeave={handleCardPointerLeave}
      >
        <div className="hero-3d-modal-glare" aria-hidden="true" />

        {/* Top Input Row */}
        <div className="hero-3d-modal-input-row">
          <Search size={19} className="hero-3d-modal-search-icon" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => onQueryChange(e.target.value)}
            placeholder={
              isListening
                ? 'Listening... say "Spoken English" or "Interview"'
                : 'Search Spoken English, Business English, Interview Prep...'
            }
            aria-label="Search courses and programs"
            className="hero-3d-modal-input"
          />

          <button
            type="button"
            className={`hero-3d-modal-voice-btn ${isListening ? 'is-listening' : ''}`}
            onClick={startVoiceRecognition}
            title={isListening ? 'Stop voice search' : 'Speak to search'}
            aria-label={isListening ? 'Stop voice search' : 'Start voice search'}
          >
            <MovingVoiceIcon listening={isListening} size="sm" />
            <span>{isListening ? 'Listening' : 'Voice'}</span>
          </button>

          <button
            type="button"
            className="hero-3d-modal-close-btn"
            onClick={onClose}
            aria-label="Close search modal"
          >
            <X size={17} />
          </button>
        </div>

        {voiceNotice && (
          <div className="hero-3d-modal-notice">
            <Mic size={13} />
            <span>{voiceNotice}</span>
          </div>
        )}

        {/* Results List */}
        <div className="hero-3d-modal-results" role="listbox">
          {filteredItems.length === 0 ? (
            <div className="hero-3d-modal-empty">
              <p>
                No matching program found for <strong>“{query}”</strong>.
              </p>
              <button
                type="button"
                className="hero-min-primary"
                style={{ border: 'none', cursor: 'pointer' }}
                onClick={() => {
                  onClose()
                  onBookDemo()
                }}
              >
                <span>Book a Free 1-on-1 Assessment Instead</span>
                <ArrowUpRight size={15} />
              </button>
            </div>
          ) : (
            filteredItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                className={`hero-3d-result-card ${idx === activeIndex ? 'is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={item.onSelect}
              >
                <span className="hero-3d-result-icon">
                  <item.Icon size={18} />
                </span>
                <span className="hero-3d-result-copy">
                  <strong>{item.title}</strong>
                  <small>{item.subtitle}</small>
                </span>
                <span className="hero-3d-result-badge">{item.badge}</span>
                <ArrowUpRight size={15} className="hero-3d-result-arrow" />
              </button>
            ))
          )}
        </div>

        {/* Footer Hints */}
        <div className="hero-3d-modal-footer">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> Navigate &nbsp;·&nbsp; <kbd>Enter</kbd> Open &nbsp;·&nbsp;{' '}
            <kbd>Esc</kbd> Close
          </span>
          <span>VERBORA Voice &amp; Program Finder</span>
        </div>
      </div>
    </div>
  )
}
