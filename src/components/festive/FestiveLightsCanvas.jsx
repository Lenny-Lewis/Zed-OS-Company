'use client'

import { useEffect, useRef } from 'react'

/*
 * A few warm points of light drifting slowly upward and twinkling, laid over a hero. One canvas,
 * one pre-rendered glow sprite per colour, ≤ 36 particles (≤ 14 on small screens). It sleeps while
 * the tab is hidden, the hero is off-screen, the intro is playing or the menu is open.
 * Only mounted in season, with lights on and motion allowed (see FestiveLights.jsx).
 */

const COLORS = ['#f6c36a', '#fd551d', '#ffe2b0', '#f6c36a']
const SPRITE = 64

function makeSprite(color) {
  const c = document.createElement('canvas')
  c.width = c.height = SPRITE
  const g = c.getContext('2d')
  const r = SPRITE / 2
  const grad = g.createRadialGradient(r, r, 0, r, r, r)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.12, color)
  grad.addColorStop(0.35, color + '66')
  grad.addColorStop(1, color + '00')
  g.fillStyle = grad
  g.fillRect(0, 0, SPRITE, SPRITE)
  return c
}

export default function FestiveLightsCanvas({ burst = false }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const root = document.documentElement
    const sprites = COLORS.map(makeSprite)

    let w = 0
    let h = 0
    let dpr = 1
    let particles = []
    let visible = true
    let raf = 0
    let last = 0

    const spawn = (anywhere) => {
      const size = 6 + Math.random() * 22
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : h + size,
        size,
        speed: 4 + Math.random() * 10, // px per second: very slow
        sway: 6 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        twinkle: 0.4 + Math.random() * 0.9,
        alpha: 0.25 + Math.random() * 0.45,
        sprite: sprites[(Math.random() * sprites.length) | 0],
      }
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = rect.width
      h = rect.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = w < 640 ? 14 : 36
      while (particles.length < count) particles.push(spawn(true))
      particles.length = count
    }

    // New Year's Eve and Day: one slow bloom of extra light, once, then back to normal.
    let bloom = burst ? 1 : 0

    const asleep = () =>
      document.hidden || !visible || root.hasAttribute('data-intro-active') || root.hasAttribute('data-menu-open')

    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0
      last = now
      if (asleep()) {
        last = 0
        return
      }
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      const t = now / 1000
      if (bloom > 0) bloom = Math.max(0, bloom - dt / 6)
      for (const p of particles) {
        p.y -= p.speed * dt * (1 + bloom * 3)
        if (p.y < -p.size) Object.assign(p, spawn(false))
        const x = p.x + Math.sin(t * 0.3 + p.phase) * p.sway
        const a = p.alpha * (0.55 + 0.45 * Math.sin(t * p.twinkle + p.phase)) * (1 + bloom)
        ctx.globalAlpha = Math.min(1, a)
        const s = p.size * (1 + bloom * 0.6)
        ctx.drawImage(p.sprite, x - s / 2, p.y - s / 2, s, s)
      }
      ctx.globalAlpha = 1
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    io.observe(canvas)
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [burst])

  return <canvas ref={ref} className="fz-lights-canvas" aria-hidden="true" />
}
