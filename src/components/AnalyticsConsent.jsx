import React, { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { getAnalyticsPage } from '../analytics'
import { useAnalyticsConsent } from '../context/AnalyticsConsentContext'

const choiceButtonClass = 'min-h-10 rounded-lg border border-slate-500 bg-slate-800 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

export default function AnalyticsConsent() {
  const { pathname } = useLocation()
  const page = getAnalyticsPage(pathname)
  const previousPagePath = useRef(null)
  const {
    consent,
    storageError,
    analyticsReady,
    analyticsError,
    preferencesOpen,
    chooseConsent,
    openPreferences,
    closePreferences,
  } = useAnalyticsConsent()

  useEffect(() => {
    if (consent !== 'accepted' || !analyticsReady || !window.gtag) return
    if (previousPagePath.current === page.path) return

    const previousPath = previousPagePath.current
    previousPagePath.current = page.path
    window.gtag('event', 'page_view', {
      page_title: page.title,
      page_location: `${window.location.origin}${page.path}`,
      page_path: page.path,
      page_referrer: previousPath ? `${window.location.origin}${previousPath}` : '',
    })
  }, [consent, analyticsReady, page.path, page.title])

  const handleChoice = (choice) => {
    if (chooseConsent(choice)) {
      closePreferences()
    } else if (choice === 'rejected') {
      openPreferences()
    }
  }

  return (
    <>
      {consent === 'unset' && (
        <section
          aria-label="Analytics cookie preferences"
          className="fixed inset-x-0 bottom-0 z-[90] border-t border-slate-700 bg-slate-950/95 p-4 text-white shadow-2xl backdrop-blur-xl sm:p-5"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-3xl space-y-1">
              <h2 className="text-sm font-black">Your privacy choices</h2>
              <p className="text-xs leading-relaxed text-slate-300">
                Optional Google Analytics helps us understand website usage. It stays off unless you accept.
                Your choice is saved in this browser, and essential website functionality does not depend on Analytics.
              </p>
              {storageError && (
                <p role="alert" className="text-xs font-semibold text-amber-300">
                  Your choice could not be saved in this browser. Analytics remains off unless acceptance can be saved.
                </p>
              )}
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[17rem]">
              <button
                type="button"
                onClick={() => handleChoice('accepted')}
                className={choiceButtonClass}
              >
                Accept Analytics
              </button>
              <button
                type="button"
                onClick={() => handleChoice('rejected')}
                className={choiceButtonClass}
              >
                Reject Optional Analytics
              </button>
            </div>
          </div>
        </section>
      )}

      {consent !== 'unset' && pathname !== '/' && (
        <button
          type="button"
          onClick={openPreferences}
          className="fixed bottom-4 right-4 z-[70] rounded-full border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-900 shadow-lg transition-colors hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          Manage Cookie Preferences
        </button>
      )}

      {preferencesOpen && (
        <section
          aria-label="Manage cookie preferences"
          className="fixed bottom-4 right-4 z-[95] w-[min(22rem,calc(100vw-2rem))] space-y-3 rounded-2xl border border-slate-700 bg-slate-950 p-4 text-white shadow-2xl"
        >
          <div>
            <h2 className="text-sm font-black">Manage Cookie Preferences</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Your choice for optional website Analytics is currently {consent}.
              You can change it or withdraw consent at any time.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleChoice('accepted')}
              className={choiceButtonClass}
            >
              Accept Analytics
            </button>
            <button
              type="button"
              onClick={() => handleChoice('rejected')}
              className={choiceButtonClass}
            >
              Reject Optional Analytics
            </button>
          </div>
          {storageError && (
            <p role="alert" className="text-xs font-semibold text-amber-300">
              This choice could not be saved in this browser. Analytics remains off unless acceptance can be saved.
            </p>
          )}
          {analyticsError && (
            <p role="alert" className="text-xs font-semibold text-amber-300">
              Analytics could not be loaded. The rest of the website remains available.
            </p>
          )}
          <button
            type="button"
            onClick={closePreferences}
            className="w-full rounded-lg px-4 py-2 text-xs font-bold text-slate-300 underline hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Close
          </button>
        </section>
      )}
    </>
  )
}
