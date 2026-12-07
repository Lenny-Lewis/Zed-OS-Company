'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Lightbulb, LightbulbOff, X } from 'lucide-react'
import { festiveBuildUpMessage, festiveMessage, nairobiToday } from '@/lib/season'
import { setLights } from '@/lib/use-season'
import './festive.css'

/*
 * The season's one message, as a small card pinned bottom-left. It overlays the page rather than
 * pushing it down, so nothing shifts (no CLS) and the full-screen heroes stay as they are.
 * Dismissing hides it for this tab until the phase changes (Jamhuri Day, Christmas, New Year).
 */

const DISMISS_KEY = 'zedos:festive-bar'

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
      <span className="fz-bulb" aria-hidden="true" />
      <p className="fz-text">
        {message.text}
        {message.link && (
          <>
            {' '}
            <Link href={message.link.href} className="fz-link">
              {message.link.label}
              <span aria-hidden="true"> →</span>
            </Link>
          </>
        )}
      </p>
      <button
        type="button"
        className="fz-icon"
        onClick={() => setLights(!lightsOn)}
        aria-pressed={!lightsOn}
        aria-label={lightsOn ? 'Turn festive lights off' : 'Turn festive lights on'}
        title={lightsOn ? 'Lights off' : 'Lights on'}
      >
        {lightsOn ? <Lightbulb size={15} strokeWidth={1.8} /> : <LightbulbOff size={15} strokeWidth={1.8} />}
      </button>
      <button type="button" className="fz-icon" onClick={dismiss} aria-label="Dismiss season's greetings" title="Dismiss">
        <X size={15} strokeWidth={1.8} />
      </button>
    </aside>
  )
}
