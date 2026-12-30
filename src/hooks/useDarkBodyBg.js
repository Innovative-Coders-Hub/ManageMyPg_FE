import { useEffect } from 'react'

export default function useDarkBodyBg() {
  useEffect(() => {
    document.body.classList.add('mmp-dark-bg')
    return () => {
      document.body.classList.remove('mmp-dark-bg')
    }
  }, [])
}
