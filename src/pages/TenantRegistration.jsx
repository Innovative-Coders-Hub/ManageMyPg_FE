import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import dayjs from 'dayjs'
import toast from 'react-hot-toast'
import SEO from '../components/SEO'
import { getFullImageUrl } from '../api/api'
import {
  User,
  Users,
  Mail,
  Phone,
  Fingerprint,
  Building2,
  Calendar,
  IndianRupee,
  MapPin,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  CheckCircle2,
  Activity,
  ShieldCheck,
  Briefcase,
  Droplets,
  Clock,
  FileSearch,
  Upload,
  Camera,
  Trash2,
  ImageIcon,
  X,
  ExternalLink,
  BedDouble,
  Wind,
  Wallet,
  Info
} from 'lucide-react'
import {
  registerTenant,
  ownerRegisterTenant,
  getPublicPgDetailsById,
  getAllPgs,
  sendRegistrationEmailOtp,
  verifyRegistrationEmailOtp,
  markBookingJoined
} from '../api/ownerAuth'
import { isStrictValidEmail, validateRegistrationEmail } from '../utils/emailValidator'
import { updateEnquiryStatus } from '../api/enquiryApi'
import ProfileImageCropper from '../components/models/ProfileImageCropper'

const JOINING_TYPES = ['DAILY', 'WEEKLY', 'MONTHLY']
const QUALIFICATIONS = ['10th', '12th', 'Graduate', 'Post Graduate', 'Other']
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const normalizeRoomType = (value) => {
  const raw = String(value ?? '').trim().toUpperCase().replace(/[\s-]+/g, '_')
  if (raw === 'NONAC' || raw === 'NON_AC') return 'NON_AC'
  return raw
}

const formatRoomTypeLabel = (value) =>
  normalizeRoomType(value) === 'NON_AC' ? 'NON AC' : String(value || '')

const normalizeSharing = (value) => String(value ?? '').replace(/[^0-9]/g, '')

const extractPricingList = (pg) => {
  if (!pg || typeof pg !== 'object') return []
  if (Array.isArray(pg.pricingList)) return pg.pricingList
  if (Array.isArray(pg.pricing)) return pg.pricing
  if (Array.isArray(pg.data?.pricingList)) return pg.data.pricingList
  return []
}

const containerVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, staggerChildren: 0.08 } }
}

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const DISPOSABLE_EMAIL_DOMAINS = [
  'mailinator.com', 'tempmail.com', '10minutemail.com', 'guerrillamail.com', 'yopmail.com', 'throwawaymail.com'
]
const COMMON_DISPOSABLE_PATTERNS = ['mailinator', 'tempmail', '10minute', 'guerrilla', 'yopmail', 'throwaway']

function isSuspiciousEmailDomain(email) {
  const domain = email.split('@')[1]
  if (!domain || !domain.includes('.')) return true
  const parts = domain.split('.')
  const tld = parts[parts.length - 1]
  return tld.length < 2 || tld.length > 15
}

export default function TenantRegistration({ ownerAssisted = false }) {
  const { pgId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const prefill = location.state?.prefill || null

  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [pinLoading, setPinLoading] = useState(false)
  const [pinError, setPinError] = useState('')
  const [areas, setAreas] = useState([])
  const [errors, setErrors] = useState({})
  const [pgDetails, setPgDetails] = useState(null)
  const [pgLoading, setPgLoading] = useState(true)
  const [pgError, setPgError] = useState('')
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [showTermsModal, setShowTermsModal] = useState(false)
  const [termsModalChecked, setTermsModalChecked] = useState(false)
  const [termsBlobUrl, setTermsBlobUrl] = useState('')
  const [termsBlobLoading, setTermsBlobLoading] = useState(false)
  const [termsBlobError, setTermsBlobError] = useState('')

  // Email OTP verification state (public self-registration only)
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [otpLoading, setOtpLoading] = useState(false)
  const [verifyLoading, setVerifyLoading] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)

  // Document & photo upload state
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [photoCropped, setPhotoCropped] = useState(null)
  const [showCropper, setShowCropper] = useState(false)
  const [aadhaarFile, setAadhaarFile] = useState(null)
  const [panFile, setPanFile] = useState(null)
  const [idCardFile, setIdCardFile] = useState(null)

  const today = dayjs().format('YYYY-MM-DD')

  useEffect(() => {
    let cancelled = false
    const fetchPgInfo = async () => {
      setPgLoading(true)
      setPgError('')
      try {
        let resolved = await getPublicPgDetailsById(pgId)
        if (!resolved || !resolved.id) {
          throw new Error('PG not found')
        }
        if (ownerAssisted && extractPricingList(resolved).length === 0) {
          try {
            const list = await getAllPgs()
            const matched = Array.isArray(list) ? list.find(p => String(p.id) === String(pgId)) : null
            if (matched) {
              resolved = {
                ...resolved,
                ...matched,
                pricingList: extractPricingList(matched)
              }
            }
          } catch {
            // Non-fatal fallback
          }
        }
        if (!cancelled) {
          setPgDetails(resolved)
          if (resolved.approved === false) {
            setPgError('Registrations are currently closed for this PG. Please contact the PG owner.')
          }
        }
      } catch (err) {
        console.error('Failed to fetch PG details', err)
        if (!cancelled) {
          setPgError(
            err?.response?.status === 404
              ? 'This PG registration link is invalid or no longer active. Please scan the latest QR code from your PG owner.'
              : 'Unable to load PG registration details right now. Please check your internet connection and try again.'
          )
        }
      } finally {
        if (!cancelled) setPgLoading(false)
      }
    }
    if (pgId) fetchPgInfo()
    else {
      setPgLoading(false)
      setPgError('Missing PG identifier in the registration link.')
    }
    return () => { cancelled = true }
  }, [pgId, ownerAssisted])

  const [form, setForm] = useState({
    name: prefill?.name || '',
    email: '',
    mobileNumber: prefill?.mobileNumber || '',
    password: '',
    confirmPassword: '',
    aadhaarNumber: '',
    sonOf: '',
    dateOfBirth: '',
    age: '',
    bloodGroup: '',
    qualification: '',
    vehicleNumber: '',
    parentNumber: '',
    referredByMobile: '',
    workCompany: '',
    joiningType: prefill?.joiningType || 'MONTHLY',
    dateOfJoining: prefill?.dateOfJoining || today,
    expectedCheckoutDate: '',
    sharing: prefill?.sharing || '',
    roomType: prefill?.roomType || '',
    customRent: false,
    monthlyRent: '',
    advance: prefill?.advance || '0',
    addressDto: {
      address: '',
      areaLocality: '',
      city: '',
      district: '',
      state: '',
      pinCode: '',
      country: 'India',
      landmark: ''
    }
  })

  // Pricing options derived from PG details (exact parity with Mobile)
  const pricingOptions = useMemo(() => {
    return extractPricingList(pgDetails)
      .map(item => ({
        sharing: normalizeSharing(item.sharing),
        roomType: normalizeRoomType(item.roomType || item.type),
        dailyRate: Number(item.dailyRate ?? item.dailyRent ?? 0) || 0,
        weeklyRate: Number(item.weeklyRate ?? item.weeklyRent ?? 0) || 0,
        monthlyRate: Number(item.monthlyRate ?? item.monthlyRent ?? item.rent ?? 0) || 0,
      }))
      .filter(item => item.sharing && item.roomType)
  }, [pgDetails])

  const roomTypeOptions = useMemo(
    () => Array.from(new Set(pricingOptions.map(i => i.roomType))),
    [pricingOptions]
  )

  const sharingOptions = useMemo(() => {
    const opts = Array.from(
      new Set(
        pricingOptions
          .filter(i => !form.roomType || i.roomType === normalizeRoomType(form.roomType))
          .map(i => i.sharing)
      )
    )
    opts.sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
    return opts
  }, [pricingOptions, form.roomType])

  const selectedPricing = useMemo(
    () => pricingOptions.find(
      i => i.sharing === normalizeSharing(form.sharing) &&
           i.roomType === normalizeRoomType(form.roomType)
    ),
    [pricingOptions, form.sharing, form.roomType]
  )

  const derivedRate = useMemo(() => {
    if (!selectedPricing) return 0
    if (form.joiningType === 'DAILY') return selectedPricing.dailyRate
    if (form.joiningType === 'WEEKLY') return selectedPricing.weeklyRate
    return selectedPricing.monthlyRate
  }, [selectedPricing, form.joiningType])

  useEffect(() => {
    if (showSuccess) {
      const timer = setTimeout(() => {
        navigate(ownerAssisted ? '/tenants' : '/manage/mypg/signin')
      }, ownerAssisted ? 2500 : 5000)
      return () => clearTimeout(timer)
    }
  }, [showSuccess, navigate, ownerAssisted])

  const updateField = (path, value) => {
    setForm(prev => {
      if (path.includes('.')) {
        const [p, c] = path.split('.')
        return { ...prev, [p]: { ...prev[p], [c]: value } }
      }
      if (path === 'aadhaarNumber') {
        const digits = String(value ?? '').replace(/\D/g, '').slice(0, 12)
        const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1-')
        return { ...prev, aadhaarNumber: formatted }
      }
      if (path === 'joiningType') {
        return {
          ...prev,
          joiningType: value,
          expectedCheckoutDate: value === 'MONTHLY' ? '' : prev.expectedCheckoutDate,
          advance: value === 'MONTHLY' ? prev.advance : '0',
        }
      }
      if (path === 'roomType') {
        const normalized = normalizeRoomType(value)
        const stillValid = pricingOptions.some(
          i => i.roomType === normalized && i.sharing === normalizeSharing(prev.sharing)
        )
        return { ...prev, roomType: normalized, sharing: stillValid ? prev.sharing : '' }
      }
      return { ...prev, [path]: value }
    })

    if (path === 'email') {
      if (!ownerAssisted && (otpSent || emailVerified)) {
        setOtpSent(false)
        setOtpCode('')
        setEmailVerified(false)
      }
      let error = ''
      if (!value) error = 'Email is required'
      else if (!EMAIL_REGEX.test(value)) error = 'Invalid email format'
      else {
        const domain = value.split('@')[1]?.toLowerCase()
        if (
          DISPOSABLE_EMAIL_DOMAINS.includes(domain) ||
          COMMON_DISPOSABLE_PATTERNS.some(p => domain?.includes(p)) ||
          isSuspiciousEmailDomain(value)
        ) {
          error = 'Disposable/Invalid email domain'
        }
      }
      setErrors(prev => ({ ...prev, email: error }))
    } else {
      setErrors(prev => ({ ...prev, [path]: undefined }))
    }
  }

  const onDobChange = (v) => {
    updateField('dateOfBirth', v)
    if (v) {
      updateField('age', String(Math.max(0, dayjs().diff(dayjs(v), 'year'))))
    } else {
      updateField('age', '')
    }
  }

  const fetchAddressFromPincode = async (pin) => {
    try {
      setPinLoading(true)
      setPinError('')
      setAreas([])
      const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`)
      const data = await res.json()
      if (!data[0] || data[0].Status !== 'Success') throw new Error()
      const postOffices = data[0].PostOffice || []
      const first = postOffices[0]
      setForm(prev => ({
        ...prev,
        addressDto: {
          ...prev.addressDto,
          city: first.Block || first.Name || first.District || '',
          district: first.District || '',
          state: first.State || '',
          country: first.Country || 'India',
          areaLocality: postOffices.length === 1 ? (first.Name || '') : prev.addressDto.areaLocality,
        }
      }))
      setAreas(postOffices)
    } catch {
      setPinError('Invalid pincode')
    } finally {
      setPinLoading(false)
    }
  }

  const isEmailReadyForOtp = Boolean(form.email && isStrictValidEmail(form.email) && !errors.email)

  const handleSendEmailOtp = async () => {
    const emailErr = validateRegistrationEmail(form.email)
    if (emailErr) {
      toast.error(emailErr)
      return
    }
    setOtpLoading(true)
    try {
      const res = await sendRegistrationEmailOtp({
        email: form.email.trim(),
        userType: 'TENANT',
        pgId,
        pgName: pgDetails?.pgName,
      })
      setOtpSent(true)
      toast.success(res?.message || 'Verification OTP sent to your email')
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.response?.data?.error || 'Failed to send verification OTP')
    } finally {
      setOtpLoading(false)
    }
  }

  const handleVerifyEmailOtp = async () => {
    if (otpCode.trim().length < 6) {
      toast.error('Please enter the 6-digit OTP')
      return
    }
    setVerifyLoading(true)
    try {
      const res = await verifyRegistrationEmailOtp({
        email: form.email.trim(),
        otp: otpCode.trim(),
      })
      setEmailVerified(true)
      setOtpSent(false)
      toast.success(res?.message || 'Email verified successfully!')
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.response?.data?.error || 'Invalid or expired OTP')
    } finally {
      setVerifyLoading(false)
    }
  }

  const validateStep1 = () => {
    const e = {}
    if (!photoFile) e.photo = 'Profile photo is required'
    if (!form.name.trim()) e.name = 'Required'
    if (!form.email.trim()) e.email = 'Required'
    else if (!EMAIL_REGEX.test(form.email.trim())) e.email = 'Invalid email format'
    else if (!ownerAssisted && !emailVerified) e.email = 'Please verify your email with OTP'
    else if (errors.email) e.email = errors.email

    if (!/^\d{10}$/.test(form.mobileNumber.trim())) e.mobileNumber = 'Enter 10-digit mobile'
    if (!ownerAssisted) {
      if (!form.password) e.password = 'Required'
      else if (form.password.length < 6) e.password = 'Min 6 characters'
      if (!form.confirmPassword) e.confirmPassword = 'Required'
      else if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match'
    }
    if (!/^\d{12}$/.test(form.aadhaarNumber.replace(/-/g, '').trim())) e.aadhaarNumber = 'Enter 12-digit Aadhaar'
    if (!form.sonOf.trim()) e.sonOf = 'Required'
    if (!form.dateOfBirth) e.dateOfBirth = 'Required'
    if (!form.qualification) e.qualification = 'Required'
    if (!/^\d{10}$/.test(form.parentNumber.trim())) e.parentNumber = 'Enter 10-digit contact'
    if (form.referredByMobile && !/^\d{10}$/.test(form.referredByMobile.trim())) {
      e.referredByMobile = 'Enter valid 10-digit mobile'
    }
    if (!form.workCompany.trim()) e.workCompany = 'Required'
    if (!form.joiningType) e.joiningType = 'Required'
    if (!form.dateOfJoining) e.dateOfJoining = 'Required'
    if (form.joiningType !== 'MONTHLY' && !form.expectedCheckoutDate) {
      e.expectedCheckoutDate = 'Required for Daily/Weekly'
    }
    if (pricingOptions.length > 0 && !form.roomType) e.roomType = 'Required'
    if (pricingOptions.length > 0 && !form.sharing) e.sharing = 'Required'
    if (form.joiningType === 'MONTHLY' && (form.advance === '' || Number(form.advance) < 0)) {
      e.advance = 'Advance is required'
    }
    if (form.customRent && (!form.monthlyRent || Number(form.monthlyRent) <= 0)) {
      e.monthlyRent = 'Enter custom rent amount'
    }

    setErrors(e)
    if (Object.keys(e).length > 0) {
      toast.error('Please complete all required fields in Step 1')
      return false
    }
    return true
  }

  const validateStep2 = () => {
    const e = {}
    const { address, areaLocality, city, district, state, pinCode } = form.addressDto
    if (!address.trim()) e['addressDto.address'] = 'Required'
    if (!pinCode.trim() || pinCode.trim().length !== 6) e['addressDto.pinCode'] = '6-digit pincode required'
    if (!areaLocality.trim()) e['addressDto.areaLocality'] = 'Required'
    if (!city.trim()) e['addressDto.city'] = 'Required'
    if (!district.trim()) e['addressDto.district'] = 'Required'
    if (!state.trim()) e['addressDto.state'] = 'Required'

    setErrors(e)
    if (Object.keys(e).length > 0) {
      toast.error('Please fill all required address details')
      return false
    }
    return true
  }

  const validateStep3 = () => {
    const e = {}
    if (!aadhaarFile) e.aadhaar = 'Aadhaar document is required'
    if (!agreedToTerms) e.agree = `You must agree to ${pgDetails?.pgName || 'this PG'}'s Terms & Conditions and Privacy Policy`

    setErrors(e)
    if (Object.keys(e).length > 0) {
      toast.error(`Please upload Aadhaar and accept ${pgDetails?.pgName || 'PG'} Terms & Conditions`)
      return false
    }
    return true
  }

  const dataURLtoBlob = (dataURL) => {
    const arr = dataURL.split(',')
    const mime = arr[0].match(/:(.*?);/)[1]
    const bstr = atob(arr[1])
    let n = bstr.length
    const u8arr = new Uint8Array(n)
    while (n--) u8arr[n] = bstr.charCodeAt(n)
    return new Blob([u8arr], { type: mime })
  }

  const handlePhotoSelect = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setPhotoPreview(reader.result)
      setShowCropper(true)
    }
    reader.readAsDataURL(file)
  }

  const handleCropSave = (croppedDataURL) => {
    setPhotoCropped(croppedDataURL)
    const blob = dataURLtoBlob(croppedDataURL)
    setPhotoFile(new File([blob], 'photo.jpg', { type: 'image/jpeg' }))
    setErrors(prev => ({ ...prev, photo: undefined }))
    setShowCropper(false)
    setPhotoPreview(null)
  }

  const handleSubmit = async () => {
    if (!validateStep1()) { setStep(1); return }
    if (!validateStep2()) { setStep(2); return }
    if (!validateStep3()) { setStep(3); return }

    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        username: form.email.trim().toLowerCase(),
        mobileNumber: form.mobileNumber.trim(),
        aadhaarNumber: form.aadhaarNumber.replace(/-/g, '').trim(),
        panNumber: null,
        sonOf: form.sonOf.trim(),
        dateOfBirth: form.dateOfBirth,
        age: parseInt(form.age, 10) || 0,
        bloodGroup: form.bloodGroup,
        qualification: form.qualification,
        vehicleNumber: form.vehicleNumber?.trim() || '',
        parentNumber: form.parentNumber.trim(),
        referredByMobile: form.referredByMobile ? form.referredByMobile.trim() : null,
        workCompany: form.workCompany.trim(),
        joiningType: form.joiningType,
        sharing: parseInt(form.sharing, 10) || 0,
        roomType: form.roomType,
        customRent: Boolean(form.customRent),
        advance: form.joiningType === 'MONTHLY' ? parseFloat(form.advance) || 0 : 0,
        expectedCheckoutDate: form.expectedCheckoutDate || null,
        dateOfJoining: form.dateOfJoining,
        pgId,
        addressDto: {
          address: form.addressDto.address.trim(),
          areaLocality: form.addressDto.areaLocality.trim(),
          city: form.addressDto.city.trim(),
          district: form.addressDto.district.trim(),
          state: form.addressDto.state.trim(),
          pinCode: form.addressDto.pinCode.trim(),
          country: form.addressDto.country || 'India',
          landmark: form.addressDto.landmark?.trim() || '',
        },
      }
      if (!ownerAssisted) {
        payload.password = form.password
      }
      if (form.customRent) {
        payload.monthlyRent = parseFloat(form.monthlyRent) || 0
      }

      const formData = new FormData()
      formData.append('request', new Blob([JSON.stringify(payload)], { type: 'application/json' }))
      formData.append('photo', photoFile)
      formData.append('aadhaar', aadhaarFile)
      if (panFile) formData.append('pan', panFile)
      if (idCardFile) formData.append('idCard', idCardFile)

      let regRes = null
      if (ownerAssisted) {
        regRes = await ownerRegisterTenant(formData)
      } else {
        regRes = await registerTenant(formData)
      }

      if (ownerAssisted && prefill?.enquiryId) {
        const createdTenantId = regRes?.data?.id || regRes?.data?.tenantId || regRes?.id || null
        try {
          await updateEnquiryStatus(prefill.enquiryId, {
            status: 'CONVERTED',
            ...(createdTenantId ? { convertedTenantId: createdTenantId } : {})
          })
        } catch (convErr) {
          console.warn('Could not auto-mark enquiry as converted:', convErr)
        }
      }

      if (ownerAssisted && prefill?.bookingId) {
        try {
          await markBookingJoined(prefill.bookingId)
        } catch (bookErr) {
          console.warn('Could not auto-mark booking as joined:', bookErr)
        }
      }

      setShowSuccess(true)
      toast.success(ownerAssisted ? 'Tenant registered successfully!' : 'Registration submitted successfully!')
    } catch (err) {
      console.error(err)
      toast.error(
        err?.response?.data?.message ||
        'Registration failed. Please check details or email may already be registered.'
      )
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    if (!showTermsModal) return
    const onKey = (e) => {
      if (e.key === 'Escape') setShowTermsModal(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [showTermsModal])

  // Fetch PG T&C PDF as a Blob URL so it renders inline inside <iframe>
  // even when the backend sends X-Frame-Options: DENY or serves cross-origin.
  useEffect(() => {
    const rawUrl = pgDetails?.termsAndConditionsUrl
    const fullUrl = rawUrl ? getFullImageUrl(rawUrl) : ''
    const isImage = /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(fullUrl || '')
    if (!showTermsModal || !fullUrl || isImage) {
      setTermsBlobUrl('')
      setTermsBlobError('')
      setTermsBlobLoading(false)
      return
    }

    let objectUrl = ''
    let cancelled = false
    const loadPdfBlob = async () => {
      try {
        setTermsBlobLoading(true)
        setTermsBlobError('')
        const res = await fetch(fullUrl)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const blob = await res.blob()
        const pdfBlob =
          blob.type === 'application/pdf'
            ? blob
            : new Blob([blob], { type: 'application/pdf' })
        objectUrl = URL.createObjectURL(pdfBlob)
        if (!cancelled) setTermsBlobUrl(objectUrl)
      } catch {
        if (!cancelled) {
          setTermsBlobUrl('')
          setTermsBlobError('Inline preview is unavailable. Open the document in a new tab to read it.')
        }
      } finally {
        if (!cancelled) setTermsBlobLoading(false)
      }
    }
    loadPdfBlob()

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [showTermsModal, pgDetails?.termsAndConditionsUrl])

  const openTermsModal = (e) => {
    e?.stopPropagation()
    e?.preventDefault()
    setTermsModalChecked(agreedToTerms)
    setShowTermsModal(true)
  }

  const handleAgreeFromModal = () => {
    setAgreedToTerms(true)
    setErrors(prev => ({ ...prev, agree: undefined }))
    setShowTermsModal(false)
  }

  const formUnlocked = ownerAssisted || emailVerified

  if (pgLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-sm max-w-sm w-full">
          <Activity size={28} className="text-indigo-600 animate-spin mx-auto mb-3" />
          <p className="text-sm font-black text-slate-800 uppercase tracking-wider">Loading Registration Form</p>
          <p className="text-xs font-medium text-slate-400 mt-1">Fetching property details...</p>
        </div>
      </div>
    )
  }

  if (pgError && !ownerAssisted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-sm max-w-md w-full space-y-4">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
            <Building2 size={28} />
          </div>
          <h2 className="text-lg font-black text-slate-900">Registration Unavailable</h2>
          <p className="text-sm font-medium text-slate-500 leading-relaxed">{pgError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 cursor-pointer"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
      <SEO
        title={pgDetails ? `${pgDetails.pgName} - Resident Registration` : 'Resident Registration'}
        description={pgDetails ? `Join ${pgDetails.pgName} community. Register as a resident to manage your stay, rent payments, and more.` : 'Register as a resident in your PG community.'}
        canonical={pgId ? `/mmp/register/${pgId}` : '/'}
      />
      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="max-w-4xl mx-auto">
        {ownerAssisted && (
          <button
            type="button"
            onClick={() => navigate('/tenants')}
            className="mb-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-indigo-600 hover:border-indigo-200 text-xs font-black uppercase tracking-widest shadow-xs transition-all cursor-pointer"
          >
            <ChevronLeft size={15} />
            Back to Tenants
          </button>
        )}

        {/* Header Banner */}
        <div className="mb-5 sm:mb-8 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-slate-800 shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 sm:gap-5">
            <div className="h-14 w-14 sm:h-20 sm:w-20 rounded-xl sm:rounded-2xl bg-indigo-600/30 border border-indigo-400/30 text-indigo-300 flex items-center justify-center shrink-0 shadow-inner">
              <Building2 size={32} />
            </div>
            <div className="space-y-1 sm:space-y-1.5 flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-black uppercase tracking-wider">
                  {ownerAssisted ? 'Owner Registration' : 'Verified Property'}
                </span>
                {pgDetails?.businessName && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[9px] font-black uppercase tracking-wider truncate max-w-[180px]">
                    {pgDetails.businessName}
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-3xl font-black tracking-tight text-white uppercase leading-tight">
                {pgDetails ? pgDetails.pgName : 'Resident Registration'}
              </h1>
              <p className="text-xs sm:text-sm font-medium text-slate-300 flex items-center justify-center sm:justify-start gap-1.5 pt-0.5">
                <MapPin size={13} className="text-indigo-400 shrink-0" />
                <span>
                  {pgDetails?.address
                    ? (() => {
                        const seen = new Set()
                        return [pgDetails.address.areaLocality, pgDetails.address.city, pgDetails.address.state]
                          .map((part) => String(part || '').trim())
                          .filter((part) => {
                            if (!part) return false
                            const key = part.toLowerCase()
                            if (seen.has(key)) return false
                            seen.add(key)
                            return true
                          })
                          .join(', ')
                      })()
                    : 'Complete resident details to register'}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* 3-Step Indicator (exact match to Mobile) */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4 sm:mb-6">
          {[
            { num: 1, title: 'Personal & Stay', shortTitle: 'Personal', sub: 'Info & pricing' },
            { num: 2, title: 'Address', shortTitle: 'Address', sub: 'Permanent record' },
            { num: 3, title: 'Documents', shortTitle: 'Documents', sub: 'KYC & agreement' },
          ].map(item => (
            <button
              key={item.num}
              type="button"
              onClick={() => item.num < step && setStep(item.num)}
              className={`p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all flex flex-col sm:flex-row items-center justify-center sm:justify-start text-center sm:text-left gap-1.5 sm:gap-3 ${
                step === item.num
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
                  : item.num < step
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-pointer'
                  : 'bg-white text-slate-400 border-slate-200 cursor-default'
              }`}
            >
              <div className={`h-7 w-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                step === item.num ? 'bg-white/20 text-white' : item.num < step ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
              }`}>
                {item.num < step ? <CheckCircle2 size={15} /> : item.num}
              </div>
              <div className="min-w-0 max-w-full">
                <p className="sm:hidden text-[9.5px] font-black uppercase tracking-wide leading-tight truncate">{item.shortTitle}</p>
                <p className="hidden sm:block text-xs font-black uppercase tracking-wider truncate">{item.title}</p>
                <p className={`hidden sm:block text-[10px] font-semibold truncate ${step === item.num ? 'text-indigo-100' : 'text-slate-400'}`}>{item.sub}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-8">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6 sm:space-y-8">
                {/* Email Verification / Input */}
                <div className="space-y-3 bg-slate-50/80 border border-slate-200 rounded-2xl p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                    <div className="flex-1">
                      <InputField
                        label="Email Address *"
                        icon={Mail}
                        type="email"
                        value={form.email}
                        onChange={v => updateField('email', v)}
                        error={
                          errors.email ||
                          (!ownerAssisted && !emailVerified && form.email.includes('@') && form.email.includes('.') && !isEmailReadyForOtp
                            ? validateRegistrationEmail(form.email)
                            : undefined)
                        }
                        placeholder="john@company.com"
                      />
                    </div>
                    {!ownerAssisted && isEmailReadyForOtp && !emailVerified && (
                      <button
                        type="button"
                        onClick={handleSendEmailOtp}
                        disabled={otpLoading}
                        className="h-[46px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider transition-all shadow-sm disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        {otpLoading ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send OTP'}
                      </button>
                    )}
                    {!ownerAssisted && emailVerified && (
                      <div className="h-[46px] px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shrink-0">
                        <CheckCircle2 size={15} /> Verified
                      </div>
                    )}
                  </div>

                  {ownerAssisted && (
                    <p className="text-[11px] font-semibold text-indigo-600">
                      After registration &amp; approval, the tenant can use Forgot Password on the app to set their password.
                    </p>
                  )}

                  {!ownerAssisted && !emailVerified && (
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-2">
                      <ShieldCheck size={14} className="text-amber-600 shrink-0" />
                      <span>Verify your email with OTP to unlock the registration form below.</span>
                    </p>
                  )}

                  {!ownerAssisted && otpSent && !emailVerified && (
                    <div className="flex flex-col sm:flex-row gap-3 pt-1">
                      <div className="relative flex-1">
                        <ShieldCheck size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-indigo-500" />
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpCode}
                          onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="Enter 6-digit OTP"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-indigo-300 bg-white text-sm font-mono tracking-widest text-slate-800 placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleVerifyEmailOtp}
                        disabled={verifyLoading || otpCode.length < 6}
                        className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider transition-all shadow-sm disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        {verifyLoading ? 'Verifying...' : 'Verify'}
                      </button>
                    </div>
                  )}
                </div>

                <div className={`space-y-6 sm:space-y-8 transition-opacity ${!formUnlocked ? 'opacity-50 pointer-events-none select-none' : ''}`}>
                  {/* Profile Photo */}
                  <SectionHeader icon={Camera} title="Profile Photo" subtitle="Required — face must be clearly visible" />
                  <div className="flex flex-col items-center gap-3">
                    <div className="relative">
                      {photoCropped ? (
                        <img src={photoCropped} alt="Profile" className="h-24 w-24 rounded-full object-cover border-4 border-indigo-100 shadow-md" />
                      ) : (
                        <div className="h-24 w-24 rounded-full bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400">
                          <Camera size={28} />
                        </div>
                      )}
                      {photoCropped && (
                        <button type="button" onClick={() => { setPhotoCropped(null); setPhotoFile(null) }} className="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow cursor-pointer hover:bg-rose-600">
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                    <label className="cursor-pointer flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-black uppercase tracking-widest hover:bg-indigo-100 transition-colors">
                      <Upload size={14} />
                      {photoCropped ? 'Change Photo' : 'Upload Photo *'}
                      <input type="file" accept="image/*" className="hidden" onChange={handlePhotoSelect} />
                    </label>
                    {errors.photo && <p className="text-[10px] font-bold text-rose-500">{errors.photo}</p>}
                  </div>

                  {/* Identity & Personal */}
                  <SectionHeader icon={User} title="Identity & Personal Info" subtitle="Resident credentials and emergency details" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                    <InputField label="Full Name *" icon={User} value={form.name} onChange={v => updateField('name', v)} error={errors.name} placeholder="John Doe" />
                    <InputField label="Mobile Number *" icon={Phone} numeric maxLength={10} value={form.mobileNumber} onChange={v => updateField('mobileNumber', v)} error={errors.mobileNumber} placeholder="9876543210" />
                    {!ownerAssisted && (
                      <>
                        <InputField label="Password *" icon={ShieldCheck} type="password" value={form.password} onChange={v => updateField('password', v)} error={errors.password} placeholder="Min 6 characters" />
                        <InputField label="Confirm Password *" icon={ShieldCheck} type="password" value={form.confirmPassword} onChange={v => updateField('confirmPassword', v)} error={errors.confirmPassword} placeholder="Re-enter password" />
                      </>
                    )}
                    <InputField label="Emergency Contact *" icon={Phone} numeric maxLength={10} value={form.parentNumber} onChange={v => updateField('parentNumber', v)} error={errors.parentNumber} placeholder="Parent / guardian number" />
                    <InputField label="Referred By (Mobile - Optional)" icon={Users} numeric maxLength={10} value={form.referredByMobile} onChange={v => updateField('referredByMobile', v)} error={errors.referredByMobile} placeholder="Referrer mobile no." />
                    <InputField label="Aadhaar Number *" icon={Fingerprint} maxLength={14} value={form.aadhaarNumber} onChange={v => updateField('aadhaarNumber', v)} error={errors.aadhaarNumber} placeholder="XXXX-XXXX-XXXX" />
                    <InputField label="Son / Daughter Of *" icon={User} value={form.sonOf} onChange={v => updateField('sonOf', v)} error={errors.sonOf} placeholder="Parent / Guardian Name" />
                    <InputField label="Work / Company *" icon={Briefcase} value={form.workCompany} onChange={v => updateField('workCompany', v)} error={errors.workCompany} placeholder="Employer or College" />
                    <InputField label="Date of Birth *" icon={Calendar} type="date" value={form.dateOfBirth} onChange={onDobChange} error={errors.dateOfBirth} />
                    <SelectField label="Qualification *" icon={Briefcase} value={form.qualification} options={QUALIFICATIONS} onChange={v => updateField('qualification', v)} error={errors.qualification} />
                    <SelectField label="Blood Group" icon={Droplets} value={form.bloodGroup} options={BLOOD_GROUPS} onChange={v => updateField('bloodGroup', v)} />
                    <InputField label="Vehicle No. (Optional)" icon={Activity} value={form.vehicleNumber} onChange={v => updateField('vehicleNumber', v)} placeholder="e.g. TS09AB1234" />
                  </div>

                  {/* Stay & Pricing (exact match to Mobile) */}
                  <SectionHeader icon={IndianRupee} title="Stay & Pricing Details" subtitle="Room sharing, joining type, and rent details" />
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                    <SelectField label="Joining Type *" icon={Clock} value={form.joiningType} options={JOINING_TYPES} onChange={v => updateField('joiningType', v)} error={errors.joiningType} />
                    <InputField
                      label="Date of Joining *"
                      icon={Calendar}
                      type="date"
                      min={ownerAssisted ? undefined : today}
                      value={form.dateOfJoining}
                      onChange={v => updateField('dateOfJoining', v)}
                      error={errors.dateOfJoining}
                    />
                    {form.joiningType !== 'MONTHLY' && (
                      <InputField
                        label="Expected Checkout *"
                        icon={Calendar}
                        type="date"
                        min={form.dateOfJoining || today}
                        value={form.expectedCheckoutDate}
                        onChange={v => updateField('expectedCheckoutDate', v)}
                        error={errors.expectedCheckoutDate}
                      />
                    )}
                  </div>

                  {pricingOptions.length > 0 && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                        <SelectField
                          label="Room Type *"
                          icon={Wind}
                          value={form.roomType}
                          options={roomTypeOptions}
                          formatOption={formatRoomTypeLabel}
                          onChange={v => updateField('roomType', v)}
                          error={errors.roomType}
                        />
                        <SelectField
                          label="Sharing *"
                          icon={BedDouble}
                          value={form.sharing}
                          options={sharingOptions}
                          formatOption={v => `${v} Sharing`}
                          onChange={v => updateField('sharing', v)}
                          error={errors.sharing}
                        />
                      </div>

                      {form.roomType && form.sharing && (
                        selectedPricing ? (
                          <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 sm:p-5 space-y-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Wallet className="w-4 h-4 text-indigo-600" />
                                <span className="text-[11px] sm:text-xs font-black text-indigo-600 uppercase tracking-wider">
                                  {form.customRent ? 'Standard PG Rate (Reference)' : 'Configured Rent Details'}
                                </span>
                              </div>
                              <span className="text-xs font-extrabold text-slate-700">
                                {formatRoomTypeLabel(form.roomType)} • {form.sharing} Sharing
                              </span>
                            </div>

                            <div className={`grid grid-cols-1 ${selectedPricing.weeklyRate > 0 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
                              <div
                                className={`rounded-xl p-3.5 border transition-all ${
                                  !form.customRent && form.joiningType === 'MONTHLY'
                                    ? 'bg-indigo-100/80 border-indigo-500 shadow-sm shadow-indigo-100'
                                    : 'bg-white border-slate-200'
                                }`}
                              >
                                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                                  Monthly
                                </p>
                                <p
                                  className={`text-lg font-black ${
                                    !form.customRent && form.joiningType === 'MONTHLY'
                                      ? 'text-indigo-700'
                                      : 'text-slate-800'
                                  }`}
                                >
                                  ₹{Number(selectedPricing.monthlyRate || 0).toLocaleString('en-IN')}
                                </p>
                              </div>

                              {selectedPricing.weeklyRate > 0 && (
                                <div
                                  className={`rounded-xl p-3.5 border transition-all ${
                                    !form.customRent && form.joiningType === 'WEEKLY'
                                      ? 'bg-indigo-100/80 border-indigo-500 shadow-sm shadow-indigo-100'
                                      : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                                    Weekly
                                  </p>
                                  <p
                                    className={`text-lg font-black ${
                                      !form.customRent && form.joiningType === 'WEEKLY'
                                        ? 'text-indigo-700'
                                        : 'text-slate-800'
                                    }`}
                                  >
                                    ₹{Number(selectedPricing.weeklyRate || 0).toLocaleString('en-IN')}
                                  </p>
                                </div>
                              )}

                              <div
                                className={`rounded-xl p-3.5 border transition-all ${
                                  !form.customRent &&
                                  (form.joiningType === 'DAILY' ||
                                    (form.joiningType === 'WEEKLY' && !selectedPricing.weeklyRate))
                                    ? 'bg-indigo-100/80 border-indigo-500 shadow-sm shadow-indigo-100'
                                    : 'bg-white border-slate-200'
                                }`}
                              >
                                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                                  Daily
                                </p>
                                <p
                                  className={`text-lg font-black ${
                                    !form.customRent &&
                                    (form.joiningType === 'DAILY' ||
                                      (form.joiningType === 'WEEKLY' && !selectedPricing.weeklyRate))
                                      ? 'text-indigo-700'
                                      : 'text-slate-800'
                                  }`}
                                >
                                  ₹{Number(selectedPricing.dailyRate || 0).toLocaleString('en-IN')}
                                </p>
                              </div>
                            </div>

                            <p className="text-xs font-medium text-slate-600 leading-relaxed">
                              {form.customRent
                                ? 'Custom rent is enabled below and will override the standard rate.'
                                : `Rent is auto-applied by the server based on ${formatRoomTypeLabel(form.roomType)}, ${form.sharing} sharing, and ${form.joiningType} stay.`}
                            </p>
                          </div>
                        ) : (
                          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-2.5">
                            <Info className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                            <p className="text-xs font-medium text-amber-800 leading-relaxed">
                              No standard rate is configured for {formatRoomTypeLabel(form.roomType)}, {form.sharing} sharing. You can enable Custom Rent below if needed.
                            </p>
                          </div>
                        )
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-start">
                    {form.joiningType === 'MONTHLY' && (
                      <InputField
                        label="Advance Amount *"
                        icon={IndianRupee}
                        type="number"
                        value={form.advance}
                        onChange={v => updateField('advance', v)}
                        error={errors.advance}
                        placeholder="0"
                      />
                    )}
                    <div className="space-y-3">
                      <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
                        <input
                          type="checkbox"
                          checked={form.customRent}
                          onChange={e => {
                            const checked = e.target.checked
                            setForm(prev => ({
                              ...prev,
                              customRent: checked,
                              monthlyRent:
                                checked && !prev.monthlyRent && derivedRate > 0
                                  ? String(derivedRate)
                                  : checked
                                  ? prev.monthlyRent
                                  : ''
                            }))
                            if (errors.monthlyRent) {
                              setErrors(prev => {
                                const next = { ...prev }
                                delete next.monthlyRent
                                return next
                              })
                            }
                          }}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className="text-xs font-black text-slate-700 uppercase tracking-wider">Use Custom Rent</span>
                      </label>
                      {form.customRent && (
                        <InputField
                          label={form.joiningType === 'DAILY' ? 'Custom Daily Rent *' : form.joiningType === 'WEEKLY' ? 'Custom Weekly Rent *' : 'Custom Monthly Rent *'}
                          icon={IndianRupee}
                          type="number"
                          value={form.monthlyRent}
                          onChange={v => updateField('monthlyRent', v)}
                          error={errors.monthlyRent}
                          placeholder="Enter rent amount"
                        />
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <button
                      type="button"
                      disabled={!formUnlocked}
                      onClick={() => validateStep1() && setStep(2)}
                      className="group flex items-center gap-2 px-6 sm:px-8 py-3 sm:py-3.5 rounded-xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 disabled:opacity-50 cursor-pointer"
                    >
                      Next: Address
                      <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
                <SectionHeader icon={MapPin} title="Permanent Address" subtitle="Official residential address for records" />
                <InputField
                  label="Street Address / House No. *"
                  icon={MapPin}
                  value={form.addressDto.address}
                  onChange={v => updateField('addressDto.address', v)}
                  error={errors['addressDto.address']}
                  placeholder="Full street address"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                  <div className="relative">
                    <InputField
                      label="Pincode *"
                      icon={MapPin}
                      numeric
                      maxLength={6}
                      value={form.addressDto.pinCode}
                      onChange={v => {
                        updateField('addressDto.pinCode', v)
                        if (v.length === 6) fetchAddressFromPincode(v)
                      }}
                      error={errors['addressDto.pinCode']}
                      placeholder="6-digit pincode"
                    />
                    {pinLoading && <Activity size={16} className="absolute right-4 top-10 text-indigo-500 animate-spin" />}
                    {pinError && <p className="mt-1 text-[10px] font-bold text-rose-500">{pinError}</p>}
                  </div>
                  <InputField
                    label="Landmark (Optional)"
                    icon={MapPin}
                    value={form.addressDto.landmark}
                    onChange={v => updateField('addressDto.landmark', v)}
                    placeholder="Nearby landmark"
                  />
                </div>

                {areas.length > 1 ? (
                  <SelectField
                    label="Area / Locality *"
                    icon={MapPin}
                    value={form.addressDto.areaLocality}
                    options={areas.map(a => a.Name)}
                    onChange={v => updateField('addressDto.areaLocality', v)}
                    error={errors['addressDto.areaLocality']}
                  />
                ) : (
                  <InputField
                    label="Area / Locality *"
                    icon={MapPin}
                    value={form.addressDto.areaLocality}
                    onChange={v => updateField('addressDto.areaLocality', v)}
                    error={errors['addressDto.areaLocality']}
                    placeholder="Area or locality"
                  />
                )}

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <InputField label="City *" value={form.addressDto.city} onChange={v => updateField('addressDto.city', v)} error={errors['addressDto.city']} />
                  <InputField label="District *" value={form.addressDto.district} onChange={v => updateField('addressDto.district', v)} error={errors['addressDto.district']} />
                  <InputField label="State *" value={form.addressDto.state} onChange={v => updateField('addressDto.state', v)} error={errors['addressDto.state']} />
                  <InputField label="Country" value={form.addressDto.country} onChange={v => updateField('addressDto.country', v)} />
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100 gap-3">
                  <button type="button" onClick={() => setStep(1)} className="flex items-center gap-1.5 px-5 py-3 rounded-xl border border-slate-200 text-slate-600 text-xs font-black uppercase tracking-widest hover:bg-slate-50 cursor-pointer">
                    <ChevronLeft size={16} /> Back
                  </button>
                  <button type="button" onClick={() => validateStep2() && setStep(3)} className="group flex items-center gap-2 px-6 sm:px-8 py-3 rounded-xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 shadow-lg shadow-indigo-200 cursor-pointer">
                    Next: Documents
                    <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
                <SectionHeader icon={Upload} title="Identity Documents" subtitle="Aadhaar is required — PAN & ID Card are optional" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DocUpload label="Aadhaar Card *" accept="image/*,.pdf" file={aadhaarFile} onSelect={f => { setAadhaarFile(f); setErrors(p => ({ ...p, aadhaar: undefined })) }} onRemove={() => setAadhaarFile(null)} required />
                  <DocUpload label="PAN Card (Optional)" accept="image/*,.pdf" file={panFile} onSelect={setPanFile} onRemove={() => setPanFile(null)} />
                  <DocUpload label="ID Card (Optional)" accept="image/*,.pdf" file={idCardFile} onSelect={setIdCardFile} onRemove={() => setIdCardFile(null)} />
                </div>
                {errors.aadhaar && <p className="text-xs font-bold text-rose-500">{errors.aadhaar}</p>}

                <div className="pt-4 border-t border-slate-100">
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={e => { setAgreedToTerms(e.target.checked); setErrors(p => ({ ...p, agree: undefined })) }}
                      className="w-5 h-5 mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-sm font-semibold text-slate-600 leading-relaxed">
                      I agree to{' '}
                      <button
                        type="button"
                        onClick={openTermsModal}
                        className="text-indigo-600 hover:text-indigo-700 underline inline-flex items-center gap-1 font-bold cursor-pointer"
                      >
                        {pgDetails?.pgName ? `${pgDetails.pgName} Terms & Conditions` : 'PG Terms & Conditions'} <FileSearch size={13} />
                      </button>{' '}
                      and ManageMyPG{' '}
                      <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="text-indigo-600 underline">
                        Privacy Policy
                      </a>.
                    </span>
                  </label>
                  {errors.agree && <p className="mt-1 text-xs font-bold text-rose-500">{errors.agree}</p>}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100 gap-3">
                  <button type="button" onClick={() => setStep(2)} className="flex items-center gap-1.5 px-5 py-3 rounded-xl border border-slate-200 text-slate-600 text-xs font-black uppercase tracking-widest hover:bg-slate-50 cursor-pointer">
                    <ChevronLeft size={16} /> Back
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSubmit}
                    className="flex items-center gap-2 px-6 sm:px-10 py-3 rounded-xl bg-emerald-600 text-white text-xs font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-md shadow-emerald-100 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? <Activity size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                    {ownerAssisted ? 'Register Tenant' : 'Submit Registration'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Terms & Conditions Modal */}
      <AnimatePresence>
        {showTermsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowTermsModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              className="relative bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden border border-slate-200"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <FileSearch size={18} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                      PG Terms &amp; Conditions
                    </h3>
                    <p className="text-[11px] font-semibold text-indigo-600 truncate">
                      {pgDetails?.pgName || 'Assigned PG'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {pgDetails?.termsAndConditionsUrl && (
                    <a
                      href={getFullImageUrl(pgDetails.termsAndConditionsUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-colors"
                    >
                      Open <ExternalLink size={12} />
                    </a>
                  )}
                  <button
                    type="button"
                    aria-label="Close Terms and Conditions"
                    onClick={() => setShowTermsModal(false)}
                    className="h-9 w-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto bg-slate-50 p-3 sm:p-4 min-h-[260px]">
                {pgDetails?.termsAndConditionsUrl ? (
                  (() => {
                    const fullTermsUrl = getFullImageUrl(pgDetails.termsAndConditionsUrl)
                    const isImage = /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(fullTermsUrl || '')
                    return isImage ? (
                      <img
                        src={fullTermsUrl}
                        alt="PG Terms and Conditions"
                        className="w-full h-auto rounded-xl border border-slate-200 bg-white"
                      />
                    ) : termsBlobLoading ? (
                      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2 min-h-[260px] flex flex-col items-center justify-center">
                        <Activity size={26} className="text-indigo-600 animate-spin" />
                        <p className="text-xs font-bold text-slate-600">
                          Loading {pgDetails?.pgName || 'PG'} Terms &amp; Conditions...
                        </p>
                      </div>
                    ) : termsBlobUrl ? (
                      <div className="space-y-3 h-full flex flex-col">
                        <iframe
                          title="PG Terms and Conditions"
                          src={termsBlobUrl}
                          className="w-full flex-1 min-h-[420px] rounded-xl border border-slate-200 bg-white"
                        />
                        <a
                          href={fullTermsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sm:hidden inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold"
                        >
                          Open Document in New Tab <ExternalLink size={13} />
                        </a>
                      </div>
                    ) : (
                      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 text-center space-y-3">
                        <p className="text-sm font-bold text-slate-800">
                          {pgDetails?.pgName || 'PG'} Terms &amp; Conditions PDF
                        </p>
                        <p className="text-xs text-slate-500">
                          {termsBlobError || 'Open the official document uploaded by the PG owner to review it.'}
                        </p>
                        <a
                          href={fullTermsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
                        >
                          Open PG T&amp;C Document <ExternalLink size={13} />
                        </a>
                      </div>
                    )
                  })()
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 text-center space-y-3">
                    <p className="text-sm font-bold text-slate-800">
                      PG T&amp;C Document Not Uploaded Yet
                    </p>
                    <p className="text-xs text-slate-500">
                      {pgDetails?.pgName || 'This PG'} has not uploaded its own Terms &amp; Conditions document yet. Please contact the PG owner if you would like to review their house rules before registering.
                    </p>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-5 sm:px-6 py-4 bg-white border-t border-slate-200 space-y-3 shrink-0">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={termsModalChecked}
                    onChange={e => setTermsModalChecked(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span className="text-xs sm:text-sm font-semibold text-slate-700">
                    I have read and agree to {pgDetails?.pgName ? `${pgDetails.pgName}'s` : 'the PG'} Terms &amp; Conditions
                  </span>
                </label>
                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowTermsModal(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-black uppercase tracking-widest cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={!termsModalChecked}
                    onClick={handleAgreeFromModal}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-black uppercase tracking-widest shadow-sm cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 size={14} />
                    Agree &amp; Continue
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Success Modal */}
      <AnimatePresence>
        {showSuccess && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} className="relative bg-white rounded-[2.5rem] p-10 text-center shadow-2xl max-w-sm w-full">
              <div className="mx-auto mb-6 h-16 w-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 size={36} />
              </div>
              <h3 className="text-2xl font-black text-slate-900 tracking-tight mb-2">
                {ownerAssisted ? 'Tenant Registered' : 'Registration Successful'}
              </h3>
              <p className="text-slate-500 font-medium mb-8 leading-relaxed text-sm">
                {ownerAssisted
                  ? 'After approving the tenant, they can use Forgot Password to set their own password. Returning to Tenants...'
                  : 'Your profile has been submitted for review. Redirecting to sign-in...'}
              </p>
              <div className="flex items-center justify-center gap-3">
                <Activity size={16} className="text-indigo-600 animate-spin" />
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Synchronizing Portal...</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Photo Crop Modal */}
      <AnimatePresence>
        {showCropper && photoPreview && (
          <ProfileImageCropper
            image={photoPreview}
            onCancel={() => { setShowCropper(false); setPhotoPreview(null) }}
            onSave={handleCropSave}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function DocUpload({ label, accept, file, onSelect, onRemove, required }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5">{label}</label>
      {file ? (
        <div className="flex items-center gap-2 px-3 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl">
          <div className="h-7 w-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <ImageIcon size={14} />
          </div>
          <span className="text-xs font-bold text-emerald-700 truncate flex-1">{file.name}</span>
          <button type="button" onClick={onRemove} className="text-rose-400 hover:text-rose-600 cursor-pointer shrink-0">
            <Trash2 size={13} />
          </button>
        </div>
      ) : (
        <label className="cursor-pointer flex items-center gap-2.5 px-3 py-2.5 bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl hover:border-indigo-300 hover:bg-indigo-50/40 transition-all group">
          <div className="h-7 w-7 rounded-lg bg-slate-100 group-hover:bg-indigo-100 text-slate-400 group-hover:text-indigo-500 flex items-center justify-center shrink-0">
            <Upload size={13} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-black text-slate-500 group-hover:text-indigo-600">Click to upload</p>
            <p className="text-[9px] text-slate-400 font-bold">Image or PDF{required ? '' : ' (optional)'}</p>
          </div>
          <input type="file" accept={accept} className="hidden" onChange={e => e.target.files[0] && onSelect(e.target.files[0])} />
        </label>
      )}
    </div>
  )
}

function SectionHeader({ icon: Icon, title, subtitle }) {
  return (
    <div className="flex items-center gap-3 pb-2 border-b border-slate-100">
      <div className="h-8 w-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-100">
        <Icon size={15} />
      </div>
      <div>
        <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider leading-tight">{title}</h3>
        <p className="text-[10px] sm:text-xs text-slate-400 font-bold mt-0.5">{subtitle}</p>
      </div>
    </div>
  )
}

function InputField({ label, icon: Icon, type = 'text', value, onChange, error, placeholder, numeric, maxLength, disabled, min }) {
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'

  const handleChange = (e) => {
    let val = e.target.value
    if (numeric) val = val.replace(/\D/g, '')
    if (maxLength) val = val.slice(0, maxLength)
    onChange?.(val)
  }

  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5 block">{label}</label>
      <div className="relative">
        {Icon && <Icon size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />}
        <input
          type={isPassword && show ? 'text' : type}
          min={min}
          value={value ?? ''}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          className={`w-full ${Icon ? 'pl-10' : 'pl-3.5'} ${isPassword ? 'pr-14' : 'pr-3.5'} py-2.5 rounded-xl border text-sm font-semibold text-slate-800 placeholder:text-slate-400 outline-none transition-all ${
            error
              ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
              : disabled
              ? 'border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed'
              : 'border-slate-200 bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20'
          }`}
        />
        {isPassword && (
          <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black uppercase text-slate-400 hover:text-slate-600 cursor-pointer">
            {show ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {error && <p className="text-[10px] font-bold text-rose-500 ml-0.5">{error}</p>}
    </div>
  )
}

function SelectField({ label, icon: Icon, value, options, formatOption, onChange, error, placeholder = 'Select...' }) {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const displayValue = value ? (formatOption ? formatOption(value) : value) : ''

  return (
    <div ref={wrapperRef} className={`space-y-1.5 relative ${open ? 'z-40' : 'z-10'}`}>
      <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-0.5 block">{label}</label>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(prev => !prev)}
        className={`w-full flex items-center justify-between gap-2 ${Icon ? 'pl-10' : 'pl-3.5'} pr-3 py-2.5 rounded-xl border text-sm font-semibold text-left outline-none transition-all cursor-pointer relative ${
          error
            ? 'border-rose-400 bg-rose-50/40 ring-0'
            : open
            ? 'border-indigo-500 bg-white ring-2 ring-indigo-500/20 shadow-sm'
            : 'border-slate-200 bg-white hover:border-indigo-300'
        }`}
      >
        {Icon && (
          <Icon
            size={15}
            className={`absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
              open ? 'text-indigo-600' : 'text-slate-400'
            }`}
          />
        )}
        <span className={`truncate ${displayValue ? 'text-slate-800' : 'text-slate-400'}`}>
          {displayValue || placeholder}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-indigo-600' : 'text-slate-400'
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-900/10 py-1.5 max-h-60 overflow-y-auto z-50"
          >
            {options.length === 0 ? (
              <li className="px-4 py-2.5 text-xs font-semibold text-slate-400">No options available</li>
            ) : (
              options.map(opt => {
                const selected = String(value) === String(opt)
                const text = formatOption ? formatOption(opt) : opt
                return (
                  <li key={opt} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange?.(opt)
                        setOpen(false)
                      }}
                      className={`w-full px-3.5 py-2.5 text-left text-sm font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-indigo-600'
                      }`}
                    >
                      <span className="truncate">{text}</span>
                      {selected && <CheckCircle2 size={15} className="text-indigo-600 shrink-0" />}
                    </button>
                  </li>
                )
              })
            )}
          </motion.ul>
        )}
      </AnimatePresence>
      {error && <p className="text-[10px] font-bold text-rose-500 ml-0.5">{error}</p>}
    </div>
  )
}
