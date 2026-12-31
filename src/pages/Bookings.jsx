import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import PageLoader from '../components/PageLoader'
import SEO from '../components/SEO'
import {
  Calendar,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  Search,
  Filter,
  ArrowRight,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  IndianRupee,
  Loader2,
  Building2,
  CalendarDays,
  User,
  Phone,
  Trash2,
  MapPin,
  TrendingUp,
  Download,
  Bell,
  Building,
  Bed as BedIcon,
  X,
  PieChart,
  Sparkles,
  ArrowUpRight,
  UserCheck,
  UserPlus,
  CreditCard,
  FileText,
  SlidersHorizontal,
  Check
} from 'lucide-react'
import dayjs from 'dayjs'
import toast from 'react-hot-toast'
import { jsPDF } from 'jspdf'
import PageHeader from '../components/PageHeader'
import ConfirmModal from '../components/ConfirmModal'
import CustomDropdown from '../components/CustomDropdown'
import AvailableBedImg from '../assets/bed_availabe.png'
import OccupiedBedImg from '../assets/bed_occupied.png'
import ReservedBedImg from '../assets/bed_reserved.png'
import LogoImg from '../assets/managemypg.png'
import {
  getBedAvailability,
  createBooking,
  getBookingDetails,
  getPgBookingSummary,
  cancelBooking,
  getApprovedPgs as getAllPgs,
  getAllBookings
} from '../api/ownerAuth'

/* =====================================================
   ANIMATION VARIANTS
===================================================== */
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
}

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } }
}

/* =====================================================
   SUB-COMPONENTS
===================================================== */
function TopStat({ label, value, icon: Icon, featured = false, colorClass = 'text-[#1d7af2]', bgClass = 'bg-[#eaf3ff]', subtitle }) {
  return (
    <div
      className={`p-3 sm:p-3.5 lg:p-4 rounded-xl sm:rounded-2xl border flex items-center justify-between gap-2 sm:gap-3 h-full transition-all cursor-default flex-1 min-w-0 group ${
        featured
          ? 'bg-gradient-to-br from-[#1d7af2] to-[#1257bd] border-[#1565d8] text-white shadow-[0_6px_20px_rgba(29,122,242,0.22)]'
          : 'bg-white border-[#e7edf5] text-[#172033] shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-md'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className={`text-[8px] sm:text-[8.5px] lg:text-[9px] font-black uppercase tracking-wider sm:tracking-widest truncate mb-0.5 ${featured ? 'text-white/85' : 'text-slate-400'}`}>
          {label}
        </div>
        <div className={`text-base sm:text-lg lg:text-xl xl:text-2xl font-black leading-tight truncate ${featured ? 'text-white' : 'text-[#172033]'}`}>
          {value}
        </div>
        {subtitle && (
          <div className={`text-[7.5px] sm:text-[8px] lg:text-[8.5px] font-bold uppercase tracking-wider sm:tracking-widest mt-0.5 truncate ${featured ? 'text-white/80' : 'text-slate-500'}`}>
            {subtitle}
          </div>
        )}
      </div>
      <div
        className={`h-8 w-8 sm:h-9 sm:w-9 lg:h-10 lg:w-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 ${
          featured ? 'bg-white/20 text-white border border-white/25' : `${bgClass} ${colorClass}`
        }`}
      >
        {React.isValidElement(Icon) ? Icon : <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px] lg:w-5 lg:h-5 stroke-[2.2]" />}
      </div>
    </div>
  )
}

function StatusPill({ status }) {
  const styles = {
    CONFIRMED: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    CANCELLED: 'bg-rose-50 text-rose-600 border-rose-100',
    EXPIRED: 'bg-amber-50 text-amber-600 border-amber-100',
    COMPLETED: 'bg-indigo-50 text-indigo-600 border-indigo-100',
  }
  return (
    <span className={`px-2.5 py-1 rounded-md text-[8px] font-black uppercase tracking-widest border ${styles[status] || 'bg-slate-50 text-slate-500 border-slate-100'}`}>
      {status}
    </span>
  )
}

/* =====================================================
   MAIN BOOKINGS COMPONENT
===================================================== */
import { useAppScope } from '../context/AppScopeContext'
import { updateEnquiryStatus } from '../api/enquiryApi'

export default function Bookings() {
  const navigate = useNavigate()
  const location = useLocation()
  const { activePgId: pgId, setActivePgId } = useAppScope()

  const prefill = location.state?.prefill || null
  const [linkedEnquiryId, setLinkedEnquiryId] = useState(prefill?.enquiryId || null)
  const [linkedEnquiryName, setLinkedEnquiryName] = useState(prefill?.customerName || '')

  const [pgs, setPgs] = useState([])
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState(null)
  const [availability, setAvailability] = useState([])
  const [bookingsList, setBookingsList] = useState([])
  const [selectedView, setSelectedView] = useState(prefill ? 'map' : 'summary') // 'summary' or 'map'
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [selectedBed, setSelectedBed] = useState(null)
  const [exportingPdf, setExportingPdf] = useState(false)

  const [bookingForm, setBookingForm] = useState({
    customerName: prefill?.customerName || '',
    mobileNumber: String(prefill?.mobileNumber || '').replace(/\D/g, '').slice(0, 10),
    gender: 'MALE',
    plannedJoiningDate: prefill?.plannedJoiningDate || dayjs().format('YYYY-MM-DD'),
    bookingAmount: '',
    expectedTotalAdvance: '',
    notes: prefill?.notes || ''
  })

  useEffect(() => {
    if (prefill?.pgId && String(prefill.pgId) !== String(pgId)) {
      setActivePgId(prefill.pgId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [submitting, setSubmitting] = useState(false)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [bookingToCancel, setBookingToCancel] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [viewDetails, setViewDetails] = useState(null)

  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  useEffect(() => {
    async function fetchInitialData() {
      try {
        const pgsData = await getAllPgs()
        setPgs(pgsData || [])
        if (pgsData && pgsData.length > 0) {
          if (!pgId || !pgsData.some(p => p.id === pgId)) {
            setActivePgId(pgsData[0].id)
          }
        } else if (pgId) {
          setActivePgId('')
        }
      } catch (err) {
        toast.error('Failed to load PG properties')
      }
    }
    fetchInitialData()
  }, [pgId])

  useEffect(() => {
    if (!pgId) return
    loadPgData()
  }, [pgId])

  async function loadPgData() {
    setLoading(true)
    try {
      const [sum, avail, list] = await Promise.all([
        getPgBookingSummary(pgId).catch(() => null),
        getBedAvailability(pgId).catch(() => []),
        getAllBookings(pgId).catch(() => [])
      ])
      setSummary(sum)
      setAvailability(avail || [])
      setBookingsList(Array.isArray(list) ? list : [])
    } catch (err) {
      toast.error('Failed to load booking data')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateBooking(e) {
    e.preventDefault()
    if (!selectedBed) return

    if (bookingForm.mobileNumber.length !== 10) {
      toast.error('Mobile number must be exactly 10 digits')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        ...bookingForm,
        pgId,
        roomId: selectedBed.roomId,
        bedId: selectedBed.bedId,
        roomType: selectedBed.roomType,
        sharing: selectedBed.sharing,
        bookingAmount: parseFloat(bookingForm.bookingAmount) || 0,
        expectedTotalAdvance: parseFloat(bookingForm.expectedTotalAdvance) || 0
      }
      const createdBooking = await createBooking(payload)
      if (linkedEnquiryId) {
        const createdBookingId = createdBooking?.id || createdBooking?.data?.id || null
        try {
          await updateEnquiryStatus(linkedEnquiryId, {
            status: 'CONVERTED',
            ...(createdBookingId ? { convertedBookingId: createdBookingId } : {})
          })
        } catch (convErr) {
          console.warn('Could not auto-mark enquiry as converted:', convErr)
        }
        setLinkedEnquiryId(null)
        setLinkedEnquiryName('')
      }
      setShowBookingModal(false)
      setShowSuccessModal(true)
      setBookingForm({
        customerName: '',
        mobileNumber: '',
        gender: 'MALE',
        plannedJoiningDate: dayjs().format('YYYY-MM-DD'),
        bookingAmount: '',
        expectedTotalAdvance: '',
        notes: ''
      })
      loadPgData()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create booking')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCancelBooking() {
    if (!bookingToCancel) return
    try {
      await cancelBooking(bookingToCancel.id, { reason: cancelReason })
      toast.success('Booking cancelled successfully')
      setShowCancelModal(false)
      setBookingToCancel(null)
      setCancelReason('')
      loadPgData()
    } catch (err) {
      toast.error('Failed to cancel booking')
    }
  }

  const handleViewBookingDetails = async (bookingId) => {
    try {
      const details = await getBookingDetails(bookingId)
      setViewDetails(details)
    } catch (err) {
      toast.error('Failed to load booking details')
    }
  }

  const filteredBookings = useMemo(() => {
    return bookingsList.filter(b => {
      const matchesSearch =
        (b.customerName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (b.mobileNumber || '').includes(searchTerm) ||
        (b.roomName || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesStatus = statusFilter === 'ALL' || b.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [bookingsList, searchTerm, statusFilter])

  const totalBookingsCount = bookingsList.length || 1

  const loadLogoDataUrl = (src) =>
    new Promise((resolve) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        try {
          const size = 256
          const canvas = document.createElement('canvas')
          canvas.width = size
          canvas.height = size
          const ctx = canvas.getContext('2d')
          const scale = Math.min(size / img.width, size / img.height)
          const w = img.width * scale
          const h = img.height * scale
          ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h)
          resolve(canvas.toDataURL('image/png'))
        } catch {
          resolve(null)
        }
      }
      img.onerror = () => resolve(null)
      img.src = src
    })

  const truncateText = (doc, text, maxWidth) => {
    const str = String(text ?? '-')
    if (doc.getTextWidth(str) <= maxWidth) return str
    let trimmed = str
    while (trimmed.length > 1 && doc.getTextWidth(`${trimmed}...`) > maxWidth) {
      trimmed = trimmed.slice(0, -1)
    }
    return `${trimmed}...`
  }

  const formatPdfInr = (value) => {
    const num = Number(value)
    if (!Number.isFinite(num) || num <= 0) return 'INR 0'
    return `INR ${Math.round(num).toLocaleString('en-IN')}`
  }

  const exportBookingsPDF = async () => {
    if (exportingPdf) return
    setExportingPdf(true)
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
      const pgName = pgs.find(p => p.id === pgId)?.pgName || 'All PGs'
      const generatedAt = dayjs().format('DD MMM YYYY, hh:mm A')
      const pageW = 210
      const margin = 14
      const contentW = pageW - margin * 2 // 182mm

      // Brand palette (matches ReceiptPdfService & Financial Reports PDF)
      const NAVY = [19, 37, 68]
      const BLUE = [29, 122, 242]
      const DARK = [23, 32, 51]
      const MUTED = [100, 116, 139]
      const BORDER = [226, 232, 240]
      const SOFT_BG = [248, 250, 252]
      const HEADER_SLATE = [30, 41, 59]

      const STATUS_STYLES = {
        CONFIRMED: { bg: [236, 253, 245], border: [167, 243, 208], text: [4, 120, 87] },
        BOOKED: { bg: [236, 253, 245], border: [167, 243, 208], text: [4, 120, 87] },
        COMPLETED: { bg: [238, 242, 255], border: [199, 210, 254], text: [67, 56, 202] },
        CANCELLED: { bg: [255, 241, 242], border: [254, 205, 211], text: [190, 18, 60] },
        EXPIRED: { bg: [255, 251, 235], border: [253, 230, 138], text: [180, 83, 9] },
      }

      const logoDataUrl = await loadLogoDataUrl(LogoImg)

      // Helper: top receipt-style banner
      const drawMainHeader = () => {
        doc.setFillColor(...NAVY)
        doc.rect(0, 0, pageW, 34, 'F')

        let textX = margin
        if (logoDataUrl) {
          doc.setFillColor(255, 255, 255)
          doc.roundedRect(margin, 7.5, 19, 19, 3.5, 3.5, 'F')
          doc.addImage(logoDataUrl, 'PNG', margin + 1, 8.5, 17, 17)
          textX = margin + 24
        }

        doc.setTextColor(255, 255, 255)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(17)
        doc.text('ManageMyPG', textX, 16)

        doc.setTextColor(191, 219, 254)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(7.5)
        doc.text('SMART PG & HOSTEL MANAGEMENT', textX, 22)

        doc.setTextColor(255, 255, 255)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(13)
        doc.text('BOOKINGS REPORT', pageW - margin, 14.5, { align: 'right' })

        doc.setTextColor(191, 219, 254)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(8.5)
        doc.text(truncateText(doc, pgName.toUpperCase(), 72), pageW - margin, 20.5, { align: 'right' })

        doc.setTextColor(203, 213, 225)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(7.5)
        doc.text(`Generated: ${generatedAt}`, pageW - margin, 26, { align: 'right' })

        // Blue accent stripe below header (matches rent receipt)
        doc.setFillColor(...BLUE)
        doc.rect(0, 34, pageW, 1.8, 'F')
      }

      const drawContinuationHeader = () => {
        doc.setFillColor(...NAVY)
        doc.rect(0, 0, pageW, 16, 'F')

        let textX = margin
        if (logoDataUrl) {
          doc.setFillColor(255, 255, 255)
          doc.roundedRect(margin, 3, 10, 10, 2, 2, 'F')
          doc.addImage(logoDataUrl, 'PNG', margin + 0.6, 3.6, 8.8, 8.8)
          textX = margin + 13
        }

        doc.setTextColor(255, 255, 255)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(10)
        doc.text('ManageMyPG', textX, 9.5)

        doc.setTextColor(191, 219, 254)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(8)
        doc.text(`Bookings Report  |  ${truncateText(doc, pgName, 85)}`, pageW - margin, 9.5, { align: 'right' })

        doc.setFillColor(...BLUE)
        doc.rect(0, 16, pageW, 1.2, 'F')
      }

      // Column layout (sums to 182mm)
      const cols = [
        { key: 'idx', label: '#', x: margin, w: 9, align: 'center' },
        { key: 'name', label: 'CUSTOMER NAME', x: margin + 9, w: 44, align: 'left' },
        { key: 'mobile', label: 'MOBILE', x: margin + 53, w: 25, align: 'left' },
        { key: 'roomBed', label: 'ROOM / BED', x: margin + 78, w: 27, align: 'left' },
        { key: 'joining', label: 'JOINING DATE', x: margin + 105, w: 25, align: 'left' },
        { key: 'token', label: 'TOKEN PAID', x: margin + 130, w: 25, align: 'right' },
        { key: 'status', label: 'STATUS', x: margin + 155, w: 27, align: 'center' },
      ]

      const drawTableHeader = (topY) => {
        doc.setFillColor(...HEADER_SLATE)
        doc.roundedRect(margin, topY, contentW, 9, 1.5, 1.5, 'F')
        // Square off bottom corners so rows attach flush
        doc.rect(margin, topY + 5, contentW, 4, 'F')

        doc.setTextColor(255, 255, 255)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(7.2)
        cols.forEach((col) => {
          const textPos =
            col.align === 'right'
              ? col.x + col.w - 3
              : col.align === 'center'
                ? col.x + col.w / 2
                : col.x + 2.5
          doc.text(col.label, textPos, topY + 5.7, { align: col.align })
        })
        return topY + 9
      }

      // Page 1 header
      drawMainHeader()

      // Metadata bar
      const metaY = 41
      doc.setFillColor(...SOFT_BG)
      doc.setDrawColor(...BORDER)
      doc.setLineWidth(0.3)
      doc.roundedRect(margin, metaY, contentW, 10, 2, 2, 'FD')

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.2)
      doc.setTextColor(...MUTED)
      doc.text('PROPERTY:', margin + 4, metaY + 6.2)
      doc.setTextColor(...DARK)
      doc.text(truncateText(doc, pgName, 58), margin + 21, metaY + 6.2)

      doc.setTextColor(...MUTED)
      doc.text('STATUS FILTER:', margin + 84, metaY + 6.2)
      doc.setTextColor(...BLUE)
      doc.text(statusFilter || 'ALL', margin + 109, metaY + 6.2)

      if (searchTerm.trim()) {
        doc.setTextColor(...MUTED)
        doc.text('SEARCH:', margin + 136, metaY + 6.2)
        doc.setTextColor(...DARK)
        doc.text(truncateText(doc, searchTerm.trim(), 28), margin + 150, metaY + 6.2)
      } else {
        doc.setTextColor(...MUTED)
        doc.text('DATE:', margin + 140, metaY + 6.2)
        doc.setTextColor(...DARK)
        doc.text(dayjs().format('DD MMM YYYY'), margin + 150, metaY + 6.2)
      }

      // KPI Summary Cards
      const totalCount = filteredBookings.length
      const confirmedCount = filteredBookings.filter(b => b.status === 'CONFIRMED' || b.status === 'BOOKED').length
      const cancelledOrExpiredCount = filteredBookings.filter(b => b.status === 'CANCELLED' || b.status === 'EXPIRED').length
      const tokenCollected = filteredBookings.reduce((sum, b) => sum + (Number(b.bookingAmount) || 0), 0)

      const kpis = [
        { label: 'TOTAL BOOKINGS', value: String(totalCount), accent: BLUE, bg: [234, 243, 255] },
        { label: 'CONFIRMED', value: String(confirmedCount), accent: [5, 150, 105], bg: [236, 253, 245] },
        { label: 'CANCELLED / EXPIRED', value: String(cancelledOrExpiredCount), accent: [225, 29, 72], bg: [255, 241, 242] },
        { label: 'TOKEN COLLECTED', value: formatPdfInr(tokenCollected), accent: [79, 70, 229], bg: [238, 242, 255] },
      ]

      const cardGap = 3
      const cardW = (contentW - cardGap * (kpis.length - 1)) / kpis.length
      const cardY = 56
      const cardH = 17

      kpis.forEach((kpi, idx) => {
        const cx = margin + idx * (cardW + cardGap)
        doc.setFillColor(...kpi.bg)
        doc.setDrawColor(...BORDER)
        doc.setLineWidth(0.25)
        doc.roundedRect(cx, cardY, cardW, cardH, 2, 2, 'FD')

        // Left accent strip
        doc.setFillColor(...kpi.accent)
        doc.roundedRect(cx, cardY, 1.8, cardH, 1, 1, 'F')
        doc.rect(cx + 0.9, cardY, 0.9, cardH, 'F')

        doc.setFont('helvetica', 'bold')
        doc.setFontSize(6.5)
        doc.setTextColor(...MUTED)
        doc.text(kpi.label, cx + 4.5, cardY + 6)

        doc.setFontSize(kpi.value.length > 9 ? 10.5 : 13)
        doc.setTextColor(...kpi.accent)
        doc.text(truncateText(doc, kpi.value, cardW - 7), cx + 4.5, cardY + 13)
      })

      // Section Heading
      let y = 82
      const sectionTitle =
        statusFilter === 'ALL' ? 'BOOKING RECORDS' : `${statusFilter} BOOKINGS`
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10)
      doc.setTextColor(...DARK)
      doc.text(sectionTitle, margin, y)

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      doc.setTextColor(...MUTED)
      doc.text(`${totalCount} record${totalCount === 1 ? '' : 's'}`, pageW - margin, y, { align: 'right' })

      y += 3.5
      y = drawTableHeader(y)

      // Table rows
      const rowH = 9.5
      if (filteredBookings.length === 0) {
        doc.setFillColor(255, 255, 255)
        doc.setDrawColor(...BORDER)
        doc.setLineWidth(0.25)
        doc.rect(margin, y, contentW, 20, 'FD')
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(9)
        doc.setTextColor(...MUTED)
        doc.text('No booking records match the current filter.', pageW / 2, y + 11.5, { align: 'center' })
      } else {
        filteredBookings.forEach((b, index) => {
          if (y + rowH > 274) {
            doc.addPage()
            drawContinuationHeader()
            y = drawTableHeader(23)
          }

          if (index % 2 === 1) {
            doc.setFillColor(...SOFT_BG)
          } else {
            doc.setFillColor(255, 255, 255)
          }
          doc.rect(margin, y, contentW, rowH, 'F')

          // Subtle row bottom + outer side borders
          doc.setDrawColor(...BORDER)
          doc.setLineWidth(0.2)
          doc.line(margin, y + rowH, margin + contentW, y + rowH)
          doc.line(margin, y, margin, y + rowH)
          doc.line(margin + contentW, y, margin + contentW, y + rowH)

          const midY = y + rowH / 2 + 1.1

          // Index
          doc.setFont('helvetica', 'normal')
          doc.setFontSize(7.8)
          doc.setTextColor(...MUTED)
          doc.text(String(index + 1), cols[0].x + cols[0].w / 2, midY, { align: 'center' })

          // Customer Name
          doc.setFont('helvetica', 'bold')
          doc.setFontSize(8.2)
          doc.setTextColor(...DARK)
          doc.text(truncateText(doc, b.customerName || '-', cols[1].w - 4), cols[1].x + 2.5, midY)

          // Mobile
          doc.setFont('helvetica', 'normal')
          doc.setFontSize(8)
          doc.setTextColor(51, 65, 85)
          doc.text(truncateText(doc, b.mobileNumber || '-', cols[2].w - 4), cols[2].x + 2.5, midY)

          // Room / Bed
          const roomBed = [b.roomName, b.bedName].filter(Boolean).join(' - ') || '-'
          doc.setFont('helvetica', 'bold')
          doc.setFontSize(7.8)
          doc.setTextColor(...DARK)
          doc.text(truncateText(doc, roomBed, cols[3].w - 4), cols[3].x + 2.5, midY)

          // Joining Date
          const joiningText = b.plannedJoiningDate && dayjs(b.plannedJoiningDate).isValid()
            ? dayjs(b.plannedJoiningDate).format('DD MMM YYYY')
            : '-'
          doc.setFont('helvetica', 'normal')
          doc.setFontSize(7.8)
          doc.setTextColor(51, 65, 85)
          doc.text(joiningText, cols[4].x + 2.5, midY)

          // Token Paid
          doc.setFont('helvetica', 'bold')
          doc.setFontSize(7.8)
          doc.setTextColor(51, 65, 85)
          doc.text(formatPdfInr(b.bookingAmount), cols[5].x + cols[5].w - 3, midY, { align: 'right' })

          // Status Pill Badge
          const statusKey = String(b.status || '-').toUpperCase()
          const st = STATUS_STYLES[statusKey] || { bg: [241, 245, 249], border: [203, 213, 225], text: [71, 85, 105] }
          const pillW = 22
          const pillH = 5.2
          const pillX = cols[6].x + (cols[6].w - pillW) / 2
          const pillY = y + (rowH - pillH) / 2
          doc.setFillColor(...st.bg)
          doc.setDrawColor(...st.border)
          doc.setLineWidth(0.25)
          doc.roundedRect(pillX, pillY, pillW, pillH, 1.5, 1.5, 'FD')
          doc.setFont('helvetica', 'bold')
          doc.setFontSize(6.2)
          doc.setTextColor(...st.text)
          doc.text(statusKey, cols[6].x + cols[6].w / 2, pillY + 3.55, { align: 'center' })

          y += rowH
        })
      }

      // Page footers on every page
      const totalPages = doc.getNumberOfPages()
      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p)
        doc.setDrawColor(...BORDER)
        doc.setLineWidth(0.3)
        doc.line(margin, 282, pageW - margin, 282)

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(7)
        doc.setTextColor(...MUTED)
        doc.text(
          `ManageMyPG  |  Bookings Report  |  Generated ${generatedAt}`,
          margin,
          287.5
        )
        doc.setFont('helvetica', 'bold')
        doc.text(`Page ${p} of ${totalPages}`, pageW - margin, 287.5, { align: 'right' })
      }

      const safePgName = pgName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'All_PGs'
      doc.save(`ManageMyPG_Bookings_${safePgName}_${dayjs().format('YYYYMMDD')}.pdf`)
      toast.success('Bookings report PDF generated')
    } catch (err) {
      console.error('Failed to generate bookings PDF:', err)
      toast.error('Failed to generate bookings PDF')
    } finally {
      setExportingPdf(false)
    }
  }

  if (loading && !pgs.length) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] flex items-center justify-center">
        <PageLoader show={true} fullScreen={false} message="Loading bookings hub" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-16">
      <SEO
        title="Bookings Management - Resident Reservations"
        description="Track and manage PG bookings, bed availability maps, and upcoming resident joining dates."
      />

      {/* HEADER BAR WITH PROPERTY SELECTOR & PDF ACTION */}
      <div className="mmp-page-header pt-4 pb-4 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-black text-[#1d7af2] uppercase tracking-widest">
                <CalendarDays size={14} />
                <span>Reservations Hub</span>
              </div>
              <h1 className="text-2xl font-black text-[#172033] tracking-tight mt-0.5">
                Bookings Management
              </h1>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedView('map')
                    toast('Select any available green bed to create a booking', { icon: '🛏️' })
                  }}
                  className="flex-1 sm:flex-none justify-center flex items-center gap-2 px-4 py-2.5 bg-white/10 border border-white/25 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white/20 transition-all shadow-sm active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  <Plus size={15} /> Add Booking
                </button>

                <button
                  type="button"
                  disabled={exportingPdf}
                  onClick={exportBookingsPDF}
                  className="flex-1 sm:flex-none justify-center flex items-center gap-2 px-4 py-2.5 bg-[#1d7af2] text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#1565d8] disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-[0_4px_12px_rgba(29,122,242,0.28)] active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  {exportingPdf ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                  {exportingPdf ? 'Exporting...' : 'Export PDF'}
                </button>
              </div>

              <div className="w-full sm:w-64 pt-1.5 sm:pt-0">
                <CustomDropdown
                  label="Property Unit"
                  value={pgId}
                  options={pgs.map(pg => ({ id: pg.id, label: pg.pgName }))}
                  onChange={(val) => setActivePgId(val)}
                  icon={Building}
                  className="w-full"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN CONTAINER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">

        {linkedEnquiryId && (
          <div className="p-3.5 rounded-2xl bg-[#eaf3ff] border border-[#cce1fb] flex items-center justify-between gap-3">
            <div className="text-xs font-semibold text-[#172033]">
              Booking bed for <strong>{linkedEnquiryName || bookingForm.customerName}</strong> — click any available green bed below to complete the booking (the enquiry will be marked Converted automatically).
            </div>
            <button
              type="button"
              onClick={() => {
                setLinkedEnquiryId(null)
                setLinkedEnquiryName('')
              }}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-white/70 cursor-pointer shrink-0"
              title="Dismiss"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* TOP EXECUTIVE METRICS GRID */}
        {summary && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 lg:gap-4 items-stretch">
            <TopStat
              label="Active Reservations"
              value={summary.totalActiveBookings || 0}
              icon={CalendarDays}
              featured
              subtitle="Confirmed Bookings"
            />
            <TopStat
              label="Check-ins Today"
              value={summary.joiningToday || 0}
              icon={Clock}
              colorClass="text-[#168a58]"
              bgClass="bg-[#e8faf1]"
              subtitle="Joining Resident(s)"
            />
            <div className="relative group flex-1 min-w-0">
              <TopStat
                label="Expiring Soon"
                value={summary.expiringSoon || 0}
                icon={AlertCircle}
                colorClass="text-[#c27a0c]"
                bgClass="bg-[#fff6e6]"
                subtitle="Within 48 Hours"
              />
              {summary.expiringSoon > 0 && (
                <div className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white animate-bounce shadow-md border-2 border-white">
                  {summary.expiringSoon}
                </div>
              )}
            </div>
            <TopStat
              label="Monthly Revenue"
              value={`₹${(summary.totalBookingAmountThisMonth || 0).toLocaleString()}`}
              icon={IndianRupee}
              colorClass="text-[#6844d2]"
              bgClass="bg-[#f1edff]"
              subtitle="Token Fees Collected"
            />
          </div>
        )}

        {/* 48-HOUR EXPIRING RESERVATION WARNING BANNER */}
        {summary?.expiringSoon > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-amber-50 border border-amber-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
          >
            <div className="flex items-center gap-3.5">
              <div className="h-10 w-10 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600 shrink-0">
                <Bell size={20} className="animate-pulse" />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight">Expiring Reservations Alert</h4>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">
                  {summary.expiringSoon} reservation(s) will expire in less than 48 hours. Follow up to finalize admission.
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setStatusFilter('CONFIRMED')
                setSearchTerm('')
                setSelectedView('summary')
              }}
              className="px-4 py-2 bg-white border border-amber-200 rounded-xl text-[10px] font-black text-amber-700 uppercase tracking-widest hover:bg-amber-100 transition-all shadow-2xs whitespace-nowrap self-start sm:self-auto"
            >
              Review Pending
            </button>
          </motion.div>
        )}

        {/* VIEW SELECTOR & SEARCH TOOLBAR */}
        <div className="bg-white rounded-2xl border border-[#e7edf5] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => setSelectedView('summary')}
              className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer ${
                selectedView === 'summary'
                  ? 'bg-[#1d7af2] text-white shadow-[0_4px_12px_rgba(29,122,242,0.25)]'
                  : 'bg-[#f0f4f9] text-slate-600 hover:bg-[#eaf3ff] hover:text-[#1d7af2]'
              }`}
            >
              Bookings Dashboard
            </button>
            <button
              onClick={() => setSelectedView('map')}
              className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer ${
                selectedView === 'map'
                  ? 'bg-[#1d7af2] text-white shadow-[0_4px_12px_rgba(29,122,242,0.25)]'
                  : 'bg-[#f0f4f9] text-slate-600 hover:bg-[#eaf3ff] hover:text-[#1d7af2]'
              }`}
            >
              Bed Availability Map
            </button>
          </div>

          {selectedView === 'summary' && (
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search customer, mobile or room..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs font-bold text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
                />
                {searchTerm && (
                  <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    <X size={14} />
                  </button>
                )}
              </div>

              <CustomDropdown
                label="Status Filter"
                value={statusFilter}
                options={[
                  { id: 'ALL', label: 'ALL' },
                  { id: 'CONFIRMED', label: 'CONFIRMED' },
                  { id: 'COMPLETED', label: 'COMPLETED' },
                  { id: 'CANCELLED', label: 'CANCELLED' },
                  { id: 'EXPIRED', label: 'EXPIRED' }
                ]}
                onChange={setStatusFilter}
                icon={Filter}
                className="w-44"
              />
            </div>
          )}
        </div>

        {/* VIEW 1: DASHBOARD SUMMARY VIEW */}
        {selectedView === 'summary' ? (
          <div className="bg-white rounded-2xl border border-[#e7edf5] shadow-[0_2px_10px_rgba(15,23,42,0.03)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#e7edf5] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-[#172033] uppercase tracking-tight">Active Reservations</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Verified resident bookings list</p>
              </div>
              <span className="text-[10px] font-black bg-[#eaf3ff] text-[#1d7af2] border border-[#cce1fb] px-3 py-1 rounded-full uppercase tracking-widest shrink-0">
                {filteredBookings.length} Result(s)
              </span>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="p-14 text-center">
                <div className="h-14 w-14 bg-[#f4f7fb] rounded-2xl flex items-center justify-center text-slate-300 mx-auto mb-3 border border-[#e7edf5]">
                  <Users size={28} />
                </div>
                <h4 className="text-xs font-black text-[#172033] uppercase">No reservations found</h4>
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest mt-1">Try adjusting search or status filters</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="mmp-table-head text-[9.5px] font-black uppercase tracking-wider">
                      <th className="py-2.5 px-4">Resident</th>
                      <th className="py-2.5 px-3 hidden sm:table-cell">Room / Bed</th>
                      <th className="py-2.5 px-3 hidden md:table-cell">Joining Date</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-4 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e7edf5] text-xs">
                    {filteredBookings.map((booking) => (
                      <tr
                        key={booking.id}
                        onClick={() => handleViewBookingDetails(booking.id)}
                        className="hover:bg-[#f8fafc] transition-colors cursor-pointer group"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-9 w-9 bg-[#eaf3ff] text-[#1d7af2] rounded-xl flex items-center justify-center font-black text-sm border border-[#cce1fb] shrink-0">
                              {booking.customerName?.charAt(0) || 'U'}
                            </div>
                            <div className="min-w-0">
                              <div className="font-black text-[#172033] uppercase tracking-tight truncate group-hover:text-[#1d7af2] transition-colors">
                                {booking.customerName}
                              </div>
                              <div className="text-[10px] font-bold text-slate-400 mt-0.5 flex items-center gap-2">
                                <span>{booking.mobileNumber}</span>
                                <span className="sm:hidden text-[#1d7af2]">• {booking.roomName} • {booking.bedName}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 hidden sm:table-cell">
                          <span className="text-[11px] font-extrabold text-[#1d7af2] uppercase tracking-wide">
                            {booking.roomName} • {booking.bedName}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 hidden md:table-cell font-bold text-[#172033] whitespace-nowrap">
                          {dayjs(booking.plannedJoiningDate).format('DD MMM YYYY')}
                        </td>
                        <td className="py-3.5 px-3">
                          <StatusPill status={booking.status} />
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleViewBookingDetails(booking.id)
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#f0f4f9] group-hover:bg-[#1d7af2] text-[#172033] group-hover:text-white text-[9.5px] font-black uppercase tracking-wider transition-colors"
                          >
                            View <ChevronRight size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (

          /* VIEW 2: INTERACTIVE BED AVAILABILITY MAP */
          <div className="space-y-5">
            {availability.length > 0 && (
              <div className="bg-white rounded-xl border border-[#e7edf5] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
                <span className="text-[10px] font-black text-[#172033] uppercase tracking-widest">
                  Click any available bed below to create a reservation
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#168a58]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#168a58]" /> Available to Reserve
                </span>
              </div>
            )}

            {availability.map((floor) => {
              const availableBeds = floor.rooms.reduce((sum, r) => sum + (r.beds?.length || 0), 0)
              return (
                <div key={floor.id} className="bg-white rounded-2xl border border-[#e7edf5] shadow-[0_2px_10px_rgba(15,23,42,0.03)] overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#e7edf5] bg-[#f8fafc] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#1d7af2]" />
                      <h3 className="text-xs font-black text-[#172033] uppercase tracking-widest">
                        {floor.name?.toString().toUpperCase().startsWith('FLOOR') ? floor.name : `FLOOR ${floor.name}`}
                      </h3>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        • {floor.rooms.length} Room{floor.rooms.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#e8faf1] text-[#168a58] border border-[#b7f0d3] text-[10px] font-black uppercase tracking-wider">
                      {availableBeds} Available
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {floor.rooms.map((room) => {
                      const formattedType = String(room.roomType || '').replace(/_/g, '-')
                      return (
                        <div key={room.id} className="bg-[#f8fafc] rounded-xl border border-[#e7edf5] overflow-hidden flex flex-col transition-all hover:border-[#cce1fb] hover:shadow-sm">
                          <div className="px-3.5 py-2.5 bg-white border-b border-[#e7edf5] flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-black text-[#172033] uppercase leading-none truncate">Room {room.name}</div>
                              <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1 truncate">
                                {formattedType} • {room.sharing} Sharing
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-md text-[8.5px] font-black uppercase tracking-wider shrink-0 bg-[#e8faf1] text-[#168a58] border border-[#b7f0d3]">
                              {room.beds.length} Free
                            </span>
                          </div>

                          <div className="p-3 grid grid-cols-2 sm:grid-cols-3 gap-2 flex-1 items-start">
                            {room.beds.map((bed) => (
                              <button
                                key={bed.id}
                                type="button"
                                onClick={() => {
                                  setSelectedBed({ ...bed, roomId: room.id, roomType: room.roomType, sharing: room.sharing, roomName: room.name, bedId: bed.id })
                                  setShowBookingModal(true)
                                }}
                                className="group relative rounded-xl border bg-white border-[#b7f0d3] hover:border-[#1d7af2] hover:bg-[#eaf3ff]/60 shadow-2xs active:scale-95 cursor-pointer transition-all flex flex-col items-center justify-center py-2.5 px-2 text-center"
                              >
                                <img
                                  src={AvailableBedImg}
                                  alt={bed.name}
                                  className="h-7 w-auto object-contain transition-transform duration-200 group-hover:scale-110 mb-1.5"
                                />
                                <span className="text-[10px] font-black text-[#172033] uppercase tracking-tight leading-none block">{bed.name}</span>
                                <span className="text-[8px] font-black uppercase tracking-wider mt-1 block text-[#168a58] group-hover:text-[#1d7af2]">
                                  Reserve
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}

            {availability.length === 0 && (
              <div className="bg-white rounded-2xl border border-[#e7edf5] p-16 text-center">
                <Building2 size={36} className="text-slate-300 mx-auto mb-3" />
                <h4 className="text-sm font-black text-[#172033] uppercase">No floor layout found</h4>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Configure floors and beds in property details</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL 1: NEW BOOKING MODAL */}
      {showBookingModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-md" onClick={() => setShowBookingModal(false)} />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl p-6 sm:p-8 overflow-y-auto max-h-[90vh] border border-slate-200">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Create Tenant Booking</h2>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  {pgs.find(p => p.id === pgId)?.pgName && (
                    <span className="inline-flex items-center gap-1.5 text-[9px] font-black text-slate-700 uppercase tracking-widest bg-slate-100 px-2.5 py-0.5 rounded-md border border-slate-200">
                      <Building2 size={11} className="text-[#1d7af2]" />
                      {pgs.find(p => p.id === pgId)?.pgName}
                    </span>
                  )}
                  <span className="text-[9px] font-black text-[#1d7af2] uppercase tracking-widest bg-[#eaf3ff] px-2.5 py-0.5 rounded-md border border-[#cce1fb]">
                    {selectedBed?.roomName} • {selectedBed?.name}
                  </span>
                </div>
              </div>
              <button onClick={() => setShowBookingModal(false)} className="p-2 bg-slate-50 rounded-xl text-slate-400 hover:text-rose-500 transition-colors">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateBooking} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Customer Name *</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                    <input
                      required
                      type="text"
                      value={bookingForm.customerName}
                      onChange={e => setBookingForm({...bookingForm, customerName: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#1d7af2]/10 focus:border-[#1d7af2] transition-all"
                      placeholder="Full Name"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Mobile Number *</label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                    <input
                      required
                      type="tel"
                      maxLength={10}
                      value={bookingForm.mobileNumber}
                      onChange={e => setBookingForm({...bookingForm, mobileNumber: e.target.value.replace(/\D/g, '').slice(0, 10)})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#1d7af2]/10 focus:border-[#1d7af2] transition-all"
                      placeholder="10-digit phone"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1 block">Gender</label>
                  <CustomDropdown
                    value={bookingForm.gender}
                    options={[
                      { id: 'MALE', label: 'MALE' },
                      { id: 'FEMALE', label: 'FEMALE' },
                      { id: 'OTHER', label: 'OTHER' }
                    ]}
                    onChange={val => setBookingForm({...bookingForm, gender: val})}
                    className="w-full"
                    icon={User}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Planned Joining Date *</label>
                  <input
                    required
                    type="date"
                    min={dayjs().format('YYYY-MM-DD')}
                    value={bookingForm.plannedJoiningDate}
                    onChange={e => setBookingForm({...bookingForm, plannedJoiningDate: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#1d7af2]/10 focus:border-[#1d7af2] transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Token Booking Amount (₹) *</label>
                  <div className="relative">
                    <IndianRupee className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                    <input
                      required
                      type="number"
                      value={bookingForm.bookingAmount}
                      onChange={e => setBookingForm({...bookingForm, bookingAmount: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#1d7af2]/10 focus:border-[#1d7af2] transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Expected Advance (₹) *</label>
                  <div className="relative">
                    <IndianRupee className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                    <input
                      required
                      type="number"
                      value={bookingForm.expectedTotalAdvance}
                      onChange={e => setBookingForm({...bookingForm, expectedTotalAdvance: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#1d7af2]/10 focus:border-[#1d7af2] transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Special Instructions / Notes</label>
                <textarea
                  value={bookingForm.notes}
                  onChange={e => setBookingForm({...bookingForm, notes: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#1d7af2]/10 focus:border-[#1d7af2] transition-all min-h-[80px] resize-none"
                  placeholder="Notes regarding arrival time or special requests..."
                />
              </div>

              <button
                disabled={submitting}
                className="w-full bg-[#1d7af2] text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-100 hover:bg-[#1665d8] transition-all disabled:opacity-50 mt-2 flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" /> : 'Confirm Booking'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DRAWER: BOOKING DETAILS SLIDE-OVER */}
      <AnimatePresence>
        {viewDetails && (
          <div className="fixed inset-0 z-[110] overflow-hidden">
            {/* Backdrop Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setViewDetails(null)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
            />

            {/* Slide-Over Drawer Panel */}
            <div className="fixed inset-y-0 right-0 w-full flex justify-end pointer-events-none">
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="pointer-events-auto w-full sm:max-w-md bg-white shadow-2xl flex flex-col border-l border-slate-200 relative z-10"
                onClick={e => e.stopPropagation()}
              >
                {/* Drawer Header */}
                <div className="px-6 py-5 bg-slate-900 text-white flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-11 w-11 bg-[#1d7af2] text-white rounded-xl flex items-center justify-center font-black text-lg shrink-0 shadow-xs border border-blue-400/30">
                      {viewDetails.customerName?.charAt(0) || 'U'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-black uppercase tracking-tight text-white truncate">
                          {viewDetails.customerName}
                        </h3>
                        <StatusPill status={viewDetails.status} />
                      </div>
                      <p className="text-[10px] font-black text-blue-200 uppercase tracking-widest mt-0.5 truncate">
                        Booking ID #{viewDetails.id?.slice(-8)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setViewDetails(null)}
                    className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0 ml-2"
                    title="Close"
                  >
                    <X size={18} strokeWidth={2.5} />
                  </button>
                </div>

                {/* Drawer Content Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar bg-slate-50/40">
                  
                  {/* RESIDENT & CONTACT INFORMATION */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight border-b border-slate-100 pb-2.5 flex items-center gap-2">
                      <User size={15} className="text-[#1d7af2]" /> Resident Details
                    </h4>
                    <div className="grid grid-cols-2 gap-3 text-xs font-bold text-slate-900">
                      <div>
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Full Name</span>
                        <span className="text-slate-800">{viewDetails.customerName}</span>
                      </div>
                      <div>
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Mobile Number</span>
                        <span className="text-slate-800">{viewDetails.mobileNumber}</span>
                      </div>
                      {viewDetails.gender && (
                        <div>
                          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Gender</span>
                          <span className="text-slate-800">{viewDetails.gender}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ROOM ALLOCATION & DATES */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight border-b border-slate-100 pb-2.5 flex items-center gap-2">
                      <Building2 size={15} className="text-[#1d7af2]" /> Allocation & Stay
                    </h4>
                    <div className="space-y-2.5 text-xs font-bold text-slate-900">
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Assigned Room & Bed</span>
                        <span className="text-[#1d7af2] font-black">{viewDetails.roomName} • {viewDetails.bedName}</span>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Planned Joining Date</span>
                        <span className="text-slate-800">{dayjs(viewDetails.plannedJoiningDate).format('DD MMM YYYY')}</span>
                      </div>
                      {viewDetails.bookingExpiryDate && (
                        <div className="flex items-center justify-between py-1">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Reservation Expiry Date</span>
                          <span className="text-rose-500 font-black">{dayjs(viewDetails.bookingExpiryDate).format('DD MMM YYYY')}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* FINANCIAL SUMMARY */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight border-b border-slate-100 pb-2.5 flex items-center gap-2">
                      <IndianRupee size={15} className="text-[#1d7af2]" /> Payment & Advance
                    </h4>
                    <div className="grid grid-cols-2 gap-3 text-xs font-bold">
                      <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-100">
                        <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest block mb-0.5">Token Paid</span>
                        <span className="text-base font-black text-emerald-700">₹{viewDetails.bookingAmount || 0}</span>
                      </div>
                      <div className="bg-[#eaf3ff]/70 p-3 rounded-xl border border-[#cce1fb]">
                        <span className="text-[8px] font-black text-[#1d7af2] uppercase tracking-widest block mb-0.5">Expected Advance</span>
                        <span className="text-base font-black text-[#172033]">₹{viewDetails.expectedTotalAdvance || 0}</span>
                      </div>
                    </div>
                  </div>

                  {/* SPECIAL INSTRUCTIONS / NOTES */}
                  {viewDetails.notes && (
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-2">
                      <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight border-b border-slate-100 pb-2 flex items-center gap-2">
                        <FileText size={15} className="text-[#1d7af2]" /> Special Instructions / Notes
                      </h4>
                      <p className="text-xs font-medium text-slate-600 leading-relaxed italic bg-slate-50 p-3 rounded-xl border border-slate-100">
                        "{viewDetails.notes}"
                      </p>
                    </div>
                  )}

                </div>

                {/* Drawer Fixed Footer Bar */}
                <div className="p-4 bg-white border-t border-slate-200/80 shrink-0 flex flex-col gap-2 shadow-lg">
                  {(viewDetails.status === 'BOOKED' || viewDetails.status === 'CONFIRMED') && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setBookingToCancel(viewDetails)
                          setShowCancelModal(true)
                          setViewDetails(null)
                        }}
                        className="w-full bg-rose-50 text-rose-600 border border-rose-100 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-100 transition-all active:scale-95 cursor-pointer text-center"
                      >
                        Cancel Booking
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const targetPgId = viewDetails.pgId || pgId
                          const prefillData = {
                            bookingId: viewDetails.id,
                            name: viewDetails.customerName || '',
                            mobileNumber: viewDetails.mobileNumber || '',
                            roomType: viewDetails.roomType || '',
                            sharing: viewDetails.sharing ? String(viewDetails.sharing) : '',
                            joiningType: 'MONTHLY',
                            dateOfJoining: viewDetails.plannedJoiningDate || '',
                            advance: String(viewDetails.expectedTotalAdvance || viewDetails.bookingAmount || '0')
                          }
                          setViewDetails(null)
                          navigate(`/owner/register-tenant/${targetPgId}`, {
                            state: { prefill: prefillData }
                          })
                        }}
                        className="w-full bg-[#1d7af2] text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#1565d8] transition-all shadow-md shadow-blue-100 active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <UserPlus size={13} />
                        Check In Tenant
                      </button>
                    </div>
                  )}
                  <button
                    onClick={() => setViewDetails(null)}
                    className="w-full bg-slate-100 text-slate-600 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95 cursor-pointer text-center"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* CONFIRM CANCELLATION MODAL */}
      <ConfirmModal
        open={showCancelModal}
        title="Cancel Reservation"
        message="Are you sure you want to cancel this booking? This will release the bed back to availability map."
        confirmText="Confirm Cancellation"
        onConfirm={handleCancelBooking}
        onCancel={() => setShowCancelModal(false)}
      />

      {/* SUCCESS MODAL */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-md" onClick={() => setShowSuccessModal(false)} />
          <div className="relative z-10 w-full max-w-sm bg-white rounded-2xl p-8 text-center shadow-2xl border border-slate-200">
            <div className="h-16 w-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4 border border-emerald-100 shadow-sm">
              <CheckCircle2 size={36} />
            </div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight mb-1 uppercase">Booking Confirmed</h3>
            <p className="text-slate-500 font-medium mb-6 text-xs leading-relaxed">
              The booking has been successfully recorded. You can view and manage it in the active reservations list.
            </p>
            <button
              onClick={() => setShowSuccessModal(false)}
              className="w-full bg-slate-900 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-md"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
