import { jsPDF } from 'jspdf'
import dayjs from 'dayjs'
import QRCode from 'qrcode'
import api from '../api/api'

function numberToWords(num) {
  const n = Math.floor(Number(num) || 0)
  if (n <= 0) return 'Zero Rupees Only'
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

  function inWords(val) {
    if (val < 20) return a[val]
    if (val < 100) return b[Math.floor(val / 10)] + (val % 10 !== 0 ? ' ' + a[val % 10] : '')
    if (val < 1000) return a[Math.floor(val / 100)] + ' Hundred' + (val % 100 !== 0 ? ' ' + inWords(val % 100) : '')
    if (val < 100000) return inWords(Math.floor(val / 1000)) + ' Thousand' + (val % 1000 !== 0 ? ' ' + inWords(val % 1000) : '')
    if (val < 10000000) return inWords(Math.floor(val / 100000)) + ' Lakh' + (val % 100000 !== 0 ? ' ' + inWords(val % 100000) : '')
    return inWords(Math.floor(val / 10000000)) + ' Crore' + (val % 10000000 !== 0 ? ' ' + inWords(val % 10000000) : '')
  }

  return `${inWords(n)} Rupees Only`
}

function formatAddress(addr) {
  if (!addr) return ''
  if (typeof addr === 'string') return addr
  if (typeof addr === 'object') {
    const pin = addr.pinCode || addr.pincode || addr.zipCode
    const baseParts = [
      addr.address,
      addr.areaLocality,
      addr.city,
      addr.district,
      addr.state,
      addr.country
    ]
      .map(p => (typeof p === 'string' ? p.trim() : ''))
      .filter(Boolean)

    const uniqueParts = baseParts.filter(
      (part, idx) => baseParts.findIndex(p => p.toLowerCase() === part.toLowerCase()) === idx
    )

    const formatted = uniqueParts.join(', ')
    if (pin && String(pin).trim()) {
      return formatted ? `${formatted} - ${String(pin).trim()}` : String(pin).trim()
    }
    return formatted
  }
  return ''
}

function getValidString(...vals) {
  for (const v of vals) {
    if (v !== undefined && v !== null) {
      if (typeof v === 'string') {
        const trimmed = v.trim()
        if (
          trimmed !== '' &&
          trimmed !== '—' &&
          trimmed !== '-' &&
          trimmed !== 'N/A' &&
          trimmed !== 'null' &&
          trimmed !== 'undefined'
        ) {
          return trimmed
        }
      } else if (typeof v === 'object') {
        const formatted = formatAddress(v)
        if (formatted) return formatted
      }
    }
  }
  return null
}

/**
 * downloadRentReceiptPDF
 * Generates and downloads an executive PDF Rent Receipt
 * Filename format: Rent_Receipt_<TenantName>_<Month>_<Year>.pdf
 */
export async function downloadRentReceiptPDF(receiptData = {}) {
  const { receipt, pg, owner, tenant, bed, billing } = receiptData
  const isHistorical = Boolean(receipt?.isHistorical) || !receipt?.verificationUrl
  const receiptNumber = getValidString(receipt?.receiptNumber, '')
  const rawVerificationUrl = !isHistorical ? getValidString(receipt?.verificationUrl, '') : null
  const verificationUrl = (() => {
    if (!rawVerificationUrl) return null
    try {
      const parsed = new URL(rawVerificationUrl)
      if (parsed.protocol === 'https:' && /(^|\.)managemypg\.com$/i.test(parsed.hostname)) {
        return parsed.toString()
      }
    } catch {
      // Invalid URL ignored
    }
    return null
  })()

  if (receipt?.id) {
    try {
      const res = await api.get(`/mmp/receipts/${encodeURIComponent(receipt.id)}/pdf`, { responseType: 'blob' })
      const blob = new Blob([res.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      const safeNo = (receiptNumber || receipt.id).replace(/[^a-zA-Z0-9_-]/g, '_')
      link.download = `Rent_Receipt_${safeNo}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      return
    } catch (e) {
      const status = e?.response?.status
      if (status === 401 || status === 403 || status === 404 || status === 409) {
        throw new Error(
          status === 409
            ? 'Receipt download is only available for active receipts after full monthly settlement.'
            : 'Unable to download this receipt. Please verify your session and permissions.'
        )
      }
      if (import.meta.env.DEV) {
        console.warn('Backend receipt PDF download failed, falling back to client generator (status:', status || 'network', ')')
      }
    }
  }

  if (receipt?.downloadable === false || (billing?.status && billing.status !== 'PAID') || Number(billing?.pending || 0) > 0) {
    throw new Error('Receipt download is only available after the full monthly rent is paid.')
  }

  const tenantName = getValidString(tenant?.name, 'Resident')
  const pgName = getValidString(
    pg?.pgName,
    pg?.name,
    tenant?.pgName,
    bed?.pgName,
    typeof window !== 'undefined' ? localStorage.getItem('selectedPgName') : null,
    typeof window !== 'undefined' ? localStorage.getItem('businessName') : null,
    'Manage My PG'
  )

  const pgAddress = getValidString(
    pg?.address,
    pg?.fullAddress,
    pg?.pgAddress,
    tenant?.pgAddress,
    bed?.pgAddress,
    typeof window !== 'undefined' ? localStorage.getItem('pgAddress') : null,
    ''
  )

  const pgPhone = getValidString(
    pg?.phone,
    pg?.mobile,
    pg?.pgPhone,
    tenant?.pgPhone,
    bed?.pgPhone,
    ''
  )

  const ownerName = getValidString(
    owner?.name,
    owner?.ownerName,
    pg?.ownerName,
    tenant?.ownerName,
    bed?.ownerName,
    typeof window !== 'undefined' ? localStorage.getItem('fullName') : null,
    typeof window !== 'undefined' ? localStorage.getItem('username') : null,
    'Property Owner'
  )

  const issuedDate = receipt?.issuedAt ? dayjs(receipt.issuedAt).format('DD MMM YYYY') : dayjs().format('DD MMM YYYY')
  const paidAtRaw = billing?.payment?.paidAt || receipt?.issuedAt
  const paidDate = paidAtRaw && dayjs(paidAtRaw).isValid() ? dayjs(paidAtRaw).format('DD MMM YYYY') : '-'

  const stayType = String(receipt?.stayType || billing?.stayType || tenant?.joiningType || 'MONTHLY').toUpperCase()
  const isShortTerm = stayType === 'DAILY' || stayType === 'WEEKLY'
  const stayTypeLabel = stayType === 'DAILY' ? 'Daily' : stayType === 'WEEKLY' ? 'Weekly' : 'Monthly'

  let periodFrom = '-'
  let periodTo = '-'
  if (isShortTerm) {
    const rawFrom = billing?.period?.from || tenant?.dateOfJoining
    const rawTo = billing?.period?.to || tenant?.expectedCheckoutDate || rawFrom
    const startD = rawFrom && dayjs(rawFrom).isValid() ? dayjs(rawFrom) : null
    const endD = rawTo && dayjs(rawTo).isValid() ? dayjs(rawTo) : startD
    periodFrom = startD ? startD.format('DD MMM YYYY') : '-'
    periodTo = endD ? endD.format('DD MMM YYYY') : periodFrom
  } else {
    let periodStart = billing?.period?.from && dayjs(billing.period.from).isValid()
      ? dayjs(billing.period.from)
      : null
    if (tenant?.dateOfJoining && dayjs(tenant.dateOfJoining).isValid()) {
      const joinD = dayjs(tenant.dateOfJoining)
      if (periodStart) {
        const targetDay = Math.min(joinD.date(), periodStart.daysInMonth())
        periodStart = periodStart.date(targetDay)
      } else {
        periodStart = joinD
      }
    }
    periodFrom = periodStart ? periodStart.format('DD MMM YYYY') : '-'
    periodTo = periodStart
      ? periodStart.add(30, 'day').format('DD MMM YYYY')
      : (billing?.period?.to ? dayjs(billing.period.to).format('DD MMM YYYY') : '-')
  }
  const periodLabel = periodFrom !== '-' && periodTo !== '-' && periodFrom === periodTo
    ? periodFrom
    : `${periodFrom} to ${periodTo}`

  const amountPaid = Number(billing?.amount?.paid) || 0
  const monthlyRent = Number(billing?.amount?.monthlyRent ?? 0)
  const referralDiscountAmount = Number(billing?.amount?.referralDiscountAmount ?? 0)
  const appliedReferrals = Array.isArray(billing?.amount?.appliedReferrals) ? billing.amount.appliedReferrals : []
  const referralCode = getValidString(billing?.amount?.referralCode, '') || 'Referral'
  const netPayable = billing?.amount?.netPayable != null
    ? Number(billing.amount.netPayable)
    : Math.max(0, monthlyRent - referralDiscountAmount)
  const totalPaid = billing?.amount?.totalPaid != null ? Number(billing.amount.totalPaid) : amountPaid
  const hasReferralDiscount = referralDiscountAmount > 0
  const paymentMode = billing?.payment?.mode || 'CASH'
  const roomBedParts = [getValidString(bed?.roomName), getValidString(bed?.bedName)].filter(Boolean)
  const roomBed = roomBedParts.length ? roomBedParts.join(' / ') : '-'
  const amountInWords = billing?.amount?.inWords || numberToWords(amountPaid)

  // Extract Month & Year for File Name
  const dateForName = billing?.period?.from ? dayjs(billing.period.from) : (receipt?.issuedAt ? dayjs(receipt.issuedAt) : dayjs())
  const monthName = dateForName.format('MMM') // e.g. Sep
  const yearStr = dateForName.format('YYYY')  // e.g. 2026

  const sanitizedTenant = tenantName.replace(/[^a-zA-Z0-9]/g, '_')
  const filename = `Rent_Receipt_${sanitizedTenant}_${monthName}_${yearStr}.pdf`

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a5'
  })

  // Colors
  const darkSlate = [15, 23, 42]
  const indigoPrimary = [79, 70, 229]
  const emeraldGreen = [16, 185, 129]
  const mutedSlate = [100, 116, 139]

  // 4-sided outer receipt border (A5: 148mm x 210mm)
  doc.setDrawColor(203, 213, 225)
  doc.setLineWidth(0.6)
  doc.roundedRect(6, 6, 136, 198, 2, 2, 'S')

  let y = 15

  // 1. RENT RECEIPT TITLE (Font size reduced 40% from 13pt to 8pt)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(...indigoPrimary)
  doc.text('RENT RECEIPT', 74, y, { align: 'center' })

  y += 6.5

  // 2. PG NAME
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11.5)
  doc.setTextColor(...darkSlate)
  doc.text(pgName.toUpperCase(), 74, y, { align: 'center' })

  y += 4.5

  // 3. COMPLETE ADDRESS WITH PINCODE
  if (pgAddress) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.5)
    doc.setTextColor(...mutedSlate)
    const splitAddr = doc.splitTextToSize(pgAddress, 122)
    splitAddr.slice(0, 3).forEach(line => {
      doc.text(line, 74, y, { align: 'center' })
      y += 3.5
    })
  }

  if (pgPhone) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.5)
    doc.setTextColor(...mutedSlate)
    doc.text(`Contact: ${pgPhone}`, 74, y, { align: 'center' })
    y += 3.5
  }

  y += 2

  // Separator Line
  doc.setDrawColor(226, 232, 240)
  doc.setLineWidth(0.4)
  doc.line(12, y, 136, y)

  y += 6

  // 4. RECEIPT ID / HISTORICAL BADGE & DATE OF ISSUE
  doc.setFontSize(7.5)
  doc.setFont('helvetica', 'bold')
  if (receiptNumber && !isHistorical) {
    doc.setTextColor(...indigoPrimary)
    doc.text(`Receipt ID: ${receiptNumber}`, 12, y)
  } else {
    doc.setTextColor(180, 83, 9)
    doc.text('Historical Record (Pre-Verification)', 12, y)
  }
  doc.setTextColor(...darkSlate)
  doc.setFontSize(8)
  doc.text(`Date of Issue: ${issuedDate}`, 136, y, { align: 'right' })

  y += 3
  doc.setDrawColor(226, 232, 240)
  doc.setLineWidth(0.4)
  doc.line(12, y, 136, y)

  // 5. DETAILS TABLE BOX
  y += 6
  const details = [
    ['Received From', tenantName],
    ['Room / Bed Space', roomBed],
    ['Stay Type', stayTypeLabel],
    [isShortTerm ? 'Stay Period' : 'Billing Period', periodLabel],
    ['Paid Date', paidDate],
    ['Payment Mode', paymentMode],
    ['Payment Status', 'PAID / CLEARED']
  ]
  if (hasReferralDiscount) {
    details.push([isShortTerm ? 'Stay Rent' : 'Actual Rent', `INR ${monthlyRent.toLocaleString('en-IN')}`])
    if (appliedReferrals.length > 0) {
      const couponSummary = appliedReferrals
        .map(rw => `${rw.referralCode} (-INR ${Number(rw.discountAmount ?? rw.discountValue ?? 0).toLocaleString('en-IN')})`)
        .join(', ')
      details.push(['Referral Coupon', couponSummary])
    } else {
      details.push([`Referral (${referralCode})`, `-INR ${referralDiscountAmount.toLocaleString('en-IN')}`])
    }
    details.push(['After Coupon', `INR ${netPayable.toLocaleString('en-IN')}`])
    if (Math.abs(totalPaid - amountPaid) > 0.01) {
      details.push([isShortTerm ? 'Total Paid (Stay)' : 'Total Paid (Month)', `INR ${totalPaid.toLocaleString('en-IN')}`])
    }
  }

  const rowStep = hasReferralDiscount ? 6.2 : 7.5
  const rowHeight = hasReferralDiscount ? 5.8 : 7

  details.forEach(([label, value], idx) => {
    doc.setFillColor(idx % 2 === 0 ? 248 : 255, idx % 2 === 0 ? 250 : 255, idx % 2 === 0 ? 252 : 255)
    doc.rect(12, y - 4, 124, rowHeight, 'F')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(hasReferralDiscount ? 7 : 7.5)
    doc.setTextColor(100, 116, 139)
    doc.text(label, 15, y)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(hasReferralDiscount ? 7.2 : 8)
    doc.setTextColor(...darkSlate)
    if (label === 'Payment Status' || label.startsWith('Referral')) {
      doc.setTextColor(...emeraldGreen)
    }
    const maxTextWidth = 78
    const clipped = doc.splitTextToSize(String(value), maxTextWidth)[0] || String(value)
    doc.text(clipped, 55, y)

    y += rowStep
  })

  // 6. COMPACT AMOUNT HIGHLIGHT BOX
  y += 2
  doc.setFillColor(236, 253, 245)
  doc.setDrawColor(16, 185, 129)
  doc.setLineWidth(0.4)
  doc.roundedRect(12, y, 124, 9.5, 2, 2, 'FD')

  doc.setTextColor(5, 150, 105)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text(`INR ${amountPaid.toLocaleString('en-IN')}`, 74, y + 4.2, { align: 'center' })

  doc.setTextColor(71, 85, 105)
  doc.setFontSize(7)
  doc.setFont('helvetica', 'bold')
  doc.text(`(${amountInWords})`, 74, y + 7.8, { align: 'center' })

  // Remarks if present
  y += 14.5
  if (billing?.remarks) {
    doc.setFontSize(7)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)
    doc.text(`Remarks: ${billing.remarks}`, 12, y)
    y += 5
  }

  // 7. SIGNATURES AREA (Names above the signature line)
  y += 14
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...darkSlate)
  doc.text(tenantName, 36.5, y - 2.5, { align: 'center' })
  doc.text(ownerName, 111.5, y - 2.5, { align: 'center' })

  doc.setDrawColor(203, 213, 225)
  doc.setLineWidth(0.3)
  doc.line(18, y, 55, y)
  doc.line(93, y, 130, y)

  doc.setFontSize(7.5)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...mutedSlate)
  doc.text('Tenant Signature', 36.5, y + 4, { align: 'center' })
  doc.text('Authorized Signature', 111.5, y + 4, { align: 'center' })

  // 8. VERIFICATION QR / HISTORICAL NOTICE
  if (verificationUrl && receiptNumber) {
    try {
      const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
        width: 240,
        margin: 1,
        color: { dark: '#0F172A', light: '#FFFFFF' }
      })
      const boxY = Math.max(y + 10, 162)
      doc.setFillColor(248, 250, 252)
      doc.setDrawColor(226, 232, 240)
      doc.setLineWidth(0.35)
      doc.roundedRect(12, boxY, 124, 26, 2, 2, 'FD')
      doc.addImage(qrDataUrl, 'PNG', 15, boxY + 2, 22, 22)

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.5)
      doc.setTextColor(...darkSlate)
      doc.text(`VERIFIED RECEIPT: ${receiptNumber}`, 41, boxY + 7.5)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.5)
      doc.setTextColor(...mutedSlate)
      doc.text('Scan QR or verify Receipt ID inside ManageMyPG Owner portal.', 41, boxY + 13)
      doc.text('Proves payment recorded by PG Owner in ManageMyPG.', 41, boxY + 18)
    } catch (qrErr) {
      console.error('QR generation failed', qrErr)
    }
  } else {
    const boxY = Math.max(y + 12, 168)
    doc.setFillColor(255, 251, 235)
    doc.setDrawColor(253, 230, 138)
    doc.setLineWidth(0.35)
    doc.roundedRect(12, boxY, 124, 14, 2, 2, 'FD')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7)
    doc.setTextColor(180, 83, 9)
    doc.text('Historical Record (Pre-Verification) — No verification QR issued.', 74, boxY + 8.2, { align: 'center' })
  }

  // System Footer Note
  doc.setFontSize(6.5)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(148, 163, 184)
  doc.text('* Official computer-generated receipt issued by ManageMyPg System.', 74, 198, { align: 'center' })

  const fileSuffix = receiptNumber ? `_${receiptNumber}` : ''
  doc.save(`Rent_Receipt_${sanitizedTenant}_${monthName}_${yearStr}${fileSuffix}.pdf`)
}

// Backwards-compatibility helper export
export function printRentReceipt(receiptData) {
  return downloadRentReceiptPDF(receiptData)
}

