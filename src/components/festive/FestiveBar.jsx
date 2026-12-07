'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Lightbulb, LightbulbOff, X } from 'lucide-react'
import { festiveBuildUpMessage, festiveMessage, nairobiToday } from '@/lib/season'
import { setLights } from '@/lib/use-season'
import './festive.css'

/*
 * The season's greeting, as a small card pinned bottom-left with a string of lights draped across
 * its top. It overlays the page rather than pushing it down, so nothing shifts (no CLS) and the
 * full-screen heroes stay as they are. Dismissing hides it for this tab until the phase changes
 * (Jamhuri Day, Christmas, New Year).
 */

const DISMISS_KEY = 'zedos:festive-bar'

/* The string of lights: two swags across a 300-wide box, with a bulb every 26 units. */
const SWAG = (x) => 5 + 9 * Math.sin((Math.PI * x) / 150) ** 2
const WIRE = Array.from({ length: 61 }, (_, i) => {
  const x = i * 5
  return `${i ? 'L' : 'M'}${x} ${SWAG(x).toFixed(2)}`
}).join('')
const BULB_COLOURS = ['gold', 'brand', 'warm']
const BULBS = Array.from({ length: 11 }, (_, i) => {
  const x = 20 + i * 26
  // Hang each bulb along the wire's slope so it tilts with the swag.
  const slope = (SWAG(x + 1) - SWAG(x - 1)) / 2
  return { x, y: SWAG(x), tilt: (Math.atan(slope) * 180) / Math.PI, colour: BULB_COLOURS[i % 3], delay: ((i * 7) % 11) * 0.23 }
})

function LightString() {
  return (
    <svg className="fz-string" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true">
      <path className="fz-wire" d={WIRE} />
      {BULBS.map((b) => (
        <g key={b.x} transform={`translate(${b.x} ${b.y.toFixed(2)}) rotate(${b.tilt.toFixed(1)})`}>
          <rect className="fz-cap" x="-1.6" y="0" width="3.2" height="2.6" rx="0.6" />
          <ellipse className={`fz-light fz-light-${b.colour}`} style={{ animationDelay: `${b.delay}s` }} cx="0" cy="6.4" rx="2.6" ry="4" />
        </g>
      ))}
    </svg>
  )
}

function readDismissed(phase) {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === phase
  } catch {
    return false
  }
}

export default function FestiveBar({ phase, lightsOn }) {
  // Only ever mounted in the browser (dynamic import after hydration), so reading storage here is safe.
  const [dismissed, setDismissed] = useState(() => readDismissed(phase))
  const [today] = useState(nairobiToday)

  if (dismissed) return null

  const message = festiveMessage(phase) ?? festiveBuildUpMessage(today)
  if (!message) return null

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, phase)
    } catch {
      // Hidden for this page view only.
    }
    setDismissed(true)
  }

  return (
    <aside className="fz-bar" aria-label="Season's greetings" data-site-chrome>
      <LightString />
      <svg className="fz-sparkle" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 0c.8 6.4 4.8 10.6 12 12-7.2 1.4-11.2 5.6-12 12-.8-6.4-4.8-10.6-12-12C7.2 10.6 11.2 6.4 12 0Z" />
      </svg>

      <div className="fz-body">
        <p className="fz-eyebrow">{message.eyebrow}</p>
        <p className="fz-title">{message.title}</p>
        <p className="fz-text">{message.text}</p>
        {message.link && (
          <Link href={message.link.href} className="fz-link">
            {message.link.label}
            <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>

      <div className="fz-controls">
        <button
          type="button"
          className="fz-icon"
          onClick={() => setLights(!lightsOn)}
          aria-pressed={!lightsOn}
          aria-label={lightsOn ? 'Turn festive lights off' : 'Turn festive lights on'}
          title={lightsOn ? 'Lights off' : 'Lights on'}
        >
          {lightsOn ? <Lightbulb size={14} strokeWidth={1.8} /> : <LightbulbOff size={14} strokeWidth={1.8} />}
        </button>
        <button type="button" className="fz-icon" onClick={dismiss} aria-label="Dismiss season's greetings" title="Dismiss">
          <X size={14} strokeWidth={1.8} />
        </button>
      </div>
    </aside>
  )
}
