import { useCallback, useEffect } from 'react'
import CinematicExperience from './CinematicExperience.jsx'
import './App.css'

const BACKGROUND_MUSIC_SOURCE = `${import.meta.env.BASE_URL}assets/ArzKiyaHai.mp3`

function App() {
  const handleRenderError = useCallback((message, error) => {
    console.error(message, error)
  }, [])

  useEffect(() => {
    const audio = new Audio(BACKGROUND_MUSIC_SOURCE)
    audio.loop = true
    audio.volume = 0.16
    audio.preload = 'auto'

    let disposed = false
    let playbackPending = false
    let mediaUnavailable = false

    const removeInteractionListeners = () => {
      window.removeEventListener('pointerdown', attemptPlayback)
      window.removeEventListener('touchstart', attemptPlayback)
      window.removeEventListener('keydown', attemptPlayback)
    }

    const reportPlaybackFailure = (error) => {
      if (mediaUnavailable) return
      mediaUnavailable = true
      removeInteractionListeners()
      console.error(`Unable to play background music at ${BACKGROUND_MUSIC_SOURCE}.`, error)
    }

    const handleMediaError = () => {
      reportPlaybackFailure(new Error('The audio file could not be loaded.'))
    }

    const attemptPlayback = () => {
      if (disposed || mediaUnavailable || playbackPending || !audio.paused) return
      playbackPending = true
      audio.play().then(
        () => {
          playbackPending = false
          removeInteractionListeners()
        },
        (error) => {
          playbackPending = false
          if (
            disposed ||
            error?.name === 'NotAllowedError' ||
            error?.name === 'AbortError'
          ) {
            return
          }
          reportPlaybackFailure(error)
        },
      )
    }

    audio.addEventListener('error', handleMediaError, { once: true })
    window.addEventListener('pointerdown', attemptPlayback)
    window.addEventListener('touchstart', attemptPlayback, { passive: true })
    window.addEventListener('keydown', attemptPlayback)
    attemptPlayback()

    return () => {
      disposed = true
      removeInteractionListeners()
      audio.removeEventListener('error', handleMediaError)
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
  }, [])

  return <CinematicExperience onError={handleRenderError} />
}

export default App
