export const GA_MEASUREMENT_ID = 'G-SK4MVGVF3T'

const GRANTED_CONSENT = {
  analytics_storage: 'granted',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
}

const DENIED_CONSENT = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
}

const STATIC_PAGES = {
  '/': { path: '/', title: 'Home' },
  '/manage/mypg/signin': { path: '/sign-in', title: 'Sign in' },
  '/login': { path: '/sign-in', title: 'Sign in' },
  '/manage/mypg/signup': { path: '/sign-up', title: 'Sign up' },
  '/forgot-password': { path: '/forgot-password', title: 'Forgot password' },
  '/change-password': { path: '/change-password', title: 'Change password' },
  '/application/administrator/login': { path: '/admin/sign-in', title: 'Admin sign in' },
  '/admin/dashboard': { path: '/admin/dashboard', title: 'Admin dashboard' },
  '/admin/owners': { path: '/admin/owners', title: 'Admin owners' },
  '/admin/owner-details': { path: '/admin/owner-details', title: 'Admin owner details' },
  '/admin/deletion-requests': { path: '/admin/deletion-requests', title: 'Admin deletion requests' },
  '/tenant-deletion-requests': { path: '/tenant-deletion-requests', title: 'Tenant deletion requests' },
  '/account-deletion': { path: '/account-deletion', title: 'Account deletion' },
  '/home': { path: '/owner/dashboard', title: 'Owner dashboard' },
  '/my-pgs': { path: '/owner/properties', title: 'Owner properties' },
  '/pg-details': { path: '/owner/property-details', title: 'Property details' },
  '/bed-details': { path: '/owner/bed-details', title: 'Bed details' },
  '/reports': { path: '/owner/reports', title: 'Owner reports' },
  '/offers': { path: '/owner/offers', title: 'Owner offers' },
  '/tenants': { path: '/owner/tenants', title: 'Owner tenants' },
  '/workers': { path: '/owner/workers', title: 'Owner workers' },
  '/rents': { path: '/owner/rent-records', title: 'Rent records' },
  '/expenses': { path: '/owner/expenses', title: 'Owner expenses' },
  '/bookings': { path: '/owner/bookings', title: 'Owner bookings' },
  '/complaints': { path: '/owner/complaints', title: 'Owner complaints' },
  '/ownerProfile': { path: '/owner/profile', title: 'Owner profile' },
  '/owner/onboarding': { path: '/owner/onboarding', title: 'Owner onboarding' },
  '/tenant/dashboard': { path: '/tenant/dashboard', title: 'Tenant dashboard' },
  '/tenant-transfer': { path: '/owner/tenant-transfer', title: 'Tenant transfer' },
  '/privacy-policy': { path: '/privacy-policy', title: 'Privacy policy' },
  '/terms-and-conditions': { path: '/terms-and-conditions', title: 'Terms and conditions' },
  '/tenant-details': { path: '/owner/tenant-details', title: 'Tenant details' },
}

let consentGranted = false
let scriptLoaded = false
let scriptElement = null
let scriptLoadPromise = null
let rejectPendingLoad = null
let configured = false
let initialized = false

function clearAnalyticsCookies() {
  if (typeof document === 'undefined') return

  const analyticsCookieNames = document.cookie
    .split(';')
    .map((cookie) => cookie.trim().split('=')[0])
    .filter((name) =>
      name === '_ga' ||
      name.startsWith('_ga_') ||
      name === '_gid' ||
      name.startsWith('_gid_') ||
      name === '_gat' ||
      name.startsWith('_gat_')
    )

  const hostname = window.location.hostname
  const domains = [null]
  if (hostname === 'managemypg.com' || hostname.endsWith('.managemypg.com')) {
    domains.push('.managemypg.com')
  }

  analyticsCookieNames.forEach((name) => {
    domains.forEach((domain) => {
      const domainAttribute = domain ? `; Domain=${domain}` : ''
      document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${domainAttribute}`
    })
  })
}

function configureAnalytics() {
  if (!consentGranted || configured || !window.gtag) return

  if (!initialized) {
    window.gtag('js', new Date())
    initialized = true
  }

  window.gtag('config', GA_MEASUREMENT_ID, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  })
  configured = true
}

function loadAnalyticsTag() {
  if (scriptLoaded) return Promise.resolve()
  if (scriptLoadPromise) return scriptLoadPromise

  scriptLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`
    script.onload = () => {
      scriptLoaded = true
      scriptElement = script
      scriptLoadPromise = null
      rejectPendingLoad = null
      resolve()
    }
    script.onerror = () => {
      script.remove()
      scriptElement = null
      scriptLoadPromise = null
      rejectPendingLoad = null
      reject(new Error('Google Analytics could not be loaded.'))
    }

    scriptElement = script
    rejectPendingLoad = reject
    document.head.appendChild(script)
  })

  return scriptLoadPromise
}

export function enableAnalytics() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Analytics consent initialization is unavailable.'))
  }

  window.dataLayer = window.dataLayer || []
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments)
  }
  consentGranted = true
  window[`ga-disable-${GA_MEASUREMENT_ID}`] = false
  window.gtag('consent', 'update', GRANTED_CONSENT)

  return loadAnalyticsTag().then(() => {
    configureAnalytics()
  })
}

export function disableAnalytics() {
  consentGranted = false

  if (typeof window !== 'undefined') {
    window[`ga-disable-${GA_MEASUREMENT_ID}`] = true
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', DENIED_CONSENT)
    }
  }

  if (scriptElement && !scriptLoaded) {
    const pendingReject = rejectPendingLoad
    scriptElement.onload = null
    scriptElement.onerror = null
    scriptElement.remove()
    scriptElement = null
    scriptLoadPromise = null
    rejectPendingLoad = null
    if (pendingReject) pendingReject(new Error('Analytics consent was withdrawn before the tag loaded.'))
  }

  clearAnalyticsCookies()
}

export function getAnalyticsPage(pathname) {
  if (STATIC_PAGES[pathname]) return STATIC_PAGES[pathname]
  if (pathname.startsWith('/admin/owner/')) {
    return { path: '/admin/owner-details', title: 'Admin owner details' }
  }
  if (pathname.startsWith('/mmp/register/')) {
    return { path: '/tenant-registration', title: 'Tenant registration' }
  }
  if (pathname.startsWith('/pg/')) {
    return { path: '/owner/property-details', title: 'Property details' }
  }
  if (pathname.startsWith('/beds/')) {
    return { path: '/owner/bed-details', title: 'Bed details' }
  }
  if (pathname.startsWith('/tenant/')) {
    return { path: '/owner/tenant-details', title: 'Tenant details' }
  }
  return { path: '/other', title: 'Other page' }
}
