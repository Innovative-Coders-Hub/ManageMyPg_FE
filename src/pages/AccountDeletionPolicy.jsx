import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldAlert, Mail, ArrowLeft, CheckCircle2 } from 'lucide-react'
import SEO from '../components/SEO'
import { useAnalyticsConsent } from '../context/AnalyticsConsentContext'

export default function AccountDeletionPolicy() {
  const { openPreferences } = useAnalyticsConsent()

  return (
    <div className="min-h-screen bg-[#f4f7fb] py-12 px-4 sm:px-6 lg:px-8">
      <SEO
        title="Account Deletion Policy | ManageMyPG"
        description="Official ManageMyPG account deletion policy for PG Owners and Tenants."
      />
      <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-10 space-y-8">
        <div className="flex items-center justify-between border-b border-slate-100 pb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-rose-600">
              <ShieldAlert size={14} />
              ManageMyPG Compliance
            </span>
            <h1 className="text-3xl font-black text-slate-900 mt-1">Account Deletion Policy</h1>
            <p className="text-xs font-medium text-slate-500 mt-1">Last Updated: December 2026</p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={14} />
            Home
          </Link>
        </div>

        <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-black text-slate-900">1. PG Owner Account Deletion (Admin Reviewed)</h2>
            <p>
              Registered PG Owners can request account deletion directly from the ManageMyPG Mobile App (Profile &rarr; Delete My Account) or Web Portal (Profile &rarr; Account Deletion) by providing a mandatory reason.
            </p>
            <p>
              Every Owner deletion request is reviewed by a ManageMyPG Administrator. Once approved or rejected, the Owner receives an email and mobile push notification with the decision.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-slate-900">2. Tenant Account Deletion (Owner Reviewed)</h2>
            <p>
              Registered Tenants can request account deletion from the ManageMyPG Mobile App or Tenant Web Portal by providing a mandatory reason, subject to the following eligibility circumstances:
            </p>
            <ul className="space-y-1.5 pl-1">
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>You must have vacated the PG and have no active bed assignment.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>All pending rent or dues must be settled (pending balance must be ₹0).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>Your request is reviewed by your PG Owner, who receives an email and mobile push notification and will approve or reject it with remarks.</span>
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-slate-900">3. Processing Timeline &amp; Data Deleted vs. Retained</h2>
            <p>
              Verified deletion requests are targeted for processing within seven (7) days, subject to eligibility checks and administrative/owner review. Account deactivation or blocking is distinct from account deletion: blocked or deactivated accounts retain user records until an approved deletion request is completed.
            </p>
            <p>
              Upon completion, login access is permanently revoked, push notification (FCM) tokens are cleared, uploaded KYC documents (Aadhaar, PAN, ID card) and profile photos are deleted from active storage, and personal identifiers (name, email, phone, address, Aadhaar, DOB, qualification, employer, vehicle number) are anonymized. Historical rent ledgers, payment records, bed occupancy history, and deletion audit metadata may remain retained for accounting, tax, audit, security, and dispute-resolution compliance. Backup retention schedules are governed by operational infrastructure policies.
            </p>
          </section>

          <section className="space-y-3 bg-slate-50 border border-slate-200 rounded-2xl p-5">
            <h2 className="text-base font-black text-slate-900">4. Request Deletion Without Signing In</h2>
            <p className="text-xs text-slate-600">
              If you cannot sign in to the mobile app or web portal, you can request account deletion by emailing our support team from your registered email address. Please include your <strong>Account Type (Owner or Tenant)</strong>, your <strong>registered email or mobile number</strong>, and your <strong>reason for deletion</strong>. For your security, do <strong>not</strong> include passwords, Aadhaar/PAN numbers, or identity document attachments.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <a
                href="mailto:support@managemypg.com?subject=Account%20Deletion%20Request&body=Account%20Type%20(Owner%2FTenant)%3A%0ARegistered%20Email%20or%20Mobile%3A%0AReason%20for%20Deletion%3A"
                className="inline-flex items-center gap-2 text-xs font-black text-indigo-600 hover:underline"
              >
                <Mail size={14} />
                support@managemypg.com
              </a>
              <Link to="/privacy-policy" className="text-xs font-bold text-slate-600 hover:text-indigo-600 underline">
                View Privacy Policy
              </Link>
              <button
                type="button"
                onClick={openPreferences}
                className="text-xs font-bold text-slate-600 underline hover:text-indigo-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                Manage Cookie Preferences
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
