import dayjs from 'dayjs'

export const NOTICE_WINDOW_MAX_DAYS = 5

export function getNoticeCycleInfo(joiningDateInput, refDateInput) {
  const ref = refDateInput ? dayjs(refDateInput).startOf('day') : dayjs().startOf('day')
  const joining = joiningDateInput && dayjs(joiningDateInput).isValid()
    ? dayjs(joiningDateInput).startOf('day')
    : null
  const dueDay = joining ? joining.date() : 1

  const clampDay = (ymDate) => ymDate.date(Math.min(dueDay, ymDate.daysInMonth())).startOf('day')

  let cycleStart = clampDay(ref)
  if (ref.isBefore(cycleStart, 'day')) {
    cycleStart = clampDay(ref.subtract(1, 'month'))
  }
  if (joining && cycleStart.isBefore(joining, 'day')) {
    cycleStart = joining
  }

  const windowEnd = cycleStart.add(NOTICE_WINDOW_MAX_DAYS, 'day')
  const nextCycleStart = clampDay(cycleStart.add(1, 'month'))
  const cycleEnd = nextCycleStart.subtract(1, 'day')
  const nextWindowEnd = nextCycleStart.add(NOTICE_WINDOW_MAX_DAYS, 'day')
  const inWindow = !ref.isBefore(cycleStart, 'day') && !ref.isAfter(windowEnd, 'day')

  return {
    dueDay,
    cycleStart: cycleStart.format('YYYY-MM-DD'),
    windowEnd: windowEnd.format('YYYY-MM-DD'),
    cycleEnd: cycleEnd.format('YYYY-MM-DD'),
    nextCycleStart: nextCycleStart.format('YYYY-MM-DD'),
    nextWindowEnd: nextWindowEnd.format('YYYY-MM-DD'),
    inWindow,
  }
}

export function minVacateDate(joiningDateInput) {
  const info = getNoticeCycleInfo(joiningDateInput)
  return dayjs(info.inWindow ? info.cycleEnd : dayjs().format('YYYY-MM-DD')).startOf('day')
}

export const hasVacated = (endDate) =>
  !!endDate && dayjs(endDate).endOf('day').isBefore(dayjs())

export const vacatingBadge = (endDate) => {
  if (!endDate) return null
  const days = dayjs(endDate).diff(dayjs(), 'day')
  if (days < 0) return null
  return `Vacating in ${days} day${days !== 1 ? 's' : ''}`
}

export const fmt = (d, f = 'DD MMM YYYY') => (dayjs(d).isValid() ? dayjs(d).format(f) : '—')

export const fmtShort = (d) => (dayjs(d).isValid() ? dayjs(d).format("MMM ’YY") : '—')
