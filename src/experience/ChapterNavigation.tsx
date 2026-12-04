import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Menu, Search, X } from 'lucide-react'
import { EXPERIENCE_CHAPTERS, type ExperienceChapterId } from './designTokens'
import type { Course } from '../types/database'

interface ChapterNavigationProps {
  activeChapter: ExperienceChapterId
  onSelectChapter: (chapter: ExperienceChapterId) => void
  onOpenDemo: () => void
  courses: Course[]
  progressIndicatorRef: React.RefObject<HTMLDivElement | null>
}

export function ChapterNavigation({
  activeChapter,
  onSelectChapter,
  onOpenDemo,
  courses,
  progressIndicatorRef,
}: ChapterNavigationProps) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const chapterBtnRefs = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    if (!searchOpen && !mobileMenuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSearchOpen(false)
        setMobileMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [searchOpen, mobileMenuOpen])

  const filteredCourses = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    const visibleCourses = courses.filter((course) => course.is_visible !== false)
    if (!trimmed) return visibleCourses
    return visibleCourses.filter((course) => {
      const haystack = `${course.title} ${course.tagline} ${course.short}`.toLowerCase()
      return haystack.includes(trimmed)
    })
  }, [courses, query])

  const activeChapterMeta = useMemo(
    () => EXPERIENCE_CHAPTERS.find((c) => c.id === activeChapter) ?? EXPERIENCE_CHAPTERS[0],
    [activeChapter]
  )

  const handleChapterKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      const nextIndex = (index + 1) % EXPERIENCE_CHAPTERS.length
      chapterBtnRefs.current[nextIndex]?.focus()
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      const prevIndex = (index - 1 + EXPERIENCE_CHAPTERS.length) % EXPERIENCE_CHAPTERS.length
      chapterBtnRefs.current[prevIndex]?.focus()
    }
  }

  return (
    <>
      <header className="exp-nav-header">
        <div className="exp-nav-inner">
          <Link to="/" className="exp-brand-link" aria-label="Return to VERBORA production home">
            <img
              src="/assets/verbora-symbol-nav-dark.png"
              alt="VERBORA symbol"
              className="exp-brand-logo"
            />
            <span className="exp-brand-name">VERBORA</span>
            <span className="exp-brand-badge">Prototype</span>
          </Link>

          <nav className="exp-chapter-nav" aria-label="Experience chapters">
            {EXPERIENCE_CHAPTERS.map((chapter, index) => {
              const isActive = chapter.id === activeChapter
              return (
                <button
                  key={chapter.id}
                  ref={(el) => {
                    chapterBtnRefs.current[index] = el
                  }}
                  type="button"
                  className={`exp-chapter-btn ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => onSelectChapter(chapter.id)}
                  onKeyDown={(event) => handleChapterKeyDown(event, index)}
                >
                  <span className="exp-chapter-num">{chapter.number}</span>
                  <span>{chapter.label}</span>
                </button>
              )
            })}
          </nav>

          <div className="exp-nav-actions">
            <button
              type="button"
              className="exp-mobile-chapter-trigger"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={`Chapters menu (${activeChapterMeta.number} ${activeChapterMeta.label})`}
            >
              <span className="exp-chapter-num">{activeChapterMeta.number}</span>
              <span>{activeChapterMeta.label}</span>
              <Menu size={14} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="exp-icon-btn"
              onClick={() => setSearchOpen(true)}
              aria-label="Search VERBORA courses"
            >
              <Search size={15} aria-hidden="true" />
              <span className="exp-hide-xs">Courses</span>
            </button>

            <button type="button" className="exp-cta-btn" onClick={onOpenDemo}>
              <span>Book Free Demo</span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="exp-mobile-drawer" aria-label="Mobile chapter navigation">
            {EXPERIENCE_CHAPTERS.map((chapter) => {
              const isActive = chapter.id === activeChapter
              return (
                <button
                  key={chapter.id}
                  type="button"
                  className={`exp-mobile-chapter-item ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => {
                    onSelectChapter(chapter.id)
                    setMobileMenuOpen(false)
                  }}
                >
                  <span>
                    <strong className="exp-chapter-num">{chapter.number}</strong> {chapter.label}
                  </span>
                  <small>{chapter.subtitle}</small>
                </button>
              )
            })}
          </nav>
        )}

        <div className="exp-progress-track" aria-hidden="true">
          <div ref={progressIndicatorRef} className="exp-progress-fill" />
        </div>
      </header>

      {/* Persistent live chapter landmark pill so active section is always clear mid-scroll */}
      <div className="exp-live-chapter-pill" role="status" aria-live="polite">
        <span className="exp-live-chapter-dot" aria-hidden="true" />
        <span className="exp-live-chapter-num">{activeChapterMeta.number}/03</span>
        <strong className="exp-live-chapter-name">{activeChapterMeta.label}</strong>
        <span className="exp-live-chapter-sub">{activeChapterMeta.subtitle}</span>
      </div>

      {searchOpen && (
        <div
          className="exp-search-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSearchOpen(false)
          }}
        >
          <div
            className="exp-search-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Search VERBORA communication programs"
          >
            <div className="exp-search-input-row">
              <Search size={18} color="#6a768b" aria-hidden="true" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search communication programs (e.g., Fluency, Interview, Public Speaking)..."
                className="exp-search-input"
              />
              <button
                type="button"
                className="exp-icon-btn"
                onClick={() => setSearchOpen(false)}
                aria-label="Close course search"
              >
                <X size={15} />
              </button>
            </div>

            <div className="exp-search-results">
              {filteredCourses.length === 0 ? (
                <p style={{ margin: '1rem', color: '#6a768b', fontSize: '0.92rem' }}>
                  No matching programs found. Try another keyword or book a personalized demo.
                </p>
              ) : (
                filteredCourses.map((course) => (
                  <Link
                    key={course.id}
                    to="/courses/$courseSlug"
                    params={{ courseSlug: course.id }}
                    className="exp-search-item"
                    onClick={() => setSearchOpen(false)}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{course.title}</div>
                      <div style={{ fontSize: '0.83rem', color: '#445066', marginTop: '0.2rem' }}>
                        {course.tagline || course.short}
                      </div>
                    </div>
                    <ArrowUpRight size={16} color="#1b4d89" aria-hidden="true" />
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
