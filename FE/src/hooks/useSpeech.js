import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Thin wrapper over the browser Web Speech API — recognition (mic → text) and
 * synthesis (text → voice). Both degrade gracefully: `supported` is false in
 * browsers without them (Firefox has no SpeechRecognition), and every method is
 * a safe no-op then.
 */
const Recognition =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null

export function useSpeech({ onResult, lang = 'en-US' } = {}) {
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const recRef = useRef(null)
  const onResultRef = useRef(onResult)
  useEffect(() => {
    onResultRef.current = onResult
  }, [onResult])

  const supported = !!Recognition
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

  useEffect(() => {
    if (!supported) return undefined
    const rec = new Recognition()
    rec.lang = lang
    rec.interimResults = false
    rec.maxAlternatives = 1
    rec.onresult = (e) => {
      const transcript = Array.from(e.results)
        .map((r) => r[0]?.transcript || '')
        .join(' ')
        .trim()
      if (transcript) onResultRef.current?.(transcript)
    }
    rec.onend = () => setListening(false)
    rec.onerror = () => setListening(false)
    recRef.current = rec
    return () => {
      try {
        rec.abort()
      } catch {
        /* already stopped */
      }
    }
  }, [supported, lang])

  const startListening = useCallback(() => {
    if (!recRef.current || listening) return
    try {
      recRef.current.start()
      setListening(true)
    } catch {
      setListening(false)
    }
  }, [listening])

  const stopListening = useCallback(() => {
    try {
      recRef.current?.stop()
    } catch {
      /* noop */
    }
    setListening(false)
  }, [])

  const speak = useCallback(
    (text) => {
      if (!canSpeak || !text) return
      window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(String(text).slice(0, 600))
      u.lang = lang
      u.onstart = () => setSpeaking(true)
      u.onend = () => setSpeaking(false)
      u.onerror = () => setSpeaking(false)
      window.speechSynthesis.speak(u)
    },
    [canSpeak, lang],
  )

  const stopSpeaking = useCallback(() => {
    if (canSpeak) window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [canSpeak])

  return {
    supported,
    canSpeak,
    listening,
    speaking,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  }
}
