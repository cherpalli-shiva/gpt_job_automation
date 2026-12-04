'use client'

import { useEffect, useRef } from 'react'

// An element is never hidden while it waits: JS only adds a short entrance once it is in view.
export default function Motion({ children, className = '' }) {
  const root = useRef(null)
  useEffect(() => {
    if (!root.current || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        target.setAttribute('data-entered', '')
        observer.unobserve(target)
      }
    }, { rootMargin: '0px 0px -36px', threshold: .12 })
    for (const element of root.current.querySelectorAll('[data-mk-reveal]')) observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return <div ref={root} className={className}>{children}</div>
}
