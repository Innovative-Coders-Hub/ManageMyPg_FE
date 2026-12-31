import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import dayjs from 'dayjs'
import { getAllPgs } from '../api/ownerDashboardApi'
import { getOwnerSubscriptions } from '../api/subscriptions'

const PgReadinessContext = createContext(null)

/**
 * Computes the 4 mandatory readiness gates per PG:
 *   1. Admin Approval (pg.approved || pg.status === 'APPROVED')
 *   2. Subscription Active (ONLY when a subscription record is assigned; legacy pre-V32 PGs pass automatically)
 *   3. Room Rates Configured (pricingList.length > 0)
 *   4. Terms & Conditions Uploaded (termsAndConditionsUrl present)
 */
function buildReadiness(pg, latestSub) {
  const isApproved = Boolean(pg.approved || pg.status === 'APPROVED')
  const hasRates = Array.isArray(pg.pricingList) && pg.pricingList.length > 0
  const hasTerms = Boolean(pg.termsAndConditionsUrl)
  const subAssigned = Boolean(latestSub)
  const subActive = !subAssigned || latestSub.effectiveStatus === 'ACTIVE'
  const ready = isApproved && subActive && hasRates && hasTerms

  const missingSteps = []
  if (!isApproved) missingSteps.push('APPROVAL')
  if (isApproved && !subActive) missingSteps.push('SUBSCRIPTION')
  if (!hasRates) missingSteps.push('RATES')
  if (!hasTerms) missingSteps.push('TERMS')

  return {
    pg,
    pgId: pg.id,
    pgName: pg.pgName,
    isApproved,
    subAssigned,
    subActive,
    subStatus: latestSub?.effectiveStatus || null,
    subAmount: latestSub?.finalAmountInclGst ?? null,
    subPlanName: latestSub?.planName || null,
    hasRates,
    hasTerms,
    ready,
    missingSteps,
  }
}

export function PgReadinessProvider({ children }) {
  const { pathname } = useLocation()
  const [pgs, setPgs] = useState([])
  const [subs, setSubs] = useState([])
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const inFlightRef = useRef(null)

  const refreshReadiness = useCallback(async () => {
    const isOwner = typeof window !== 'undefined' && localStorage.getItem('isOwner') === 'true'
    if (!isOwner) {
      setPgs([])
      setSubs([])
      setLoaded(false)
      setLoading(false)
      return
    }
    if (inFlightRef.current) return inFlightRef.current

    setLoading(true)
    const p = Promise.all([
      getAllPgs().catch(() => null),
      getOwnerSubscriptions().catch(() => null),
    ])
      .then(([pgData, subRes]) => {
        if (Array.isArray(pgData)) {
          setPgs(pgData)
        }
        const subList = subRes?.data?.data
        if (Array.isArray(subList)) {
          setSubs(subList)
        }
        setLoaded(true)
      })
      .finally(() => {
        setLoading(false)
        inFlightRef.current = null
      })

    inFlightRef.current = p
    return p
  }, [])

  useEffect(() => {
    const isOwner = typeof window !== 'undefined' && localStorage.getItem('isOwner') === 'true'
    if (!isOwner) {
      if (loaded || pgs.length > 0 || subs.length > 0) {
        setPgs([])
        setSubs([])
        setLoaded(false)
      }
      return
    }
    if (!loaded && !inFlightRef.current) {
      refreshReadiness()
    }
  }, [pathname, loaded, pgs.length, subs.length, refreshReadiness])

  useEffect(() => {
    const handler = () => refreshReadiness()
    window.addEventListener('pgReadinessChanged', handler)
    return () => window.removeEventListener('pgReadinessChanged', handler)
  }, [refreshReadiness])

  const { latestSubByPgId, readinessByPgId, readyPgs, blockedPgs } = useMemo(() => {
    const sortedSubs = [...subs].sort((a, b) => {
      const ta = dayjs(a.createdAt || a.approvedAt || 0).valueOf()
      const tb = dayjs(b.createdAt || b.approvedAt || 0).valueOf()
      return tb - ta
    })
    const subMap = new Map()
    sortedSubs.forEach((s) => {
      if (s?.pgId && !subMap.has(String(s.pgId))) {
        subMap.set(String(s.pgId), s)
      }
    })

    const rMap = new Map()
    const readyList = []
    const blockedList = []
    pgs.forEach((pg) => {
      const info = buildReadiness(pg, subMap.get(String(pg.id)) || null)
      rMap.set(String(pg.id), info)
      if (info.ready) readyList.push(info)
      else blockedList.push(info)
    })

    return {
      latestSubByPgId: subMap,
      readinessByPgId: rMap,
      readyPgs: readyList,
      blockedPgs: blockedList,
    }
  }, [pgs, subs])

  const getPgReadiness = useCallback(
    (pgId) => {
      if (!pgId) return null
      return readinessByPgId.get(String(pgId)) || null
    },
    [readinessByPgId]
  )

  return (
    <PgReadinessContext.Provider
      value={{
        pgs,
        latestSubByPgId,
        readinessByPgId,
        readyPgs,
        blockedPgs,
        loading,
        loaded,
        refreshReadiness,
        getPgReadiness,
      }}
    >
      {children}
    </PgReadinessContext.Provider>
  )
}

export function usePgReadiness() {
  const ctx = useContext(PgReadinessContext)
  if (!ctx) {
    throw new Error('usePgReadiness must be used within a PgReadinessProvider')
  }
  return ctx
}

export function notifyPgReadinessChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('pgReadinessChanged'))
  }
}
