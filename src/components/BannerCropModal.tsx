import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, Move, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react'

export const COURSE_BANNER_WIDTH = 1600
export const COURSE_BANNER_HEIGHT = 500
export const COURSE_BANNER_ASPECT = COURSE_BANNER_WIDTH / COURSE_BANNER_HEIGHT

export const COURSE_COVER_WIDTH = 1000
export const COURSE_COVER_HEIGHT = 1000

interface BannerCropModalProps {
  open: boolean
  file: File | null
  courseTitle?: string
  headingLabel?: string
  aspectLabel?: string
  destinationLabel?: string
  previewHeading?: string
  outputFileSuffix?: string
  minRecommendedWidth?: number
  outputWidth?: number
  outputHeight?: number
  onCancel: () => void
  onConfirm: (croppedFile: File) => void | Promise<void>
}

interface Offset {
  x: number
  y: number
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

/**
 * Interactive spotlight-frame cropper that fits a fixed-aspect frame inside the workspace
 * for any output aspect ratio (e.g. 1:1 course card covers or 16:5 full-width banners).
 */
export const BannerCropModal: React.FC<BannerCropModalProps> = ({
  open,
  file,
  courseTitle = 'Course',
  headingLabel = 'Crop Course Banner',
  aspectLabel = '16:5 widescreen',
  destinationLabel = 'course page',
  previewHeading = 'Saved Image Preview',
  outputFileSuffix = 'banner',
  minRecommendedWidth = 1000,
  outputWidth = COURSE_BANNER_WIDTH,
  outputHeight = COURSE_BANNER_HEIGHT,
  onCancel,
  onConfirm,
}) => {
  const workspaceRef = useRef<HTMLDivElement | null>(null)
  const previewRef = useRef<HTMLDivElement | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const dragStateRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    originX: number
    originY: number
  } | null>(null)

  const [objectUrl, setObjectUrl] = useState<string>('')
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [workspaceSize, setWorkspaceSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [previewWidth, setPreviewWidth] = useState<number>(0)
  const [zoom, setZoom] = useState<number>(1)
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 })
  const [dragging, setDragging] = useState<boolean>(false)
  const [exporting, setExporting] = useState<boolean>(false)
  const [cropError, setCropError] = useState<string | null>(null)

  const targetAspect = outputWidth / outputHeight

  useEffect(() => {
    if (!open || !file) {
      setObjectUrl('')
      setNaturalSize({ w: 0, h: 0 })
      setZoom(1)
      setOffset({ x: 0, y: 0 })
      setCropError(null)
      setExporting(false)
      return
    }

    const url = URL.createObjectURL(file)
    setObjectUrl(url)
    setNaturalSize({ w: 0, h: 0 })
    setZoom(1)
    setOffset({ x: 0, y: 0 })
    setCropError(null)
    setExporting(false)

    return () => {
      URL.revokeObjectURL(url)
    }
  }, [open, file])

  useEffect(() => {
    if (!open || !file) return

    const syncSizes = () => {
      const wsEl = workspaceRef.current
      const pvEl = previewRef.current
      if (wsEl) {
        const wsRect = wsEl.getBoundingClientRect()
        if (wsRect.width > 0 && wsRect.height > 0) {
          setWorkspaceSize({ w: wsRect.width, h: wsRect.height })
        }
      }
      if (pvEl) {
        const pvRect = pvEl.getBoundingClientRect()
        if (pvRect.width > 0) {
          setPreviewWidth(pvRect.width)
        }
      }
    }

    syncSizes()
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(syncSizes)
      if (workspaceRef.current) ro.observe(workspaceRef.current)
      if (previewRef.current) ro.observe(previewRef.current)
      return () => ro.disconnect()
    }
    window.addEventListener('resize', syncSizes)
    return () => window.removeEventListener('resize', syncSizes)
  }, [open, file, outputWidth, outputHeight])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !exporting) {
        onCancel()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, exporting, onCancel])

  // Compute definite frame pixel box inside workspace so even 1:1 square frames fit with dim padding
  const frameSize = useMemo(() => {
    if (!workspaceSize.w || !workspaceSize.h) {
      return { w: 0, h: 0 }
    }
    const maxW = workspaceSize.w * 0.86
    const maxH = workspaceSize.h * 0.84
    let w = maxW
    let h = w / targetAspect
    if (h > maxH) {
      h = maxH
      w = h * targetAspect
    }
    return { w: Math.round(w), h: Math.round(h) }
  }, [workspaceSize.w, workspaceSize.h, targetAspect])

  const getGeometry = useCallback(
    (targetZoom: number, targetOffset: Offset) => {
      if (
        !naturalSize.w ||
        !naturalSize.h ||
        !frameSize.w ||
        !frameSize.h ||
        !workspaceSize.w ||
        !workspaceSize.h
      ) {
        return {
          displayScale: 1,
          renderedWidth: 0,
          renderedHeight: 0,
          wsImgLeft: 0,
          wsImgTop: 0,
          frameImgLeft: 0,
          frameImgTop: 0,
          clampedOffset: { x: 0, y: 0 },
        }
      }

      const coverScale = Math.max(frameSize.w / naturalSize.w, frameSize.h / naturalSize.h)
      const displayScale = coverScale * targetZoom
      const renderedWidth = naturalSize.w * displayScale
      const renderedHeight = naturalSize.h * displayScale

      const maxOffsetX = Math.max(0, (renderedWidth - frameSize.w) / 2)
      const maxOffsetY = Math.max(0, (renderedHeight - frameSize.h) / 2)
      const clampedOffset = {
        x: clamp(targetOffset.x, -maxOffsetX, maxOffsetX),
        y: clamp(targetOffset.y, -maxOffsetY, maxOffsetY),
      }

      const wsImgLeft = workspaceSize.w / 2 + clampedOffset.x - renderedWidth / 2
      const wsImgTop = workspaceSize.h / 2 + clampedOffset.y - renderedHeight / 2
      const frameImgLeft = frameSize.w / 2 + clampedOffset.x - renderedWidth / 2
      const frameImgTop = frameSize.h / 2 + clampedOffset.y - renderedHeight / 2

      return {
        displayScale,
        renderedWidth,
        renderedHeight,
        wsImgLeft,
        wsImgTop,
        frameImgLeft,
        frameImgTop,
        clampedOffset,
      }
    },
    [naturalSize, frameSize.w, frameSize.h, workspaceSize.w, workspaceSize.h]
  )

  const geometry = getGeometry(zoom, offset)

  const handleZoomChange = (nextZoomRaw: number) => {
    const nextZoom = clamp(Number(nextZoomRaw.toFixed(2)), 1, 3)
    const nextGeo = getGeometry(nextZoom, offset)
    setZoom(nextZoom)
    setOffset(nextGeo.clampedOffset)
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!naturalSize.w || exporting) return
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Ignore synthetic or non-capturable pointer events
    }
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: geometry.clampedOffset.x,
      originY: geometry.clampedOffset.y,
    }
    setDragging(true)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY
    const nextGeo = getGeometry(zoom, { x: drag.originX + dx, y: drag.originY + dy })
    setOffset(nextGeo.clampedOffset)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (drag && drag.pointerId === e.pointerId) {
      dragStateRef.current = null
      setDragging(false)
    }
  }

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!naturalSize.w || exporting) return
    e.preventDefault()
    const step = e.deltaY < 0 ? 0.08 : -0.08
    handleZoomChange(zoom + step)
  }

  const handleConfirmCrop = async () => {
    const imgEl = imgRef.current
    if (!imgEl || !naturalSize.w || !naturalSize.h || !frameSize.w || !frameSize.h || exporting) {
      return
    }
    setExporting(true)
    setCropError(null)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = outputWidth
      canvas.height = outputHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        throw new Error('Browser canvas unavailable for image cropping.')
      }

      const sx = -geometry.frameImgLeft / geometry.displayScale
      const sy = -geometry.frameImgTop / geometry.displayScale
      const sw = frameSize.w / geometry.displayScale
      const sh = frameSize.h / geometry.displayScale

      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.fillStyle = '#041634'
      ctx.fillRect(0, 0, outputWidth, outputHeight)
      ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, outputWidth, outputHeight)

      const encodeBlob = (mime: string, quality: number) =>
        new Promise<Blob | null>(resolve => canvas.toBlob(resolve, mime, quality))

      let blob = await encodeBlob('image/webp', 0.9)
      let ext = 'webp'
      let mimeType = 'image/webp'
      if (!blob) {
        blob = await encodeBlob('image/jpeg', 0.92)
        ext = 'jpg'
        mimeType = 'image/jpeg'
      }
      if (!blob) {
        throw new Error('Could not encode cropped image.')
      }

      const safeBase = (file?.name || `course-${outputFileSuffix}`)
        .replace(/\.[^/.]+$/, '')
        .replace(/[^a-z0-9-_]+/gi, '-')
        .toLowerCase()
      const croppedFile = new File([blob], `${safeBase || 'course'}-${outputFileSuffix}.${ext}`, {
        type: mimeType,
      })

      await onConfirm(croppedFile)
    } catch (err: any) {
      setCropError(err?.message || 'Failed to crop image.')
    } finally {
      setExporting(false)
    }
  }

  if (!open || !file) return null

  const aspectRatioCss = `${outputWidth} / ${outputHeight}`
  const isLowRes = naturalSize.w > 0 && naturalSize.w < minRecommendedWidth
  const previewScale = frameSize.w > 0 && previewWidth > 0 ? previewWidth / frameSize.w : 1
  const previewBoxMaxWidth = Math.min(240, Math.max(96, Math.round(108 * targetAspect)))

  return (
    <div
      className="banner-crop-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="banner-crop-modal-title"
      onClick={() => {
        if (!exporting) onCancel()
      }}
    >
      <div className="banner-crop-modal" onClick={e => e.stopPropagation()}>
        <div className="banner-crop-modal-header">
          <div>
            <h3 id="banner-crop-modal-title">
              {headingLabel} ({courseTitle})
            </h3>
            <p className="banner-crop-subtitle">
              Move &amp; zoom your image inside the fixed frame. Only the bright area inside the{' '}
              <strong>
                {outputWidth} × {outputHeight} px
              </strong>{' '}
              ({aspectLabel}) frame will be saved and shown on {destinationLabel}.
            </p>
          </div>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onCancel}
            disabled={exporting}
            aria-label="Close image cropper"
          >
            <X size={18} />
          </button>
        </div>

        <div className="banner-crop-body">
          {/* Interactive spotlight workspace: surrounding photo stays visible dimmed outside the definite frame */}
          <div
            ref={workspaceRef}
            className={`banner-crop-workspace${dragging ? ' is-dragging' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
          >
            {objectUrl && (
              <img
                ref={imgRef}
                src={objectUrl}
                alt="Adjust course image crop"
                draggable={false}
                onLoad={e => {
                  const img = e.currentTarget
                  setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight })
                  setZoom(1)
                  setOffset({ x: 0, y: 0 })
                }}
                style={{
                  position: 'absolute',
                  left: `${geometry.wsImgLeft}px`,
                  top: `${geometry.wsImgTop}px`,
                  width: geometry.renderedWidth ? `${geometry.renderedWidth}px` : '100%',
                  height: geometry.renderedHeight ? `${geometry.renderedHeight}px` : '100%',
                  maxWidth: 'none',
                  maxHeight: 'none',
                  userSelect: 'none',
                  pointerEvents: 'none',
                }}
              />
            )}

            <div
              className="banner-crop-frame"
              style={
                frameSize.w > 0 && frameSize.h > 0
                  ? { width: `${frameSize.w}px`, height: `${frameSize.h}px` }
                  : { aspectRatio: aspectRatioCss }
              }
              aria-hidden="true"
            >
              <span className="banner-crop-corner tl" />
              <span className="banner-crop-corner tr" />
              <span className="banner-crop-corner bl" />
              <span className="banner-crop-corner br" />
              <span className="banner-crop-size-badge">
                {outputWidth} × {outputHeight} px
              </span>
              <span className="banner-crop-pill">
                <Move size={13} />
                Drag image in frame
              </span>
            </div>
          </div>

          <div className="banner-crop-controls">
            <div className="banner-crop-zoom-group">
              <button
                type="button"
                className="banner-crop-icon-btn"
                onClick={() => handleZoomChange(zoom - 0.15)}
                disabled={zoom <= 1 || exporting}
                title="Zoom out"
                aria-label="Zoom out"
              >
                <ZoomOut size={16} />
              </button>
              <label className="banner-crop-slider-label" htmlFor="banner-crop-zoom-range">
                <span>Zoom</span>
                <strong>{zoom.toFixed(2)}×</strong>
              </label>
              <input
                id="banner-crop-zoom-range"
                type="range"
                min={1}
                max={3}
                step={0.02}
                value={zoom}
                disabled={exporting || !naturalSize.w}
                onChange={e => handleZoomChange(Number(e.target.value))}
                className="banner-crop-slider"
              />
              <button
                type="button"
                className="banner-crop-icon-btn"
                onClick={() => handleZoomChange(zoom + 0.15)}
                disabled={zoom >= 3 || exporting}
                title="Zoom in"
                aria-label="Zoom in"
              >
                <ZoomIn size={16} />
              </button>
            </div>

            <button
              type="button"
              className="banner-crop-reset-btn"
              onClick={() => {
                setZoom(1)
                setOffset({ x: 0, y: 0 })
              }}
              disabled={exporting}
            >
              <RotateCcw size={14} />
              Reset Frame
            </button>
          </div>

          {/* Live preview of ONLY the exact part inside the crop frame */}
          <div className="banner-crop-result-preview-row">
            <div className="banner-crop-result-copy">
              <strong>{previewHeading}</strong>
              <span>
                Only the cropped part inside the frame ({outputWidth} × {outputHeight} px) will be
                shown on {destinationLabel} after saving.
              </span>
              <span className="banner-crop-source-info">
                Original image: {naturalSize.w || '—'} × {naturalSize.h || '—'} px
              </span>
            </div>

            <div
              ref={previewRef}
              className="banner-crop-result-box"
              style={{
                width: `${previewBoxMaxWidth}px`,
                aspectRatio: aspectRatioCss,
              }}
            >
              {objectUrl && naturalSize.w > 0 && previewWidth > 0 && (
                <img
                  src={objectUrl}
                  alt="Final cropped preview"
                  draggable={false}
                  style={{
                    position: 'absolute',
                    left: `${geometry.frameImgLeft * previewScale}px`,
                    top: `${geometry.frameImgTop * previewScale}px`,
                    width: `${geometry.renderedWidth * previewScale}px`,
                    height: `${geometry.renderedHeight * previewScale}px`,
                    maxWidth: 'none',
                    maxHeight: 'none',
                    userSelect: 'none',
                    pointerEvents: 'none',
                  }}
                />
              )}
            </div>
          </div>

          {isLowRes && (
            <p className="banner-crop-warn">
              Tip: Source image width is {naturalSize.w}px. Images at least {minRecommendedWidth}px wide
              look sharpest.
            </p>
          )}
          {cropError && <p className="banner-crop-error">{cropError}</p>}
        </div>

        <div className="banner-crop-actions">
          <button
            type="button"
            className="banner-crop-btn-cancel"
            onClick={onCancel}
            disabled={exporting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="banner-crop-btn-save"
            onClick={handleConfirmCrop}
            disabled={exporting || !naturalSize.w}
          >
            <Check size={16} />
            <span>{exporting ? 'Cropping & Uploading...' : 'Apply Crop & Upload'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
