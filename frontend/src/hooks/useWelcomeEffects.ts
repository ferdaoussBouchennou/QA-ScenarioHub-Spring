import { useEffect } from 'react'

function loadBootstrapJs() {
  if (document.getElementById('bootstrap-js')) return
  const script = document.createElement('script')
  script.id = 'bootstrap-js'
  script.src = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js'
  script.async = true
  document.body.appendChild(script)
}

/** Comportement de public/js/welcome.js (Laravel) */
export function useWelcomeEffects() {
  useEffect(() => {
    loadBootstrapJs()
    const navbar = document.querySelector('.welcome-page .navbar-custom')
    const onScroll = () => {
      if (!navbar) return
      if (window.scrollY > 50) navbar.classList.add('scrolled')
      else navbar.classList.remove('scrolled')
    }
    window.addEventListener('scroll', onScroll)
    onScroll()

    const scrollLinks = document.querySelectorAll('.welcome-page a[href^="#"]')
    const onLinkClick = (e: Event) => {
      const link = e.currentTarget as HTMLAnchorElement
      const targetId = link.getAttribute('href')?.substring(1)
      if (!targetId) return
      const targetElement = document.getElementById(targetId)
      if (!targetElement) return
      e.preventDefault()
      const offsetTop = targetElement.offsetTop - 80
      window.scrollTo({ top: offsetTop, behavior: 'smooth' })
    }
    scrollLinks.forEach((link) => link.addEventListener('click', onLinkClick))

    const counters = document.querySelectorAll('.welcome-page .stat-number[data-target]')
    let hasAnimated = false
    const animateCounters = () => {
      if (hasAnimated) return
      counters.forEach((counter) => {
        const el = counter as HTMLElement
        const target = parseInt(el.getAttribute('data-target') || '0', 10)
        const duration = 2000
        const startTime = performance.now()
        const updateCounter = (currentTime: number) => {
          const elapsed = currentTime - startTime
          const progress = Math.min(elapsed / duration, 1)
          const easeOut = 1 - Math.pow(1 - progress, 3)
          el.textContent = String(Math.floor(target * easeOut))
          if (progress < 1) requestAnimationFrame(updateCounter)
        }
        requestAnimationFrame(updateCounter)
      })
      hasAnimated = true
    }

    const statsSection = document.querySelector('.welcome-page .stats-section')
    let observer: IntersectionObserver | undefined
    if (statsSection) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) animateCounters()
          })
        },
        { threshold: 0.5 }
      )
      observer.observe(statsSection)
    }

    return () => {
      window.removeEventListener('scroll', onScroll)
      scrollLinks.forEach((link) => link.removeEventListener('click', onLinkClick))
      observer?.disconnect()
    }
  }, [])
}
