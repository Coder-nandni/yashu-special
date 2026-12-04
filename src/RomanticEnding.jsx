import { useEffect, useRef } from 'react'
import './RomanticEnding.css'

const CHARACTER_WIDTH = 900
const CHARACTER_HEIGHT = 1200
const FORMATION_DURATION = 2600
const PARTICLE_LIMIT = 22000

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const smoothstep = (value) => {
  const amount = clamp(value, 0, 1)
  return amount * amount * (3 - 2 * amount)
}

const heartFlights = [
  [-47, -40],
  [-35, -22],
  [-25, -49],
  [-28, -35],
  [28, -50],
  [25, -42],
  [42, -29],
  [48, -10],
  [46, 14],
  [34, 31],
  [17, 43],
  [-4, 46],
  [-23, 38],
  [-40, 25],
  [-48, 8],
  [-44, -10],
]
const hearts = heartFlights.map(([x, y], index) => ({
  index,
  drift: `${x}vw`,
  spread: `${x * 0.52}vw`,
  rise: `${y}vh`,
  spreadY: y < 0 ? '0vh' : `${y * 0.35}vh`,
  size: `${16 + (index % 5) * 5}px`,
  duration: `${10 + (index % 5) * 0.85}s`,
  delay: `${1350 + (index % 6) * 340}ms`,
  rotation: `${(index % 2 === 0 ? -1 : 1) * (15 + (index % 4) * 9)}deg`,
  scale: 0.72 + (index % 4) * 0.1,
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
  const characterArtRef = useRef(null)
  const kissActiveRef = useRef(kissActive)
  const onErrorRef = useRef(null)

  useEffect(() => {
    kissActiveRef.current = kissActive
    onErrorRef.current = onError
  }, [kissActive, onError])

  useEffect(() => {
    const canvas = particleCanvasRef.current
    const context = canvas?.getContext('2d')

    if (!canvas || !context) {
      onErrorRef.current?.('Canvas rendering is unavailable for the romantic finale.')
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
    let hasStarted = false
    let cancelled = false
    let regionCenters = {}
    let artOffsetX = 0
    let artOffsetY = 0
    let artWidth = 0
    let artHeight = 0

    const reportError = (message, error) => {
      if (cancelled) return
      onErrorRef.current?.(message, error)
    }

    const makeParticles = () => {
      if (!sampleContext || !width || !height) return false

      const artScale = Math.min(
        width / image.naturalWidth,
        height / image.naturalHeight,
      )
      const drawWidth = image.naturalWidth * artScale
      const drawHeight = image.naturalHeight * artScale
      const offsetX = (width - drawWidth) / 2
      const offsetY = height - drawHeight
      artOffsetX = offsetX
      artOffsetY = offsetY
      artWidth = drawWidth
      artHeight = drawHeight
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
            normalizedX > 0.36 &&
            normalizedX < 0.48 &&
            normalizedY > 0.28 &&
            normalizedY < 0.36
          ) {
            region = 'left-eye'
          } else if (
            normalizedX > 0.52 &&
            normalizedX < 0.64 &&
            normalizedY > 0.28 &&
            normalizedY < 0.36
          ) {
            region = 'right-eye'
          } else if (
            normalizedX > 0.45 &&
            normalizedX < 0.56 &&
            normalizedY > 0.39 &&
            normalizedY < 0.46
          ) {
            region = 'mouth'
          } else if (
            normalizedX > 0.5 &&
            normalizedX < 0.72 &&
            normalizedY > 0.45 &&
            normalizedY < 0.68 &&
            warmSkin
          ) {
            region = 'hand'
          } else if (
            normalizedX > 0.18 &&
            normalizedX < 0.82 &&
            normalizedY < 0.66 &&
            (brightness < 115 || (red > green * 1.22 && red > 100))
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
            size: step * (0.3 + random() * 0.08),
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
      const settled = smoothstep((elapsed - FORMATION_DURATION) / 900)

      if (kissActiveRef.current && kissStartedAt === null) {
        kissStartedAt = now
      }
      const kissElapsed =
        kissStartedAt === null ? -1 : Math.max(0, now - kissStartedAt)
      const formationMotion = 1 - progress
      const wind = elapsed * 0.0007
      const faceScale = Math.min(width, height)
      const smile =
        kissElapsed < 0
          ? smoothstep((elapsed - FORMATION_DURATION) / 500)
          : 1 -
            smoothstep((kissElapsed - 800) / 500) +
            smoothstep((kissElapsed - 2200) / 500) * 0.3

      if (characterArtRef.current) {
        characterArtRef.current.style.opacity = String(progress)
      }

      context.clearRect(0, 0, width, height)
      context.globalCompositeOperation = 'source-over'

      for (const particle of particles) {
        if (settled > 0.94 && particle.region === 'scene') {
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
              ? 0.025
              : particle.region === 'right-eye'
                ? 0.94
                : particle.region === 'hair'
                  ? particle.brightness < 52 ? 0.58 : 0.88
                  : particle.region === 'left-eye'
                    ? 0.94
                    : particle.region === 'mouth'
                      ? 0.96
                      : 0.48
          opacity *= 1 - settled * (1 - restingOpacity)

          if (particle.region === 'hair') {
            const movement = faceScale * 0.006
            y += Math.sin(wind + particle.normalizedX * 9) * movement
            x += Math.sin(wind * 0.72 + particle.normalizedY * 7) * movement * 0.35
          } else if (particle.region === 'left-eye' && kissElapsed >= 0) {
            const wink =
              smoothstep((kissElapsed - 120) / 180) *
              (1 - smoothstep((kissElapsed - 760) / 220))
            const eyeCenterY = regionCenters['left-eye']?.y ?? height * 0.25
            y = eyeCenterY + (y - eyeCenterY) * (1 - wink * 0.72)
          } else if (particle.region === 'mouth') {
            const mouthCenterY = regionCenters.mouth?.y ?? height * 0.42
            const mouthCenterX = regionCenters.mouth?.x ?? width * 0.555
            const smileCurve =
              Math.abs(particle.targetX - mouthCenterX) * 0.28 * smile
            const kissPurse =
              kissElapsed < 0
                ? 0
                : Math.sin(
                    Math.min(1, Math.max(0, (kissElapsed - 850) / 520)) *
                      Math.PI,
                  )
            y =
              mouthCenterY +
              (y - mouthCenterY) * (1 + kissPurse * 0.32) -
              smileCurve
          } else if (particle.region === 'hand' && kissElapsed >= 0) {
            const approach = smoothstep(kissElapsed / 850)
            const blow = smoothstep((kissElapsed - 1350) / 550)
            const handCenterX = artOffsetX + artWidth * 0.63
            const handCenterY = artOffsetY + artHeight * 0.59
            const lipCenterX =
              regionCenters.mouth?.x ?? artOffsetX + artWidth * 0.5
            const lipCenterY =
              regionCenters.mouth?.y ?? artOffsetY + artHeight * 0.42
            x += (lipCenterX - handCenterX) * approach + faceScale * 0.025 * blow
            y += (lipCenterY - handCenterY) * approach + faceScale * 0.045 * blow
          }
        }

        const handGestureActive =
          particle.region === 'hand' && kissElapsed >= 0 && kissElapsed < 1900
        const restingParticleOpacity = handGestureActive ? 0.88 : 0.09
        opacity *= 1 - settled * (1 - restingParticleOpacity)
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
      reportError('Unable to load the animated character artwork.', error)
    const resizeObserver = new ResizeObserver(layout)
    resizeObserver.observe(canvas)
    window.addEventListener('resize', layout)
    const artworkMarkup = new XMLSerializer().serializeToString(characterArtRef.current)
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(artworkMarkup)}`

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
      className={`romantic-ending${kissActive ? ' is-kiss-active' : ''}`}
      role="img"
      aria-label="An anime girl forms from glowing particles, blinks, winks, and blows a kiss as hearts float around her."
    >
      <div className="ending-aura" />

      <div className="ending-art-frame">
        <svg
          ref={characterArtRef}
          className="ending-character-art"
          xmlns="http://www.w3.org/2000/svg"
          width={CHARACTER_WIDTH}
          height={CHARACTER_HEIGHT}
          viewBox={`0 0 ${CHARACTER_WIDTH} ${CHARACTER_HEIGHT}`}
          role="img"
          aria-label="A dark-haired anime girl with a red ribbon and maroon dress."
        >
          <defs>
            <linearGradient id="girl-hair" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#542536" />
              <stop offset="0.4" stopColor="#1c101c" />
              <stop offset="0.76" stopColor="#301321" />
              <stop offset="1" stopColor="#120d18" />
            </linearGradient>
            <linearGradient id="girl-hair-light" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#b56569" stopOpacity="0" />
              <stop offset="0.48" stopColor="#e9a1a0" stopOpacity="0.8" />
              <stop offset="1" stopColor="#9b4255" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="girl-skin" x1="0" y1="0" x2="0.9" y2="1">
              <stop offset="0" stopColor="#ffe0cf" />
              <stop offset="0.58" stopColor="#f4bca9" />
              <stop offset="1" stopColor="#df938c" />
            </linearGradient>
            <linearGradient id="girl-dress" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#9f243b" />
              <stop offset="0.48" stopColor="#581426" />
              <stop offset="1" stopColor="#2b0d1b" />
            </linearGradient>
            <linearGradient id="girl-ribbon" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff8791" />
              <stop offset="0.42" stopColor="#d91e3b" />
              <stop offset="1" stopColor="#870f2d" />
            </linearGradient>
            <radialGradient id="girl-iris" cx="38%" cy="28%" r="75%">
              <stop offset="0" stopColor="#d67a62" />
              <stop offset="0.44" stopColor="#823238" />
              <stop offset="1" stopColor="#29111b" />
            </radialGradient>
            <radialGradient id="girl-cheek" cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="#ed7c85" stopOpacity="0.38" />
              <stop offset="1" stopColor="#ed7c85" stopOpacity="0" />
            </radialGradient>
          </defs>
          <style>{`
            .girl-hair-back { fill: url(#girl-hair); stroke: #190d17; stroke-width: 9; stroke-linejoin: round; }
            .girl-hair-lock { fill: url(#girl-hair); stroke: #24101b; stroke-width: 5; stroke-linejoin: round; }
            .girl-hair-glint { fill: none; stroke: url(#girl-hair-light); stroke-linecap: round; stroke-width: 12; opacity: .76; }
            .girl-face { fill: url(#girl-skin); stroke: #b97578; stroke-width: 3; }
            .girl-skin { fill: url(#girl-skin); stroke: #bd7779; stroke-width: 3; }
            .girl-dress { fill: url(#girl-dress); stroke: #35101e; stroke-width: 8; stroke-linejoin: round; }
            .girl-dress-trim { fill: none; stroke: #e8a1a0; stroke-width: 7; stroke-linecap: round; opacity: .78; }
            .girl-ribbon-shape { fill: url(#girl-ribbon); stroke: #790e2c; stroke-width: 7; stroke-linejoin: round; }
            .girl-eye-white { fill: #fff6ec; stroke: #49202a; stroke-width: 3; }
            .girl-eye-iris { fill: url(#girl-iris); stroke: #38131f; stroke-width: 2; }
            .girl-eye-pupil { fill: #1c101a; }
            .girl-eye-lid { fill: url(#girl-skin); stroke: #48202a; stroke-width: 3; stroke-linejoin: round; }
            .girl-eye-lash { fill: none; stroke: #32131e; stroke-width: 7; stroke-linecap: round; }
            .girl-brow { fill: none; stroke: #58313a; stroke-width: 7; stroke-linecap: round; }
            .girl-smile { fill: #a52c46; stroke: #782137; stroke-width: 3; stroke-linejoin: round; }
            .girl-kiss-lips { fill: #bc3850; stroke: #782137; stroke-width: 3; stroke-linejoin: round; opacity: 0; }
            .girl-kiss-highlight { fill: none; stroke: #ffd3c6; stroke-width: 3; stroke-linecap: round; opacity: .9; }
            .girl-arm { fill: url(#girl-skin); stroke: #bd7779; stroke-width: 5; stroke-linejoin: round; }
            .girl-hand-line { fill: none; stroke: #ca827e; stroke-width: 4; stroke-linecap: round; }
          `}</style>

          <g className="girl-hair-flow">
            <path
              className="girl-hair-back"
              d="M276 248C233 154 326 83 430 112C552 78 663 156 666 267C744 341 735 531 716 686C700 887 626 1078 511 1154C482 1175 456 1158 449 1127C424 1174 382 1172 353 1135C231 1014 183 858 190 673C149 493 178 329 276 248Z"
            />
            <path
              className="girl-hair-lock"
              d="M292 285C241 418 270 603 231 779C215 871 246 1017 329 1104C297 935 331 770 310 626C295 497 334 389 374 305Z"
            />
            <path
              className="girl-hair-lock"
              d="M612 276C676 402 632 571 684 761C716 870 669 1028 566 1117C597 963 564 801 596 644C619 503 584 394 548 309Z"
            />
          </g>

          <g className="girl-ribbon">
            <path className="girl-ribbon-shape" d="M287 206C244 130 168 104 144 135C141 204 205 249 290 248Z" />
            <path className="girl-ribbon-shape" d="M296 207C338 113 407 96 432 130C426 202 365 250 296 248Z" />
            <path className="girl-ribbon-shape" d="M284 226C226 251 197 327 216 361C272 342 302 290 312 238Z" />
            <path className="girl-ribbon-shape" d="M307 226C354 257 386 320 369 353C319 333 292 284 286 238Z" />
            <path d="M295 178C313 186 319 211 303 231C285 222 281 195 295 178Z" fill="#ffb5ad" stroke="#8c1831" strokeWidth="5" />
            <path d="M170 148Q225 162 271 218M416 140Q366 162 317 217" fill="none" stroke="#ffb0ac" strokeWidth="7" strokeLinecap="round" opacity=".8" />
          </g>

          <path
            className="girl-dress"
            d="M305 742C329 696 379 676 421 665L450 702L483 665C535 680 584 701 614 748C687 786 730 847 754 1200H147C171 866 216 793 305 742Z"
          />
          <path d="M329 734L450 847L571 734L620 1200H280Z" fill="#68162c" stroke="#3b1020" strokeWidth="5" />
          <path className="girl-dress-trim" d="M314 755Q366 770 422 694L450 734L480 694Q536 770 588 755" />
          <path d="M450 748L450 1126" fill="none" stroke="#d88a91" strokeWidth="5" opacity=".72" />
          <path d="M411 896Q450 868 489 896L478 937L450 951L422 937Z" fill="#ae3449" stroke="#e9a2a0" strokeWidth="4" />
          <circle cx="450" cy="916" r="8" fill="#ffe0c4" />

          <path d="M395 560L394 704Q450 750 506 704L504 557Z" fill="url(#girl-skin)" stroke="#bd7779" strokeWidth="4" />
          <path className="girl-skin" d="M300 345C297 228 361 174 455 177C551 179 614 248 600 370C590 494 541 588 452 612C364 592 310 491 300 345Z" />
          <ellipse cx="294" cy="379" rx="26" ry="43" fill="url(#girl-skin)" stroke="#bd7779" strokeWidth="4" />
          <ellipse cx="608" cy="379" rx="26" ry="43" fill="url(#girl-skin)" stroke="#bd7779" strokeWidth="4" />
          <ellipse cx="346" cy="463" rx="57" ry="30" fill="url(#girl-cheek)" />
          <ellipse cx="553" cy="463" rx="57" ry="30" fill="url(#girl-cheek)" />

          <g className="girl-bangs">
            <path className="girl-hair-lock" d="M289 317C271 183 359 118 464 137C571 128 639 224 610 335C570 292 558 245 537 214C516 271 478 297 440 309C463 256 452 228 442 207C404 273 353 304 289 317Z" />
            <path className="girl-hair-glint" d="M327 252C355 176 409 153 453 160" />
            <path className="girl-hair-glint" d="M524 165C567 183 586 224 588 263" />
            <path className="girl-hair-glint" d="M241 514C249 684 243 878 315 1021" />
            <path className="girl-hair-glint" d="M675 482C692 661 681 857 604 1004" />
          </g>

          <g className="girl-eyes">
            <path className="girl-brow" d="M326 317Q369 293 406 318" />
            <path className="girl-brow" d="M493 318Q533 292 574 318" />
            <g className="girl-eye girl-eye-right" transform="translate(368 365)">
              <path className="girl-eye-white" d="M-43 0Q0-37 43 0Q0 37-43 0Z" />
              <ellipse className="girl-eye-iris" cx="2" cy="1" rx="17" ry="26" />
              <ellipse className="girl-eye-pupil" cx="3" cy="3" rx="9" ry="18" />
              <ellipse cx="-4" cy="-8" rx="6" ry="8" fill="#fffdf8" />
              <circle cx="12" cy="9" r="3.5" fill="#fffdf8" />
              <path className="girl-eye-lid" d="M-46 0Q0-41 46 0L46 42Q0 52-46 42Z" />
              <path className="girl-eye-lash" d="M-45 0Q0-41 46 0M-36-14L-43-25M-23-25L-26-37M35-13L43-23" />
            </g>
            <g className="girl-eye girl-eye-left" transform="translate(532 365)">
              <path className="girl-eye-white" d="M-43 0Q0-37 43 0Q0 37-43 0Z" />
              <ellipse className="girl-eye-iris" cx="-2" cy="1" rx="17" ry="26" />
              <ellipse className="girl-eye-pupil" cx="-2" cy="3" rx="9" ry="18" />
              <ellipse cx="-9" cy="-8" rx="6" ry="8" fill="#fffdf8" />
              <circle cx="8" cy="9" r="3.5" fill="#fffdf8" />
              <path className="girl-eye-lid" d="M-46 0Q0-41 46 0L46 42Q0 52-46 42Z" />
              <path className="girl-eye-lash" d="M-46 0Q0-41 45 0M-36-14L-43-25M-23-25L-26-37M35-13L43-23" />
            </g>
          </g>

          <path d="M450 390Q438 422 450 426" fill="none" stroke="#c27b79" strokeWidth="4" strokeLinecap="round" />
          <path d="M454 425Q462 430 468 425" fill="none" stroke="#ffd8c7" strokeWidth="3" strokeLinecap="round" />
          <path className="girl-smile" d="M416 468Q450 496 484 468Q467 477 450 475Q433 477 416 468Z" />
          <path className="girl-kiss-lips" d="M432 469C431 454 447 452 450 464C454 451 470 454 469 469C468 482 457 488 450 493C442 488 432 482 432 469Z" />
          <path className="girl-kiss-highlight" d="M444 464Q450 460 456 464" />

          <g className="girl-kiss-hand" transform="translate(74 120)">
            <path className="girl-arm" d="M581 795C566 728 535 669 505 617C491 593 476 574 466 554C461 541 469 531 482 535C500 541 517 565 529 580C516 559 503 535 507 521C510 510 524 511 532 525L553 566C544 541 537 521 544 512C551 502 564 509 569 525L586 569C580 546 580 527 591 523C604 519 612 532 610 552C607 582 605 617 613 652C626 699 648 744 655 790Z" />
            <path className="girl-hand-line" d="M530 580Q548 594 562 602M553 566Q572 582 588 589M586 569Q597 583 606 592M505 617Q524 632 540 636" />
          </g>

          <path className="girl-hair-glint" d="M317 629C331 816 347 980 420 1084" />
          <path className="girl-hair-glint" d="M579 643C567 824 550 987 490 1080" />
        </svg>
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
                '--heart-spread-y': heart.spreadY,
                '--heart-rise': heart.rise,
                '--heart-rotation': heart.rotation,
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
