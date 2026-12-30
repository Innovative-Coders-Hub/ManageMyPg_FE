import { useEffect, useState } from 'react'
import api, { API_BASE_URL, getFullImageUrl } from '../api/api'

const blobCache = new Map()
const MAX_CACHE_ENTRIES = 120

export function clearAuthImageCache() {
  for (const url of blobCache.values()) {
    URL.revokeObjectURL(url)
  }
  blobCache.clear()
}

export default function AuthImage({ src, alt = '', className = '', fallback = null, ...imgProps }) {
  const fullUrl = src ? getFullImageUrl(src) : null
  const isProtected = Boolean(
    fullUrl &&
      (fullUrl.includes('/uploads/profiles/') ||
        fullUrl.includes('/uploads/complaints/') ||
        fullUrl.includes('/api/files/'))
  )

  const [resolvedSrc, setResolvedSrc] = useState(() => {
    if (!fullUrl) return null
    if (!isProtected) return fullUrl
    return blobCache.get(fullUrl) || null
  })
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    setFailed(false)

    if (!fullUrl) {
      setResolvedSrc(null)
      return () => {
        active = false
      }
    }

    if (!isProtected) {
      setResolvedSrc(fullUrl)
      return () => {
        active = false
      }
    }

    const cached = blobCache.get(fullUrl)
    if (cached) {
      setResolvedSrc(cached)
      return () => {
        active = false
      }
    }

    const base = API_BASE_URL.replace(/\/$/, '')
    const requestUrl =
      base && fullUrl.startsWith(`${base}/`)
        ? fullUrl.slice(base.length)
        : fullUrl

    api
      .get(requestUrl, { responseType: 'blob' })
      .then(res => {
        const objectUrl = URL.createObjectURL(res.data)
        if (blobCache.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = blobCache.keys().next().value
          const oldestUrl = blobCache.get(oldestKey)
          if (oldestUrl) URL.revokeObjectURL(oldestUrl)
          blobCache.delete(oldestKey)
        }
        blobCache.set(fullUrl, objectUrl)
        if (active) setResolvedSrc(objectUrl)
      })
      .catch(() => {
        if (active) {
          setResolvedSrc(null)
          setFailed(true)
        }
      })

    return () => {
      active = false
    }
  }, [fullUrl, isProtected])

  if (!resolvedSrc || failed) {
    return fallback
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
      {...imgProps}
    />
  )
}
