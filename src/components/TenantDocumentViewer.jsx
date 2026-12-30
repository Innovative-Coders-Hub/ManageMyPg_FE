import { useEffect, useState } from 'react'
import { getTenantDocument } from '../api/ownerAuth'
import AuthImage from './AuthImage'

export default function TenantDocumentViewer({
  documentId,
  documentUrl,
  title = 'Document',
  className = '',
  iframeClassName = 'w-full h-[60vh] rounded-xl border border-slate-200 bg-white',
  imageClassName = 'max-h-[60vh] rounded-xl object-contain border border-slate-200 bg-white shadow-sm'
}) {
  const [src, setSrc] = useState(null)
  const [isPdf, setIsPdf] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    let objectUrl

    setSrc(null)
    setFailed(false)
    const hintPdf = String(documentUrl || '').toLowerCase().endsWith('.pdf')
    setIsPdf(hintPdf)

    if (!documentId && /^https?:\/\//i.test(documentUrl || '')) {
      setSrc(documentUrl)
      return () => {
        active = false
      }
    }

    if (!documentId) {
      if (!documentUrl || hintPdf) {
        setFailed(true)
      }
      return () => {
        active = false
      }
    }

    getTenantDocument(documentId)
      .then(blob => {
        objectUrl = URL.createObjectURL(blob)
        if (active) {
          setIsPdf(hintPdf || blob?.type === 'application/pdf')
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
  }, [documentId, documentUrl])

  if (!documentId && documentUrl && !isPdf) {
    return (
      <AuthImage
        src={documentUrl}
        alt={title}
        className={imageClassName}
        fallback={
          <div className={`${className} text-xs font-semibold text-slate-500 py-8`} role="status">
            Unable to load document.
          </div>
        }
      />
    )
  }

  if (!src) {
    return (
      <div className={`${className} text-xs font-semibold text-slate-500 py-8`} role="status">
        {failed ? 'Unable to load document.' : 'Loading document...'}
      </div>
    )
  }

  if (isPdf) {
    return <iframe src={src} title={title} className={iframeClassName} />
  }

  return <img src={src} alt={title} className={imageClassName} />
}
