import React, { useState } from 'react'
import { motion, useScroll, useSpring } from 'framer-motion'
import { Shield, Clock, Mail, Globe, Phone, FileText, ArrowLeft, ChevronRight, CheckCircle2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import SEO from '../components/SEO'
import ScrollToTopButton from '../components/ScrollToTopButton'
import { useAnalyticsConsent } from '../context/AnalyticsConsentContext'

export default function PrivacyPolicy() {
  const navigate = useNavigate()
  const { openPreferences } = useAnalyticsConsent()
  const [activeSection, setActiveSection] = useState(0)

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  })

  const sections = [
    {
      id: 'sec-1',
      title: '1. Introduction',
      content:
        'This Privacy Policy explains how ManageMyPG collects, uses, stores, and protects personal information when you use the ManageMyPG mobile application and web services. By creating an account or using ManageMyPG, you agree to this Privacy Policy.',
    },
    {
      id: 'sec-2',
      title: '2. Information We Collect',
      content: (
        <ul className="space-y-2.5">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 size={16} className="text-indigo-400 shrink-0 mt-0.5" />
            <span>
              <strong className="text-white">Personal Information:</strong> Name, username/user ID, email address, mobile number, residential/contact address and pincode, Aadhaar number, date of birth and age, qualification, work/company details, vehicle number, parent/guardian name and phone number, and profile photo.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 size={16} className="text-indigo-400 shrink-0 mt-0.5" />
            <span>
              <strong className="text-white">Health Information:</strong> Blood group collected during tenant registration for tenant records and emergency reference.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 size={16} className="text-indigo-400 shrink-0 mt-0.5" />
            <span>
              <strong className="text-white">Accommodation &amp; Financial Records:</strong> PG name, property address, floors, rooms, beds, joining/checkout dates, rent amounts, advance amounts, pending dues, payment/rent history, bookings, and complaints. These are accommodation and rent tracking records; the mobile app does not collect bank card numbers or process payments through an integrated payment gateway.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 size={16} className="text-indigo-400 shrink-0 mt-0.5" />
            <span>
              <strong className="text-white">Photos, Files &amp; KYC Documents:</strong> Profile photos, optional complaint images, Aadhaar document images, and optional PAN or ID card documents uploaded during registration or profile management.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 size={16} className="text-indigo-400 shrink-0 mt-0.5" />
            <span>
              <strong className="text-white">Device Identifiers &amp; Notifications:</strong> Firebase Cloud Messaging (FCM) device registration tokens and notification payloads used to deliver account, rent, approval, and deletion status updates.
            </span>
          </li>
        </ul>
      ),
    },
    {
      id: 'sec-3',
      title: '3. How We Use Information',
      content: (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {[
            'Account creation, approval review, and authentication.',
            'Owner and Tenant role-based management.',
            'PG, room, and bed allocation.',
            'Rent, advance, dues, and payment-record tracking.',
            'KYC and identity document verification by PG Owners.',
            'Complaint handling and booking management.',
            'Profile management and push notifications.',
            'Account security, fraud prevention, and administrative review.',
          ].map((item, i) => (
            <li
              key={i}
              className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs sm:text-sm font-bold text-slate-200"
            >
              <div className="h-2 w-2 rounded-full bg-indigo-400 shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      id: 'sec-4',
      title: '4. Information Sharing & Access',
      content: (
        <div className="space-y-3">
          <p>
            We do not sell your personal information. Access is scoped by role: PG Owners can view and manage only their own properties and assigned tenants, and Tenants can access only their own records. Information may be transferred or disclosed only:
          </p>
          <ul className="space-y-2">
            {[
              'To service providers supporting app infrastructure, email delivery, and push notifications (Firebase Cloud Messaging).',
              'When you choose to open WhatsApp from the app via user-initiated links to contact support, PG Owners, or Tenants.',
              'When required by law or a lawful government request.',
              'To protect the security, rights, or safety of users or ManageMyPG.',
            ].map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 text-slate-200 font-bold">
                <ChevronRight size={14} className="text-indigo-400 shrink-0 mt-1" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ),
    },
    {
      id: 'sec-5',
      title: '5. Data Security',
      content: (
        <div className="space-y-3">
          <p>We implement technical and access controls to help protect user data, including:</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              'HTTPS/TLS encrypted API transport in production',
              'Hashed password storage (BCrypt)',
              'JWT-based authentication and token revocation',
              'Role-based and PG-scoped backend authorization',
              'Upload validation (type, size, and content checks)',
              'Authenticated access controls on tenant KYC documents',
            ].map((sec, i) => (
              <div
                key={i}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-xs font-bold text-emerald-200"
              >
                <Shield size={14} className="text-emerald-400 shrink-0" />
                <span>{sec}</span>
              </div>
            ))}
          </div>
          <p className="italic text-slate-400 text-xs pt-1">
            Although we strive to protect your information, no method of electronic storage or transmission is completely secure.
          </p>
        </div>
      ),
    },
    {
      id: 'sec-6',
      title: '6. Data Retention',
      content:
        'Account information is retained while your account remains active. Upon completed account deletion, personal identifiers, login credentials, FCM tokens, profile photos, and uploaded KYC documents are removed or anonymized. Historical rent ledgers, payment receipt snapshots, bed occupancy history, and deletion audit metadata may remain retained for accounting, tax, dispute-resolution, security, and legal compliance purposes. Backup retention schedules are governed by operational infrastructure policies.',
    },
    {
      id: 'sec-7',
      title: '7. User Rights',
      content: (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {[
            'View and update profile information',
            'Correct inaccurate data records',
            'Request account deletion',
            'Contact support regarding privacy concerns',
          ].map((right, i) => (
            <li
              key={i}
              className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-bold text-slate-200"
            >
              <CheckCircle2 size={16} className="text-indigo-400 shrink-0" />
              <span>{right}</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      id: 'sec-8',
      title: '8. App Permissions',
      content: (
        <ul className="space-y-2">
          <li>
            <strong className="text-white">Camera:</strong> Scan PG self-registration and payment receipt QR codes, and capture profile, complaint, or document photos. Requested only when you use those features.
          </li>
          <li>
            <strong className="text-white">Biometrics (Optional):</strong> On-device Fingerprint / Face Unlock for optional Biometric App Lock. Matching is performed strictly by your device OS; ManageMyPG never accesses, stores, or transmits biometric templates.
          </li>
          <li>
            <strong className="text-white">Photos/Storage:</strong> Upload profile images, complaint photos, promotion banners, and documents, and save downloaded PDF rent receipts.
          </li>
          <li>
            <strong className="text-white">Internet:</strong> Communicate securely with ManageMyPG servers.
          </li>
          <li>
            <strong className="text-white">Notifications:</strong> Receive important application notifications.
          </li>
        </ul>
      ),
    },
    {
      id: 'sec-9',
      title: '9. Third-Party Services & Integrations',
      content: (
        <div className="space-y-3">
          <ul className="space-y-2">
            <li>
              <strong className="text-white">Firebase Cloud Messaging (FCM):</strong> Used to register device tokens and deliver push notifications (including complaint updates, rent confirmations, booking alerts, promotions, and account deletion updates). ManageMyPG mobile does not include Firebase Analytics or Crashlytics SDKs in its resolved release dependencies.
            </li>
            <li>
              <strong className="text-white">Google ML Kit Barcode Scanning:</strong> Used on-device in the Android app to scan PG registration and payment receipt QR codes via Google Play services.
            </li>
            <li>
              <strong className="text-white">PDF Receipts, Promotions &amp; Referrals:</strong> Verified monthly rent payments generate downloadable PDF rent receipts with HMAC-signed QR verification URLs (containing no tenant PII or amounts). PG Owners may publish promotional offers (broadcast via push notifications to active tenants) and track referral reward codes/discounts applied to rent.
            </li>
            <li>
              <strong className="text-white">Postal Pincode Lookup (api.postalpincode.in):</strong> When you enter a six-digit postal pincode in address forms, only that pincode is sent to retrieve locality and city suggestions.
            </li>
            <li>
              <strong className="text-white">WhatsApp Deep Links:</strong> Users may choose to open WhatsApp (<code className="text-indigo-300">wa.me</code> / <code className="text-indigo-300">whatsapp://</code>) to contact support, tenants, bookings, or staff using the target mobile number (and pre-filled support greeting where applicable).
            </li>
            <li>
              <strong className="text-white">Optional Website Analytics (Google Analytics 4):</strong> If you accept Analytics in your cookie preferences, Google provides usage statistics that help us understand website use and improve the website. This may include page views and browser, device, and session information. Google Analytics may use first-party Analytics cookies and similar identifiers. We save your choice in browser storage so it persists. Analytics page views use generalized page categories rather than account- or record-specific URLs, and we do not configure a user ID. You can reject or withdraw optional Analytics at any time through Manage Cookie Preferences. This website integration does not enable advertising storage or personalization. Website Analytics is separate from the Android application; the app opens this policy in an external browser and does not include Google Analytics.
            </li>
          </ul>
          <button
            type="button"
            onClick={openPreferences}
            className="rounded-lg border border-indigo-400/40 bg-indigo-500/10 px-4 py-2 text-xs font-bold text-indigo-200 transition-colors hover:bg-indigo-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
          >
            Manage Cookie Preferences
          </button>
        </div>
      ),
    },
    {
      id: 'sec-10',
      title: "10. Children's Privacy",
      content:
        'ManageMyPG is intended for use by adults managing or residing in PG/rental properties. We do not knowingly collect personal information directly from children.',
    },
    {
      id: 'sec-11',
      title: '11. Account Deletion',
      content: (
        <span>
          Registered Owners and Tenants may request account deletion inside the app or review our public{' '}
          <Link to="/account-deletion" className="text-indigo-300 underline hover:text-indigo-200">
            Account Deletion Policy
          </Link>{' '}
          for instructions on submitting a request via support. Upon completion, personal account data, profile photos, KYC documents, and FCM tokens are removed or anonymized, while historical rent, bed-occupancy, and audit records may remain retained as described in Section 6.
        </span>
      ),
    },
    {
      id: 'sec-12',
      title: '12. Changes to this Policy',
      content:
        'We may update this Privacy Policy from time to time. Material changes will be reflected by updating the Last Updated date and, where appropriate, notifying users through the application.',
    },
  ]

  const scrollToSection = (id, idx) => {
    setActiveSection(idx)
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 py-8 sm:py-10 px-4 sm:px-6 lg:px-8 font-sans relative overflow-hidden">
      <SEO
        title="Privacy Policy"
        description="Read the ManageMyPg Privacy Policy to understand how we collect, use, and protect your personal and property data."
        canonical="/privacy-policy"
      />
      <style dangerouslySetInnerHTML={{ __html: `body { background-color: #020617 !important; }` }} />

      {/* Top Scroll Progress Bar */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-[3px] origin-left z-50 bg-gradient-to-r from-indigo-400 via-purple-400 to-sky-400 pointer-events-none"
      />

      {/* Unified Indigo-Slate Backdrop */}
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-slate-950 via-indigo-950/70 to-slate-950" />
      <div className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-[130px]" />
      <div className="pointer-events-none fixed -bottom-24 -right-24 w-96 h-96 bg-purple-600/20 rounded-full blur-[130px]" />

      <div className="max-w-7xl mx-auto space-y-5 relative z-10">
        {/* Back Link */}
        <div>
          <motion.button
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/[0.06] backdrop-blur-md border border-white/15 rounded-xl text-slate-300 hover:text-white hover:border-indigo-400/50 transition-all text-xs font-black uppercase tracking-widest group cursor-pointer"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
            <span>Return to Home</span>
          </motion.button>
        </div>

        {/* Hero Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl p-[1.5px] bg-gradient-to-br from-indigo-500/40 via-purple-500/30 to-sky-400/40 shadow-2xl"
        >
          <div className="bg-slate-950/90 backdrop-blur-2xl rounded-[calc(1.5rem-1.5px)] p-7 sm:p-10 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none text-indigo-300">
              <Shield size={160} />
            </div>
            <div className="relative z-10 space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-[10px] font-black uppercase tracking-widest">
                <FileText size={13} className="text-indigo-300" />
                <span>Legal Document</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                Privacy{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-sky-300">
                  Policy
                </span>
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm font-medium leading-relaxed max-w-2xl">
                Comprehensive guidelines on how ManageMyPG protects your data, handles privacy rights, and secures property records.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4 text-slate-300 text-xs font-bold">
                <div className="flex items-center gap-1.5 bg-white/[0.06] border border-white/15 px-3 py-1.5 rounded-xl">
                  <Clock size={14} className="text-indigo-300" />
                  <span>Effective &amp; Last Updated: December 13, 2026</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Mobile/Tablet Quick Section Jump */}
        <div className="lg:hidden bg-white/[0.04] backdrop-blur-xl border border-white/15 rounded-2xl p-3">
          <div className="flex flex-wrap gap-1.5">
            {sections.map((sec, idx) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id, idx)}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer border ${
                  activeSection === idx
                    ? 'bg-indigo-600 border-indigo-400/50 text-white'
                    : 'bg-white/[0.05] border-white/10 text-slate-300'
                }`}
              >
                {sec.title.split('.')[0]}
              </button>
            ))}
            <button
              type="button"
              onClick={() => scrollToSection('sec-13', 12)}
              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer border ${
                activeSection === 12
                  ? 'bg-indigo-600 border-indigo-400/50 text-white'
                  : 'bg-white/[0.05] border-white/10 text-slate-300'
              }`}
            >
              13
            </button>
          </div>
        </div>

        {/* Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Quick Table of Contents Sidebar (Desktop) */}
          <div className="hidden lg:block lg:col-span-4 bg-white/[0.04] backdrop-blur-xl border border-white/15 rounded-3xl p-6 shadow-2xl sticky top-8">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/10">
              <FileText size={16} className="text-indigo-300" />
              <h3 className="text-xs font-black text-white uppercase tracking-widest">Document Sections</h3>
            </div>
            <nav className="space-y-1 max-h-[62vh] overflow-y-auto pr-1">
              {sections.map((sec, idx) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id, idx)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                    activeSection === idx
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/50'
                      : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span className="truncate">{sec.title}</span>
                  <ChevronRight size={14} className="shrink-0 opacity-60" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => scrollToSection('sec-13', 12)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                  activeSection === 12
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/50'
                    : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <span>13. Contact Us</span>
                <ChevronRight size={14} className="shrink-0 opacity-60" />
              </button>
            </nav>
          </div>

          {/* Main Sections Column */}
          <div className="lg:col-span-8 space-y-5">
            {sections.map((section) => (
              <motion.div
                key={section.id}
                id={section.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.12 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white/[0.04] backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white/15 shadow-xl space-y-4 scroll-mt-8"
              >
                <h2 className="text-base sm:text-lg font-black text-white tracking-tight flex items-center gap-3">
                  <span className="h-5 w-1.5 bg-gradient-to-b from-indigo-400 to-purple-400 rounded-full shrink-0" />
                  {section.title}
                </h2>
                <div className="text-slate-300 text-xs sm:text-sm leading-relaxed font-medium pl-0 sm:pl-4">
                  {section.content}
                </div>
              </motion.div>
            ))}

            {/* Contact Us Section */}
            <motion.div
              id="sec-13"
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.12 }}
              transition={{ duration: 0.45 }}
              className="bg-white/[0.04] backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white/15 shadow-xl space-y-5 scroll-mt-8"
            >
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight flex items-center gap-3">
                <span className="h-5 w-1.5 bg-gradient-to-b from-indigo-400 to-purple-400 rounded-full shrink-0" />
                13. Contact Us
              </h2>
              <p className="text-slate-300 text-xs sm:text-sm font-medium pl-0 sm:pl-4">
                If you have questions regarding this Privacy Policy, contact our dedicated privacy team:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pl-0 sm:pl-4 pt-1">
                <ContactCard icon={Globe} label="Website" value="managemypg.com" href="https://managemypg.com" />
                <ContactCard
                  icon={Mail}
                  label="Privacy & Support"
                  value="support@managemypg.com"
                  href="mailto:support@managemypg.com"
                />
                <ContactCard
                  icon={Mail}
                  label="Administrative Contact"
                  value="admin@managemypg.com"
                  href="mailto:admin@managemypg.com"
                />
                <ContactCard icon={Phone} label="Direct Helpline" value="+91 94937 77076" href="tel:9493777076" />
              </div>
            </motion.div>

            {/* Acknowledgment Footer */}
            <div className="p-6 rounded-3xl bg-white/[0.04] backdrop-blur-xl text-white text-center space-y-2 border border-white/15">
              <p className="text-xs font-bold text-slate-300">
                By continuing to use ManageMyPG, you acknowledge that you have read and understood this Privacy Policy.
              </p>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                © {new Date().getFullYear()} ManageMyPG Ecosystem. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </div>

      <ScrollToTopButton />
    </div>
  )
}

function ContactCard({ icon: Icon, label, value, href }) {
  const content = (
    <div className="bg-white/[0.05] p-4 rounded-2xl border border-white/15 hover:border-indigo-400/50 hover:bg-white/[0.09] transition-all group h-full shadow-lg">
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-indigo-300 group-hover:bg-indigo-600 group-hover:text-white transition-all shrink-0">
          <Icon size={16} />
        </div>
        <div className="min-w-0">
          <p className="text-[8.5px] font-black text-slate-400 uppercase tracking-widest mb-0.5">{label}</p>
          <p className="text-xs font-black text-white tracking-tight truncate">{value}</p>
        </div>
      </div>
    </div>
  )

  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="block cursor-pointer">
        {content}
      </a>
    )
  }

  return content
}
