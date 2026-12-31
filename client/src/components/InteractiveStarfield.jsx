import React, { useEffect, useRef } from 'react'

/**
 * OpenAI Astra Starfield (Background Canvas & Extremely Slow Spring-Back Physics)
 * 
 * Features:
 * 1. Layering: Rendered on fixed canvas with z-index 0. Outer layout wraps main content in relative z-10 so stars NEVER bleed onto white/colored content cards.
 * 2. Extremely Slow Spring Recovery: When cursor moves near stars, stars get pushed away smoothly, and then VERY VERY slowly drift back to their exact origin coordinates over a long duration.
 * 3. Astra Palette: Burnt Orange, Amber, Cyan-White, Pure White.
 */
export default function InteractiveStarfield() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId
    let dpr = window.devicePixelRatio || 1
    let width = window.innerWidth
    let height = window.innerHeight

    const resizeCanvas = () => {
      if (!canvas) return
      dpr = window.devicePixelRatio || 1
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.scale(dpr, dpr)
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)

    // Cursor tracking
    const mouse = {
      x: -1000,
      y: -1000,
      prevX: -1000,
      prevY: -1000,
      vx: 0,
      vy: 0,
    }

    const handleMouseMove = (e) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
    }

    window.addEventListener('mousemove', handleMouseMove)

    // Astra color palette
    const colorPalette = [
      { r: 215, g: 235, b: 255, weight: 0.45 }, // Cyan-white
      { r: 255, g: 255, b: 255, weight: 0.20 }, // Pure white
      { r: 220, g: 105, b: 55,  weight: 0.18 }, // Burnt Orange
      { r: 240, g: 145, b: 75,  weight: 0.10 }, // Amber Gold
      { r: 140, g: 175, b: 210, weight: 0.07 }, // Slate Dust
    ]

    const getRandomColor = () => {
      const rand = Math.random()
      let cum = 0
      for (const c of colorPalette) {
        cum += c.weight
        if (rand <= cum) return c
      }
      return colorPalette[0]
    }

    // Sparse starfield density (~1 star per 2400px²)
    const NUM_STARS = Math.floor((width * height) / 2400)

    const stars = Array.from({ length: NUM_STARS }, () => {
      const r = Math.random()
      let size = 0.55 + r * 0.75
      if (r > 0.97) size = 1.35 + Math.random() * 0.35

      const originX = Math.random() * width
      const originY = Math.random() * height

      return {
        x: originX,
        y: originY,
        originX: originX,
        originY: originY,
        vx: 0,
        vy: 0,
        size: size,
        color: getRandomColor(),
        baseAlpha: 0.25 + Math.random() * 0.6,
        twinkleSpeed: 0.005 + Math.random() * 0.015,
        twinklePhase: Math.random() * Math.PI * 2,
      }
    })

    let time = 0

    const render = () => {
      time += 0.016

      // Velocity calculation for cursor
      if (mouse.prevX !== -1000) {
        mouse.vx = (mouse.x - mouse.prevX) * 0.25
        mouse.vy = (mouse.y - mouse.prevY) * 0.25
      }
      mouse.prevX = mouse.x
      mouse.prevY = mouse.y

      const mouseSpeed = Math.sqrt(mouse.vx * mouse.vx + mouse.vy * mouse.vy)

      ctx.clearRect(0, 0, width, height)

      const collisionDistance = 75

      for (let i = 0; i < stars.length; i++) {
        const star = stars[i]

        // 1. Gentle Cursor Collision Displacement
        const dx = star.x - mouse.x
        const dy = star.y - mouse.y
        const dist = Math.sqrt(dx * dx + dy * dy)

        if (dist < collisionDistance && dist > 0.1) {
          const power = (1 - dist / collisionDistance)
          const nx = dx / dist
          const ny = dy / dist

          const impulse = power * Math.min(mouseSpeed * 0.3 + 1.2, 5.0)

          star.vx += nx * impulse * 0.8 + mouse.vx * power * 0.15
          star.vy += ny * impulse * 0.8 + mouse.vy * power * 0.15
        }

        // 2. Extremely Slow Spring Recovery to Original Coordinates
        const springDx = star.originX - star.x
        const springDy = star.originY - star.y
        
        // Very weak spring constant (0.0006) for extremely slow, graceful return
        star.vx += springDx * 0.0006
        star.vy += springDy * 0.0006

        // High fluid drag (0.94) so movement stays smooth and controlled
        star.vx *= 0.94
        star.vy *= 0.94

        star.x += star.vx
        star.y += star.vy

        // Dynamic twinkle
        const twinkle = Math.sin(time * star.twinkleSpeed * 8 + star.twinklePhase) * 0.16
        const activeAlpha = Math.min(0.95, Math.max(0.12, star.baseAlpha + twinkle))

        const { r, g, b } = star.color

        // Render Ultra-HD Micro Point
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${activeAlpha})`
        ctx.beginPath()
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2)
        ctx.fill()
      }

      animationFrameId = requestAnimationFrame(render)
    }

    render()

    return () => {
      window.removeEventListener('resize', resizeCanvas)
      window.removeEventListener('mousemove', handleMouseMove)
      cancelAnimationFrame(animationFrameId)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
      style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh' }}
    />
  )
}
