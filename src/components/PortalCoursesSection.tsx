import { useMemo, useState } from 'react'
import {
  AlertCircle,
  Check,
  Edit3,
  ExternalLink,
  Film,
  Layers,
  Link2,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Unlink,
  Upload,
  X,
} from 'lucide-react'
import { api } from '../api'
import { PortalCourse, PortalVideo } from '../types/database'
import { VerboraSmartVideoModal, VerboraVideoThumbnail } from './VerboraSmartVideoModal'

interface PortalCoursesSectionProps {
  courses: PortalCourse[]
  videos: PortalVideo[]
  r2Configured: boolean
  r2MissingKeys: string[]
  isLoading: boolean
  dbError: string | null
  onRefresh: () => Promise<void>
  onShowToast: (msg: string) => void
}

export function PortalCoursesSection({
  courses,
  videos,
  r2Configured,
  r2MissingKeys,
  isLoading,
  dbError,
  onRefresh,
  onShowToast,
}: PortalCoursesSectionProps) {
  const [newCourseName, setNewCourseName] = useState('')
  const [newCoursePartsCount, setNewCoursePartsCount] = useState('3')
  const [creatingCourse, setCreatingCourse] = useState(false)

  const [editingCourseId, setEditingCourseId] = useState<string | null>(null)
  const [editingCourseName, setEditingCourseName] = useState('')
  const [savingCourseId, setSavingCourseId] = useState<string | null>(null)
  const [confirmDeleteCourseId, setConfirmDeleteCourseId] = useState<string | null>(null)

  const [newPartByCourse, setNewPartByCourse] = useState<Record<string, string>>({})
  const [selectedVideoBySlot, setSelectedVideoBySlot] = useState<Record<string, string>>({})
  const [busySlotKey, setBusySlotKey] = useState<string | null>(null)
  const [busyVideoId, setBusyVideoId] = useState<string | null>(null)
  const [confirmDeleteVideoId, setConfirmDeleteVideoId] = useState<string | null>(null)
  const [previewVideo, setPreviewVideo] = useState<PortalVideo | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)

  // Add / Upload Video state
  const [videoInputMode, setVideoInputMode] = useState<'r2-upload' | 'url'>('r2-upload')
  const [newVideoName, setNewVideoName] = useState('')
  const [newVideoUrl, setNewVideoUrl] = useState('')
  const [selectedR2File, setSelectedR2File] = useState<File | null>(null)
  const [targetCourseForNewVideo, setTargetCourseForNewVideo] = useState('')
  const [targetPartForNewVideo, setTargetPartForNewVideo] = useState('1')
  const [uploadingToR2, setUploadingToR2] = useState(false)
  const [r2UploadProgress, setR2UploadProgress] = useState(0)
  const [savingNewVideo, setSavingNewVideo] = useState(false)

  const courseNameMap = useMemo(() => {
    const map = new Map<string, string>()
    courses.forEach(c => map.set(c.id, c.name))
    return map
  }, [courses])

  const mappedCount = useMemo(
    () => videos.filter(v => Boolean(v.course_id && v.part_no)).length,
    [videos]
  )
  const unassignedCount = videos.length - mappedCount

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newCourseName.trim()
    if (!trimmed) {
      setLocalError('Please enter a course name.')
      return
    }
    const parsedCount = Number(newCoursePartsCount)
    const partsCount =
      Number.isInteger(parsedCount) && parsedCount >= 1 && parsedCount <= 100
        ? parsedCount
        : 1

    setCreatingCourse(true)
    setLocalError(null)
    try {
      const res = await api.portalCourses.createPortalCourse({
        name: trimmed,
        partsCount,
      })
      if (!res.success) {
        setLocalError(res.error || 'Failed to create portal course.')
        return
      }
      setNewCourseName('')
      setNewCoursePartsCount('3')
      await onRefresh()
      onShowToast(`Course "${trimmed}" created with ${partsCount} part(s)!`)
    } finally {
      setCreatingCourse(false)
    }
  }

  const handleSaveCourseName = async (course: PortalCourse) => {
    const trimmed = editingCourseName.trim()
    if (!trimmed) {
      setLocalError('Course name cannot be empty.')
      return
    }
    setSavingCourseId(course.id)
    setLocalError(null)
    try {
      const res = await api.portalCourses.updatePortalCourse({
        courseId: course.id,
        name: trimmed,
        parts: course.parts,
      })
      if (!res.success) {
        setLocalError(res.error || 'Failed to update course name.')
        return
      }
      setEditingCourseId(null)
      await onRefresh()
      onShowToast('Course name updated.')
    } finally {
      setSavingCourseId(null)
    }
  }

  const handleAddPart = async (course: PortalCourse) => {
    const raw = newPartByCourse[course.id]
    const nextDefault =
      course.parts.length > 0 ? Math.max(...course.parts) + 1 : 1
    const partNo = raw !== undefined && raw.trim() !== '' ? Number(raw) : nextDefault

    if (!Number.isInteger(partNo) || partNo <= 0 || partNo > 500) {
      setLocalError('Part No must be a positive whole number (1 - 500).')
      return
    }
    if (course.parts.includes(partNo)) {
      setLocalError(`Part ${partNo} already exists in "${course.name}".`)
      return
    }

    setSavingCourseId(course.id)
    setLocalError(null)
    try {
      const nextParts = [...course.parts, partNo].sort((a, b) => a - b)
      const res = await api.portalCourses.updatePortalCourse({
        courseId: course.id,
        parts: nextParts,
      })
      if (!res.success) {
        setLocalError(res.error || 'Failed to add part.')
        return
      }
      setNewPartByCourse(prev => ({ ...prev, [course.id]: '' }))
      await onRefresh()
      onShowToast(`Part ${partNo} added to "${course.name}".`)
    } finally {
      setSavingCourseId(null)
    }
  }

  const handleRemovePart = async (course: PortalCourse, partNo: number) => {
    setSavingCourseId(course.id)
    setLocalError(null)
    try {
      const nextParts = course.parts.filter(p => p !== partNo)
      const res = await api.portalCourses.updatePortalCourse({
        courseId: course.id,
        parts: nextParts,
      })
      if (!res.success) {
        setLocalError(res.error || 'Failed to remove part.')
        return
      }
      await onRefresh()
      onShowToast(`Part ${partNo} removed from "${course.name}".`)
    } finally {
      setSavingCourseId(null)
    }
  }

  const handleDeleteCourse = async (course: PortalCourse) => {
    setSavingCourseId(course.id)
    setLocalError(null)
    try {
      const res = await api.portalCourses.deletePortalCourse(course.id)
      if (!res.success) {
        setLocalError(res.error || 'Failed to delete course.')
        return
      }
      setConfirmDeleteCourseId(null)
      await onRefresh()
      onShowToast(`Course "${course.name}" deleted (videos safely unmapped).`)
    } finally {
      setSavingCourseId(null)
    }
  }

  const handleMapVideo = async (courseId: string, partNo: number, explicitVideoId?: string) => {
    const slotKey = `${courseId}:${partNo}`
    const videoId = explicitVideoId || selectedVideoBySlot[slotKey]
    if (!videoId) {
      setLocalError('Select a video from portal_videos first.')
      return
    }

    setBusySlotKey(slotKey)
    setLocalError(null)
    try {
      const res = await api.portalCourses.mapVideoToCoursePart({
        videoId,
        courseId,
        partNo,
      })
      if (!res.success) {
        setLocalError(res.error || 'Failed to map video.')
        return
      }
      setSelectedVideoBySlot(prev => ({ ...prev, [slotKey]: '' }))
      await onRefresh()
      onShowToast(`Video mapped to Part ${partNo}.`)
    } finally {
      setBusySlotKey(null)
    }
  }

  const handleUnmapVideo = async (videoId: string) => {
    setBusyVideoId(videoId)
    setLocalError(null)
    try {
      const res = await api.portalCourses.unmapVideoFromCourse(videoId)
      if (!res.success) {
        setLocalError(res.error || 'Failed to unmap video.')
        return
      }
      await onRefresh()
      onShowToast('Video unmapped.')
    } finally {
      setBusyVideoId(null)
    }
  }

  const handleDeleteVideo = async (video: PortalVideo) => {
    setBusyVideoId(video.id)
    setLocalError(null)
    try {
      const res = await api.portalCourses.deletePortalVideo(video.id)
      if (!res.success) {
        setLocalError(res.error || 'Failed to delete video.')
        return
      }
      setConfirmDeleteVideoId(null)
      await onRefresh()
      onShowToast(`Video "${video.name}" deleted.`)
    } finally {
      setBusyVideoId(null)
    }
  }

  const handleCreateVideoByUrl = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = newVideoName.trim()
    const trimmedUrl = newVideoUrl.trim()
    if (!trimmedName || !trimmedUrl) {
      setLocalError('Please provide both Video Name and Video URL.')
      return
    }

    const courseId = targetCourseForNewVideo || null
    const partNo = courseId ? Number(targetPartForNewVideo) || 1 : null

    setSavingNewVideo(true)
    setLocalError(null)
    try {
      const res = await api.portalCourses.createPortalVideo({
        name: trimmedName,
        link: trimmedUrl,
        courseId,
        partNo,
      })
      if (!res.success) {
        setLocalError(res.error || 'Failed to save video.')
        return
      }
      setNewVideoName('')
      setNewVideoUrl('')
      await onRefresh()
      onShowToast(
        courseId
          ? `Video "${trimmedName}" saved & mapped to Part ${partNo}!`
          : `Video "${trimmedName}" added to portal_videos!`
      )
    } finally {
      setSavingNewVideo(false)
    }
  }

  const handleUploadR2Video = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedR2File) {
      setLocalError('Please choose a video file (.mp4, .webm, .mov) to upload.')
      return
    }
    const trimmedName =
      newVideoName.trim() || selectedR2File.name.replace(/\.[^.]+$/, '')

    const courseId = targetCourseForNewVideo || null
    const partNo = courseId ? Number(targetPartForNewVideo) || 1 : null

    setUploadingToR2(true)
    setR2UploadProgress(5)
    setLocalError(null)
    try {
      const uploadRes = await api.portalCourses.uploadVideoToCloudflareR2(
        selectedR2File,
        pct => setR2UploadProgress(pct)
      )
      if (!uploadRes.success || !uploadRes.data) {
        setLocalError(uploadRes.error || 'Failed to upload video to Cloudflare R2.')
        return
      }

      const saveRes = await api.portalCourses.createPortalVideo({
        name: trimmedName,
        link: uploadRes.data.publicUrl,
        courseId,
        partNo,
      })
      if (!saveRes.success) {
        setLocalError(
          saveRes.error ||
            `Uploaded to R2 (${uploadRes.data.publicUrl}), but failed to save DB row.`
        )
        return
      }

      setNewVideoName('')
      setSelectedR2File(null)
      setR2UploadProgress(0)
      await onRefresh()
      onShowToast(
        courseId
          ? `Uploaded to R2 & mapped to Part ${partNo}!`
          : `Uploaded "${trimmedName}" to Cloudflare R2!`
      )
    } finally {
      setUploadingToR2(false)
    }
  }

  return (
    <div className="portal-courses-root">
      <div className="admin-section-header">
        <div>
          <h2 className="admin-section-title">Portal Courses &amp; Video Mapping</h2>
          <p className="admin-section-subtitle">
            Create courses with Part Numbers and map existing videos from Supabase{' '}
            <code>public.portal_videos</code> onto each part.
          </p>
        </div>

        <button
          type="button"
          className="admin-icon-btn"
          onClick={onRefresh}
          disabled={isLoading}
        >
          <RefreshCw size={14} className={isLoading ? 'spin' : ''} />
          <span>{isLoading ? 'Syncing...' : 'Sync Portal DB'}</span>
        </button>
      </div>

      {(dbError || localError) && (
        <div className="admin-db-warning-banner" role="alert">
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flex: 1 }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2, color: '#d97706' }} />
            <div>
              <strong style={{ display: 'block', marginBottom: 2 }}>
                Portal Courses Notice
              </strong>
              <span>{localError || dbError}</span>
            </div>
          </div>
          {localError && (
            <button
              type="button"
              className="admin-icon-btn"
              onClick={() => setLocalError(null)}
            >
              <X size={13} />
              <span>Dismiss</span>
            </button>
          )}
        </div>
      )}

      {/* Quick KPI Strip */}
      <div className="portal-courses-stats-row">
        <div className="portal-courses-stat-pill">
          <Layers size={15} />
          <span>
            <strong>{courses.length}</strong> Course{courses.length === 1 ? '' : 's'}
          </span>
        </div>
        <div className="portal-courses-stat-pill">
          <Film size={15} />
          <span>
            <strong>{videos.length}</strong> Total Portal Video{videos.length === 1 ? '' : 's'}
          </span>
        </div>
        <div className="portal-courses-stat-pill is-mapped">
          <Link2 size={15} />
          <span>
            <strong>{mappedCount}</strong> Mapped
          </span>
        </div>
        <div className="portal-courses-stat-pill is-unassigned">
          <Unlink size={15} />
          <span>
            <strong>{unassignedCount}</strong> Unassigned
          </span>
        </div>
      </div>

      {/* Create New Course Card */}
      <form className="admin-trainer-card portal-create-course-card" onSubmit={handleCreateCourse}>
        <div className="portal-create-course-header">
          <div>
            <h3 className="portal-card-heading">Create New Portal Course</h3>
            <p className="portal-card-sub">
              Define a course name and how many parts (Part 1, Part 2, ...) you want to start with.
            </p>
          </div>
        </div>

        <div className="portal-create-course-fields">
          <div className="portal-field portal-field-grow">
            <label htmlFor="portal-course-name-input">Course Name</label>
            <input
              id="portal-course-name-input"
              type="text"
              value={newCourseName}
              onChange={e => setNewCourseName(e.target.value)}
              placeholder="e.g. Spoken English Foundations"
              disabled={creatingCourse}
            />
          </div>

          <div className="portal-field portal-field-parts">
            <label htmlFor="portal-course-parts-input">Initial Parts</label>
            <input
              id="portal-course-parts-input"
              type="number"
              min={1}
              max={100}
              value={newCoursePartsCount}
              onChange={e => setNewCoursePartsCount(e.target.value)}
              disabled={creatingCourse}
            />
          </div>

          <button
            type="submit"
            className="admin-trainer-save-btn portal-create-btn"
            disabled={creatingCourse || !newCourseName.trim()}
          >
            <Plus size={16} />
            <span>{creatingCourse ? 'Creating...' : 'Create Course'}</span>
          </button>
        </div>
      </form>

      {/* Add / Upload Video to portal_videos */}
      <section className="admin-trainer-card portal-add-video-card">
        <div className="portal-add-video-header">
          <div>
            <h3 className="portal-card-heading">Add Video to <code>portal_videos</code></h3>
            <p className="portal-card-sub">
              Upload an MP4/WebM straight to Cloudflare R2 (0% YouTube branding) or paste a direct video/R2 URL.
            </p>
          </div>

          <div className="portal-video-mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={videoInputMode === 'r2-upload'}
              className={`portal-mode-tab ${videoInputMode === 'r2-upload' ? 'is-active' : ''}`}
              onClick={() => setVideoInputMode('r2-upload')}
            >
              <Upload size={14} />
              <span>Upload to Cloudflare R2</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={videoInputMode === 'url'}
              className={`portal-mode-tab ${videoInputMode === 'url' ? 'is-active' : ''}`}
              onClick={() => setVideoInputMode('url')}
            >
              <Link2 size={14} />
              <span>Add by URL</span>
            </button>
          </div>
        </div>

        {videoInputMode === 'r2-upload' && !r2Configured && (
          <div className="portal-r2-setup-notice">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2, color: '#d97706' }} />
            <div>
              <strong>Cloudflare R2 credentials not configured yet</strong>
              <span>
                Add{' '}
                <code>
                  {(r2MissingKeys.length > 0
                    ? r2MissingKeys
                    : ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET_NAME', 'R2_PUBLIC_URL']
                  ).join(', ')}
                </code>{' '}
                to <code>.env.local</code> (and Vercel Env Vars), and enable CORS for{' '}
                <code>PUT</code> on your R2 bucket. Until then, you can still use{' '}
                <strong>Add by URL</strong>.
              </span>
            </div>
          </div>
        )}

        {videoInputMode === 'r2-upload' ? (
          <form className="portal-add-video-form" onSubmit={handleUploadR2Video}>
            <div className="portal-create-course-fields">
              <div className="portal-field portal-field-grow">
                <label htmlFor="portal-r2-video-name">Video Title</label>
                <input
                  id="portal-r2-video-name"
                  type="text"
                  value={newVideoName}
                  onChange={e => setNewVideoName(e.target.value)}
                  placeholder="e.g. Lesson 1 — Confidence Mindset"
                  disabled={uploadingToR2}
                />
              </div>

              <div className="portal-field portal-field-course-pick">
                <label htmlFor="portal-r2-course-pick">Map to Course (Optional)</label>
                <select
                  id="portal-r2-course-pick"
                  value={targetCourseForNewVideo}
                  onChange={e => setTargetCourseForNewVideo(e.target.value)}
                  disabled={uploadingToR2}
                  className="portal-select-input"
                >
                  <option value="">Save Unassigned</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {targetCourseForNewVideo && (
                <div className="portal-field portal-field-parts">
                  <label htmlFor="portal-r2-part-pick">Part No</label>
                  <input
                    id="portal-r2-part-pick"
                    type="number"
                    min={1}
                    max={500}
                    value={targetPartForNewVideo}
                    onChange={e => setTargetPartForNewVideo(e.target.value)}
                    disabled={uploadingToR2}
                  />
                </div>
              )}
            </div>

            <div className="portal-r2-upload-row">
              <label className={`portal-r2-file-picker ${uploadingToR2 ? 'is-disabled' : ''}`}>
                <Upload size={15} />
                <span>
                  {selectedR2File
                    ? `${selectedR2File.name} (${(selectedR2File.size / (1024 * 1024)).toFixed(1)} MB)`
                    : 'Choose Video File (.mp4, .webm, .mov)'}
                </span>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/*"
                  disabled={uploadingToR2}
                  onChange={e => {
                    const f = e.target.files?.[0] || null
                    setSelectedR2File(f)
                    if (f && !newVideoName.trim()) {
                      setNewVideoName(f.name.replace(/\.[^.]+$/, ''))
                    }
                  }}
                  style={{ display: 'none' }}
                />
              </label>

              <button
                type="submit"
                className="admin-trainer-save-btn portal-create-btn"
                disabled={!r2Configured || !selectedR2File || uploadingToR2}
              >
                <Upload size={15} />
                <span>
                  {uploadingToR2 ? `Uploading ${r2UploadProgress}%...` : 'Upload to R2 & Save'}
                </span>
              </button>
            </div>

            {uploadingToR2 && (
              <div className="portal-r2-progress-wrap" aria-label="Upload progress">
                <div
                  className="portal-r2-progress-fill"
                  style={{ width: `${r2UploadProgress}%` }}
                />
              </div>
            )}
          </form>
        ) : (
          <form className="portal-add-video-form" onSubmit={handleCreateVideoByUrl}>
            <div className="portal-create-course-fields">
              <div className="portal-field portal-field-grow">
                <label htmlFor="portal-url-video-name">Video Title</label>
                <input
                  id="portal-url-video-name"
                  type="text"
                  value={newVideoName}
                  onChange={e => setNewVideoName(e.target.value)}
                  placeholder="e.g. Lesson 1 — Intro"
                  disabled={savingNewVideo}
                />
              </div>

              <div className="portal-field portal-field-grow">
                <label htmlFor="portal-url-video-link">R2 / Direct MP4 / Video Link</label>
                <input
                  id="portal-url-video-link"
                  type="url"
                  value={newVideoUrl}
                  onChange={e => setNewVideoUrl(e.target.value)}
                  placeholder="https://pub-xxxx.r2.dev/portal-videos/lesson-1.mp4"
                  disabled={savingNewVideo}
                />
              </div>

              <div className="portal-field portal-field-course-pick">
                <label htmlFor="portal-url-course-pick">Map to Course (Optional)</label>
                <select
                  id="portal-url-course-pick"
                  value={targetCourseForNewVideo}
                  onChange={e => setTargetCourseForNewVideo(e.target.value)}
                  disabled={savingNewVideo}
                  className="portal-select-input"
                >
                  <option value="">Save Unassigned</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {targetCourseForNewVideo && (
                <div className="portal-field portal-field-parts">
                  <label htmlFor="portal-url-part-pick">Part No</label>
                  <input
                    id="portal-url-part-pick"
                    type="number"
                    min={1}
                    max={500}
                    value={targetPartForNewVideo}
                    onChange={e => setTargetPartForNewVideo(e.target.value)}
                    disabled={savingNewVideo}
                  />
                </div>
              )}

              <button
                type="submit"
                className="admin-trainer-save-btn portal-create-btn"
                disabled={savingNewVideo || !newVideoName.trim() || !newVideoUrl.trim()}
              >
                <Plus size={16} />
                <span>{savingNewVideo ? 'Saving...' : 'Save Video'}</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Courses List */}
      {isLoading && courses.length === 0 ? (
        <div className="admin-trainer-card" style={{ padding: 28, textAlign: 'center', color: '#64748b' }}>
          Loading portal courses &amp; videos...
        </div>
      ) : courses.length === 0 ? (
        <div className="admin-trainer-card portal-empty-card">
          <Layers size={28} color="#94a3b8" />
          <h3>No Portal Courses Yet</h3>
          <p>
            Create your first course above, then map videos from <code>portal_videos</code> onto its Part Numbers.
          </p>
        </div>
      ) : (
        <div className="portal-courses-list">
          {courses.map(course => {
            const courseVideos = videos.filter(v => v.course_id === course.id)
            const isEditingName = editingCourseId === course.id
            const isSavingCourse = savingCourseId === course.id
            const nextPartSuggestion =
              course.parts.length > 0 ? Math.max(...course.parts) + 1 : 1

            return (
              <section key={course.id} className="admin-trainer-card portal-course-card">
                <div className="portal-course-card-top">
                  <div className="portal-course-title-wrap">
                    {isEditingName ? (
                      <div className="portal-course-rename-row">
                        <input
                          type="text"
                          value={editingCourseName}
                          onChange={e => setEditingCourseName(e.target.value)}
                          className="portal-rename-input"
                          disabled={isSavingCourse}
                        />
                        <button
                          type="button"
                          className="admin-icon-btn"
                          onClick={() => handleSaveCourseName(course)}
                          disabled={isSavingCourse}
                        >
                          <Check size={14} />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn"
                          onClick={() => setEditingCourseId(null)}
                          disabled={isSavingCourse}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="portal-course-heading-row">
                        <h3 className="portal-course-name">{course.name}</h3>
                        <button
                          type="button"
                          className="portal-inline-icon-btn"
                          title="Rename course"
                          onClick={() => {
                            setEditingCourseId(course.id)
                            setEditingCourseName(course.name)
                          }}
                        >
                          <Edit3 size={14} />
                        </button>
                      </div>
                    )}

                    <div className="portal-course-meta-row">
                      <span className="portal-meta-badge">
                        {course.parts.length} Part{course.parts.length === 1 ? '' : 's'}
                      </span>
                      <span className="portal-meta-badge is-blue">
                        {courseVideos.length} Mapped Video{courseVideos.length === 1 ? '' : 's'}
                      </span>
                      <code className="portal-course-id-chip" title={`Course ID: ${course.id}`}>
                        id: {course.id.slice(0, 8)}...
                      </code>
                    </div>
                  </div>

                  <div className="portal-course-actions">
                    <div className="portal-add-part-group">
                      <input
                        type="number"
                        min={1}
                        max={500}
                        placeholder={`Part ${nextPartSuggestion}`}
                        value={newPartByCourse[course.id] ?? ''}
                        onChange={e =>
                          setNewPartByCourse(prev => ({ ...prev, [course.id]: e.target.value }))
                        }
                        className="portal-part-no-input"
                        disabled={isSavingCourse}
                      />
                      <button
                        type="button"
                        className="admin-icon-btn"
                        onClick={() => handleAddPart(course)}
                        disabled={isSavingCourse}
                      >
                        <Plus size={14} />
                        <span>Add Part</span>
                      </button>
                    </div>

                    {confirmDeleteCourseId === course.id ? (
                      <div className="portal-delete-confirm">
                        <span>Delete?</span>
                        <button
                          type="button"
                          className="portal-btn-danger"
                          onClick={() => handleDeleteCourse(course)}
                          disabled={isSavingCourse}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn"
                          onClick={() => setConfirmDeleteCourseId(null)}
                          disabled={isSavingCourse}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="admin-icon-btn portal-delete-trigger"
                        onClick={() => setConfirmDeleteCourseId(course.id)}
                        disabled={isSavingCourse}
                        title="Delete course (mapped videos will become unassigned)"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Parts Grid */}
                {course.parts.length === 0 ? (
                  <div className="portal-no-parts-note">
                    No parts yet. Use <strong>Add Part</strong> above to add Part 1, Part 2, etc.
                  </div>
                ) : (
                  <div className="portal-parts-list">
                    {course.parts.map(partNo => {
                      const slotKey = `${course.id}:${partNo}`
                      const partVideos = courseVideos.filter(v => v.part_no === partNo)
                      const selectedVideoId = selectedVideoBySlot[slotKey] || ''
                      const isSlotBusy = busySlotKey === slotKey

                      return (
                        <div key={partNo} className="portal-part-row">
                          <div className="portal-part-row-header">
                            <div className="portal-part-badge-group">
                              <span className="portal-part-badge">Part {partNo}</span>
                              <span className="portal-part-video-count">
                                {partVideos.length === 0
                                  ? 'No video mapped'
                                  : `${partVideos.length} video${partVideos.length === 1 ? '' : 's'} mapped`}
                              </span>
                            </div>

                            <button
                              type="button"
                              className="portal-inline-icon-btn is-danger"
                              title={`Remove Part ${partNo} from ${course.name}`}
                              onClick={() => handleRemovePart(course, partNo)}
                              disabled={isSavingCourse}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>

                          {/* Mapped videos in this part */}
                          {partVideos.length > 0 && (
                            <div className="portal-mapped-videos-list">
                              {partVideos.map(video => (
                                <div key={video.id} className="portal-mapped-video-item">
                                  <div className="portal-mapped-video-info">
                                    <VerboraVideoThumbnail
                                      title={video.name}
                                      link={video.link}
                                      compact
                                      onPlay={() => setPreviewVideo(video)}
                                    />
                                    <div>
                                      <div className="portal-video-title">{video.name}</div>
                                      <a
                                        href={video.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="portal-video-link"
                                      >
                                        <span>{video.link}</span>
                                        <ExternalLink size={11} />
                                      </a>
                                    </div>
                                  </div>

                                  <div className="portal-mapped-video-controls">
                                    <button
                                      type="button"
                                      className="admin-icon-btn portal-preview-btn"
                                      onClick={() => setPreviewVideo(video)}
                                      title={`Preview ${video.name}`}
                                    >
                                      <Play size={13} />
                                      <span>Preview</span>
                                    </button>

                                    {course.parts.length > 1 && (
                                      <select
                                        aria-label={`Move ${video.name} to another part`}
                                        className="portal-move-part-select"
                                        value={String(partNo)}
                                        disabled={isSlotBusy || busyVideoId === video.id}
                                        onChange={e => {
                                          const targetPart = Number(e.target.value)
                                          if (targetPart && targetPart !== partNo) {
                                            void handleMapVideo(course.id, targetPart, video.id)
                                          }
                                        }}
                                      >
                                        {course.parts.map(p => (
                                          <option key={p} value={p}>
                                            Part {p}
                                          </option>
                                        ))}
                                      </select>
                                    )}

                                    <button
                                      type="button"
                                      className="admin-icon-btn portal-unmap-btn"
                                      onClick={() => handleUnmapVideo(video.id)}
                                      disabled={busyVideoId === video.id}
                                      title="Unmap video from this part"
                                    >
                                      <Unlink size={13} />
                                      <span>
                                        {busyVideoId === video.id ? 'Removing...' : 'Unmap'}
                                      </span>
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Video Picker for this Part */}
                          <div className="portal-map-picker-row">
                            <select
                              aria-label={`Select video for ${course.name} Part ${partNo}`}
                              className="portal-video-select"
                              value={selectedVideoId}
                              onChange={e =>
                                setSelectedVideoBySlot(prev => ({
                                  ...prev,
                                  [slotKey]: e.target.value,
                                }))
                              }
                              disabled={isSlotBusy || videos.length === 0}
                            >
                              <option value="">
                                {videos.length === 0
                                  ? 'No videos found in portal_videos table'
                                  : '-- Select a video from portal_videos to map --'}
                              </option>
                              {videos.map(v => {
                                const assignedCourseName = v.course_id
                                  ? courseNameMap.get(v.course_id) || 'Unknown Course'
                                  : null
                                const statusLabel =
                                  v.course_id && v.part_no
                                    ? v.course_id === course.id && v.part_no === partNo
                                      ? 'Already in this part'
                                      : `Currently: ${assignedCourseName} · Part ${v.part_no}`
                                    : 'Unassigned'

                                return (
                                  <option
                                    key={v.id}
                                    value={v.id}
                                    disabled={v.course_id === course.id && v.part_no === partNo}
                                  >
                                    {v.name} ({statusLabel})
                                  </option>
                                )
                              })}
                            </select>

                            <button
                              type="button"
                              className="admin-icon-btn portal-preview-btn"
                              disabled={!selectedVideoId}
                              onClick={() => {
                                const found = videos.find(v => v.id === selectedVideoId)
                                if (found) setPreviewVideo(found)
                              }}
                              title="Preview selected video before mapping"
                            >
                              <Play size={13} />
                              <span>Preview</span>
                            </button>

                            <button
                              type="button"
                              className="portal-map-btn"
                              disabled={!selectedVideoId || isSlotBusy}
                              onClick={() => handleMapVideo(course.id, partNo)}
                            >
                              <Link2 size={14} />
                              <span>{isSlotBusy ? 'Mapping...' : 'Map Video'}</span>
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}

      {/* Existing portal_videos Inventory */}
      <section className="admin-trainer-card portal-videos-inventory-card">
        <div className="portal-inventory-header">
          <div>
            <h3 className="portal-card-heading">
              Existing Videos in <code>portal_videos</code> ({videos.length})
            </h3>
            <p className="portal-card-sub">
              Live list of all video records available in Supabase to map onto course parts.
            </p>
          </div>
        </div>

        {videos.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>
            No video rows found in <code>public.portal_videos</code>.
          </p>
        ) : (
          <div className="portal-inventory-list">
            {videos.map(v => {
              const mappedCourseName = v.course_id ? courseNameMap.get(v.course_id) : null
              return (
                <div key={v.id} className="portal-inventory-row">
                  <div className="portal-mapped-video-info">
                    <VerboraVideoThumbnail
                      title={v.name}
                      link={v.link}
                      compact
                      onPlay={() => setPreviewVideo(v)}
                    />
                    <div>
                      <div className="portal-video-title">{v.name}</div>
                      <a
                        href={v.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="portal-video-link"
                      >
                        <span>{v.link}</span>
                        <ExternalLink size={11} />
                      </a>
                    </div>
                  </div>

                  <div className="portal-inventory-status">
                    <button
                      type="button"
                      className="admin-icon-btn portal-preview-btn"
                      onClick={() => setPreviewVideo(v)}
                      title={`Preview ${v.name}`}
                    >
                      <Play size={13} />
                      <span>Preview</span>
                    </button>

                    {mappedCourseName && v.part_no ? (
                      <>
                        <span className="portal-status-pill is-assigned">
                          {mappedCourseName} · Part {v.part_no}
                        </span>
                        <button
                          type="button"
                          className="admin-icon-btn portal-unmap-btn"
                          onClick={() => handleUnmapVideo(v.id)}
                          disabled={busyVideoId === v.id}
                        >
                          <Unlink size={13} />
                          <span>Unmap</span>
                        </button>
                      </>
                    ) : (
                      <span className="portal-status-pill is-unassigned">Unassigned</span>
                    )}

                    {confirmDeleteVideoId === v.id ? (
                      <div className="portal-delete-confirm">
                        <button
                          type="button"
                          className="portal-btn-danger"
                          onClick={() => handleDeleteVideo(v)}
                          disabled={busyVideoId === v.id}
                        >
                          {busyVideoId === v.id ? 'Deleting...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn"
                          onClick={() => setConfirmDeleteVideoId(null)}
                          disabled={busyVideoId === v.id}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="admin-icon-btn portal-delete-trigger"
                        onClick={() => setConfirmDeleteVideoId(v.id)}
                        disabled={busyVideoId === v.id}
                        title="Delete video from portal_videos (and R2 if hosted on R2)"
                      >
                        <Trash2 size={13} />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* VERBORA Smart Facade Video Modal (lazy-loads player + shows Enrolment CTA on end) */}
      <VerboraSmartVideoModal
        open={Boolean(previewVideo)}
        title={previewVideo?.name || ''}
        link={previewVideo?.link || ''}
        courseBadge={
          previewVideo?.course_id && previewVideo?.part_no
            ? `${courseNameMap.get(previewVideo.course_id) || 'Course'} · Part ${previewVideo.part_no}`
            : null
        }
        onClose={() => setPreviewVideo(null)}
      />
    </div>
  )
}
