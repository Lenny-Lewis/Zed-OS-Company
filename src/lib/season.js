/*
 * The festive season ("Lights On"), all in one place. See festive-season.md.
 *
 * The site is prerendered, so a date check on the server would be frozen at build time. Instead the
 * inline script from seasonScript() runs in <head> before first paint and marks <html>:
 *   data-season="festive"      while the season is on
 *   data-festive-phase="..."   festive | jamhuri | christmas | newyear
 *   data-lights="off"          the visitor switched the lights off (persists in localStorage)
 * Everything festive keys off those attributes, so out of season nothing shows and nothing loads.
 *
 * Next year: change FESTIVE_YEAR (and HOLIDAY_BREAK if the office closes). That's all.
 */

/** The year being celebrated: the season runs 1 Dec of this year to 2 Jan of the next. */
export const FESTIVE_YEAR = 2026
export const NEXT_YEAR = FESTIVE_YEAR + 1

/**
 * Office closure, shown in the bar from 13 to 23 Dec. Leave null until the dates are confirmed;
 * the bar then invites people to plan the new year instead. Example: { from: '24 Dec', to: '2 Jan' }
 */
export const HOLIDAY_BREAK = null

const y = FESTIVE_YEAR
/** Calendar days in Africa/Nairobi, inclusive, as YYYY-MM-DD so they compare as strings. */
export const FESTIVE_CALENDAR = {
  start: `${y}-12-01`,
  end: `${y + 1}-01-02`,
  phases: [
    { id: 'jamhuri', from: `${y}-12-12`, to: `${y}-12-12` },
    { id: 'christmas', from: `${y}-12-24`, to: `${y}-12-26` },
    { id: 'newyear', from: `${y}-12-27`, to: `${y + 1}-01-02` },
  ],
}

export const LIGHTS_KEY = 'zedos:lights'
export const OVERRIDE_KEY = 'zedos:season'

/**
 * The head script, as a string. Kept in ES5 and wrapped in try: if anything fails the site simply
 * stays out of season. `?season=on|off` forces it for this tab (QA); `?season=auto` clears that.
 * `?season=christmas` (or any phase id) previews that phase.
 */
export function seasonScript() {
  const cal = JSON.stringify(FESTIVE_CALENDAR)
  return `try{(function(){var c=${cal},d=document.documentElement,s=sessionStorage,q=new URLSearchParams(location.search).get('season');if(q==='auto'){s.removeItem('${OVERRIDE_KEY}')}else if(q){s.setItem('${OVERRIDE_KEY}',q)}var o=s.getItem('${OVERRIDE_KEY}');var t=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Nairobi',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());var on=o==='off'?false:o?true:(t>=c.start&&t<=c.end);if(!on)return;var p='festive';for(var i=0;i<c.phases.length;i++){var x=c.phases[i];if(o===x.id||(!o||o==='on')&&t>=x.from&&t<=x.to){p=x.id}}d.setAttribute('data-season','festive');d.setAttribute('data-festive-phase',p);if(localStorage.getItem('${LIGHTS_KEY}')==='off')d.setAttribute('data-lights','off')})()}catch(e){}`
}

/**
 * What the greeting card says in each phase: a small eyebrow, a headline, a line under it and an
 * optional link. `null` → hidden.
 */
export function festiveMessage(phase) {
  switch (phase) {
    case 'jamhuri':
      return { eyebrow: '12 December · Jamhuri Day', title: 'Happy Jamhuri Day, Kenya.', text: 'Proudly Kenyan, proudly Kisumu.' }
    case 'christmas':
      return { eyebrow: 'Merry Christmas', title: 'Merry Christmas.', text: 'Wishing you and yours a joyful season, from all of us at Zed.' }
    case 'newyear':
      return { eyebrow: 'Happy New Year', title: `Here's to ${NEXT_YEAR}.`, text: "Let's build it together.", link: { href: '/contact', label: 'Start a project' } }
    case 'festive':
      return null // decided by festiveBuildUpMessage (depends on the date)
    default:
      return null
  }
}

/** 1–11 Dec: greetings. 13–23 Dec: holiday hours if known, else an invitation to plan the new year. */
export function festiveBuildUpMessage(todayIso) {
  if (todayIso && todayIso >= `${y}-12-13`) {
    if (HOLIDAY_BREAK) {
      return { eyebrow: 'Holiday hours', title: "We're on a short break.", text: `${HOLIDAY_BREAK.from} to ${HOLIDAY_BREAK.to}. WhatsApp stays on for urgent support.` }
    }
    return { eyebrow: "Season's greetings", title: `Planning ${NEXT_YEAR}?`, text: "Let's talk before the break.", link: { href: '/contact', label: "Let's talk" } }
  }
  return { eyebrow: "Season's greetings", title: `Thank you for a great ${FESTIVE_YEAR}.`, text: 'Warm wishes from all of us at Zed, Kisumu.' }
}

/** Today in Nairobi as YYYY-MM-DD (browser only). */
export function nairobiToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}
