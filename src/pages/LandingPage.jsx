import React from "react"
import { motion, useScroll, useSpring } from "framer-motion"
import HeroSection from "../components/HeroSection"
import PgShowcaseSection from "../components/PgShowcaseSection"
import BeforeAfterSection from "../components/BeforeAfterSection"
import HowItWorksSection from "../components/HowItWorksSection"
import OutcomeFeaturesSection from "../components/OutcomeFeaturesSection"
import TrustSection from "../components/TrustSection"
import FinalCTASection from "../components/FinalCTASection"
import Footer from "../components/Footer"
import SEO from "../components/SEO"
import ScrollToTopButton from "../components/ScrollToTopButton"

function LandingPage() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  })

  return (
    <main className="relative bg-slate-950">
      {/* Smooth Scroll Progress Indicator */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-[3px] origin-left z-50 bg-gradient-to-r from-indigo-400 via-purple-400 to-sky-400 pointer-events-none"
      />

      <SEO
        title="Home"
        description="The ultimate cloud-based PG management solution. Streamline your hostel or PG business with ManageMyPg - manage rents, tenants, and properties with ease."
        canonical="/"
      />
      <HeroSection />
      <PgShowcaseSection />
      <BeforeAfterSection />
      <HowItWorksSection />
      <OutcomeFeaturesSection />
      <TrustSection />
      <FinalCTASection />
      <Footer />
      <ScrollToTopButton />
    </main>
  )
}

export default LandingPage
