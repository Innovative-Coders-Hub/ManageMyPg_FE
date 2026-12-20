/**
 * Automatically resizes and compresses an image file on the client side before upload.
 * Iteratively reduces quality and dimensions so the output stays under maxSizeKB (default 800 KB,
 * safely below the backend's 1 MB multipart file limit).
 */
export const MAX_UPLOAD_SIZE_BYTES = 1024 * 1024 // 1 MB backend limit
export const MAX_UPLOAD_SIZE_LABEL = '1 MB'

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
}

function buildCleanFilename(file, fileName, mimeType) {
  const ext = MIME_TO_EXT[String(mimeType || '').toLowerCase()] || '.jpg'
  const rawName = fileName || file?.name || 'image'
  const baseName = rawName
    .replace(/\.[^/.]+$/, '')
    .substring(0, 20)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
  return `${baseName || 'image'}${ext}`
}

function canvasToBlob(canvas, outputType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), outputType, quality)
  })
}

export async function compressImage(file, options = {}) {
  if (!file || !file.type || !file.type.startsWith('image/')) {
    return file
  }

  const {
    maxWidth = 1200,
    maxHeight = 1200,
    quality = 0.75,
    maxSizeKB = 800,
    outputType = 'image/jpeg',
    fileName = null
  } = options

  const maxBytes = maxSizeKB * 1024

  return new Promise((resolve) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      const img = new Image()

      img.onload = async () => {
        let { width, height } = img

        if (width <= maxWidth && height <= maxHeight && file.size && file.size <= Math.min(400 * 1024, maxBytes)) {
          const cleanName = buildCleanFilename(file, fileName, file.type)
          resolve(new File([file], cleanName, { type: file.type, lastModified: Date.now() }))
          return
        }

        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width)
            width = maxWidth
          } else {
            width = Math.round((width * maxHeight) / height)
            height = maxHeight
          }
        }

        let currentWidth = width
        let currentHeight = height
        let bestBlob = null

        // Step down quality, then scale down dimensions if still larger than maxBytes
        for (let scalePass = 0; scalePass < 3; scalePass++) {
          const canvas = document.createElement('canvas')
          canvas.width = Math.max(1, currentWidth)
          canvas.height = Math.max(1, currentHeight)
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

          const qualities = [quality, Math.min(quality, 0.6), 0.45, 0.3]
          for (const q of qualities) {
            const blob = await canvasToBlob(canvas, outputType, q)
            if (blob) {
              bestBlob = blob
              if (blob.size <= maxBytes) {
                const cleanName = buildCleanFilename(file, fileName, outputType)
                resolve(new File([blob], cleanName, { type: outputType, lastModified: Date.now() }))
                return
              }
            }
          }

          currentWidth = Math.round(currentWidth * 0.75)
          currentHeight = Math.round(currentHeight * 0.75)
        }

        if (bestBlob) {
          const cleanName = buildCleanFilename(file, fileName, outputType)
          resolve(new File([bestBlob], cleanName, { type: outputType, lastModified: Date.now() }))
        } else {
          resolve(file)
        }
      }

      img.onerror = () => resolve(file)
      img.src = e.target.result
    }

    reader.onerror = () => resolve(file)
    reader.readAsDataURL(file)
  })
}

export async function prepareUploadFile(file, { allowPdf = false, maxSizeBytes = MAX_UPLOAD_SIZE_BYTES, compressOptions = {} } = {}) {
  if (!file) return null

  const isImage = Boolean(file.type && file.type.startsWith('image/'))
  const isPdf = file.type === 'application/pdf' || file.name?.toLowerCase().endsWith('.pdf')

  if (isImage) {
    const compressed = await compressImage(file, { maxSizeKB: 800, ...compressOptions })
    if (compressed.size > maxSizeBytes) {
      throw new Error(`Compressed image still exceeds ${MAX_UPLOAD_SIZE_LABEL}. Please choose a smaller image.`)
    }
    return compressed
  }

  if (allowPdf && isPdf) {
    if (file.size > maxSizeBytes) {
      throw new Error(`PDF exceeds maximum accepted size of ${MAX_UPLOAD_SIZE_LABEL}. Please upload a smaller PDF or an image.`)
    }
    return file
  }

  throw new Error(allowPdf ? 'Unsupported file format. Accepted: JPG, PNG, PDF.' : 'Unsupported file format. Accepted: JPG, PNG.')
}
