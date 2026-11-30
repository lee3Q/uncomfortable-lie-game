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
