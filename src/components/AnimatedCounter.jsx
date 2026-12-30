import { useEffect, useRef, useState } from "react"
import { animate, useInView } from "framer-motion"

export default function AnimatedCounter({
  to,
  from = 0,
  duration = 1.2,
  prefix = "",
  suffix = "",
  decimals = 0,
  locale = "en-IN",
  className = "",
}) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: false, amount: 0.2 })
  const [display, setDisplay] = useState(from)

  useEffect(() => {
    if (!isInView) {
      setDisplay(from)
      return
    }

    const controls = animate(from, to, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate(latest) {
        setDisplay(latest)
      },
    })

    return () => controls.stop()
  }, [isInView, from, to, duration])

  const formatted = Number(display.toFixed(decimals)).toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

  return (
    <span ref={ref} className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}
