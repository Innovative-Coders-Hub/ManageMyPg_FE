const ANALYTICS_CONSENT_KEY = 'mmp-analytics-consent'

export function clearLocalStoragePreservingAnalyticsConsent() {
  const consent = window.localStorage.getItem(ANALYTICS_CONSENT_KEY)
  window.localStorage.clear()

  if (consent === 'accepted' || consent === 'rejected') {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, consent)
  }
}
