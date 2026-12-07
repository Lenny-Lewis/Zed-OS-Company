'use client'

import { useSyncExternalStore } from 'react'
import { LIGHTS_KEY } from '@/lib/season'

/*
 * Reads the festive attributes the head script put on <html> (see src/lib/season.js), and anything
 * that changes them later (the lights toggle, the intro finishing, the menu opening).
 * Returns null on the server and in the first browser render, so hydration always matches.
 */

const WATCHED = ['data-season', 'data-festive-phase', 'data-lights', 'data-intro-active', 'data-menu-open']

function subscribe(onChange) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: WATCHED })
  return () => observer.disconnect()
}

// A string snapshot, so React compares by value and doesn't re-render on unrelated changes.
const getSnapshot = () => {
  const d = document.documentElement
  if (d.getAttribute('data-season') !== 'festive') return ''
  return [d.getAttribute('data-festive-phase') || 'festive', d.getAttribute('data-lights') === 'off' ? 'off' : 'on'].join('|')
}
const getServerSnapshot = () => null

/** `null` before hydration, `false` out of season, else `{ phase, lightsOn }`. */
export function useSeason() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  if (snap === null) return null
  if (snap === '') return false
  const [phase, lights] = snap.split('|')
  return { phase, lightsOn: lights === 'on' }
}

export function setLights(on) {
  const d = document.documentElement
  if (on) d.removeAttribute('data-lights')
  else d.setAttribute('data-lights', 'off')
  try {
    if (on) localStorage.removeItem(LIGHTS_KEY)
    else localStorage.setItem(LIGHTS_KEY, 'off')
  } catch {
    // Private mode: the choice lasts for this page view.
  }
}
