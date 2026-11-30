const clamp = (value) => Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0))

function reducedMotion(target) {
  try {
    return Boolean(target?.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  } catch {
    return false
  }
}

function audioContextConstructor(target) {
  try {
    return target?.AudioContext || target?.webkitAudioContext || null
  } catch {
    return null
  }
}

function closeContext(context) {
  try {
    const closed = context?.close?.()
    if (closed && typeof closed.catch === 'function') closed.catch(() => {})
  } catch {
    return
  }
}

function createHeartbeat(context, output, intensity) {
  const now = context.currentTime
  const beat = (offset, duration, frequency, volume) => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(frequency, now + offset)
    gain.gain.setValueAtTime(0.0001, now + offset)
    gain.gain.exponentialRampToValueAtTime(volume, now + offset + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + duration)
    oscillator.connect(gain)
    gain.connect(output)
    oscillator.start(now + offset)
    oscillator.stop(now + offset + duration + 0.02)
  }
  const volume = 0.018 + intensity * 0.042
  beat(0, 0.18, 68, volume)
  beat(0.21, 0.14, 58, volume * 0.72)
}

export function createAudioController(target = globalThis) {
  const Context = audioContextConstructor(target)
  const disabled = !Context || reducedMotion(target)
  let context = null
  let master = null
  let pulse = null
  let pulseGain = null
  let heartbeatTimer = null
  let heartbeatInterval = null
  let muted = false
  let intensity = 0
  let resumeAttempt = 0
  let started = false
  let listening = false

  const clearTimer = () => {
    if (heartbeatTimer !== null) {
      try {
        target.clearInterval?.(heartbeatTimer)
      } catch {
        return
      } finally {
        heartbeatTimer = null
        heartbeatInterval = null
      }
    }
  }

  const setMasterGain = () => {
    if (!master || !context) return
    master.gain.setTargetAtTime(muted ? 0 : 0.06 + intensity * 0.1, context.currentTime, 0.08)
  }

  const startHeartbeat = () => {
    clearTimer()
    if (disabled || muted || !context || !master || isHidden()) return
    try {
      createHeartbeat(context, master, intensity)
      const interval = Math.max(560, 1160 - intensity * 480)
      heartbeatTimer = target.setInterval?.(() => {
        try {
          createHeartbeat(context, master, intensity)
        } catch {
          clearTimer()
        }
      }, interval) ?? null
      heartbeatInterval = heartbeatTimer === null ? null : interval
    } catch {
      clearTimer()
    }
  }

  const isHidden = () => {
    try {
      return target.document?.visibilityState === 'hidden'
    } catch {
      return false
    }
  }

  const onVisibilityChange = () => {
    if (isHidden()) clearTimer()
    else if (started) startHeartbeat()
  }

  const addVisibilityListener = () => {
    if (listening) return
    try {
      target.document?.addEventListener?.('visibilitychange', onVisibilityChange)
      listening = true
    } catch {
      // A host without a usable document can still use the audio controller.
    }
  }

  const removeVisibilityListener = () => {
    if (!listening) return
    try {
      target.document?.removeEventListener?.('visibilitychange', onVisibilityChange)
    } catch {
      // Cleanup remains best-effort when the host document is unavailable.
    } finally {
      listening = false
    }
  }

  const ensureGraph = () => {
    if (disabled || context) return
    let candidateContext = null
    try {
      candidateContext = new Context()
      const candidateMaster = candidateContext.createGain()
      const candidatePulse = candidateContext.createOscillator()
      const candidatePulseGain = candidateContext.createGain()
      candidatePulse.type = 'sine'
      candidatePulse.connect(candidatePulseGain)
      candidatePulseGain.connect(candidateMaster)
      candidateMaster.connect(candidateContext.destination)
      context = candidateContext
      master = candidateMaster
      pulse = candidatePulse
      pulseGain = candidatePulseGain
      pulse.start()
    } catch {
      closeContext(candidateContext)
      context = null
      master = null
      pulse = null
      pulseGain = null
    }
  }

  return {
    start() {
      if (disabled) return false
      ensureGraph()
      if (!context || !master || !pulse || !pulseGain) return false
      try {
        addVisibilityListener()
        started = true
        const attempt = ++resumeAttempt
        const resumed = context.resume?.()
        if (resumed && typeof resumed.catch === 'function') {
          resumed.catch(() => {
            if (attempt === resumeAttempt) clearTimer()
          })
        }
        setMasterGain()
        startHeartbeat()
        return true
      } catch {
        started = false
        resumeAttempt += 1
        clearTimer()
        removeVisibilityListener()
        return false
      }
    },
    update(metrics = {}) {
      let suspicion = 0
      let truthPressure = 0
      try {
        suspicion = clamp(metrics?.suspicion)
        truthPressure = clamp(metrics?.truthPressure)
      } catch {
        // A host integration can provide a getter that fails while reading metrics.
        // Keep the audio layer best-effort and fall back to silence for that update.
      }
      intensity = (suspicion + truthPressure) / 200
      if (disabled) return
      if (!context || !pulse || !pulseGain) return
      try {
        pulse.frequency.setTargetAtTime(38 + intensity * 24, context.currentTime, 0.12)
        pulseGain.gain.setTargetAtTime(muted ? 0 : intensity * 0.025, context.currentTime, 0.12)
        setMasterGain()
        const interval = Math.max(560, 1160 - intensity * 480)
        if (started && heartbeatTimer !== null && heartbeatInterval !== interval) startHeartbeat()
      } catch {
        return
      }
    },
    setMuted(nextMuted) {
      muted = Boolean(nextMuted)
      try {
        setMasterGain()
        if (muted) clearTimer()
        else if (context && started) startHeartbeat()
      } catch {
        clearTimer()
      }
    },
    isMuted() {
      return muted
    },
    stop() {
      started = false
      resumeAttempt += 1
      clearTimer()
      removeVisibilityListener()
      try {
        pulse?.stop()
      } catch {
        // Some browsers throw when a node has already stopped.
      }
      try {
        closeContext(context)
      } catch {
        // Closing an interrupted context can fail synchronously.
      } finally {
        context = null
        master = null
        pulse = null
        pulseGain = null
      }
    },
    isDisabled() {
      return disabled
    },
  }
}
