'use client'

import dynamic from 'next/dynamic'
import { useSeason } from '@/lib/use-season'
import { usePrefersReducedMotion } from '@/lib/use-prefers-reduced-motion'
import { nairobiToday } from '@/lib/season'

/*
 * Entry points for the festive season. Each renders nothing out of season, and the heavy parts are
 * dynamic imports, so out of season they add nothing to the page.
 */

const FestiveBar = dynamic(() => import('./FestiveBar'), { ssr: false })
const FestiveLightsCanvas = dynamic(() => import('./FestiveLightsCanvas'), { ssr: false })
const FestiveTree3D = dynamic(() => import('./FestiveTree3D'), { ssr: false })

/** The season's message card. Mounted once, in SiteChrome. */
export function FestiveChrome() {
  const season = useSeason()
  if (!season) return null
  return <FestiveBar phase={season.phase} lightsOn={season.lightsOn} />
}

/** Drifting lights over a hero. Its parent must be positioned (relative). */
export function FestiveLights() {
  const season = useSeason()
  const reduced = usePrefersReducedMotion()
  if (!season || !season.lightsOn || reduced) return null
  return <FestiveLightsCanvas burst={season.phase === 'newyear' && isNewYearsEveOrDay()} />
}

/** The home hero's festive art (InkOrbitHero `seasonalArt`). Nothing loads out of season. */
export function FestiveHeroTree() {
  const season = useSeason()
  const reduced = usePrefersReducedMotion()
  if (!season) return null
  return <FestiveTree3D lightsOn={season.lightsOn} reduced={reduced} />
}

function isNewYearsEveOrDay() {
  const md = nairobiToday().slice(5)
  return md === '12-31' || md === '01-01'
}

/** Text that changes with the season. Renders only after hydration, so use it below the fold. */
export function useSeasonalText(normal, festive) {
  const season = useSeason()
  return season ? festive : normal
}
