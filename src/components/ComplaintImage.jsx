import { useEffect, useState } from 'react'
import { getComplaintImage } from '../api/ownerAuth'

export default function ComplaintImage({
  complaintId,
  imageUrl,
  alt,
  className = '',
  imageClassName = ''
}) {
  const [src, setSrc] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    let objectUrl

    setSrc(null)
    setFailed(false)

    if (/^https?:\/\//i.test(imageUrl || '')) {
      setSrc(imageUrl)
      return () => {
        active = false
      }
    }

    getComplaintImage(complaintId)
      .then(blob => {
        objectUrl = URL.createObjectURL(blob)
        if (active) {
          setSrc(objectUrl)
        } else {
          URL.revokeObjectURL(objectUrl)
        }
      })
      .catch(() => {
        if (active) setFailed(true)
      })

    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [complaintId, imageUrl])

  if (!src) {
    return (
      <div className={`${className} text-xs text-slate-500`} role="status">
        {failed ? 'Unable to load attached image.' : 'Loading attached image...'}
      </div>
    )
  }

  return (
    <a
      href={src}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      title="Click to view full image"
    >
      <img src={src} alt={alt} className={imageClassName} />
    </a>
  )
}
