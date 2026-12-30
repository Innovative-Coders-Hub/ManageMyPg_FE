import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { disableAnalytics, enableAnalytics } from '../analytics'

const CONSENT_STORAGE_KEY = 'mmp-analytics-consent'
const AnalyticsConsentContext = createContext(null)

function readStoredConsent() {
  if (typeof window === 'undefined') {
    return { consent: 'unset', storageError: false }
  }

  try {
    const storedChoice = window.localStorage.getItem(CONSENT_STORAGE_KEY)
    return {
      consent: storedChoice === 'accepted' || storedChoice === 'rejected' ? storedChoice : 'unset',
      storageError: false,
    }
  } catch {
    return { consent: 'unset', storageError: true }
  }
}

export function AnalyticsConsentProvider({ children }) {
  const [initialState] = useState(readStoredConsent)
  const [consent, setConsent] = useState(initialState.consent)
  const [storageError, setStorageError] = useState(initialState.storageError)
  const [analyticsReady, setAnalyticsReady] = useState(false)
  const [analyticsError, setAnalyticsError] = useState(false)
  const [preferencesOpen, setPreferencesOpen] = useState(false)

  useEffect(() => {
    setAnalyticsReady(false)
    setAnalyticsError(false)

    if (consent !== 'accepted') {
      disableAnalytics()
      return undefined
    }

    let active = true
    enableAnalytics()
      .then(() => {
        if (active) setAnalyticsReady(true)
      })
      .catch(() => {
        if (active) setAnalyticsError(true)
      })

    return () => {
      active = false
    }
  }, [consent])

  const chooseConsent = useCallback((choice) => {
    if (choice !== 'accepted' && choice !== 'rejected') return false

    if (choice === 'rejected') {
      setConsent('rejected')
      disableAnalytics()
    }

    try {
      if (choice === 'rejected') {
        window.localStorage.removeItem(CONSENT_STORAGE_KEY)
      }
      window.localStorage.setItem(CONSENT_STORAGE_KEY, choice)
      setStorageError(false)
      if (choice === 'accepted') setConsent('accepted')
      return true
    } catch {
      setStorageError(true)
      return false
    }
  }, [])

  const openPreferences = useCallback(() => setPreferencesOpen(true), [])
  const closePreferences = useCallback(() => setPreferencesOpen(false), [])

  const value = useMemo(() => ({
    consent,
    storageError,
    analyticsReady,
    analyticsError,
    preferencesOpen,
    chooseConsent,
    openPreferences,
    closePreferences,
  }), [
    consent,
    storageError,
    analyticsReady,
    analyticsError,
    preferencesOpen,
    chooseConsent,
    openPreferences,
    closePreferences,
  ])

  return (
    <AnalyticsConsentContext.Provider value={value}>
      {children}
    </AnalyticsConsentContext.Provider>
  )
}

export function useAnalyticsConsent() {
  const context = useContext(AnalyticsConsentContext)
  if (!context) {
    throw new Error('useAnalyticsConsent must be used within AnalyticsConsentProvider.')
  }
  return context
}
