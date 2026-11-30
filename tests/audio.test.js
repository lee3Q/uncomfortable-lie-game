import test from 'node:test'
import assert from 'node:assert/strict'
import { createAudioController } from '../src/audio.js'

test('headless 환경에서는 Web Audio 컨트롤러가 안전하게 no-op 한다', () => {
  const audio = createAudioController({})

  assert.equal(audio.isDisabled(), true)
  assert.equal(audio.start(), false)
  audio.update({ suspicion: 92, truthPressure: 88 })
  audio.setMuted(true)
  audio.setMuted(false)
  audio.stop()
  assert.equal(audio.isMuted(), false)
})

test('숨겨진 문서에서는 heartbeat를 멈추고 다시 보이면 재개한다', () => {
  const timers = new Map()
  const listeners = new Map()
  let nextTimer = 0
  const document = {
    visibilityState: 'visible',
    addEventListener(type, callback) {
      listeners.set(type, callback)
    },
    removeEventListener(type, callback) {
      if (listeners.get(type) === callback) listeners.delete(type)
    },
  }
  const target = {
    AudioContext: class FakeAudioContext {
      currentTime = 0
      destination = {}
      createGain() {
        return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {} }
      }
      createOscillator() {
        return { frequency: { setValueAtTime() {}, setTargetAtTime() {} }, connect() {}, start() {}, stop() {} }
      }
      resume() {}
      close() {}
    },
    document,
    setInterval(callback) {
      const id = ++nextTimer
      timers.set(id, callback)
      return id
    },
    clearInterval(id) {
      timers.delete(id)
    },
    matchMedia() {
      return { matches: false }
    },
  }
  const audio = createAudioController(target)

  assert.equal(audio.start(), true)
  assert.equal(timers.size, 1)
  document.visibilityState = 'hidden'
  listeners.get('visibilitychange')()
  assert.equal(timers.size, 0)
  document.visibilityState = 'visible'
  listeners.get('visibilitychange')()
  assert.equal(timers.size, 1)
  audio.stop()
  assert.equal(timers.size, 0)
  assert.equal(listeners.size, 0)
})

test('음소거 상태로 시작해도 해제하면 오디오와 heartbeat를 시작한다', () => {
  const timers = new Map()
  let nextTimer = 0
  let contextCount = 0
  const target = {
    AudioContext: class FakeAudioContext {
      currentTime = 0
      destination = {}
      constructor() {
        contextCount += 1
      }
      createGain() {
        return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {} }
      }
      createOscillator() {
        return { frequency: { setValueAtTime() {}, setTargetAtTime() {} }, connect() {}, start() {}, stop() {} }
      }
      resume() {}
      close() {}
    },
    document: { addEventListener() {}, removeEventListener() {} },
    setInterval(callback) {
      const id = ++nextTimer
      timers.set(id, callback)
      return id
    },
    clearInterval(id) {
      timers.delete(id)
    },
    matchMedia() {
      return { matches: false }
    },
  }
  const audio = createAudioController(target)

  audio.setMuted(true)
  assert.equal(audio.start(), true)
  assert.equal(contextCount, 1)
  assert.equal(timers.size, 0)
  audio.setMuted(false)
  assert.equal(timers.size, 1)
  audio.stop()
})

test('동기 resume 실패 뒤에는 가시성 이벤트가 heartbeat를 되살리지 않는다', () => {
  const timers = new Map()
  const listeners = new Map()
  let nextTimer = 0
  const document = {
    visibilityState: 'visible',
    addEventListener(type, callback) {
      listeners.set(type, callback)
    },
    removeEventListener(type, callback) {
      if (listeners.get(type) === callback) listeners.delete(type)
    },
  }
  const target = {
    AudioContext: class FailingResumeContext {
      currentTime = 0
      destination = {}
      createGain() {
        return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {} }
      }
      createOscillator() {
        return { frequency: { setValueAtTime() {}, setTargetAtTime() {} }, connect() {}, start() {}, stop() {} }
      }
      resume() {
        throw new Error('gesture denied')
      }
      close() {}
    },
    document,
    setInterval(callback) {
      const id = ++nextTimer
      timers.set(id, callback)
      return id
    },
    clearInterval(id) {
      timers.delete(id)
    },
    matchMedia() {
      return { matches: false }
    },
  }
  const audio = createAudioController(target)

  assert.equal(audio.start(), false)
  assert.equal(listeners.size, 0)
  assert.equal(timers.size, 0)
  document.visibilityState = 'hidden'
  listeners.get('visibilitychange')?.()
  document.visibilityState = 'visible'
  listeners.get('visibilitychange')?.()
  assert.equal(timers.size, 0)
})

test('오디오 강도가 바뀌면 heartbeat 주기도 함께 바뀐다', () => {
  const timers = new Map()
  const delays = []
  let nextTimer = 0
  const target = {
    AudioContext: class FakeAudioContext {
      currentTime = 0
      destination = {}
      createGain() {
        return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {} }
      }
      createOscillator() {
        return { frequency: { setValueAtTime() {}, setTargetAtTime() {} }, connect() {}, start() {}, stop() {} }
      }
      resume() {}
      close() {}
    },
    document: { addEventListener() {}, removeEventListener() {} },
    setInterval(callback, delay) {
      const id = ++nextTimer
      delays.push(delay)
      timers.set(id, callback)
      return id
    },
    clearInterval(id) {
      timers.delete(id)
    },
    matchMedia() {
      return { matches: false }
    },
  }
  const audio = createAudioController(target)

  audio.update({ suspicion: 0, truthPressure: 0 })
  assert.equal(audio.start(), true)
  audio.update({ suspicion: 100, truthPressure: 100 })
  audio.update({ suspicion: 0, truthPressure: 0 })

  assert.deepEqual(delays, [1160, 680, 1160])
  assert.equal(timers.size, 1)
  audio.stop()
})

test('오디오 업데이트가 null 또는 원시 입력을 받아도 게임을 중단시키지 않는다', () => {
  const audio = createAudioController({})

  assert.doesNotThrow(() => audio.update(null))
  assert.doesNotThrow(() => audio.update('malformed'))
  assert.equal(audio.isDisabled(), true)
})

test('오디오 지표 getter가 실패해도 업데이트가 호출자를 중단시키지 않는다', () => {
  const audio = createAudioController({})
  const metrics = Object.create(null, {
    suspicion: {
      get() {
        throw new Error('metrics unavailable')
      },
    },
  })

  assert.doesNotThrow(() => audio.update(metrics))
})

test('오디오 API 접근자가 예외를 던져도 컨트롤러 생성이 중단되지 않는다', () => {
  const target = Object.create(null, {
    AudioContext: {
      get() {
        throw new Error('audio API unavailable')
      },
    },
  })

  const audio = createAudioController(target)

  assert.equal(audio.isDisabled(), true)
  assert.equal(audio.start(), false)
})

test('AudioContext의 비동기 resume·close 실패와 오실레이터 오류를 안전하게 흡수한다', async () => {
  const timers = new Map()
  let nextTimer = 0
  const target = {
    oscillatorCount: 0,
    AudioContext: class FakeAudioContext {
      currentTime = 0
      destination = {}

      createGain() {
        return {
          gain: {
            setValueAtTime() {},
            exponentialRampToValueAtTime() {},
            setTargetAtTime() {},
          },
          connect() {},
        }
      }

      createOscillator() {
        target.oscillatorCount += 1
        if (target.oscillatorCount > 3) throw new Error('oscillator unavailable')
        const oscillatorNumber = target.oscillatorCount
        return {
          type: 'sine',
          frequency: { setValueAtTime() {}, setTargetAtTime() {} },
          connect() {},
          start() {},
          stop() {
            if (oscillatorNumber === 1) throw new Error('already stopped')
          },
        }
      }

      resume() {
        return Promise.reject(new Error('gesture denied'))
      }

      close() {
        return Promise.reject(new Error('close denied'))
      }
    },
    setInterval(callback) {
      const id = ++nextTimer
      timers.set(id, callback)
      return id
    },
    clearInterval(id) {
      timers.delete(id)
    },
    matchMedia() {
      return { matches: false }
    },
  }
  const audio = createAudioController(target)

  assert.equal(audio.start(), true)
  assert.equal(timers.size, 1)
  await Promise.resolve()
  assert.equal(timers.size, 0)
  for (const callback of timers.values()) callback()
  audio.stop()
  assert.equal(timers.size, 0)
  assert.equal(audio.isDisabled(), false)
})

test('오디오 그래프 생성이 중간에 실패하면 부분적으로 만든 컨텍스트를 닫는다', async () => {
  let closeCount = 0
  const target = {
    AudioContext: class FailingAudioContext {
      currentTime = 0
      destination = {}
      createGain() {
        return { gain: { setTargetAtTime() {} }, connect() {} }
      }
      createOscillator() {
        return { connect() {}, start() { throw new Error('start failed') } }
      }
      close() {
        closeCount += 1
        return Promise.resolve()
      }
    },
    matchMedia() {
      return { matches: false }
    },
  }

  const audio = createAudioController(target)

  assert.equal(audio.start(), false)
  assert.equal(closeCount, 1)
  audio.stop()
  await Promise.resolve()
  assert.equal(closeCount, 1)
})

test('오래된 resume 실패는 이후 시작된 heartbeat를 끄지 않는다', async () => {
  const timers = new Map()
  const resumes = []
  let nextTimer = 0
  const target = {
    AudioContext: class FakeAudioContext {
      currentTime = 0
      destination = {}
      createGain() {
        return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {} }
      }
      createOscillator() {
        return { frequency: { setValueAtTime() {}, setTargetAtTime() {} }, connect() {}, start() {}, stop() {} }
      }
      resume() {
        return new Promise((resolve, reject) => resumes.push({ resolve, reject }))
      }
      close() {}
    },
    setInterval(callback) {
      const id = ++nextTimer
      timers.set(id, callback)
      return id
    },
    clearInterval(id) {
      timers.delete(id)
    },
    matchMedia() {
      return { matches: false }
    },
  }
  const audio = createAudioController(target)

  assert.equal(audio.start(), true)
  audio.stop()
  assert.equal(audio.start(), true)
  assert.equal(timers.size, 1)
  resumes[0].reject(new Error('stale gesture denied'))
  await Promise.resolve()
  assert.equal(timers.size, 1)
  resumes[1].reject(new Error('current gesture denied'))
  await Promise.resolve()
  assert.equal(timers.size, 0)
  audio.stop()
})
