import { useEffect, useRef, useState } from 'react'
import RomanticEnding from './RomanticEnding.jsx'

const PORTRAIT_SOURCE = `${import.meta.env.BASE_URL}assets/portrait.jpg`
const PARTICLE_LIMIT = 11000
const TWO_PI = Math.PI * 2
const ROSE_ASSEMBLY_END = 6000
const ROSE_ROTATION_END = 14500
const ROSE_BURST_END = 17700
const SPHERE_FORMATION_END = 21300
const SPHERE_HOLD_END = 27000
const PORTRAIT_FORMATION_END = 38500
const PHOTO_REVEAL_START = 41200
const PHOTO_REVEAL_END = 45200
const PORTRAIT_DISINTEGRATION_START = 53000
const PORTRAIT_DISINTEGRATION_DURATION = 2600
const GIRL_ENTRANCE_START =
  PORTRAIT_DISINTEGRATION_START + PORTRAIT_DISINTEGRATION_DURATION + 600
const GIRL_KISS_START = GIRL_ENTRANCE_START + 3000
const DISSOLVE_PALETTE = [
  { r: 255, g: 102, b: 151 },
  { r: 248, g: 57, b: 103 },
  { r: 255, g: 220, b: 232 },
  { r: 244, g: 190, b: 116 },
]
const ROSE_PETAL_LAYERS = [
  { count: 9, share: 0.38, root: 0.11, length: 0.82, width: 0.34, curl: 0.14, lift: 0.19, depth: 0.16, cup: 0.045, edgeLift: 0.16, phase: 0.02 },
  { count: 8, share: 0.3, root: 0.055, length: 0.67, width: 0.3, curl: 0.36, lift: 0.14, depth: 0.055, cup: 0.06, edgeLift: 0.12, phase: 0.23 },
  { count: 6, share: 0.2, root: 0.005, length: 0.47, width: 0.24, curl: 0.78, lift: 0.095, depth: -0.095, cup: 0.075, edgeLift: 0.08, phase: 0.48 },
  { count: 5, share: 0.12, root: -0.035, length: 0.31, width: 0.18, curl: 1.16, lift: 0.045, depth: -0.21, cup: 0.09, edgeLift: 0.045, phase: 0.72 },
]
const ROSE_LAYER_COLORS = [
  { red: [98, 182], green: [5, 23], blue: [15, 43] },
  { red: [122, 208], green: [7, 31], blue: [21, 56] },
  { red: [150, 232], green: [11, 45], blue: [29, 72] },
  { red: [178, 250], green: [18, 68], blue: [41, 100] },
]

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const COLOR_PALETTE = Array.from({ length: 4096 }, (_, index) => {
  const red = (index >> 8) * 17
  const green = ((index >> 4) & 15) * 17
  const blue = (index & 15) * 17
  return `rgb(${red}, ${green}, ${blue})`
})
const smoothstep = (value) => {
  const amount = clamp(value, 0, 1)
  return amount * amount * (3 - 2 * amount)
}

function createRandom(seed) {
  let value = seed >>> 0
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0
    return value / 4294967296
  }
}

function hashUnit(value) {
  const result = Math.sin(value * 12.9898) * 43758.5453
  return result - Math.floor(result)
}

function makeSurfaceSample(sampleIndex, sampleCount, widthToLength, random) {
  const columns = Math.max(
    2,
    Math.round(Math.sqrt(sampleCount * widthToLength)),
  )
  const rows = Math.ceil(sampleCount / columns)
  const row = Math.floor(sampleIndex / columns)
  const column = sampleIndex % columns
  const along = clamp(
    (row + 0.5 + (random() - 0.5) * 0.58) / rows,
    0.01,
    0.99,
  )
  const across =
    ((column + 0.5 + (random() - 0.5) * 0.58) / columns) * 2 - 1

  return { along, across }
}

function stemCurve(distance) {
  return {
    x: 0.018 * Math.sin(distance * Math.PI * 1.35),
    y: -0.045 + distance * 1.58,
    z: 0.018 * Math.sin(distance * Math.PI),
  }
}

function makeRosePetalPosition(layer, petal, random, t, across) {
  const shape = ROSE_PETAL_LAYERS[layer]
  const petalShape = Math.sin(petal * 2.399 + layer * 1.73)
  const baseAngle =
    (petal / shape.count) * TWO_PI +
    shape.phase +
    petalShape * 0.045
  const angle =
    baseAngle +
    shape.curl * Math.pow(t, 1.22) +
    across * 0.035
  const widthProfile = Math.pow(Math.sin(Math.PI * t), 0.72) * (0.62 + t * 0.48)
  const petalWidth = shape.width * widthProfile * (1 + petalShape * 0.075)
  const radial = shape.root + t * shape.length * (1 + petalShape * 0.035)
  const tangent = across * petalWidth
  const edgeCurve =
    Math.pow(Math.abs(across), 2.2) *
    shape.edgeLift *
    Math.sin(Math.PI * t) *
    (0.35 + t * 0.65)
  const centerRidge =
    (1 - across * across) * shape.cup * Math.sin(Math.PI * t)
  const tipCurl = shape.lift * Math.pow(t, 2.7) * (0.55 + Math.abs(across) * 0.45)
  const edgeShadow = smoothstep((Math.abs(across) - 0.76) / 0.24)
  const ridge = Math.max(0, 1 - Math.abs(across) / 0.075)
  const vein = ridge > 0.1 && t > 0.16
  const highlightBand =
    Math.max(0, 1 - Math.abs(Math.abs(across) - 0.24) / 0.15) *
    Math.sin(Math.PI * t)

  return {
    x: Math.sin(angle) * radial + Math.cos(angle) * tangent,
    y:
      -0.68 -
      Math.cos(angle) * radial * 0.72 +
      Math.sin(angle) * tangent * 0.72 +
      edgeCurve -
      centerRidge +
      tipCurl,
    z:
      (Math.cos(angle) * radial - Math.sin(angle) * tangent) * 0.32 +
      shape.depth +
      centerRidge * 1.35 +
      tipCurl * 0.55 +
      across * 0.025,
    kind: 'petal',
    layer,
    petal,
    vein,
    edge: Math.abs(across) > 0.9,
    shade: vein
      ? clamp(0.82 + highlightBand * 0.18 + random() * 0.08, 0, 1)
      : clamp(
          0.28 +
            (1 - Math.abs(across)) * 0.27 +
            highlightBand * 0.23 +
            random() * 0.1 -
            edgeShadow * 0.18,
          0,
          1,
        ),
  }
}

function makeRosePosition(index, particleCount, random) {
  const petalEnd = Math.floor(particleCount * 0.79)
  const sepalEnd = Math.floor(particleCount * 0.815)
  const leafEnd = Math.floor(particleCount * 0.89)

  if (index < petalEnd) {
    let layerStart = 0
    for (let layer = 0; layer < ROSE_PETAL_LAYERS.length; layer += 1) {
      const shape = ROSE_PETAL_LAYERS[layer]
      const layerCount =
        layer === ROSE_PETAL_LAYERS.length - 1
          ? petalEnd - layerStart
          : Math.floor(petalEnd * shape.share)
      const layerEnd = layerStart + layerCount

      if (index < layerEnd) {
        const layerIndex = index - layerStart
        const petal = Math.min(
          shape.count - 1,
          Math.floor((layerIndex * shape.count) / layerCount),
        )
        const petalStart = Math.floor((petal * layerCount) / shape.count)
        const petalEndIndex = Math.floor(((petal + 1) * layerCount) / shape.count)
        const sampleCount = petalEndIndex - petalStart
        const sample = makeSurfaceSample(
          layerIndex - petalStart,
          sampleCount,
          shape.width / shape.length,
          random,
        )

        return makeRosePetalPosition(
          layer,
          petal,
          random,
          sample.along,
          sample.across,
        )
      }

      layerStart = layerEnd
    }
  }

  if (index < sepalEnd) {
    const sepal = Math.floor(random() * 5)
    const t = Math.sqrt(random())
    const angle = (sepal / 5) * TWO_PI + (random() - 0.5) * 0.16
    const across = (random() * 2 - 1) * 0.045
    return {
      x: Math.sin(angle) * t * 0.29 + Math.cos(angle) * across,
      y: -0.12 + t * 0.16 + across * 0.5,
      z: -0.02 + (1 - t) * 0.08,
      kind: 'sepal',
      shade: 0.54 + random() * 0.42,
    }
  }

  if (index < leafEnd) {
    const leafParticleCount = Math.ceil((leafEnd - sepalEnd) / 3)
    const leaf = Math.min(
      2,
      Math.floor((index - sepalEnd) / leafParticleCount),
    )
    const leafIndex = (index - sepalEnd) - leaf * leafParticleCount
    const sampleCount = Math.min(
      leafParticleCount,
      leafEnd - (sepalEnd + leaf * leafParticleCount),
    )
    const leafShape = [
      { side: -1, baseY: 0.24, length: 0.64, width: 0.19, lift: -0.2 },
      { side: 1, baseY: 0.47, length: 0.61, width: 0.18, lift: -0.1 },
      { side: -1, baseY: 0.78, length: 0.52, width: 0.16, lift: -0.12 },
    ][leaf]
    const side = leafShape.side
    const stemBase = stemCurve((leafShape.baseY + 0.045) / 1.58)
    const directionX = side * 0.91
    const directionY = leafShape.lift
    const length = leafShape.length
    const sample = makeSurfaceSample(
      leafIndex,
      sampleCount,
      leafShape.width / leafShape.length,
      random,
    )
    const distance = sample.along
    const across = sample.across
    const widthProfile = Math.pow(Math.sin(Math.PI * distance), 0.78)
    const width = across * leafShape.width * widthProfile
    const perpendicularX = -directionY
    const perpendicularY = directionX
    const curve = Math.sin(distance * Math.PI) * 0.055
    const vein = Math.abs(across) < 0.08

    return {
      x:
        stemBase.x +
        directionX * length * distance +
        perpendicularX * width +
        side * curve,
      y:
        leafShape.baseY +
        directionY * length * distance +
        perpendicularY * width -
        curve * 0.12,
      z:
        stemBase.z +
        across * 0.075 +
        (1 - Math.abs(across)) * curve * 0.55,
      kind: vein ? 'vein' : 'leaf',
      shade: vein
        ? 0.86 + random() * 0.14
        : clamp(0.25 + (1 - Math.abs(across)) * 0.55 + random() * 0.18, 0, 1),
    }
  }

  const distance = (index - leafEnd) / (particleCount - leafEnd)
  const center = stemCurve(clamp(distance + (random() - 0.5) * 0.004, 0, 1))
  const angle = random() * TWO_PI
  const radius = (random() - 0.5) * 0.018
  return {
    x: center.x + Math.cos(angle) * radius,
    y: center.y,
    z: center.z + Math.sin(angle) * radius,
    kind: 'stem',
    shade: random(),
  }
}

function makeSpherePosition(index, particleCount) {
  const vertical = 1 - (2 * (index + 0.5)) / particleCount
  const horizontalRadius = Math.sqrt(1 - vertical * vertical)
  const angle = index * Math.PI * (3 - Math.sqrt(5))

  return {
    x: Math.cos(angle) * horizontalRadius * 0.91,
    y: vertical * 0.91,
    z: Math.sin(angle) * horizontalRadius * 0.91,
  }
}

function createProjector(angle, scale, centerX, centerY, tilt = 0.28) {
  const cosAngle = Math.cos(angle)
  const sinAngle = Math.sin(angle)
  const cosTilt = Math.cos(tilt)
  const sinTilt = Math.sin(tilt)

  return (point, result) => {
    const rotatedX = point.x * cosAngle + point.z * sinAngle
    const rotatedZ = -point.x * sinAngle + point.z * cosAngle
    const rotatedY = point.y * cosTilt - rotatedZ * sinTilt
    const depth = point.y * sinTilt + rotatedZ * cosTilt
    const perspective = 4 / (4 + depth)

    result.x = centerX + rotatedX * scale * perspective
    result.y = centerY + rotatedY * scale * perspective
    return result
  }
}

function mix(start, end, amount) {
  return start + (end - start) * amount
}

function colorForRose(particle) {
  if (
    particle.kind === 'leaf' ||
    particle.kind === 'vein' ||
    particle.kind === 'stem' ||
    particle.kind === 'sepal'
  ) {
    const green = particle.shade
    return {
      r: Math.round(mix(42, 114, green)),
      g: Math.round(mix(112, 220, green)),
      b: Math.round(mix(62, 126, green)),
    }
  }

  const shade = particle.shade
  if (particle.kind === 'petal') {
    if (particle.edge) {
      return {
        r: [94, 112, 132, 157][particle.layer],
        g: [7, 10, 14, 18][particle.layer],
        b: [24, 30, 38, 48][particle.layer],
      }
    }

    const palette = ROSE_LAYER_COLORS[particle.layer]
    const perPetalShade = clamp(
      shade + ((particle.petal % 3) - 1) * 0.055,
      0,
      1,
    )
    const highlight = particle.vein ? 1.16 : 1
    return {
      r: Math.min(255, Math.round(mix(palette.red[0], palette.red[1], perPetalShade) * highlight)),
      g: Math.min(255, Math.round(mix(palette.green[0], palette.green[1], perPetalShade) * highlight)),
      b: Math.min(255, Math.round(mix(palette.blue[0], palette.blue[1], perPetalShade) * highlight)),
    }
  }

  return {
    r: Math.round(mix(104, 239, shade)),
    g: Math.round(mix(9, 74, shade)),
    b: Math.round(mix(27, 105, shade)),
  }
}

function drawFloatingPetal(context, petal, time, width, height, photoX, photoWidth, opacity) {
  const region = petal.side < 0 ? photoX : width - photoX - photoWidth
  const margin = 15 + Math.min(20, petal.size)
  const regionWidth = Math.max(0, region - margin * 2)
  if (regionWidth < 1) return

  const cycleHeight = height + 80
  const baseX = petal.side < 0
    ? margin + petal.position * regionWidth
    : photoX + photoWidth + margin + petal.position * regionWidth
  const x = baseX + Math.sin(time * 0.00024 + petal.phase) * 4
  const y = ((petal.seedY * cycleHeight + time * petal.speed) % cycleHeight) - 40
  const angle = petal.rotation + Math.sin(time * 0.00045 + petal.phase) * 0.28
  const alpha = opacity * petal.alpha

  context.save()
  context.globalAlpha = alpha
  context.strokeStyle = `rgba(255, 143, 169, ${alpha * 0.24})`
  context.lineWidth = Math.max(0.45, petal.size * 0.1)
  context.beginPath()
  context.moveTo(x - Math.sin(angle) * petal.size * 0.6, y - petal.size * 2)
  context.quadraticCurveTo(
    x + Math.cos(angle) * petal.size * 0.8,
    y - petal.size * 0.6,
    x,
    y,
  )
  context.stroke()

  context.translate(x, y)
  context.rotate(angle)
  context.fillStyle = `rgba(${petal.red}, ${petal.green}, ${petal.blue}, ${alpha * 0.9})`
  context.beginPath()
  context.moveTo(0, -petal.size * 1.45)
  context.bezierCurveTo(
    petal.size * 1.35,
    -petal.size * 0.85,
    petal.size * 0.92,
    petal.size * 0.8,
    0,
    petal.size,
  )
  context.bezierCurveTo(
    -petal.size * 0.92,
    petal.size * 0.8,
    -petal.size * 1.35,
    -petal.size * 0.85,
    0,
    -petal.size * 1.45,
  )
  context.fill()
  context.restore()
}

function drawNameParticle(context, particle, time, width, height, photoX, photoWidth, opacity) {
  const region = particle.side < 0 ? photoX : width - photoX - photoWidth
  const margin = particle.fontSize * 2.4 + 8
  const regionWidth = Math.max(0, region - margin * 2)
  if (regionWidth < 2) return

  const baseX =
    particle.side < 0
      ? margin + particle.seedX * regionWidth
      : photoX + photoWidth + margin + particle.seedX * regionWidth
  const horizontalRange = particle.sideDrift
    ? regionWidth * 0.24
    : particle.drift
  const minX = particle.side < 0 ? margin : photoX + photoWidth + margin
  const maxX = particle.side < 0 ? photoX - margin : width - margin
  const x = clamp(
    baseX +
      Math.sin(time * particle.driftSpeed + particle.phase) * horizontalRange,
    minX,
    maxX,
  )
  const y =
    particle.falling
      ? ((particle.seedY * (height + 60) + time * particle.fallSpeed / 1000) %
          (height + 60)) -
        30
      : particle.seedY * height +
        Math.sin(time * particle.driftSpeed + particle.phase) * particle.drift
  const edgeFade = Math.min(
    smoothstep((y + 24) / 36),
    smoothstep((height + 24 - y) / 36),
  )

  context.save()
  context.translate(x, y)
  context.rotate(
    particle.rotation +
      Math.sin(time * particle.rotationSpeed + particle.phase) * particle.rotationRange,
  )
  context.globalAlpha =
    opacity *
    particle.alpha *
    edgeFade *
    (0.82 + Math.sin(time * 0.001 + particle.phase) * 0.18)
  context.font = `400 ${particle.fontSize}px "Segoe UI", Arial, sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.shadowColor = particle.color
  context.shadowBlur = particle.fontSize * 1.3
  context.fillStyle = particle.color
  context.fillText('YASHU', 0, 0)
  context.restore()
}

function colorForSphere(particle) {
  const shade = particle.shade
  return {
    r: Math.round(mix(186, 255, shade)),
    g: Math.round(mix(210, 246, shade)),
    b: Math.round(mix(231, 255, shade)),
  }
}

function CinematicExperience({ onError }) {
  const canvasRef = useRef(null)
  const [renderError, setRenderError] = useState('')
  const [endingStage, setEndingStage] = useState(0)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')

    if (!canvas || !context) {
      const message = 'Canvas rendering is unavailable in this browser.'
      setRenderError(message)
      onError(message)
      return undefined
    }

    const image = new Image()
    let particles = []
    let frameId = 0
    let startedAt = 0
    let pausedAt = 0
    let width = 0
    let height = 0
    let pixelRatio = 1
    let photoScale = 0
    let photoX = 0
    let photoY = 0
    let roseScale = 0
    let ambientStars = []
    let driftingPetals = []
    let floatingNames = []
    let ready = false
    let cancelled = false
    let lastEndingStage = 0

    const reportError = (message, error) => {
      if (cancelled) return
      setRenderError(message)
      onError(message, error)
    }

    const makeParticles = () => {
      const sourceWidth = image.naturalWidth
      const sourceHeight = image.naturalHeight
      const particleLimit = window.innerWidth < 700 ? 7200 : PARTICLE_LIMIT
      const sampleStep = Math.max(
        5,
        Math.ceil(Math.sqrt((sourceWidth * sourceHeight) / particleLimit)),
      )
      const sample = document.createElement('canvas')
      sample.width = sourceWidth
      sample.height = sourceHeight
      const sampleContext = sample.getContext('2d', { willReadFrequently: true })

      if (!sampleContext) {
        reportError('Unable to prepare the supplied portrait for particle rendering.')
        return false
      }

      sampleContext.drawImage(image, 0, 0)
      let pixels
      try {
        pixels = sampleContext.getImageData(0, 0, sourceWidth, sourceHeight).data
      } catch (error) {
        reportError('Unable to read the supplied portrait for particle rendering.', error)
        return false
      }

      const sampled = []
      for (let y = sampleStep / 2; y < sourceHeight; y += sampleStep) {
        for (let x = sampleStep / 2; x < sourceWidth; x += sampleStep) {
          const pixel = (Math.floor(y) * sourceWidth + Math.floor(x)) * 4
          if (pixels[pixel + 3] < 16) continue
          sampled.push({
            x,
            y,
            r: pixels[pixel],
            g: pixels[pixel + 1],
            b: pixels[pixel + 2],
          })
        }
      }

      if (!sampled.length) {
        reportError('The supplied portrait contains no visible pixels to render.')
        return false
      }

      const random = createRandom(92741)
      const starRandom = createRandom(31337)
      const petalRandom = createRandom(58021)
      ambientStars = Array.from({ length: 90 }, () => ({
        x: starRandom(),
        y: starRandom(),
        phase: starRandom() * TWO_PI,
        speed: 0.004 + starRandom() * 0.008,
        radius: starRandom() < 0.12 ? 1.4 : 0.8,
      }))
      driftingPetals = Array.from({ length: 32 }, () => {
        const shade = petalRandom()
        return {
          side: petalRandom() < 0.5 ? -1 : 1,
          position: petalRandom(),
          seedY: petalRandom(),
          speed: 8 + petalRandom() * 19,
          phase: petalRandom() * TWO_PI,
          rotation: (petalRandom() - 0.5) * 0.9,
          size: 2.2 + petalRandom() * 3.8,
          alpha: 0.18 + petalRandom() * 0.3,
          red: Math.round(mix(151, 238, shade)),
          green: Math.round(mix(18, 59, shade)),
          blue: Math.round(mix(41, 103, shade)),
        }
      })
      floatingNames = Array.from({ length: 8 }, (_, index) => ({
        side: index % 2 === 0 ? -1 : 1,
        seedX: petalRandom(),
        seedY: petalRandom(),
        fallSpeed: 10 + petalRandom() * 9,
        driftSpeed: 0.00006 + petalRandom() * 0.00005,
        phase: petalRandom() * TWO_PI,
        fontSize: 5.5 + petalRandom() * 2.5,
        alpha: 0.075 + petalRandom() * 0.09,
        drift: 2 + petalRandom() * 5,
        sideDrift: index % 3 === 0,
        rotation: (petalRandom() - 0.5) * 0.08,
        rotationRange: 0.015 + petalRandom() * 0.035,
        rotationSpeed: 0.000045 + petalRandom() * 0.000035,
        falling: petalRandom() < 0.48,
        color: ['#f3dbe4', '#e7b6c8', '#e5c7a6', '#fff0f4', '#e98b9e'][
          Math.floor(petalRandom() * 5)
        ],
      }))
      particles = sampled.map((photo, index) => {
        const rose = makeRosePosition(index, sampled.length, random)
        const sphere = makeSpherePosition(index, sampled.length)
        const dissolveAngleOffset = (hashUnit(index + 1) - 0.5) * 1.4
        const dissolveDistance = 0.28 + hashUnit(index + 104729) * 0.58
        const dissolveColor =
          DISSOLVE_PALETTE[
            Math.floor(hashUnit(index + 209759) * DISSOLVE_PALETTE.length)
          ]
        const burstRadius = 1.25 + random() * 0.72
        const burst = {
          x: sphere.x * burstRadius + (random() - 0.5) * 0.28,
          y: sphere.y * burstRadius + (random() - 0.5) * 0.28,
          z: sphere.z * burstRadius + (random() - 0.5) * 0.28,
        }

        return {
          rose,
          sphere,
          burst,
          dissolveAngleOffset,
          dissolveDistance,
          dissolveColor,
          photo,
          seed: random() * TWO_PI,
          size: 0.72 + random() * 0.72,
          shade: random(),
          scatterX: Math.sin((random() * TWO_PI) * 2.1),
          scatterY: Math.cos((random() * TWO_PI) * 1.7),
          glow: random() < 0.18,
          roseColor: colorForRose(rose),
          sphereColor: colorForSphere({ shade: random() }),
        }
      }).sort((first, second) => {
        const order = (particle) => {
          if (particle.rose.kind === 'stem') return 0
          if (particle.rose.kind === 'leaf' || particle.rose.kind === 'vein') return 1
          if (particle.rose.kind === 'sepal') return 2
          return 3 + particle.rose.layer
        }
        return order(first) - order(second)
      })

      sample.width = 0
      sample.height = 0
      return true
    }

    const layout = () => {
      const bounds = canvas.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return

      width = bounds.width
      height = bounds.height
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      roseScale = Math.min(width, height) * 0.28
      const photoWidthLimit = width < 700 ? 0.7 : 0.82
      photoScale = Math.min(
        (width * photoWidthLimit) / image.naturalWidth,
        (height * 0.82) / image.naturalHeight,
      )
      photoX = (width - image.naturalWidth * photoScale) / 2
      photoY = height * 0.42 - (image.naturalHeight * photoScale) / 2

      if (ready && !document.hidden && !frameId) {
        frameId = window.requestAnimationFrame(render)
      }
    }

    const drawParticles = (elapsed, photoOpacity, dissolveProgress) => {
      const centerX = width / 2
      const centerY = height * 0.49
      const sphereScale = Math.min(width, height) * 0.29
      const roseAngle =
        Math.max(0, elapsed - ROSE_ASSEMBLY_END) * 0.00006 +
        Math.sin(elapsed * 0.00032) * 0.065
      const sphereAngle = Math.max(0, elapsed - SPHERE_FORMATION_END) * 0.00034
      const projectRose = createProjector(roseAngle, roseScale, centerX, centerY, 0.28)
      const projectSphere = createProjector(sphereAngle, sphereScale, centerX, centerY, 0.16)
      const projectBurst = createProjector(roseAngle * 0.72, sphereScale, centerX, centerY, 0.16)
      const burstProgress = smoothstep(
        (elapsed - ROSE_ROTATION_END) / (ROSE_BURST_END - ROSE_ROTATION_END),
      )
      const sphereProgress = smoothstep(
        (elapsed - ROSE_BURST_END) / (SPHERE_FORMATION_END - ROSE_BURST_END),
      )
      const portraitProgress = smoothstep(
        (elapsed - SPHERE_HOLD_END) / (PORTRAIT_FORMATION_END - SPHERE_HOLD_END),
      )
      const portraitClarity = smoothstep((elapsed - 30000) / 8500)
      const easedPhotoOpacity = smoothstep(photoOpacity)
      const particleOpacity =
        elapsed < PORTRAIT_DISINTEGRATION_START
          ? 1 - easedPhotoOpacity
          : dissolveProgress *
            (1 -
              smoothstep(
                (elapsed -
                  PORTRAIT_DISINTEGRATION_START -
                  PORTRAIT_DISINTEGRATION_DURATION) /
                  1400,
              ))
      const colorProgress = smoothstep((elapsed - 29500) / 8500)
      const photoCenterX = photoX + (image.naturalWidth * photoScale) / 2
      const photoCenterY = photoY + (image.naturalHeight * photoScale) / 2
      const firstPoint = { x: 0, y: 0 }
      const secondPoint = { x: 0, y: 0 }

      context.save()
      context.globalCompositeOperation = 'source-over'

      for (const particle of particles) {
        let x
        let y
        let red
        let green
        let blue
        let alpha = 1

        if (elapsed < ROSE_ASSEMBLY_END) {
          const assemble = smoothstep(elapsed / ROSE_ASSEMBLY_END)
          projectRose(particle.rose, firstPoint)
          x = mix(centerX + particle.scatterX * width * 0.9, firstPoint.x, assemble)
          y = mix(centerY + particle.scatterY * height * 0.85, firstPoint.y, assemble)
          red = particle.roseColor.r
          green = particle.roseColor.g
          blue = particle.roseColor.b
          alpha = 0.2 + assemble * 0.8
        } else if (elapsed < ROSE_ROTATION_END) {
          projectRose(particle.rose, firstPoint)
          x = firstPoint.x
          y = firstPoint.y
          red = particle.roseColor.r
          green = particle.roseColor.g
          blue = particle.roseColor.b
        } else if (elapsed < ROSE_BURST_END) {
          projectRose(particle.rose, firstPoint)
          projectBurst(particle.burst, secondPoint)
          x = mix(firstPoint.x, secondPoint.x, burstProgress)
          y = mix(firstPoint.y, secondPoint.y, burstProgress)
          red = mix(particle.roseColor.r, particle.sphereColor.r, burstProgress * 0.65)
          green = mix(particle.roseColor.g, particle.sphereColor.g, burstProgress * 0.65)
          blue = mix(particle.roseColor.b, particle.sphereColor.b, burstProgress * 0.65)
          alpha = 0.88 + Math.sin(particle.seed + elapsed * 0.004) * 0.12
        } else if (elapsed < SPHERE_FORMATION_END) {
          projectBurst(particle.burst, firstPoint)
          projectSphere(particle.sphere, secondPoint)
          x = mix(firstPoint.x, secondPoint.x, sphereProgress)
          y = mix(firstPoint.y, secondPoint.y, sphereProgress)
          red = mix(particle.roseColor.r, particle.sphereColor.r, sphereProgress)
          green = mix(particle.roseColor.g, particle.sphereColor.g, sphereProgress)
          blue = mix(particle.roseColor.b, particle.sphereColor.b, sphereProgress)
        } else if (elapsed < SPHERE_HOLD_END) {
          projectSphere(particle.sphere, firstPoint)
          x = firstPoint.x
          y = firstPoint.y
          red = particle.sphereColor.r
          green = particle.sphereColor.g
          blue = particle.sphereColor.b
        } else {
          const photoTargetX = photoX + particle.photo.x * photoScale
          const photoTargetY = photoY + particle.photo.y * photoScale

          if (elapsed < PORTRAIT_FORMATION_END) {
            projectSphere(particle.sphere, firstPoint)
            x = mix(firstPoint.x, photoTargetX, portraitProgress)
            y = mix(firstPoint.y, photoTargetY, portraitProgress)
            red = mix(particle.sphereColor.r, particle.photo.r, colorProgress)
            green = mix(particle.sphereColor.g, particle.photo.g, colorProgress)
            blue = mix(particle.sphereColor.b, particle.photo.b, colorProgress)
          } else if (elapsed < PORTRAIT_DISINTEGRATION_START) {
            x = photoTargetX
            y = photoTargetY
            red = particle.photo.r
            green = particle.photo.g
            blue = particle.photo.b
          } else {
            const outwardAngle =
              Math.atan2(photoTargetY - photoCenterY, photoTargetX - photoCenterX) +
              particle.dissolveAngleOffset
            const outwardDistance = Math.max(width, height) * particle.dissolveDistance
            const dissolveX = photoTargetX + Math.cos(outwardAngle) * outwardDistance
            const dissolveY = photoTargetY + Math.sin(outwardAngle) * outwardDistance

            x = mix(photoTargetX, dissolveX, dissolveProgress)
            y = mix(photoTargetY, dissolveY, dissolveProgress)
            red = mix(particle.photo.r, particle.dissolveColor.r, dissolveProgress)
            green = mix(particle.photo.g, particle.dissolveColor.g, dissolveProgress)
            blue = mix(particle.photo.b, particle.dissolveColor.b, dissolveProgress)
          }

          const drift = (1 - portraitClarity) * 8
          x += Math.sin(elapsed * 0.0012 + particle.seed) * drift
          y += Math.cos(elapsed * 0.0011 + particle.seed * 1.3) * drift
        }

        const opacity = alpha * particleOpacity
        if (opacity < 0.01) continue

        const twinkle = 0.77 + (Math.sin(elapsed * 0.002 + particle.seed) + 1) * 0.115
        const radius = particle.size * (1.25 - portraitClarity * 0.22)
        const colorIndex =
          Math.round(clamp(red, 0, 255) / 17) * 256 +
          Math.round(clamp(green, 0, 255) / 17) * 16 +
          Math.round(clamp(blue, 0, 255) / 17)
        context.fillStyle = COLOR_PALETTE[colorIndex]
        if (particle.glow) {
          context.globalAlpha = opacity * twinkle * 0.1
          context.beginPath()
          context.arc(x, y, radius * 2, 0, TWO_PI)
          context.fill()
        }
        context.globalAlpha = opacity * twinkle
        context.beginPath()
        context.arc(x, y, radius, 0, TWO_PI)
        context.fill()
      }

      context.restore()
    }

    const drawPortraitAura = (photoOpacity) => {
      if (photoOpacity <= 0) return

      const photoWidth = image.naturalWidth * photoScale
      const photoHeight = image.naturalHeight * photoScale
      const centerX = photoX + photoWidth / 2
      const centerY = photoY + photoHeight / 2
      const radius = Math.max(photoWidth, photoHeight) * 0.8
      const aura = context.createRadialGradient(centerX, centerY, radius * 0.08, centerX, centerY, radius)
      aura.addColorStop(0, `rgba(176, 37, 76, ${0.1 * photoOpacity})`)
      aura.addColorStop(0.52, `rgba(113, 30, 66, ${0.065 * photoOpacity})`)
      aura.addColorStop(1, 'rgba(63, 24, 53, 0)')

      context.save()
      context.globalCompositeOperation = 'screen'
      context.fillStyle = aura
      context.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2)
      context.restore()
    }

    const drawAmbient = (elapsed, finalStageOpacity) => {
      context.save()
      context.globalCompositeOperation = 'lighter'
      for (let index = 0; index < ambientStars.length; index += 1) {
        const star = ambientStars[index]
        const drift = elapsed * star.speed
        const x = star.x * width + Math.sin(drift + star.phase) * 5
        const y = star.y * height + Math.cos(drift + star.phase) * 5
        const pulse = 0.06 + (Math.sin(elapsed * 0.0007 + star.phase) + 1) * 0.035
        const opacity = pulse
        context.globalAlpha = opacity
        context.fillStyle =
          finalStageOpacity > 0.1 && index % 13 === 0
            ? '#f08caa'
            : finalStageOpacity > 0.1 && index % 11 === 0
              ? '#84d28f'
              : '#d6dfe8'

        if (index % 12 === 0) {
          context.strokeStyle = context.fillStyle
          context.lineWidth = 0.6
          context.beginPath()
          context.moveTo(x, y)
          context.lineTo(x - Math.sin(drift + star.phase) * 8, y - star.speed * 90)
          context.stroke()
        }

        context.beginPath()
        context.arc(x, y, star.radius, 0, TWO_PI)
        context.fill()
      }
      context.restore()
    }

    const drawFloatingDecorations = (elapsed, roseStageOpacity, finalStageOpacity) => {
      if (roseStageOpacity <= 0 && finalStageOpacity <= 0) return

      context.save()
      context.globalCompositeOperation = 'lighter'
      const drawAround = (boundsX, boundsWidth, opacity) => {
        for (const petal of driftingPetals) {
          drawFloatingPetal(
            context,
            petal,
            elapsed,
            width,
            height,
            boundsX,
            boundsWidth,
            opacity,
          )
        }
        for (const particle of floatingNames) {
          drawNameParticle(
            context,
            particle,
            elapsed,
            width,
            height,
            boundsX,
            boundsWidth,
            opacity,
          )
        }
      }

      if (roseStageOpacity > 0) {
        const roseBoundsWidth = roseScale * 2.3
        drawAround((width - roseBoundsWidth) / 2, roseBoundsWidth, roseStageOpacity)
      }
      if (finalStageOpacity > 0) {
        drawAround(photoX, image.naturalWidth * photoScale, finalStageOpacity)
      }
      context.restore()
    }

    const drawName = (elapsed, opacity = 1) => {
      const nameStart = 45600
      const fontSize = clamp(width * 0.043, 20, 34)
      const spacing = fontSize * 0.34
      const letters = 'YASHU'

      context.save()
      context.font = `300 ${fontSize}px "Bodoni 72", "Times New Roman", serif`
      context.textAlign = 'left'
      context.textBaseline = 'middle'
      const letterWidths = Array.from(letters, (letter) => context.measureText(letter).width)
      const textWidth = letterWidths.reduce((total, letterWidth) => total + letterWidth, 0) +
        spacing * (letters.length - 1)
      let x = (width - textWidth) / 2
      const y = Math.min(photoY + image.naturalHeight * photoScale + fontSize * 1.55, height - fontSize)

      letters.split('').forEach((letter, index) => {
        const alpha = smoothstep((elapsed - nameStart - index * 190) / 1100)
        if (alpha > 0 && opacity > 0) {
          context.globalAlpha = alpha * opacity
          context.shadowColor = 'rgba(255, 183, 212, 0.8)'
          context.shadowBlur = 16
          context.fillStyle = 'rgba(255, 238, 245, 0.96)'
          context.fillText(letter, x, y)
        }
        x += letterWidths[index] + spacing
      })
      context.restore()
    }

    const render = (now) => {
      if (cancelled || !width || !height) return
      frameId = 0
      const elapsed = Math.max(0, now - startedAt)
      const photoOpacity = smoothstep(
        (elapsed - PHOTO_REVEAL_START) / (PHOTO_REVEAL_END - PHOTO_REVEAL_START),
      )
      const finalStageOpacity = smoothstep(
        (elapsed - PHOTO_REVEAL_START - 400) / 2600,
      )
      const dissolveProgress = smoothstep(
        (elapsed - PORTRAIT_DISINTEGRATION_START) /
          PORTRAIT_DISINTEGRATION_DURATION,
      )
      const roseStageOpacity =
        smoothstep((elapsed - ROSE_ASSEMBLY_END + 900) / 1200) *
        (1 - smoothstep((elapsed - ROSE_ROTATION_END + 200) / 1000))
      const nextEndingStage =
        elapsed < PORTRAIT_DISINTEGRATION_START
          ? 0
          : elapsed < GIRL_ENTRANCE_START
            ? 1
            : elapsed < GIRL_KISS_START
              ? 2
              : 3

      if (nextEndingStage !== lastEndingStage) {
        lastEndingStage = nextEndingStage
        setEndingStage(nextEndingStage)
      }

      context.clearRect(0, 0, width, height)
      const visiblePortraitOpacity = photoOpacity * (1 - dissolveProgress)
      drawPortraitAura(visiblePortraitOpacity)
      drawAmbient(elapsed, finalStageOpacity)
      if (visiblePortraitOpacity > 0) {
        context.save()
        context.globalAlpha = visiblePortraitOpacity
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'
        context.drawImage(
          image,
          photoX,
          photoY,
          image.naturalWidth * photoScale,
          image.naturalHeight * photoScale,
        )
        context.restore()
      }

      drawParticles(elapsed, photoOpacity, dissolveProgress)
      drawFloatingDecorations(
        elapsed,
        roseStageOpacity,
        finalStageOpacity * (1 - dissolveProgress),
      )
      if (elapsed > PHOTO_REVEAL_START) drawName(elapsed, 1 - dissolveProgress)

      if (!document.hidden) {
        frameId = window.requestAnimationFrame(render)
      }
    }

    const handleImageLoad = () => {
      if (cancelled || !makeParticles()) return
      layout()
      ready = true
      startedAt = performance.now()
      if (document.hidden) pausedAt = startedAt
      else frameId = window.requestAnimationFrame(render)
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (!pausedAt) pausedAt = performance.now()
        window.cancelAnimationFrame(frameId)
        frameId = 0
        return
      }

      if (pausedAt) {
        startedAt += performance.now() - pausedAt
        pausedAt = 0
      }
      if (ready && !frameId) frameId = window.requestAnimationFrame(render)
    }

    image.onload = handleImageLoad
    image.onerror = (error) => reportError(`Unable to load ${PORTRAIT_SOURCE}.`, error)
    const resizeObserver = new ResizeObserver(layout)
    resizeObserver.observe(canvas)
    window.addEventListener('resize', layout)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    image.src = PORTRAIT_SOURCE

    return () => {
      cancelled = true
      window.cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      window.removeEventListener('resize', layout)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      image.onload = null
      image.onerror = null
      particles = []
      ambientStars = []
      driftingPetals = []
      floatingNames = []
      canvas.width = 0
      canvas.height = 0
    }
  }, [onError])

  return (
    <main className="immersive">
      <canvas
        ref={canvasRef}
        className="cinematic-canvas"
        role="img"
        aria-label={renderError || 'A cinematic particle rose, sphere and portrait reveal.'}
      >
        Your browser does not support canvas rendering.
      </canvas>
      {endingStage >= 2 && (
        <RomanticEnding
          kissActive={endingStage >= 3}
          onError={onError}
        />
      )}
      <span className="visually-hidden" role="status" aria-live="assertive">
        {renderError}
      </span>
    </main>
  )
}

export default CinematicExperience
