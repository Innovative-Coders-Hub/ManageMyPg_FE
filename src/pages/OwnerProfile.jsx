import React, { useEffect, useState } from 'react'
import AuthImage from '../components/AuthImage'
import { useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import PageLoader from '../components/PageLoader'
import SEO from '../components/SEO'
import {
  X,
  Camera,
  User,
  Settings,
  MapPin,
  Mail,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  FileText,
  Trash2,
  AlertTriangle,
  ShieldAlert,
  Lock,
  ChevronDown,
  Building2,
  Phone
} from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../components/PageHeader'
import CustomDropdown from '../components/CustomDropdown'
import { getOwnerProfile, updateOwnerAddress, uploadOwnerProfileImage } from '../api/ownerAuth'
import { getOwnerDeletionEligibility, submitOwnerDeletionRequest, cancelOwnerDeletionRequest } from '../api/deletionRequests'
import ProfileImageCropper from '../components/models/ProfileImageCropper'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://api.managemypg.com/managemypg'

export default function OwnerProfile({ mode = 'profile' }) {
  const navigate = useNavigate()
  const isOnboarding = mode === 'onboarding'
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profile, setProfile] = useState(null)

  const [pinLoading, setPinLoading] = useState(false)
  const [pinError, setPinError] = useState('')
  const [areas, setAreas] = useState([])

  const [rawImage, setRawImage] = useState(null)
  const [showViewModal, setShowViewModal] = useState(false)

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [isPolicyViewOnly, setIsPolicyViewOnly] = useState(false)
  const [agreedToDelete, setAgreedToDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deletionReason, setDeletionReason] = useState('')
  const [deletionEligibility, setDeletionEligibility] = useState(null)

  useEffect(() => {
    if (showDeleteModal && !isPolicyViewOnly) {
      getOwnerDeletionEligibility()
        .then((res) => setDeletionEligibility(res?.data?.data || null))
        .catch(() => {})
    }
  }, [showDeleteModal, isPolicyViewOnly])

  const getFullImageUrl = (path) => {
    if (!path) return null
    if (path.startsWith('http')) return path
    const base = API_BASE_URL.replace(/\/$/, '')
    const normalizedPath = path.startsWith('/') ? path : `/${path}`
    return `${base}${normalizedPath}`
  }

  /* ---------- Prevent background scroll when modal open ---------- */
  useEffect(() => {
    document.body.style.overflow = (rawImage || showViewModal || showDeleteModal) ? 'hidden' : 'auto'
    return () => (document.body.style.overflow = 'auto')
  }, [rawImage, showViewModal, showDeleteModal])

  /* ---------- Load profile ---------- */
  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await getOwnerProfile()
        setProfile(data)

        if (isOnboarding && data.isAddress) {
          navigate('/home', { replace: true })
        }
      } catch (e) {
        console.error('Failed to load profile', e)
      } finally {
        setLoading(false)
      }
    }
    loadProfile()
  }, [navigate, isOnboarding])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] flex items-center justify-center">
        <PageLoader show={true} fullScreen={false} message="Loading account profile" />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] flex flex-col items-center justify-center gap-4">
        <AlertTriangle className="text-rose-500" size={48} />
        <p className="text-slate-600 font-bold text-xs">Failed to load profile. Please try again.</p>
        <button
          onClick={() => window.location.reload()}
          className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-600 transition-all"
        >
          Retry
        </button>
      </div>
    )
  }

  const hasAddressDetails = Boolean(
    profile.isAddress || (profile.address?.address?.trim() && profile.address?.pinCode?.trim())
  )
  const isMandatory = !hasAddressDetails
  const isReadOnly = !isOnboarding

  /* ---------- Helpers ---------- */
  function updateField(path, value) {
    setProfile(prev => {
      const copy = structuredClone(prev)
      let obj = copy
      const keys = path.split('.')
      keys.slice(0, -1).forEach(k => (obj = obj[k]))
      obj[keys.at(-1)] = value
      return copy
    })
  }

  async function fetchAddressFromPincode(pin) {
    if (pin.length !== 6) return
    try {
      setPinLoading(true)
      setPinError('')
      setAreas([])

      const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`)
      const data = await res.json()

      if (!data[0] || data[0].Status !== 'Success') {
        throw new Error('Invalid pincode')
      }

      const offices = data[0].PostOffice
      const first = offices[0]

      updateField('address.city', first.Block || first.District || first.Name)
      updateField('address.district', first.District)
      updateField('address.state', first.State)
      updateField('address.country', first.Country)

      if (offices.length > 1) {
        setAreas(offices)
      } else {
        updateField('address.areaLocality', first.Name)
      }
    } catch {
      setPinError('Invalid pincode')
    } finally {
      setPinLoading(false)
    }
  }

  function handleImageChange(e) {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image must be under 10MB')
      return
    }
    setRawImage(URL.createObjectURL(file))
    e.target.value = ''
  }

  async function handleCropSave(imgDataUrl) {
    try {
      setSaving(true)
      const res = await fetch(imgDataUrl)
      const blob = await res.blob()
      const file = new File([blob], 'profile.jpg', { type: 'image/jpeg' })
      const result = await uploadOwnerProfileImage(file)
      if (result.success) {
        updateField('profileImageUrl', result.data.profileImageUrl)
        toast.success('Profile picture updated!')
      }
    } catch (err) {
      console.error(err)
      toast.error('Failed to upload image.')
    } finally {
      setSaving(false)
      setRawImage(null)
    }
  }

  async function handleSubmit() {
    setSaving(true)
    try {
      await updateOwnerAddress(profile.address)
      toast.success('Profile updated successfully!')
      if (isOnboarding) navigate('/home', { replace: true })
    } catch (err) {
      toast.error('Failed to update profile.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteAccount() {
    if (!agreedToDelete) return
    if (deletionReason.trim().length < 10) {
      toast.error('Please enter a reason for deletion (at least 10 characters).')
      return
    }
    setDeleting(true)
    try {
      await submitOwnerDeletionRequest(deletionReason.trim())
      toast.success('Account deletion request submitted for admin review.')
      setShowDeleteModal(false)
      setDeletionReason('')
      setAgreedToDelete(false)
      const res = await getOwnerDeletionEligibility()
      setDeletionEligibility(res?.data?.data || null)
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to submit deletion request')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-16">
      <SEO
        title={isOnboarding ? "Complete Your Profile" : "Owner Profile Settings"}
        description="Manage your personal information, security settings, and account preferences."
      />

      {/* STICKY HEADER */}
      <div className="mmp-page-header pt-4 pb-4 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-black text-[#1d7af2] uppercase tracking-widest">
                <User size={14} />
                <span>Account Administration</span>
              </div>
              <h1 className="text-2xl font-black text-[#172033] tracking-tight mt-0.5">
                Profile Settings
              </h1>
            </div>

            <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-xl font-black text-[10px] uppercase tracking-widest border border-emerald-100 shadow-2xs">
              <CheckCircle2 size={14} className="text-emerald-500" />
              Account Active & Verified
            </div>
          </div>
        </div>
      </div>

      {/* MAIN CONTAINER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-5 space-y-5">
        
        {/* MANDATORY ACTION BANNER (only when address details are missing) */}
        {isMandatory && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-amber-200 bg-[#fff6e6] px-4 py-3 text-amber-900 flex items-center gap-3 shadow-2xs"
          >
            <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center shrink-0">
              <Settings className="text-[#c27a0c] animate-spin-slow" size={16} />
            </div>
            <div>
              <p className="text-[8.5px] font-black uppercase tracking-widest text-[#c27a0c]">Action Required</p>
              <p className="text-xs font-bold text-amber-900">Please complete your address details to finalize account setup.</p>
            </div>
          </motion.div>
        )}

        {/* MAIN LAYOUT: SIDEBAR & FORM */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

          {/* LEFT SIDEBAR (4 COLS) */}
          <div className="lg:col-span-4 2xl:col-span-3 space-y-4">
            
            {/* AVATAR CARD */}
            <div className="bg-white rounded-2xl border border-[#e7edf5] p-4 sm:p-5 flex flex-col items-center shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
              <div className="relative group">
                <div
                  className="h-20 w-20 sm:h-28 sm:w-28 rounded-full overflow-hidden border-4 border-[#f4f7fb] bg-[#1d7af2] text-white cursor-pointer flex items-center justify-center shadow-inner transition-transform hover:scale-[1.02] relative"
                  onClick={() => setShowViewModal(true)}
                >
                  {profile.profileImageUrl ? (
                    <AuthImage
                      src={profile.profileImageUrl}
                      alt="Profile"
                      className="h-full w-full object-cover"
                      fallback={<span className="text-2xl font-black uppercase tracking-tight">{profile.fullName?.slice(0, 2).toUpperCase()}</span>}
                    />
                  ) : (
                    <span className="text-2xl font-black uppercase tracking-tight">{profile.fullName?.slice(0, 2).toUpperCase()}</span>
                  )}
                  <div className="absolute inset-0 bg-[#0b1220]/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-white text-[9px] font-black uppercase tracking-widest">View</span>
                  </div>
                </div>

                {!isReadOnly && (
                  <label className="absolute bottom-0.5 right-0.5 bg-[#0b1220] text-white p-2 rounded-xl cursor-pointer shadow-md hover:bg-[#1d7af2] transition-all border-2 border-white">
                    <Camera size={14} />
                    <input
                      type="file"
                      hidden
                      accept="image/*"
                      onChange={handleImageChange}
                    />
                  </label>
                )}
              </div>

              <div className="mt-4 text-center w-full">
                <h3 className="text-base font-black text-[#172033] uppercase tracking-tight truncate px-2">{profile.fullName}</h3>
                <div className="flex items-center justify-center gap-1.5 mt-0.5 text-slate-400">
                  <Mail size={12} />
                  <span className="text-[11px] font-bold text-slate-500 truncate">{profile.email}</span>
                </div>

                <div className="mt-3 pt-3 sm:mt-4 sm:pt-4 border-t border-[#e7edf5] w-full space-y-2">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-[8.5px] font-black text-slate-400 uppercase tracking-widest shrink-0">Username</span>
                    <span className="font-black text-[#172033] text-[11px] truncate min-w-0">{profile.username}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-[8.5px] font-black text-slate-400 uppercase tracking-widest shrink-0">Phone</span>
                    <span className="font-black text-[#172033] text-[11px] tabular-nums">{profile.phone || 'N/A'}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-[8.5px] font-black text-slate-400 uppercase tracking-widest shrink-0">Status</span>
                    <span className="px-2 py-0.5 bg-[#e8faf1] text-[#168a58] rounded-md text-[8px] font-black uppercase tracking-widest border border-[#b7f0d3]">Verified Owner</span>
                  </div>
                </div>
              </div>
            </div>

            {/* QUICK ACTIONS & LEGAL LINKS */}
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2 sm:gap-2.5">
              <button
                onClick={() => {
                  setIsPolicyViewOnly(true)
                  setShowDeleteModal(true)
                }}
                className="w-full flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 bg-white rounded-xl border border-[#e7edf5] hover:border-[#b7f0d3] hover:bg-[#e8faf1]/40 transition-all text-left group shadow-2xs cursor-pointer min-w-0"
              >
                <div className="h-8 w-8 rounded-lg bg-[#e8faf1] flex items-center justify-center text-[#168a58] shadow-2xs transition-colors shrink-0">
                  <ShieldCheck size={16} />
                </div>
                <div className="min-w-0">
                  <p className="hidden sm:block text-[8px] font-black text-[#168a58] uppercase tracking-widest truncate">Trust &amp; Transparency</p>
                  <p className="text-xs font-black text-[#172033] truncate">Privacy Policy</p>
                </div>
              </button>

              <Link
                to="/terms-and-conditions"
                className="flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 bg-white rounded-xl border border-[#e7edf5] hover:border-[#fcd34d] hover:bg-[#fff6e6]/40 transition-all text-left group shadow-2xs min-w-0"
              >
                <div className="h-8 w-8 rounded-lg bg-[#fff6e6] flex items-center justify-center text-[#c27a0c] shadow-2xs transition-colors shrink-0">
                  <FileText size={16} />
                </div>
                <div className="min-w-0">
                  <p className="hidden sm:block text-[8px] font-black text-[#c27a0c] uppercase tracking-widest truncate">Legal Agreement</p>
                  <p className="text-xs font-black text-[#172033] truncate">
                    <span className="sm:hidden">Terms</span>
                    <span className="hidden sm:inline">Terms &amp; Conditions</span>
                  </p>
                </div>
              </Link>

              {!isOnboarding && (
                <>
                  <Link
                    to="/change-password"
                    className="flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 bg-white rounded-xl border border-[#e7edf5] hover:border-[#cce1fb] hover:bg-[#eaf3ff]/50 transition-all text-left group shadow-2xs min-w-0"
                  >
                    <div className="h-8 w-8 rounded-lg bg-[#eaf3ff] flex items-center justify-center text-[#1d7af2] shadow-2xs transition-colors shrink-0">
                      <Lock size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="hidden sm:block text-[8px] font-black text-[#1d7af2] uppercase tracking-widest truncate">Security Access</p>
                      <p className="text-xs font-black text-[#172033] truncate">
                        <span className="sm:hidden">Password</span>
                        <span className="hidden sm:inline">Change Password</span>
                      </p>
                    </div>
                  </Link>

                  <button
                    onClick={() => {
                      setIsPolicyViewOnly(false)
                      setAgreedToDelete(false)
                      setShowDeleteModal(true)
                    }}
                    className="w-full flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 bg-[#fff0f1]/70 rounded-xl border border-[#fecaca] hover:bg-[#fff0f1] transition-all text-left group shadow-2xs cursor-pointer min-w-0"
                  >
                    <div className="h-8 w-8 rounded-lg bg-white flex items-center justify-center text-[#d3445b] shadow-2xs shrink-0">
                      <Trash2 size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="hidden sm:block text-[8px] font-black text-[#d3445b] uppercase tracking-widest truncate">Account Removal</p>
                      <p className="text-xs font-black text-[#d3445b] truncate">
                        <span className="sm:hidden">Delete</span>
                        <span className="hidden sm:inline">Delete Account</span>
                      </p>
                    </div>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* RIGHT FORM CONTENT (8 COLS) */}
          <div className="lg:col-span-8 2xl:col-span-9 space-y-5">
            
            {/* BASIC DETAILS SECTION */}
            <Section
              title="Basic Account Details"
              icon={<User size={16} />}
              colorClass="text-[#1d7af2]"
              bgClass="bg-[#eaf3ff]"
            >
              <Input label="Full Name" value={profile.fullName} onChange={v => updateField('fullName', v)} placeholder="John Doe" disabled={isReadOnly} />
              <Input label="Phone Number" value={profile.phone || ''} numeric maxLength={10} onChange={v => updateField('phone', v)} placeholder="10-digit phone" disabled={isReadOnly} />
              <Input label="Email Address" value={profile.email || ''} disabled placeholder="email@example.com" />
              <Input label="System Username" value={profile.username || ''} disabled />
            </Section>

            {/* LOCATION INFORMATION SECTION */}
            <Section
              title="Registered Location Information"
              icon={<MapPin size={16} />}
              highlight={isMandatory}
              colorClass="text-[#168a58]"
              bgClass="bg-[#e8faf1]"
            >
              <div className="sm:col-span-2">
                <Input
                  label="Registered Address"
                  value={profile.address?.address || ''}
                  onChange={v => updateField('address.address', v)}
                  placeholder="Street, Door No, Building Name"
                  disabled={isReadOnly}
                />
              </div>

              <Input
                label="Landmark"
                value={profile.address?.landmark || ''}
                onChange={v => updateField('address.landmark', v)}
                placeholder="Near Landmark / Hospital"
                disabled={isReadOnly}
              />

              <div className="relative">
                <Input
                  label="Pincode"
                  value={profile.address?.pinCode || ''}
                  numeric
                  maxLength={6}
                  onChange={v => {
                    updateField('address.pinCode', v)
                    if (v.length === 6) fetchAddressFromPincode(v)
                  }}
                  placeholder="6-digit pincode"
                  disabled={isReadOnly}
                />
                {pinLoading && (
                  <div className="absolute right-3 bottom-2">
                    <Loader2 className="animate-spin text-[#1d7af2]" size={15} />
                  </div>
                )}
              </div>

              {pinError && (
                <div className="sm:col-span-2 mt-1 px-4 py-2 bg-rose-50 text-rose-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-rose-100">
                  {pinError}
                </div>
              )}

              {areas.length > 1 && (
                <div className="sm:col-span-2 pt-2">
                  <CustomDropdown
                    label="Area / Locality"
                    value={profile.address?.areaLocality || ''}
                    disabled={isReadOnly}
                    options={areas.map(a => ({ id: a.Name, label: a.Name.toUpperCase() }))}
                    onChange={val => updateField('address.areaLocality', val)}
                    icon={MapPin}
                    className="w-full"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 sm:col-span-2">
                <Input label="City" value={profile.address?.city || ''} disabled />
                <Input label="District" value={profile.address?.district || ''} disabled />
                <Input label="State" value={profile.address?.state || ''} disabled />
                <Input label="Country" value={profile.address?.country || ''} disabled />
              </div>
            </Section>

            {/* SAVE BUTTON FOR ONBOARDING / EDITING */}
            {!isReadOnly && (
              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="px-5 py-2.5 bg-white border border-[#e2e8f0] text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#f8fafc] transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  disabled={
                    saving ||
                    !profile.address?.address ||
                    profile.address?.pinCode?.length !== 6 ||
                    !!pinError ||
                    (areas.length > 1 && !profile.address?.areaLocality)
                  }
                  onClick={handleSubmit}
                  className="px-6 py-2.5 bg-[#1d7af2] text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#1565d8] transition-all shadow-[0_4px_12px_rgba(29,122,242,0.25)] disabled:opacity-50 active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="animate-spin" size={14} />
                      Saving...
                    </>
                  ) : (
                    'Save Profile Updates'
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* SECURITY & PROFILE NOTICE BANNER (BOTTOM) */}
        <div className="rounded-xl border border-[#cce1fb] bg-[#eaf3ff]/60 p-3.5 sm:p-4 text-[#172033] flex items-start gap-3 shadow-2xs">
          <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shrink-0 shadow-2xs border border-[#cce1fb] text-[#1d7af2]">
            <ShieldCheck size={17} />
          </div>
          <div className="space-y-1 flex-1 min-w-0">
            <p className="text-[8.5px] font-black uppercase tracking-widest text-[#1d7af2]">Security &amp; Profile Integrity</p>
            <p className="text-[11px] font-semibold leading-relaxed text-slate-700">
              Keep your profile updated with correct address details to ensure seamless legal document generation and verified property ownership across all PGs.
            </p>
            {isReadOnly && (
              <div className="pt-1.5 border-t border-[#cce1fb]/70 flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                <ShieldAlert size={12} className="text-[#1d7af2] shrink-0" />
                <span>Primary account credentials are verified. Contact support if you need to alter registered email or phone numbers.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CROPPER COMPONENT */}
      {rawImage && (
        <ProfileImageCropper
          image={rawImage}
          onCancel={() => setRawImage(null)}
          onSave={handleCropSave}
        />
      )}

      {/* DELETE ACCOUNT & PRIVACY POLICY MODAL */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-md" onClick={() => setShowDeleteModal(false)} />
            <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
              <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isPolicyViewOnly ? 'bg-indigo-50 text-indigo-600' : 'bg-rose-50 text-rose-600'}`}>
                    {isPolicyViewOnly ? <ShieldCheck size={20} /> : <ShieldAlert size={20} />}
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">
                      {isPolicyViewOnly ? 'Privacy Policy' : 'Account Deletion Request'}
                    </h3>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-0.5">ManageMyPG Account Terms</p>
                  </div>
                </div>
                <button onClick={() => setShowDeleteModal(false)} className="p-2 bg-white rounded-xl text-slate-400 hover:text-slate-600 transition-colors border border-slate-200">
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 max-h-[60vh] overflow-y-auto bg-white custom-scrollbar text-xs font-bold text-slate-600 space-y-4">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Last Updated: December 2026</p>
                <div className="space-y-4 text-xs font-medium text-slate-600 leading-relaxed">
                  <section>
                    <h5 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-1">1. Purpose</h5>
                    <p>This policy outlines the procedure for requesting account deletion and data removal under ManageMyPG privacy standards.</p>
                  </section>
                  <section>
                    <h5 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-1">2. Data Deletion &amp; Retention Scope</h5>
                    <p>Once approved and completed, personal profile information, uploaded photos/documents, push notification tokens, and login credentials are deleted or anonymized. Historical rent ledgers, bed-occupancy history, payment receipts, and deletion audit records may be retained for legitimate accounting, tax, dispute-resolution, or legal requirements.</p>
                  </section>
                  {!isPolicyViewOnly && (
                    <div className="space-y-3 mt-4">
                      {deletionEligibility?.latestRequest && (
                        <div className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/70 text-xs space-y-1">
                          <p className="font-black text-indigo-900 uppercase">
                            Latest Request Status: {deletionEligibility.latestRequest.status}
                          </p>
                          {deletionEligibility.latestRequest.reviewRemarks && (
                            <p className="text-indigo-800">
                              Admin Remarks: {deletionEligibility.latestRequest.reviewRemarks}
                            </p>
                          )}
                          {deletionEligibility.latestRequest.retentionNotes && (
                            <p className="text-emerald-800">
                              Retention Notes: {deletionEligibility.latestRequest.retentionNotes}
                            </p>
                          )}
                          {['PENDING', 'UNDER_REVIEW', 'ACTION_REQUIRED'].includes(deletionEligibility.latestRequest.status) && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await cancelOwnerDeletionRequest(deletionEligibility.latestRequest.id)
                                  toast.success('Deletion request cancelled.')
                                  const res = await getOwnerDeletionEligibility()
                                  setDeletionEligibility(res?.data?.data || null)
                                } catch (err) {
                                  toast.error(err?.response?.data?.message || 'Failed to cancel request')
                                }
                              }}
                              className="mt-2 px-3 py-1.5 rounded-lg bg-white border border-indigo-300 text-indigo-700 text-[10px] font-black uppercase tracking-wider hover:bg-indigo-100"
                            >
                              Cancel Active Request
                            </button>
                          )}
                        </div>
                      )}

                      {deletionEligibility && !deletionEligibility.canRequest ? (
                        <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-xs font-bold">
                          {deletionEligibility.blockingReasons?.join(' ')}
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                            Reason for Account Deletion (Required, min 10 chars)
                          </label>
                          <textarea
                            rows={3}
                            value={deletionReason}
                            onChange={(e) => setDeletionReason(e.target.value)}
                            placeholder="Please explain why you want to delete your owner account..."
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                          />
                        </div>
                      )}

                      <div className="p-4 bg-rose-50 rounded-xl border border-rose-100 flex items-start gap-3 text-rose-900">
                        <AlertTriangle className="text-rose-600 shrink-0 mt-0.5" size={18} />
                        <div>
                          <p className="text-xs font-black uppercase tracking-tight">Admin Review Required</p>
                          <p className="text-[10px] font-bold text-rose-700 mt-0.5">
                            Your request will be reviewed by an administrator. You will be notified via email and mobile push once approved or rejected.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-3">
                {!isPolicyViewOnly && (
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreedToDelete}
                      onChange={(e) => setAgreedToDelete(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                    />
                    <span className="text-xs font-black text-slate-700 uppercase tracking-tight">
                      I have read the policy and understand the consequences
                    </span>
                  </label>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={() => setShowDeleteModal(false)}
                    className="flex-1 bg-white border border-slate-200 text-slate-600 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all"
                  >
                    {isPolicyViewOnly ? 'Close Policy' : 'Cancel'}
                  </button>
                  {!isPolicyViewOnly && (
                    <button
                      disabled={
                        !agreedToDelete ||
                        deleting ||
                        deletionReason.trim().length < 10 ||
                        (deletionEligibility && !deletionEligibility.canRequest)
                      }
                      onClick={handleDeleteAccount}
                      className="flex-[1.5] bg-rose-600 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md hover:bg-rose-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {deleting ? <Loader2 className="animate-spin" size={14} /> : <Trash2 size={14} />}
                      {deleting ? 'Submitting Request...' : 'Submit Deletion Request'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW PHOTO MODAL */}
        {showViewModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-md" onClick={() => setShowViewModal(false)} />
            <div className="relative z-10 max-w-sm w-full bg-white rounded-2xl shadow-2xl p-6 border border-slate-200 text-center">
              <div className="h-48 w-48 rounded-full overflow-hidden border-4 border-slate-100 shadow-md mx-auto mb-6 bg-indigo-600 flex items-center justify-center text-white">
                {profile.profileImageUrl ? (
                  <AuthImage
                    src={profile.profileImageUrl}
                    alt="Profile"
                    className="h-full w-full object-cover"
                    fallback={<span className="text-4xl font-black uppercase">{profile.fullName?.slice(0, 2).toUpperCase()}</span>}
                  />
                ) : (
                  <span className="text-4xl font-black uppercase">{profile.fullName?.slice(0, 2).toUpperCase()}</span>
                )}
              </div>
              <button
                onClick={() => setShowViewModal(false)}
                className="w-full bg-[#0b1220] text-white py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#1d7af2] transition-all cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Section({ title, icon, children, highlight, colorClass = "text-[#1d7af2]", bgClass = "bg-[#eaf3ff]" }) {
  return (
    <section
      className={`bg-white rounded-2xl border p-4 sm:p-5 transition-all ${
        highlight ? 'border-amber-200 shadow-md' : 'border-[#e7edf5] shadow-[0_2px_10px_rgba(15,23,42,0.03)]'
      }`}
    >
      <div className="flex items-center gap-2.5 mb-3 sm:mb-4">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${highlight ? 'bg-amber-100 text-amber-600' : `${bgClass} ${colorClass} border border-[#e7edf5]`}`}>
          {icon}
        </div>
        <div className="flex items-center gap-3 flex-1">
          <h2 className={`text-[11px] font-black uppercase tracking-widest ${highlight ? 'text-amber-600' : colorClass}`}>{title}</h2>
          <div className="h-[1px] flex-1 bg-[#e7edf5]" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3.5">
        {children}
      </div>
    </section>
  )
}

function Input({ label, value, onChange, disabled, numeric, maxLength, placeholder }) {
  function handleChange(e) {
    let v = e.target.value
    if (numeric) v = v.replace(/\D/g, '')
    if (maxLength) v = v.slice(0, maxLength)
    onChange?.(v)
  }

  return (
    <div className="space-y-1">
      <label className="text-[8.5px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label>
      <input
        value={value}
        disabled={disabled}
        onChange={handleChange}
        placeholder={placeholder}
        className={`w-full bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3.5 py-2 text-xs font-bold text-[#172033] outline-none focus:ring-2 focus:ring-[#1d7af2]/10 focus:border-[#1d7af2] transition-all ${
          disabled ? 'opacity-60 cursor-not-allowed bg-slate-100' : 'hover:bg-white'
        }`}
      />
    </div>
  )
}
