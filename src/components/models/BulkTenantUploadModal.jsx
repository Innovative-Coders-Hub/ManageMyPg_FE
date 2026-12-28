import React, { useState, useRef, useEffect } from 'react'
import {
  X,
  Download,
  Upload,
  FileSpreadsheet,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Building2
} from 'lucide-react'
import { downloadBulkTenantTemplate, bulkUploadTenants } from '../../api/ownerAuth'
import BulkUploadLoader from './BulkUploadLoader'

export default function BulkTenantUploadModal({
  isOpen,
  onClose,
  pgId,
  pgName,
  onUploadSuccess
}) {
  const fileInputRef = useRef(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [downloadingTemplate, setDownloadingTemplate] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(null)
      setErrorMessage('')
      setResult(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }, [isOpen, pgId])

  if (!isOpen) return null

  const handleDownloadTemplate = async () => {
    if (!pgId) return
    try {
      setDownloadingTemplate(true)
      setErrorMessage('')
      const blob = await downloadBulkTenantTemplate(pgId)
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      const safeName = (pgName || 'pg').replace(/[^a-zA-Z0-9_-]/g, '_')
      link.setAttribute('download', `${safeName}_tenant_bulk_template.xlsx`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message || err?.message || 'Failed to download Excel template.'
      )
    } finally {
      setDownloadingTemplate(false)
    }
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    setErrorMessage('')
    setResult(null)
    if (!file) {
      setSelectedFile(null)
      return
    }
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      setSelectedFile(null)
      setErrorMessage('Only .xlsx Excel files are supported.')
      return
    }
    if (file.size > 1024 * 1024) {
      setSelectedFile(null)
      setErrorMessage('Excel file exceeds maximum accepted size of 1 MB.')
      return
    }
    setSelectedFile(file)
  }

  const handleUpload = async () => {
    if (!pgId || !selectedFile || uploading) return
    try {
      setUploading(true)
      setErrorMessage('')
      setResult(null)
      const data = await bulkUploadTenants(pgId, selectedFile)
      setResult(data)
      if (data?.successCount > 0 && typeof onUploadSuccess === 'function') {
        onUploadSuccess()
      }
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          'Bulk upload failed. Please verify the Excel file and try again.'
      )
    } finally {
      setUploading(false)
    }
  }

  const handleClose = () => {
    if (uploading) return
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-3xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* HEADER */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1d7af2] text-white flex items-center justify-center shadow-sm">
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 tracking-tight">
                Bulk Tenant Onboarding
              </h2>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 mt-0.5">
                <Building2 size={12} className="text-[#1d7af2]" />
                <span>Selected PG:</span>
                <span className="text-slate-900 font-black">{pgName || 'Current PG'}</span>
              </div>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={uploading}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title={uploading ? 'Processing upload...' : 'Close'}
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <div className="p-6 overflow-y-auto space-y-5 relative">
          {/* CUSTOM ANIMATED LOADER WHILE PROCESSING */}
          {uploading ? (
            <BulkUploadLoader pgName={pgName} fileName={selectedFile?.name} />
          ) : (
            <>
              {/* STEP 1: DOWNLOAD TEMPLATE */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#1d7af2]">
                Step 1
              </span>
              <h3 className="text-sm font-black text-slate-900 mt-0.5">
                Download Excel Template
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Includes required columns and your PG&apos;s pricing reference sheet. Bed assignment can be done later.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              disabled={downloadingTemplate || uploading || !pgId}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-black text-slate-800 hover:bg-slate-100 hover:border-slate-400 disabled:opacity-50 transition-all shadow-xs"
            >
              {downloadingTemplate ? (
                <Loader2 size={15} className="animate-spin text-[#1d7af2]" />
              ) : (
                <Download size={15} className="text-[#1d7af2]" />
              )}
              <span>{downloadingTemplate ? 'Downloading...' : 'Download Template (.xlsx)'}</span>
            </button>
          </div>

          {/* STEP 2: UPLOAD EXCEL */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#1d7af2]">
                Step 2
              </span>
              <h3 className="text-sm font-black text-slate-900 mt-0.5">
                Upload Filled Excel Sheet
              </h3>
            </div>

            <label
              className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-6 cursor-pointer transition-colors ${
                uploading
                  ? 'border-slate-200 bg-slate-50 cursor-not-allowed opacity-60'
                  : 'border-slate-300 hover:border-[#1d7af2] hover:bg-[#eaf3ff]/40'
              }`}
            >
              <Upload size={24} className="text-[#1d7af2] mb-2" />
              <span className="text-xs font-bold text-slate-800">
                {selectedFile ? selectedFile.name : 'Click to choose .xlsx file'}
              </span>
              <span className="text-[11px] text-slate-400 mt-1">
                {selectedFile
                  ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                  : 'Accepted: .xlsx • Max 1 MB • Up to 500 tenant rows'}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleFileChange}
                disabled={uploading}
                className="hidden"
              />
            </label>
          </div>

          {/* ERROR ALERT */}
          {errorMessage && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-start gap-2.5 text-rose-800">
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-rose-600" />
              <div className="text-xs font-semibold">{errorMessage}</div>
            </div>
          )}

          {/* UPLOAD RESULT SUMMARY & FAILED RECORDS */}
          {result && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                  <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Total Rows
                  </div>
                  <div className="text-xl font-black text-slate-900 mt-0.5">
                    {result.totalRows ?? 0}
                  </div>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
                  <div className="text-[10px] font-black uppercase tracking-widest text-emerald-600">
                    Succeeded
                  </div>
                  <div className="text-xl font-black text-emerald-700 mt-0.5">
                    {result.successCount ?? 0}
                  </div>
                </div>
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-center">
                  <div className="text-[10px] font-black uppercase tracking-widest text-rose-600">
                    Failed
                  </div>
                  <div className="text-xl font-black text-rose-700 mt-0.5">
                    {result.failedCount ?? 0}
                  </div>
                </div>
              </div>

              {result.failedCount === 0 && result.successCount > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-2.5 text-emerald-800">
                  <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
                  <span className="text-xs font-bold">
                    All {result.successCount} tenant(s) were registered successfully!
                  </span>
                </div>
              )}

              {Array.isArray(result.failedRecords) && result.failedRecords.length > 0 && (
                <div className="border border-rose-200 rounded-xl overflow-hidden">
                  <div className="bg-rose-50 px-4 py-2.5 border-b border-rose-200 flex items-center justify-between">
                    <span className="text-xs font-black text-rose-800 uppercase tracking-wider">
                      Failed Records ({result.failedRecords.length})
                    </span>
                    <span className="text-[11px] font-medium text-rose-600">
                      Fix these rows in Excel and re-upload
                    </span>
                  </div>
                  <div className="max-h-60 overflow-auto">
                    <table className="w-full min-w-[520px] text-left border-collapse">
                      <thead className="bg-slate-50 sticky top-0 border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2 text-[10px] font-black uppercase text-slate-500">
                            Row
                          </th>
                          <th className="px-3 py-2 text-[10px] font-black uppercase text-slate-500">
                            Tenant
                          </th>
                          <th className="px-3 py-2 text-[10px] font-black uppercase text-slate-500">
                            Contact
                          </th>
                          <th className="px-3 py-2 text-[10px] font-black uppercase text-slate-500">
                            Failure Reason
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {result.failedRecords.map((item, idx) => (
                          <tr key={`${item.rowNumber}-${idx}`} className="hover:bg-rose-50/30">
                            <td className="px-3 py-2 font-black text-slate-700 whitespace-nowrap">
                              #{item.rowNumber}
                            </td>
                            <td className="px-3 py-2 font-bold text-slate-900">
                              {item.name || '—'}
                            </td>
                            <td className="px-3 py-2 text-slate-600">
                              <div>{item.email || '—'}</div>
                              <div className="text-[11px] text-slate-400">
                                {item.mobileNumber || '—'}
                              </div>
                            </td>
                            <td className="px-3 py-2 text-rose-700 font-semibold">
                              {item.reason}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
            </>
          )}
        </div>

        {/* FOOTER */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            disabled={uploading}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            {result ? 'Close' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleUpload}
            disabled={!selectedFile || uploading || !pgId}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#1d7af2] text-white text-xs font-black hover:bg-[#1665d8] disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-all"
          >
            {uploading ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Upload size={14} />
                <span>Upload & Register</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
