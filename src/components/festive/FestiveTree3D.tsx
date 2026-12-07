"use client"

import * as React from "react"

/*
 * The home hero's festive art: a green Christmas tree with coloured baubles, a gold garland and
 * star, and a pile of wrapped presents. It turns slowly and can be dragged round. Only mounted in season (see Festive.jsx); out of season the ink sculpture shows.
 *
 * The model (public/models/festive-tree, see License.txt there) comes in named parts:
 * branches, garland, star, ornaments, presents, trunk. Branches and garland carry a black-and-white
 * mask texture, used here as a cut-out. Branches, baubles and presents carry their colours as
 * vertex colours (tools/build-festive-tree.py), since the model's own colour texture didn't ship.
 *
 * If WebGL is missing or the model fails to load, it marks <html data-festive-tree="failed"> and
 * the CSS in globals.css shows the sculpture again.
 */

const MODEL = "/models/festive-tree/festive-tree.glb"
const GOLD = 0xf6c36a
const BRAND = 0xfd551d
const SPIN = 0.18 // radians per second
const PITCH = 0.16

export default function FestiveTree3D({ lightsOn = true, reduced = false }: { lightsOn?: boolean; reduced?: boolean }) {
  const host = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = React.useState(false)
  // Read by the render loop without restarting it.
  const motion = React.useRef({ lightsOn, reduced })
  const control = React.useRef({ yaw: 0.5, vyaw: 0, drag: false, lastX: 0, dirty: true })

  React.useEffect(() => {
    const box = host.current
    const el = canvas.current
    if (!box || !el) return
    let disposed = false
    let stop = () => {}
    const fail = () => document.documentElement.setAttribute("data-festive-tree", "failed")

    const start = async () => {
      const [THREE, { GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
        import("three"),
        import("three/examples/jsm/loaders/GLTFLoader.js"),
        import("three/examples/jsm/libs/meshopt_decoder.module.js"),
      ])
      if (disposed) return

      let renderer: import("three").WebGLRenderer
      try {
        renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: "low-power" })
      } catch {
        fail()
        return
      }
      renderer.setClearColor(0x000000, 0)
      renderer.toneMapping = THREE.NeutralToneMapping

      const scene = new THREE.Scene()
      scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1a1a, 0.9))
      const key = new THREE.DirectionalLight(0xffffff, 1.1)
      key.position.set(2, 4, 3)
      scene.add(key)
      // Warm light from the star down over the branches, and a low orange glow from one side.
      const starLight = new THREE.PointLight(GOLD, 0.7, 1.6, 1.6)
      starLight.position.set(0, 1.02, 0.08)
      scene.add(starLight)
      const ember = new THREE.PointLight(BRAND, 0.8, 3, 1.5)
      ember.position.set(-0.9, 0.25, 0.7)
      scene.add(ember)

      const loader = new GLTFLoader()
      loader.setMeshoptDecoder(MeshoptDecoder)
      let gltf: Awaited<ReturnType<typeof loader.loadAsync>>
      try {
        gltf = await loader.loadAsync(MODEL)
      } catch {
        renderer.dispose()
        fail()
        return
      }
      if (disposed) {
        renderer.dispose()
        return
      }

      const glowing: import("three").MeshStandardMaterial[] = []
      gltf.scene.traverse((part) => {
        const mesh = part as import("three").Mesh
        if (!mesh.isMesh) return
        const old = mesh.material as import("three").MeshStandardMaterial
        const mask = old.map
        if (mask) mask.colorSpace = THREE.NoColorSpace
        let material: import("three").MeshStandardMaterial
        switch (mesh.name) {
          case "branches":
            material = new THREE.MeshStandardMaterial({ vertexColors: true, alphaMap: mask, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 })
            break
          case "garland":
            material = new THREE.MeshStandardMaterial({ color: GOLD, emissive: GOLD, emissiveIntensity: 0.6, alphaMap: mask, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5 })
            glowing.push(material)
            break
          case "star":
            material = new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: GOLD, emissiveIntensity: 1.6, roughness: 0.4 })
            break
          case "ornaments":
            // Shiny, in their own colours, with a faint warm glow that breathes with the lights.
            material = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: GOLD, emissiveIntensity: 0.08, metalness: 0.35, roughness: 0.25 })
            glowing.push(material)
            break
          case "trunk":
            material = new THREE.MeshStandardMaterial({ color: 0x4a3426, roughness: 1 })
            break
          default: // presents
            material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })
        }
        old.dispose()
        mesh.material = material
      })

      // A soft halo behind the star: one additive sprite.
      const haloCanvas = document.createElement("canvas")
      haloCanvas.width = haloCanvas.height = 128
      const hctx = haloCanvas.getContext("2d")!
      const grad = hctx.createRadialGradient(64, 64, 0, 64, 64, 64)
      grad.addColorStop(0, "rgba(255,236,190,0.9)")
      grad.addColorStop(0.25, "rgba(246,195,106,0.35)")
      grad.addColorStop(1, "rgba(246,195,106,0)")
      hctx.fillStyle = grad
      hctx.fillRect(0, 0, 128, 128)
      const haloTexture = new THREE.CanvasTexture(haloCanvas)
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }))
      halo.scale.setScalar(0.32)

      const tree = new THREE.Group()
      tree.add(gltf.scene)
      scene.add(tree)
      // Meshopt quantization puts a scale on each part's node: measure in world space, not raw.
      tree.updateMatrixWorld(true)
      const star = gltf.scene.getObjectByName("star")
      // The top star sits on the trunk axis (x = z = 0). The "star" part also holds a small star
      // ornament lower down, so take its highest point rather than its centre.
      const starTop = star ? new THREE.Box3().setFromObject(star).max.y : 1
      halo.position.set(0, starTop - 0.035, 0)
      starLight.position.set(0, starTop - 0.02, 0.08)
      scene.add(halo) // Outside the turning group, so it stays centred on the star's axis.

      // Frame the whole set (tree and presents), whatever the panel's shape.
      const bounds = new THREE.Box3().setFromObject(tree)
      const size = bounds.getSize(new THREE.Vector3())
      const target = new THREE.Vector3(0, size.y * 0.47, 0)
      // How far anything reaches from the trunk: the circle the presents sweep as the tree turns.
      let radius = 0
      const point = new THREE.Vector3()
      tree.traverse((part) => {
        const mesh = part as import("three").Mesh
        if (!mesh.isMesh) return
        const pos = mesh.geometry.attributes.position
        for (let i = 0; i < pos.count; i++) {
          point.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
          radius = Math.max(radius, Math.hypot(point.x, point.z))
        }
      })
      const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 50)

      const resize = () => {
        const w = Math.max(1, box.clientWidth)
        const h = Math.max(1, box.clientHeight)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        const vfov = (camera.fov * Math.PI) / 180
        const fitH = (size.y * 0.62) / Math.tan(vfov / 2)
        // Room for the presents' full sweep as it turns.
        const fitW = (radius * 1.08) / (Math.tan(vfov / 2) * camera.aspect)
        const dist = Math.max(fitH, fitW) + radius * 0.5
        camera.position.set(0, target.y + Math.sin(PITCH) * dist, Math.cos(PITCH) * dist)
        camera.lookAt(target)
        camera.updateProjectionMatrix()
        control.current.dirty = true
      }
      resize()
      const ro = new ResizeObserver(resize)
      ro.observe(box)

      let visible = true
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
      })
      io.observe(box)

      let raf = 0
      let last = 0
      let t = 0
      let shown = false
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame)
        const root = document.documentElement
        if (!visible || document.hidden || root.hasAttribute("data-menu-open") || root.hasAttribute("data-intro-active")) {
          last = 0
          return
        }
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
        last = now
        const c = control.current
        const { lightsOn: lit, reduced: still } = motion.current
        const animate = lit && !still
        if (!c.drag) {
          // Idle spin eases back in after a flick; none with reduced motion or the lights off.
          const goal = animate ? SPIN : 0
          c.vyaw += (goal - c.vyaw) * Math.min(1, dt * 1.5)
          c.yaw += c.vyaw * dt
        }
        if (!animate && !c.dirty && Math.abs(c.vyaw) < 1e-3) return // Nothing moves: skip the draw.
        t += dt
        // Baubles and garland breathe slowly, out of step with the star.
        const pulse = animate ? 0.5 + 0.5 * Math.sin(t * 1.4) : 0.5
        // Garland glows gold; baubles keep their own colours, so only a hint of warmth on them.
        for (const m of glowing) m.emissiveIntensity = m.vertexColors ? 0.04 + 0.12 * pulse : 0.3 + 0.35 * pulse
        halo.material.opacity = lit ? 0.75 + (animate ? 0.25 * Math.sin(t * 0.9 + 1) : 0) : 0.35
        starLight.intensity = lit ? 0.7 : 0.3
        tree.rotation.y = c.yaw
        renderer.render(scene, camera)
        c.dirty = false
        if (!shown) {
          shown = true
          setReady(true) // Fades the canvas in once there's a first frame.
        }
      }
      raf = requestAnimationFrame(frame)

      stop = () => {
        cancelAnimationFrame(raf)
        ro.disconnect()
        io.disconnect()
        haloTexture.dispose()
        halo.material.dispose()
        tree.traverse((part) => {
          const mesh = part as import("three").Mesh
          if (!mesh.isMesh) return
          mesh.geometry.dispose()
          const m = mesh.material as import("three").MeshStandardMaterial
          m.alphaMap?.dispose()
          m.dispose()
        })
        renderer.dispose()
      }
    }

    start().catch(() => fail())
    return () => {
      disposed = true
      stop()
    }
  }, [])

  // The loop reads these through a ref; a change still needs one redraw when nothing is moving.
  React.useEffect(() => {
    motion.current = { lightsOn, reduced }
    control.current.dirty = true
  }, [lightsOn, reduced])

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = control.current
    c.drag = true
    c.lastX = e.clientX
    c.vyaw = 0
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = control.current
    if (!c.drag) return
    const dx = e.clientX - c.lastX
    c.lastX = e.clientX
    c.yaw += dx * 0.01
    c.vyaw = dx * 0.6
    c.dirty = true
  }
  const onPointerUp = () => {
    const c = control.current
    if (!c.drag) return
    c.drag = false
    c.vyaw = Math.max(-6, Math.min(6, c.vyaw))
  }
  const onKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
    e.preventDefault()
    control.current.vyaw = e.key === "ArrowLeft" ? -2.4 : 2.4
    control.current.dirty = true
  }

  return (
    <div ref={host} className="fz-tree" data-ready={ready ? "" : undefined}>
      <canvas
        ref={canvas}
        className="fz-tree-canvas"
        role="img"
        tabIndex={0}
        aria-label="A green Christmas tree with a gold star, coloured baubles and wrapped presents. Drag or use the left and right arrow keys to turn it."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      />
      <div className="fz-tree-hint" aria-hidden="true">
        <span>Season&apos;s greetings</span>
        <span>Drag to turn</span>
      </div>
    </div>
  )
}
