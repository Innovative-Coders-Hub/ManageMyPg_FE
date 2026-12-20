import { Link } from "react-router-dom"
import LogoImg from "../assets/managemypg.png"
import { Mail, Phone, Shield, FileText, ArrowUpRight } from "lucide-react"
import { useAnalyticsConsent } from "../context/AnalyticsConsentContext"

export default function Footer() {
  const { openPreferences } = useAnalyticsConsent()

  return (
    <footer className="bg-slate-950 text-slate-400 py-8 lg:py-10 border-t border-slate-800/80 relative overflow-hidden font-sans">
      {/* Unified subtle indigo-slate gradient */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950 via-indigo-950/50 to-slate-950" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
          {/* Brand Section */}
          <div className="lg:col-span-4 space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-white p-0.5 shadow-xl overflow-hidden flex items-center justify-center border border-white/20 shrink-0">
                <img src={LogoImg} alt="ManageMyPg" className="w-full h-full object-contain scale-125" />
              </div>
              <div>
                <span className="font-black text-white text-lg tracking-tight block uppercase leading-none">
                  ManageMyPg
                </span>
                <span className="text-[8.5px] uppercase tracking-[0.25em] text-indigo-400 font-black mt-1 block">
                  Enterprise Suite v2.0
                </span>
              </div>
            </div>

            <p className="text-xs leading-relaxed max-w-sm text-slate-400 font-medium">
              The next-generation operating system for PG owners.{" "}
              <span className="text-slate-300">
                Simplify management, scale faster, and stay ahead in the rental ecosystem.
              </span>
            </p>
          </div>

          {/* Quick Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-white font-black text-[9.5px] uppercase tracking-[0.2em] flex items-center gap-2">
              <div className="h-1 w-3 bg-sky-400 rounded-full" />
              Platform
            </h4>
            <ul className="space-y-2 text-xs font-bold">
              <li>
                <Link to="/#features" className="text-slate-300 hover:text-indigo-300 transition-colors inline-flex items-center gap-1">
                  Features <ArrowUpRight size={12} className="opacity-60" />
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="text-slate-300 hover:text-indigo-300 transition-colors inline-flex items-center gap-1">
                  How it works <ArrowUpRight size={12} className="opacity-60" />
                </Link>
              </li>
              <li>
                <Link to="/#security" className="text-slate-300 hover:text-indigo-300 transition-colors inline-flex items-center gap-1">
                  PG management <ArrowUpRight size={12} className="opacity-60" />
                </Link>
              </li>
              <li>
                <Link to="/manage/mypg/signin" className="text-slate-300 hover:text-indigo-300 transition-colors inline-flex items-center gap-1">
                  Sign In <ArrowUpRight size={12} className="opacity-60" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Support Channels */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-white font-black text-[9.5px] uppercase tracking-[0.2em] flex items-center gap-2">
              <div className="h-1 w-3 bg-indigo-500 rounded-full" />
              Support Channels
            </h4>
            <ul className="space-y-2.5">
              <FooterLink
                icon={<Mail size={12} />}
                label="General Support"
                value="support@managemypg.com"
                href="mailto:support@managemypg.com"
              />
              <FooterLink
                icon={<Shield size={12} />}
                label="Administrative"
                value="admin@managemypg.com"
                href="mailto:admin@managemypg.com"
              />
              <FooterLink
                icon={<Phone size={12} />}
                label="Direct Helpline"
                value="+91 94937 77076"
                href="tel:9493777076"
              />
            </ul>
          </div>

          {/* Legal / Compliance */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-white font-black text-[9.5px] uppercase tracking-[0.2em] flex items-center gap-2">
              <div className="h-1 w-3 bg-emerald-500 rounded-full" />
              Legal &amp; Compliance
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-1 gap-2.5">
              <Link
                to="/terms-and-conditions"
                className="group p-3 bg-white/[0.04] rounded-xl border border-white/10 hover:bg-white/[0.08] hover:border-indigo-400/30 transition-all flex items-center gap-3"
              >
                <FileText className="text-indigo-400 shrink-0" size={16} />
                <div>
                  <p className="text-[9.5px] font-black text-white uppercase tracking-widest group-hover:text-indigo-300 transition-colors">
                    Terms of Service
                  </p>
                  <p className="text-[9px] text-slate-400 font-medium">Usage guidelines</p>
                </div>
              </Link>
              <Link
                to="/privacy-policy"
                className="group p-3 bg-white/[0.04] rounded-xl border border-white/10 hover:bg-white/[0.08] hover:border-emerald-400/30 transition-all flex items-center gap-3"
              >
                <Shield className="text-emerald-400 shrink-0" size={16} />
                <div>
                  <p className="text-[9.5px] font-black text-white uppercase tracking-widest group-hover:text-emerald-300 transition-colors">
                    Privacy Policy
                  </p>
                  <p className="text-[9px] text-slate-400 font-medium">Data protection</p>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-7 pt-5 border-t border-slate-800/80 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-[9.5px] font-black text-slate-500 uppercase tracking-[0.2em]">
            © {new Date().getFullYear()} ManageMyPg. All rights reserved.
          </p>
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={openPreferences}
              className="text-xs font-bold text-slate-400 underline underline-offset-4 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
            >
              Manage Cookie Preferences
            </button>
            <p className="text-[9.5px] font-black text-slate-500 uppercase tracking-[0.2em]">
              Cloud PG Operating System
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}

function FooterLink({ icon, label, value, href }) {
  return (
    <li className="group">
      <a href={href} className="flex items-center gap-2.5 text-slate-300 group-hover:text-indigo-300 transition-colors">
        <div className="h-6 w-6 rounded-lg bg-white/5 flex items-center justify-center text-slate-400 group-hover:bg-indigo-500/20 group-hover:text-indigo-300 transition-all border border-white/10 shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block leading-none">
            {label}
          </span>
          <span className="text-xs font-bold tracking-tight block truncate">{value}</span>
        </div>
      </a>
    </li>
  )
}
