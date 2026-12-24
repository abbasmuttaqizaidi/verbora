import { useEffect, useState } from 'react'

/**
 * Tracks browser tab visibility via the Page Visibility API.
 * SSR-safe: defaults to `true` during server rendering.
 */
export function usePageVisibility(): boolean {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    if (typeof document === 'undefined') return
    const sync = () => setIsVisible(document.visibilityState !== 'hidden')
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  return isVisible
}
