import dayjs from 'dayjs'

export function calculateExtension(oldEnd, newEnd, monthlyRent) {
  if (!oldEnd || !newEnd) return null
  const oldD = dayjs(oldEnd)
  const newD = dayjs(newEnd)
  if (!oldD.isValid() || !newD.isValid()) return null
  if (!newD.isAfter(oldD)) return null

  const days = newD.diff(oldD, 'day')
  const perDay = (Number(monthlyRent) || 0) / 30
  return {
    days,
    amount: Math.round(days * perDay),
  }
}

export function getBillingCycleForMonth(joinDateISO, monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}/.test(String(monthKey))) return null
  const ym = dayjs(String(monthKey).slice(0, 7) + '-01')
  if (!ym.isValid()) return null

  const joining = joinDateISO && dayjs(joinDateISO).isValid()
    ? dayjs(joinDateISO).startOf('day')
    : null
  const dueDay = joining ? joining.date() : 1
  const clampToDay = (monthDate) => monthDate.date(Math.min(dueDay, monthDate.daysInMonth())).startOf('day')

  let from = clampToDay(ym)
  if (joining && from.isBefore(joining, 'day')) {
    from = joining
  }
  const nextStart = clampToDay(ym.add(1, 'month'))
  const to = nextStart.subtract(1, 'day')

  return {
    key: ym.format('YYYY-MM'),
    from: from.format('YYYY-MM-DD'),
    to: to.format('YYYY-MM-DD'),
    label: ym.format('MMM YYYY'),
  }
}

export function buildBillingPeriods(joinDateISO, endDateISO, options = {}) {
  if (!joinDateISO) return []

  const start = dayjs(joinDateISO).startOf('day')
  if (!start.isValid()) return []

  const end = endDateISO
    ? dayjs(endDateISO).startOf('day')
    : dayjs().add(1, 'month').startOf('day')

  if (!end.isValid()) return []

  const isShortTerm = Boolean(options?.isShortTerm)
  const periods = []
  let iter = start.startOf('month')
  let guard = 0

  while (end.diff(iter, 'month') >= 0 && guard < 36) {
    if (isShortTerm) {
      periods.push({
        key: iter.format('YYYY-MM'),
        from: iter.startOf('month').format('YYYY-MM-DD'),
        to: iter.endOf('month').format('YYYY-MM-DD'),
        label: iter.format('MMM YYYY'),
        isFirst: guard === 0,
      })
    } else {
      const cycle = getBillingCycleForMonth(joinDateISO, iter.format('YYYY-MM'))
      periods.push({
        ...cycle,
        isFirst: guard === 0,
      })
    }

    iter = iter.add(1, 'month')
    guard++
  }

  return periods
}


export function dueStatus(period, payment) {
  // 🧠 Backend-driven status (highest priority so early-paid cycles stay Paid)
  if (payment?.status === 'PAID') {
    return { label: 'Paid', tone: 'green' }
  }

  if (payment?.status === 'PARTIALLY_PAID') {
    return { label: 'Partially Paid', tone: 'amber' }
  }

  // 🔮 Future billing cycle (due date hasn't arrived yet)
  const today = dayjs().startOf('day')
  const periodStart = dayjs(period.from).startOf('day')
  if (periodStart.isAfter(today, 'day')) {
    return { label: 'Upcoming', tone: 'gray' }
  }

  // 🟥 Active / past cycle, no payment yet
  if (!payment) {
    return { label: 'Due', tone: 'red' }
  }

  // 🟡 Fallback (safety)
  if (payment.pending > 0) {
    return { label: 'Partially Paid', tone: 'amber' }
  }

  return { label: 'Paid', tone: 'green' }
}


export function firstMonthProrationInfo(joinISO) {
  const d = dayjs(joinISO); if (!d.isValid()) return { daysProrated: 0, daysInMonth: 0 }
  const endOfMonth = d.endOf('month')
  return { daysProrated: endOfMonth.diff(d, 'day') + 1, daysInMonth: endOfMonth.daysInMonth() }
}
