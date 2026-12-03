import { useEffect, useRef, useState } from 'react'
import './RomanticEnding.css'

const REFERENCE_IMAGE = '/assets/romantic-ending-reference.png'
const FORMATION_DURATION = 2600
const PARTICLE_LIMIT = 22000

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const smoothstep = (value) => {
  const amount = clamp(value, 0, 1)
  return amount * amount * (3 - 2 * amount)
}

const heartDrifts = [-42, -36, -30, -24, 24, 30, 36, 42, -48, 48]
const hearts = Array.from({ length: heartDrifts.length }, (_, index) => ({
  index,
  drift: `${heartDrifts[index]}vw`,
  spread: `${heartDrifts[index] * 0.52}vw`,
  rise: `${-(34 + (index % 5) * 7)}vh`,
  size: `${13 + (index % 4) * 5}px`,
  duration: `${8.5 + (index % 5) * 0.8}s`,
  delay: `${(index % 5) * 0.48}s`,
  scale: 0.65 + (index % 4) * 0.1,
  color: ['#ff3159', '#ff5f83', '#ff9aac'][index % 3],
}))

const petals = Array.from({ length: 6 }, (_, index) => ({
  index,
  left: `${7 + ((index * 37) % 87)}%`,
  drift: `${Math.cos(index * 1.73) * 72}px`,
  size: `${10 + (index % 3) * 3}px`,
  duration: `${11 + (index % 5) * 1.4}s`,
  delay: `${(index % 6) * -1.7}s`,
  rotation: `${(index * 53) % 360}deg`,
}))

const sparkles = [
  { left: '7%', top: '18%' },
  { left: '92%', top: '16%' },
  { left: '11%', top: '51%' },
  { left: '90%', top: '49%' },
  { left: '8%', top: '82%' },
  { left: '94%', top: '79%' },
  { left: '27%', top: '12%' },
  { left: '76%', top: '87%' },
].map((sparkle, index) => ({
  ...sparkle,
  index,
  delay: `${(index % 6) * -0.8}s`,
  duration: `${3.4 + (index % 4) * 0.65}s`,
}))

function RomanticEnding({ kissActive, onError }) {
  const particleCanvasRef = useRef(null)
  const kissActiveRef = useRef(kissActive)
  const onErrorRef = useRef(null)
  const [formed, setFormed] = useState(false)

  useEffect(() => {
    kissActiveRef.current = kissActive
    onErrorRef.current = onError
  }, [kissActive, onError])

  useEffect(() => {
    const canvas = particleCanvasRef.current
    const context = canvas?.getContext('2d')

    if (!canvas || !context) {
      onErrorRef.current?.('Canvas rendering is unavailable for the romantic finale.')
      setFormed(true)
      return undefined
    }

    const image = new Image()
    const sampleCanvas = document.createElement('canvas')
    const sampleContext = sampleCanvas.getContext('2d', {
      willReadFrequently: true,
    })
    let particles = []
    let frameId = 0
    let startTime = 0
    let kissStartedAt = null
    let width = 0
    let height = 0
    let pixelRatio = 1
    let formedOnce = false
    let hasStarted = false
    let cancelled = false
    let regionCenters = {}

    const reportError = (message, error) => {
      if (cancelled) return
      onErrorRef.current?.(message, error)
      setFormed(true)
    }

    const makeParticles = () => {
      if (!sampleContext || !width || !height) return false

      const coverScale = Math.max(
        width / image.naturalWidth,
        height / image.naturalHeight,
      )
      const drawWidth = image.naturalWidth * coverScale
      const drawHeight = image.naturalHeight * coverScale
      const offsetX = (width - drawWidth) / 2
      const offsetY = (height - drawHeight) / 2
      sampleCanvas.width = width
      sampleCanvas.height = height
      sampleContext.clearRect(0, 0, width, height)
      sampleContext.drawImage(image, offsetX, offsetY, drawWidth, drawHeight)

      let pixels
      try {
        pixels = sampleContext.getImageData(0, 0, width, height).data
      } catch (error) {
        reportError('Unable to sample the supplied character artwork.', error)
        return false
      }

      let seed = 746193
      const random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0
        return seed / 4294967296
      }
      const step = Math.max(
        3,
        Math.round(
          Math.sqrt(
            (width * height) /
              (window.innerWidth < 700 ? PARTICLE_LIMIT / 2 : PARTICLE_LIMIT),
          ),
        ),
      )
      const particleLimit =
        window.innerWidth < 700 ? PARTICLE_LIMIT / 2 : PARTICLE_LIMIT
      const sampled = []
      const regionTotals = {}
      let candidateCount = 0

      for (let y = step / 2; y < height; y += step) {
        for (let x = step / 2; x < width; x += step) {
          const pixel = (Math.floor(y) * width + Math.floor(x)) * 4
          const red = pixels[pixel]
          const green = pixels[pixel + 1]
          const blue = pixels[pixel + 2]
          const brightness = red * 0.2126 + green * 0.7152 + blue * 0.0722
          if (pixels[pixel + 3] < 16 || brightness < 10) continue
          if (brightness < 34 && random() > (brightness - 8) / 34) continue

          const normalizedX = (x - offsetX) / drawWidth
          const normalizedY = (y - offsetY) / drawHeight
          const warmSkin = red > green * 1.06 && green > blue * 1.08
          let region = 'scene'

          if (
            normalizedX > 0.46 &&
            normalizedX < 0.54 &&
            normalizedY > 0.27 &&
            normalizedY < 0.36 &&
            (!warmSkin || brightness < 100)
          ) {
            region = 'left-eye'
          } else if (
            normalizedX > 0.56 &&
            normalizedX < 0.65 &&
            normalizedY > 0.26 &&
            normalizedY < 0.36 &&
            (!warmSkin || brightness < 100)
          ) {
            region = 'right-eye'
          } else if (
            normalizedX > 0.52 &&
            normalizedX < 0.59 &&
            normalizedY > 0.39 &&
            normalizedY < 0.45 &&
            red > green * 1.22
          ) {
            region = 'mouth'
          } else if (
            normalizedX > 0.49 &&
            normalizedX < 0.69 &&
            normalizedY > 0.58 &&
            warmSkin
          ) {
            region = 'hand'
          } else if (
            normalizedX > 0.3 &&
            normalizedX < 0.72 &&
            normalizedY < 0.58 &&
            (brightness < 90 || (red > green * 1.3 && red > 100))
          ) {
            region = 'hair'
          }

          const particle = {
            targetX: x,
            targetY: y,
            scatterX: random() * width,
            scatterY: random() * height,
            red,
            green,
            blue,
            brightness,
            phase: random() * Math.PI * 2,
            size: 1.1 + random(),
            region,
            normalizedX,
            normalizedY,
          }
          candidateCount += 1
          if (sampled.length < particleLimit) {
            sampled.push(particle)
          } else {
            const replacementIndex = Math.floor(random() * candidateCount)
            if (replacementIndex < particleLimit) {
              sampled[replacementIndex] = particle
            }
          }
        }
      }

      if (!sampled.length) {
        reportError('The supplied character artwork has no visible pixels to render.')
        return false
      }

      particles = sampled
      regionCenters = {}
      for (const particle of particles) {
        if (
          particle.region !== 'left-eye' &&
          particle.region !== 'mouth'
        ) {
          continue
        }

        const center = regionTotals[particle.region] || {
          x: 0,
          y: 0,
          count: 0,
        }
        center.x += particle.targetX
        center.y += particle.targetY
        center.count += 1
        regionTotals[particle.region] = center
      }
      for (const [region, center] of Object.entries(regionTotals)) {
        regionCenters[region] = {
          x: center.x / center.count,
          y: center.y / center.count,
        }
      }
      return true
    }

    const layout = () => {
      if (cancelled) return
      const bounds = canvas.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return

      width = bounds.width
      height = bounds.height
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

      if (image.complete && image.naturalWidth && makeParticles() && !hasStarted) {
        hasStarted = true
        frameId = window.requestAnimationFrame(render)
      }
    }

    const render = (now) => {
      if (cancelled || !width || !height) return
      frameId = 0
      if (!startTime) startTime = now

      const elapsed = Math.max(0, now - startTime)
      const progress = smoothstep(elapsed / FORMATION_DURATION)
      if (progress === 1 && !formedOnce) {
        formedOnce = true
        setFormed(true)
      }

      if (kissActiveRef.current && kissStartedAt === null) {
        kissStartedAt = now
      }
      const kissElapsed =
        kissStartedAt === null ? -1 : Math.max(0, now - kissStartedAt)
      const formationMotion = 1 - progress
      const wind = elapsed * 0.0015
      const settled = smoothstep((elapsed - FORMATION_DURATION) / 800)

      context.clearRect(0, 0, width, height)
      context.globalCompositeOperation = 'source-over'

      for (const particle of particles) {
        if (
          settled > 0.94 &&
          (particle.region === 'scene' ||
            particle.region === 'right-eye' ||
            (particle.region === 'hair' && particle.brightness < 52))
        ) {
          continue
        }

        let x =
          particle.scatterX +
          (particle.targetX - particle.scatterX) * progress
        let y =
          particle.scatterY +
          (particle.targetY - particle.scatterY) * progress
        let opacity = 0.42 + progress * 0.58

        if (formationMotion > 0) {
          const swirl = formationMotion * 14
          x += Math.sin(elapsed * 0.004 + particle.phase) * swirl
          y += Math.cos(elapsed * 0.003 + particle.phase) * swirl
          opacity *= 0.55 + progress * 0.45
        } else {
          const shimmer =
            Math.sin(elapsed * 0.002 + particle.phase) * 0.65
          x += shimmer
          const restingOpacity =
            particle.region === 'scene'
              ? 0.07
              : particle.region === 'right-eye'
                ? 0.16
                : particle.region === 'hair'
                  ? 0.38
                  : particle.region === 'left-eye'
                    ? 0.54
                    : particle.region === 'mouth'
                      ? 0.62
                      : 0.48
          opacity *= 1 - settled * (1 - restingOpacity)

          if (particle.region === 'hair') {
            y += Math.sin(wind + particle.normalizedX * 9) * 2.2
          } else if (particle.region === 'left-eye' && kissElapsed >= 0) {
            const wink = 1 - smoothstep((kissElapsed - 80) / 220)
            const eyeCenterY = regionCenters['left-eye']?.y ?? height * 0.25
            y = eyeCenterY + (y - eyeCenterY) * (1 - wink * 0.62)
          } else if (particle.region === 'mouth' && kissElapsed >= 0) {
            const kissPulse = Math.sin(
              Math.min(1, kissElapsed / 500) * Math.PI,
            )
            const smile = smoothstep((kissElapsed - 1100) / 500)
            const mouthCenterY = regionCenters.mouth?.y ?? height * 0.42
            const smileCurve =
              (1 - Math.abs(
                particle.normalizedX -
                  (regionCenters.mouth?.x / width || 0.555),
              ) / 0.035) * 5
            y =
              mouthCenterY +
              (y - mouthCenterY) * (1 + kissPulse * 0.18) +
              smileCurve * smile
          } else if (particle.region === 'hand' && kissElapsed >= 0) {
            const handLift = Math.sin(
              Math.min(1, kissElapsed / 520) * Math.PI,
            )
            y -= handLift * 10
            x += handLift * 4
          }
        }

        context.globalAlpha = clamp(opacity, 0, 1)
        context.fillStyle = `rgb(${particle.red}, ${particle.green}, ${particle.blue})`
        context.beginPath()
        context.arc(x, y, particle.size * (1 - settled * 0.45), 0, Math.PI * 2)
        context.fill()
      }

      context.globalAlpha = 1
      context.globalCompositeOperation = 'source-over'
      frameId = window.requestAnimationFrame(render)
    }

    const handleImageLoad = () => {
      if (!cancelled) layout()
    }

    image.onload = handleImageLoad
    image.onerror = (error) =>
      reportError('Unable to load the supplied character artwork.', error)
    const resizeObserver = new ResizeObserver(layout)
    resizeObserver.observe(canvas)
    window.addEventListener('resize', layout)
    image.src = REFERENCE_IMAGE

    return () => {
      cancelled = true
      window.cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      window.removeEventListener('resize', layout)
      image.onload = null
      image.onerror = null
      particles = []
      sampleCanvas.width = 0
      sampleCanvas.height = 0
      canvas.width = 0
      canvas.height = 0
    }
  }, [])

  return (
    <div
      className={`romantic-ending${formed ? ' is-formed' : ''}`}
      role="img"
      aria-label="The reference anime girl blows a kiss as glowing hearts and rose petals drift around her."
    >
      <div className="ending-aura" />

      <div className="ending-art-frame">
        <img
          className="ending-reference-art"
          src={REFERENCE_IMAGE}
          alt=""
          draggable="false"
        />
      </div>

      <canvas
        ref={particleCanvasRef}
        className="ending-particle-canvas"
        aria-hidden="true"
      />

      <div className="ending-sparkles" aria-hidden="true">
        {sparkles.map((sparkle) => (
          <span
            key={sparkle.index}
            style={{
              '--sparkle-left': sparkle.left,
              '--sparkle-top': sparkle.top,
              '--sparkle-delay': sparkle.delay,
              '--sparkle-duration': sparkle.duration,
            }}
          />
        ))}
      </div>

      <div className="ending-petals" aria-hidden="true">
        {petals.map((petal) => (
          <span
            key={petal.index}
            style={{
              '--petal-left': petal.left,
              '--petal-drift': petal.drift,
              '--petal-size': petal.size,
              '--petal-duration': petal.duration,
              '--petal-delay': petal.delay,
              '--petal-rotation': petal.rotation,
            }}
          />
        ))}
      </div>

      {kissActive && (
        <div className="ending-hearts" aria-hidden="true">
          {hearts.map((heart) => (
            <svg
              key={heart.index}
              className="ending-heart"
              viewBox="0 0 28 26"
              style={{
                '--heart-drift': heart.drift,
                '--heart-spread': heart.spread,
                '--heart-rise': heart.rise,
                '--heart-size': heart.size,
                '--heart-duration': heart.duration,
                '--heart-delay': heart.delay,
                '--heart-scale': heart.scale,
                '--heart-color': heart.color,
              }}
            >
              <path d="M14 24C11.3 21.6 2 14.5 2 8.6 2 4.7 4.8 2 8.3 2c2.4 0 4.3 1.3 5.7 3.2C15.4 3.3 17.3 2 19.7 2 23.2 2 26 4.7 26 8.6 26 14.5 16.7 21.6 14 24Z" />
            </svg>
          ))}
        </div>
      )}
    </div>
  )
}

export default RomanticEnding
