import React, { useState, useMemo } from 'react'
import { motion, useScroll, useSpring } from 'framer-motion'
import {
  Scale,
  Clock,
  Mail,
  Globe,
  Phone,
  FileText,
  ArrowLeft,
  CheckCircle2,
  Search,
  ShieldCheck,
  AlertTriangle,
  X,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import SEO from '../components/SEO'
import ScrollToTopButton from '../components/ScrollToTopButton'

export default function TermsAndConditions() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState('ALL')

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  })

  const sections = [
    {
      id: 'acceptance',
      tag: 'General',
      title: '1. Acceptance of Terms',
      content:
        'By creating an account, accessing, or using the ManageMyPG platform and related services, you agree to be bound by these Terms & Conditions. If you do not agree with any part of these terms, you must not use or access the application.',
    },
    {
      id: 'eligibility',
      tag: 'Account',
      title: '2. Eligibility & Account Authority',
      content:
        'Users must be at least 18 years of age and possess full legal capacity to enter into binding agreements. By registering, you represent that you are legally authorized to manage the specified property, hostel, PG accommodation, apartment, or rental facility.',
    },
    {
      id: 'account-security',
      tag: 'Account',
      title: '3. Account Security & Credentials',
      content:
        'You are solely responsible for maintaining the confidentiality of your login credentials (username, password, OTPs). You agree to notify ManageMyPG immediately of any unauthorized account access or security breach. ManageMyPG will not be liable for any loss resulting from unauthorized use of your credentials.',
    },
    {
      id: 'services',
      tag: 'Services',
      title: '4. Scope of Platform Services',
      content:
        'ManageMyPG provides cloud-based digital solutions for property administration, bed/room management, resident directory maintenance, rent ledger accounting, automated billing receipts, complaint tracking, and operational analytics.',
    },
    {
      id: 'user-responsibilities',
      tag: 'General',
      title: '5. User Responsibilities & Compliance',
      content: (
        <div className="space-y-3">
          <p>As a registered property owner or manager, you commit to:</p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs font-bold text-slate-200 pt-1">
            <li className="flex items-center gap-2.5 p-3 bg-white/[0.05] rounded-xl border border-white/10">
              <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
              <span>Providing accurate property &amp; pricing data.</span>
            </li>
            <li className="flex items-center gap-2.5 p-3 bg-white/[0.05] rounded-xl border border-white/10">
              <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
              <span>Obtaining required tenant consent for ID storage.</span>
            </li>
            <li className="flex items-center gap-2.5 p-3 bg-white/[0.05] rounded-xl border border-white/10">
              <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
              <span>Safeguarding administrative login credentials.</span>
            </li>
            <li className="flex items-center gap-2.5 p-3 bg-white/[0.05] rounded-xl border border-white/10">
              <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
              <span>Complying with local rental &amp; tenancy laws.</span>
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'prohibited',
      tag: 'Security',
      title: '6. Prohibited Activities',
      content: (
        <div className="space-y-3">
          <p>Users are strictly prohibited from:</p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs font-bold text-rose-200 pt-1">
            <li className="flex items-center gap-2.5 p-3 bg-rose-500/10 rounded-xl border border-rose-400/25">
              <AlertTriangle size={15} className="text-rose-400 shrink-0" />
              <span>Attempting unauthorized access or data scraping.</span>
            </li>
            <li className="flex items-center gap-2.5 p-3 bg-rose-500/10 rounded-xl border border-rose-400/25">
              <AlertTriangle size={15} className="text-rose-400 shrink-0" />
              <span>Reverse engineering system APIs or codebase.</span>
            </li>
            <li className="flex items-center gap-2.5 p-3 bg-rose-500/10 rounded-xl border border-rose-400/25">
              <AlertTriangle size={15} className="text-rose-400 shrink-0" />
              <span>Distributing malicious code or viruses.</span>
            </li>
            <li className="flex items-center gap-2.5 p-3 bg-rose-500/10 rounded-xl border border-rose-400/25">
              <AlertTriangle size={15} className="text-rose-400 shrink-0" />
              <span>Using the service for fraudulent activities.</span>
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'user-data',
      tag: 'Data',
      title: '7. Data Ownership & Usage Consent',
      content:
        'You retain full ownership of all tenant records, financial ledgers, and property data uploaded to the system. You grant ManageMyPG a non-exclusive license to host, process, and backup this data solely for enabling platform functionality and rendering services to you.',
    },
    {
      id: 'intellectual-property',
      tag: 'General',
      title: '8. Intellectual Property Rights',
      content:
        'All source code, platform architecture, software features, UI designs, graphics, logos, trademarks, and documentation associated with ManageMyPG remain the sole intellectual property of ManageMyPG.',
    },
    {
      id: 'service-availability',
      tag: 'Services',
      title: '9. Platform Uptime & Maintenance',
      content:
        'ManageMyPG strives for 99.9% operational availability. However, periodic routine maintenance, infrastructure upgrades, or emergency technical interventions may occasionally cause temporary service disruptions.',
    },
    {
      id: 'data-security',
      tag: 'Security',
      title: '10. Data Security & Encryption',
      content:
        'We employ industry-standard SSL/TLS encryption, secure database access protocols, and administrative controls to protect sensitive tenant and property data against unauthorized disclosure or loss.',
    },
    {
      id: 'suspension',
      tag: 'Account',
      title: '11. Account Suspension & Termination',
      content:
        'ManageMyPG reserves the right to suspend or terminate account access without prior notice in cases of fraudulent transactions, illegal operations, security compromises, or severe terms non-compliance.',
    },
    {
      id: 'account-deletion',
      tag: 'Account',
      title: '12. Account Deletion & Data Retention',
      content:
        'Property owners can request account closure at any time. Upon account termination, personal identifiers are purged, while essential financial records may be retained as required under applicable statutory tax and accounting laws.',
    },
    {
      id: 'disclaimer',
      tag: 'Liability',
      title: '13. Disclaimer of Warranties',
      content:
        "ManageMyPG is provided on an 'AS IS' and 'AS AVAILABLE' basis without warranties of any kind, whether express or implied. Property owners maintain sole operational responsibility for verifying tenant identity, rent collection, and regulatory compliance.",
    },
    {
      id: 'limitation-liability',
      tag: 'Liability',
      title: '14. Limitation of Liability',
      content:
        'To the maximum extent permitted under applicable law, ManageMyPG and its affiliates shall not be liable for direct, indirect, incidental, special, or consequential damages resulting from platform use or service downtime.',
    },
    {
      id: 'governing-law',
      tag: 'Liability',
      title: '15. Governing Law & Jurisdiction',
      content:
        'These Terms & Conditions are governed by the legal statutes of India. Any disputes arising hereunder shall be subject to the exclusive jurisdiction of the competent courts located at the company’s registered headquarters.',
    },
    {
      id: 'terms-amendment',
      tag: 'General',
      title: '16. Amendments to Terms',
      content:
        'ManageMyPG reserves the right to modify or update these Terms & Conditions at any time. Continued use of the platform following published amendments constitutes implicit acceptance of the revised Terms.',
    },
  ]

  const filteredSections = useMemo(() => {
    return sections.filter((sec) => {
      const matchTag = selectedTag === 'ALL' || sec.tag === selectedTag
      const matchQuery =
        !searchQuery.trim() ||
        sec.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (typeof sec.content === 'string' && sec.content.toLowerCase().includes(searchQuery.toLowerCase()))
      return matchTag && matchQuery
    })
  }, [sections, selectedTag, searchQuery])

  return (
    <div className="min-h-screen bg-slate-950 py-8 sm:py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <SEO
        title="Terms & Conditions - Legal Agreement"
        description="Review the Terms and Conditions for using ManageMyPg. Understand your rights and responsibilities as a property owner or tenant."
        canonical="/terms-and-conditions"
      />
      <style dangerouslySetInnerHTML={{ __html: `body { background-color: #020617 !important; }` }} />

      {/* Top Scroll Progress Bar */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-[3px] origin-left z-50 bg-gradient-to-r from-indigo-400 via-purple-400 to-sky-400 pointer-events-none"
      />

      {/* Unified Indigo-Slate Gradient Backdrop */}
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-slate-950 via-indigo-950/70 to-slate-950" />
      <div className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-[130px]" />
      <div className="pointer-events-none fixed -bottom-24 -right-24 w-96 h-96 bg-purple-600/20 rounded-full blur-[130px]" />

      <div className="max-w-5xl mx-auto space-y-5 relative z-10">
        {/* BACK NAVIGATION */}
        <motion.button
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/[0.06] backdrop-blur-md border border-white/15 rounded-xl text-slate-300 hover:text-white hover:border-indigo-400/50 transition-all text-xs font-black uppercase tracking-widest group cursor-pointer"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          <span>Return to Application</span>
        </motion.button>

        {/* HERO CARD HEADER */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl p-[1.5px] bg-gradient-to-br from-indigo-500/40 via-purple-500/30 to-sky-400/40 shadow-2xl"
        >
          <div className="bg-slate-950/90 backdrop-blur-2xl rounded-[calc(1.5rem-1.5px)] p-7 sm:p-10 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none text-indigo-300">
              <Scale size={160} />
            </div>
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-[10px] font-black uppercase tracking-widest mb-4">
                <ShieldCheck size={14} className="text-indigo-300" />
                <span>Legal Governance &amp; Compliance</span>
              </div>
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight uppercase leading-tight">
                Terms &amp;{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-sky-300">
                  Conditions
                </span>
              </h1>
              <p className="text-xs sm:text-sm font-medium text-slate-300 max-w-2xl mt-2.5 leading-relaxed">
                Legal framework and operational terms governing property management, resident onboarding, data privacy, and platform services.
              </p>

              <div className="flex flex-wrap items-center gap-6 mt-6 pt-5 border-t border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <div className="flex items-center gap-2 text-indigo-300">
                  <Clock size={14} />
                  <span>Effective Date: September 2, 2026</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-300">
                  <CheckCircle2 size={14} />
                  <span>Version 2.4 Active</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* SEARCH & CATEGORY FILTER BAR */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.45 }}
          className="bg-white/[0.05] backdrop-blur-xl rounded-2xl border border-white/15 p-4 shadow-xl"
        >
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search legal clauses or terms..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white/[0.06] border border-white/15 rounded-xl pl-9 pr-8 py-2.5 text-xs font-bold text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* TAG PILLS */}
            <div className="flex flex-wrap items-center gap-1.5 w-full lg:w-auto">
              {['ALL', 'General', 'Account', 'Services', 'Security', 'Data', 'Liability'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer whitespace-nowrap border ${
                    selectedTag === tag
                      ? 'bg-indigo-600 border-indigo-400/50 text-white shadow-md shadow-indigo-950/50'
                      : 'bg-white/[0.05] border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* SECTIONS CONTAINER */}
        <div className="bg-white/[0.04] backdrop-blur-xl rounded-3xl shadow-2xl border border-white/15 p-6 sm:p-9 space-y-7">
          {filteredSections.length === 0 ? (
            <div className="text-center py-14 space-y-3">
              <div className="w-14 h-14 bg-white/[0.06] text-slate-400 rounded-2xl flex items-center justify-center mx-auto border border-white/10">
                <FileText size={28} />
              </div>
              <h4 className="text-sm font-black text-white uppercase tracking-tight">No Matching Terms Found</h4>
              <p className="text-xs font-medium text-slate-400 max-w-xs mx-auto">
                Try clearing your search term or selecting a different category tab.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedTag('ALL')
                }}
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-[9.5px] font-black uppercase tracking-widest hover:bg-indigo-500 transition-all shadow-xs mt-2 cursor-pointer"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            filteredSections.map((section) => (
              <motion.section
                key={section.id}
                id={section.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.12 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-3 pt-1 border-b border-white/10 pb-7 last:border-b-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base sm:text-lg font-black text-white uppercase tracking-tight flex items-center gap-3">
                    <span className="h-5 w-1.5 bg-gradient-to-b from-indigo-400 to-purple-400 rounded-full shrink-0" />
                    {section.title}
                  </h2>
                  <span className="text-[8.5px] font-black text-indigo-200 uppercase tracking-widest px-2.5 py-1 bg-white/[0.06] border border-white/10 rounded-md shrink-0">
                    {section.tag}
                  </span>
                </div>
                <div className="text-slate-300 text-xs sm:text-sm leading-relaxed font-medium pl-0 sm:pl-4.5">
                  {section.content}
                </div>
              </motion.section>
            ))
          )}

          {/* CONTACT & SUPPORT SECTION */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.12 }}
            transition={{ duration: 0.45 }}
            className="pt-8 border-t border-white/10 space-y-5"
          >
            <div className="flex items-center gap-3">
              <span className="h-5 w-1.5 bg-gradient-to-b from-indigo-400 to-purple-400 rounded-full shrink-0" />
              <h2 className="text-base sm:text-lg font-black text-white uppercase tracking-tight">
                17. Official Contact &amp; Support
              </h2>
            </div>
            <p className="text-slate-300 text-xs sm:text-sm font-medium pl-0 sm:pl-4.5">
              For any legal inquiries, data privacy requests, or terms clarification, reach out to our official compliance team:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pl-0 sm:pl-4.5 pt-1">
              <ContactCard icon={Globe} label="Website Domain" value="managemypg.com" href="https://managemypg.com" />
              <ContactCard
                icon={Mail}
                label="Legal Support Email"
                value="support@managemypg.com"
                href="mailto:support@managemypg.com"
              />
              <ContactCard
                icon={Phone}
                label="Customer Helpline"
                value="+91 9493777076"
                href="tel:+919493777076"
              />
            </div>
          </motion.section>

          {/* FOOTER ACKNOWLEDGEMENT */}
          <div className="pt-8 text-center border-t border-white/10">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-loose">
              By accessing or managing properties on ManageMyPG, you confirm that you have read, understood, and agreed to these Terms &amp; Conditions.
              <br />
              © {new Date().getFullYear()} ManageMyPG Ecosystem. All rights reserved.
            </p>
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
        <div className="h-10 w-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-indigo-300 group-hover:bg-indigo-600 group-hover:text-white transition-all shrink-0">
          <Icon size={18} />
        </div>
        <div className="min-w-0">
          <p className="text-[8.5px] font-black text-slate-400 uppercase tracking-widest mb-0.5">{label}</p>
          <p className="text-[11px] font-black text-white truncate">{value}</p>
        </div>
      </div>
    </div>
  )

  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="block">
        {content}
      </a>
    )
  }

  return content
}
