'use client'

import { useEffect, useRef, useState } from 'react'

export default function useMenuDisclosure() {
  const [expanded, setExpanded] = useState(false)
  const wrapper = useRef(null)
  const toggle = useRef(null)

  useEffect(() => {
    if (!expanded) return
    function dismiss(event) {
      if (event.type === 'keydown' && event.key === 'Escape') {
        setExpanded(false)
        toggle.current?.focus()
      } else if (event.type === 'pointerdown' && !wrapper.current?.contains(event.target)) {
        setExpanded(false)
      }
    }
    document.addEventListener('keydown', dismiss)
    document.addEventListener('pointerdown', dismiss)
    return () => {
      document.removeEventListener('keydown', dismiss)
      document.removeEventListener('pointerdown', dismiss)
    }
  }, [expanded])

  return { expanded, setExpanded, wrapper, toggle }
}
