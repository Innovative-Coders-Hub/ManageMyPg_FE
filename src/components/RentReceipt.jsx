import React, { useEffect, useState } from 'react'
import { ShieldCheck, CheckCircle2, IndianRupee } from 'lucide-react'
import QRCode from 'qrcode'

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

export default function RentReceipt({
  receipt,
  pg,
  owner,
  tenant,
  bed,
  billing,
}) {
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

  const isHistorical = Boolean(receipt?.isHistorical) || !receipt?.verificationUrl
  const receiptNumber = getValidString(receipt?.receiptNumber, '')
  const verificationUrl = !isHistorical ? getValidString(receipt?.verificationUrl, '') : null
  const [qrDataUrl, setQrDataUrl] = useState('')

  useEffect(() => {
    let active = true
    if (!verificationUrl) {
      setQrDataUrl('')
      return
    }
    QRCode.toDataURL(verificationUrl, { width: 160, margin: 1 })
      .then((url) => { if (active) setQrDataUrl(url) })
      .catch(() => { if (active) setQrDataUrl('') })
    return () => { active = false }
  }, [verificationUrl])

  const amountPaid = Number(billing?.amount?.paid) || 0
  const monthlyRent = Number(billing?.amount?.monthlyRent ?? 0)
  const referralDiscountAmount = Number(billing?.amount?.referralDiscountAmount ?? 0)
  const appliedReferrals = Array.isArray(billing?.amount?.appliedReferrals) ? billing.amount.appliedReferrals : []
  const referralCode = billing?.amount?.referralCode || ''
  const netPayable = billing?.amount?.netPayable != null
    ? Number(billing.amount.netPayable)
    : Math.max(0, monthlyRent - referralDiscountAmount)
  const totalPaid = billing?.amount?.totalPaid != null ? Number(billing.amount.totalPaid) : amountPaid
  const hasReferralDiscount = referralDiscountAmount > 0
  const stayType = String(receipt?.stayType || billing?.stayType || tenant?.joiningType || 'MONTHLY').toUpperCase()
  const isShortTerm = stayType === 'DAILY' || stayType === 'WEEKLY'
  const stayTypeLabel = stayType === 'DAILY' ? 'Daily' : stayType === 'WEEKLY' ? 'Weekly' : 'Monthly'
  const periodFrom = billing?.period?.from ? new Date(billing.period.from).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'
  const periodTo = billing?.period?.to ? new Date(billing.period.to).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'
  const periodLabel = periodFrom !== '-' && periodTo !== '-' && periodFrom === periodTo ? periodFrom : `${periodFrom} to ${periodTo}`
  const issuedDate = receipt?.issuedAt ? new Date(receipt.issuedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

  return (
    <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden font-sans text-slate-900">
      {/* Header Section */}
      <div className="p-5 text-center border-b border-slate-100">
        <div className="text-[9px] font-black text-indigo-600 uppercase tracking-widest">Rent Receipt</div>
        <div className="text-lg font-black text-slate-900 uppercase tracking-tight mt-1">{pgName}</div>
        {pgAddress && <p className="text-[10px] font-medium text-slate-500 mt-1 max-w-xs mx-auto leading-tight">{pgAddress}</p>}
        {pgPhone && <p className="text-[9px] font-bold text-slate-400 mt-0.5">Contact: {pgPhone}</p>}
      </div>

      <div className="p-5 space-y-4">
        {/* Meta Bar */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs font-bold">
          <div>
            {receiptNumber && !isHistorical ? (
              <>
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Receipt ID</span>
                <span className="text-indigo-600 text-[11px] font-black">{receiptNumber}</span>
              </>
            ) : (
              <span className="inline-block px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 text-[9px] font-black uppercase tracking-wider">
                Historical Record (Pre-Verification)
              </span>
            )}
          </div>
          <div className="text-right">
            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Date of Issue</span>
            <span className="text-slate-900 text-[11px]">{issuedDate}</span>
          </div>
        </div>

        {/* Details List */}
        <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-2 text-xs font-bold">
          <div className="flex items-center justify-between py-0.5 border-b border-slate-200/60">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Received From</span>
            <span className="text-slate-900 uppercase">{tenant?.name || '—'}</span>
          </div>
          <div className="flex items-center justify-between py-0.5 border-b border-slate-200/60">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Room / Bed</span>
            <span className="text-indigo-600 font-black">
              {[getValidString(bed?.roomName), getValidString(bed?.bedName)].filter(Boolean).join(' / ') || '-'}
            </span>
          </div>
          <div className="flex items-center justify-between py-0.5 border-b border-slate-200/60">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Stay Type</span>
            <span className="text-slate-900">{stayTypeLabel}</span>
          </div>
          <div className="flex items-center justify-between py-0.5 border-b border-slate-200/60">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{isShortTerm ? 'Stay Period' : 'Billing Period'}</span>
            <span className="text-slate-800">{periodLabel}</span>
          </div>
          <div className="flex items-center justify-between py-0.5 border-b border-slate-200/60">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Payment Mode</span>
            <span className="text-slate-900 uppercase">{billing?.payment?.mode || 'CASH'}</span>
          </div>
          <div className="flex items-center justify-between py-0.5">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Payment Status</span>
            <span className="text-emerald-600 font-black flex items-center gap-1"><CheckCircle2 size={12} /> PAID</span>
          </div>
          {hasReferralDiscount && (
            <div className="pt-2 mt-1 border-t border-emerald-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{isShortTerm ? 'Stay Rent' : 'Actual Rent'}</span>
                <span className="text-slate-900">₹{monthlyRent.toLocaleString('en-IN')}</span>
              </div>
              {appliedReferrals.length > 0 ? (
                appliedReferrals.map((rw, idx) => (
                  <div key={rw.rewardId || idx} className="flex items-center justify-between">
                    <span className="text-[9px] font-black text-emerald-700 uppercase tracking-wider">
                      Coupon ({rw.referralCode})
                    </span>
                    <span className="text-emerald-700 font-black">
                      -₹{Number(rw.discountAmount ?? rw.discountValue ?? 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-black text-emerald-700 uppercase tracking-wider">
                    Coupon ({referralCode || 'Referral'})
                  </span>
                  <span className="text-emerald-700 font-black">
                    -₹{referralDiscountAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-black text-indigo-700 uppercase tracking-widest">Payable After Coupon</span>
                <span className="text-indigo-700 font-black">₹{netPayable.toLocaleString('en-IN')}</span>
              </div>
              {Math.abs(totalPaid - amountPaid) > 0.01 && (
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{isShortTerm ? 'Total Paid (Stay)' : 'Total Paid (Month)'}</span>
                  <span className="text-slate-900">₹{totalPaid.toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Compact Amount Box */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl py-2.5 px-4 text-center">
          <div className="text-xl font-black text-emerald-700 flex items-center justify-center gap-1">
            <IndianRupee size={18} strokeWidth={3} /> {amountPaid.toLocaleString('en-IN')}
          </div>
          {billing?.amount?.inWords && (
            <p className="text-[9px] font-bold text-emerald-800 uppercase tracking-wider mt-0.5">({billing.amount.inWords})</p>
          )}
        </div>

        {billing?.remarks && (
          <div className="text-xs font-medium italic text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            Remarks: "{billing.remarks}"
          </div>
        )}

        {/* Signatures */}
        <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-center">
          <div>
            <div className="border-b border-slate-300 mb-1 mx-4" />
            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Tenant Signature</span>
            <span className="text-xs font-black text-slate-800 uppercase">{tenant?.name || '—'}</span>
          </div>
          <div>
            <div className="border-b border-slate-300 mb-1 mx-4" />
            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Authorized Signature</span>
            <span className="text-xs font-black text-slate-800 uppercase">{ownerName}</span>
          </div>
        </div>

        {/* Verification QR / Historical Label */}
        {qrDataUrl && receiptNumber && !isHistorical ? (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <img src={qrDataUrl} alt={`QR ${receiptNumber}`} className="w-16 h-16 rounded-lg bg-white p-1 border border-slate-200 shrink-0" />
            <div className="text-[10px] leading-snug">
              <div className="font-black text-slate-900 uppercase tracking-wide">Verified Receipt: {receiptNumber}</div>
              <div className="text-slate-500 font-medium mt-0.5">Scan QR or verify Receipt ID in ManageMyPG Owner portal.</div>
            </div>
          </div>
        ) : (
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold text-center">
            Historical Record (Pre-Verification) — No verification QR issued.
          </div>
        )}

        {/* Footer Note */}
        <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest text-center pt-1">
          * System Generated Rent Receipt • Manage My PG
        </div>
      </div>
    </div>
  )
}
