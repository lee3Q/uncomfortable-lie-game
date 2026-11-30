import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyChoice,
  clearSavedState,
  createInitialState,
  getAutopsy,
  getCrossActCallback,
  getEnding,
  getScene,
  loadState,
  pinContradiction,
  replayToScene,
  SAVE_KEY,
  saveState,
  sceneMap,
  scenes,
} from '../src/game.js'

const memoryStorage = () => {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  }
}

function play(sequence, pinAll = false) {
  let state = { ...createInitialState(), phase: 'playing' }
  for (const choice of sequence) {
    const scene = getScene(state)
    assert.ok(scene, `씬 ${state.sceneIndex + 1}이 존재해야 한다`)
    state = applyChoice(state, choice, scene)
    if (pinAll && state.evidence.at(-1)?.targetTestimonyId) {
      const clue = state.evidence.at(-1)
      state = pinContradiction(state, clue.id, clue.targetTestimonyId)
    }
  }
  return state
}

test('6막 36씬 그래프는 중복 ID나 막힌 노드 없이 끝까지 연결된다', () => {
  assert.equal(scenes.length, 36)
  assert.equal(Object.isFrozen(scenes), true)
  assert.equal(Object.isFrozen(scenes[0]), true)
  assert.equal(Object.isFrozen(scenes[0].choices[0]), true)
  assert.equal(new Set(scenes.map((scene) => scene.id)).size, scenes.length)
  assert.ok(scenes.every((scene) => scene.choices.length === 3))
  assert.ok(scenes.slice(0, -1).every((scene) => scene.nextId && sceneMap[scene.nextId]))
  assert.equal(scenes.at(-1).nextId, null)

  const visited = []
  let scene = scenes[0]
  while (scene) {
    visited.push(scene.id)
    scene = scene.nextId ? sceneMap[scene.nextId] : null
  }
  assert.deepEqual(visited, scenes.map((item) => item.id))
})

test('4막 대질은 질문이 가리키는 과거 장면을 정확히 다시 읽는다', () => {
  assert.deepEqual(scenes.slice(18, 24).map((scene) => scene.crossExamines), [
    'act-2-scene-3',
    'act-2-scene-6',
    'act-1-scene-5',
    'act-1-scene-6',
    'act-2-scene-4',
    'act-2-scene-2',
  ])
})

test('모든 씬은 진실·거짓말·회피와 반응 단서를 제공한다', () => {
  assert.ok(scenes.every((scene) => scene.prompt && scene.clue.body))
  assert.ok(scenes.every((scene) => scene.choices.map((choice) => choice.id).join(',') === 'truth,lie,evade'))
  assert.equal(new Set(scenes.map((scene) => scene.prompt)).size, scenes.length)
})

test('선택은 네 심리 축, 진술 수첩, 미세 반응을 함께 갱신한다', () => {
  const state = { ...createInitialState(), phase: 'playing' }
  const next = applyChoice(state, 'truth', scenes[0])
  assert.equal(next.sceneIndex, 1)
  assert.equal(next.choices[0].choice, 'truth')
  assert.equal(next.testimonies.length, 2)
  assert.equal(next.testimonies[1].type, 'player')
  assert.equal(next.testimonies[1].tell.hesitation, 1.8)
  assert.ok(next.suspicion < state.suspicion)
  assert.ok(next.composure < state.composure)
  assert.ok(next.trust > state.trust)
  assert.ok(next.truthPressure < state.truthPressure)
})

test('상태 이력의 단서 객체는 이후 정본 장면과 서로 격리된다', () => {
  const first = play(['truth'])
  first.evidence[0].body = '외부에서 변조된 단서'

  const second = play(['truth'])

  assert.notEqual(second.evidence[0].body, '외부에서 변조된 단서')
  assert.equal(second.evidence[0].body, scenes[0].clue.body)
})

test('상태 전이는 이전 기록의 중첩 객체를 공유하지 않는다', () => {
  const parent = play(['truth', 'lie'])
  const target = parent.testimonies.find((item) => item.id === parent.evidence[1].targetTestimonyId)
  const pinnedParent = pinContradiction(parent, parent.evidence[1].id, target.id)
  const child = applyChoice(pinnedParent, 'evade')

  child.choices[0].choice = 'tampered'
  child.testimonies[0].line = 'tampered'
  child.testimonies[1].tell.gaze = 'tampered'
  child.evidence[0].body = 'tampered'
  child.pins[0].correct = !child.pins[0].correct

  assert.equal(parent.choices[0].choice, 'truth')
  assert.notEqual(parent.testimonies[0].line, 'tampered')
  assert.notEqual(parent.testimonies[1].tell.gaze, 'tampered')
  assert.equal(parent.evidence[0].body, scenes[0].clue.body)
  assert.equal(pinnedParent.pins[0].correct, true)
})

test('단서와 증언의 정확한 연결은 압박을 낮추고 오연결은 기록된다', () => {
  const state = play(['truth', 'truth'])
  const clue = state.evidence[1]
  const target = state.testimonies.find((item) => item.id === clue.targetTestimonyId)
  const wrong = state.testimonies.find((item) => item.type === 'npc' && item.id !== target.id)

  const incorrect = pinContradiction(state, clue.id, wrong.id)
  assert.equal(incorrect.incorrectPins, 1)
  assert.equal(incorrect.pins[0].correct, false)
  const exact = pinContradiction(state, clue.id, target.id)
  assert.equal(exact.correctPins, 1)
  assert.equal(exact.pins[0].correct, true)
  assert.ok(exact.truthPressure < state.truthPressure)
})

test('여섯 결말은 실제 36씬 선택 시퀀스로 모두 도달한다', () => {
  const allTruth = Array(36).fill('truth')
  const allLie = Array(36).fill('lie')
  const allEvade = Array(36).fill('evade')
  const confession = [
    ...Array(6).fill('lie'),
    ...Array(6).fill('evade'),
    'lie', 'lie', 'truth', 'evade', 'evade', 'evade',
    ...Array(6).fill('evade'),
    ...Array(4).fill('truth'), 'evade', 'evade',
    ...Array(6).fill('evade'),
  ]
  const fracture = [
    'lie', ...Array(5).fill('evade'),
    ...Array(6).fill('truth'),
    ...Array(6).fill('evade'),
    ...Array(6).fill('truth'),
    ...Array(12).fill('evade'),
  ]
  const witness = [
    ...Array(24).fill('truth'),
    ...Array(4).fill('lie'),
    ...Array(8).fill('evade'),
  ]

  const outcomes = [
    play(allTruth, true),
    play(allLie),
    play(allEvade),
    play(confession),
    play(fracture),
    play(witness),
  ].map(getEnding)

  assert.deepEqual(new Set(outcomes.map((ending) => ending.key)), new Set(['clear', 'exposed', 'silence', 'confession', 'fracture', 'witness']))
  assert.ok(outcomes.every((ending) => ending.title && ending.text))
})

test('자기모순은 두 막 뒤의 과거 진술과 다른 답을 고를 때 기록된다', () => {
  const earlierChoices = Array(18).fill('truth')
  for (const index of [4, 5, 7, 8, 9, 11]) earlierChoices[index] = 'lie'
  const state = play([
    ...earlierChoices,
    ...Array(6).fill('truth'),
  ])
  assert.equal(state.selfContradictions, 6)
  assert.ok(state.choices.slice(18).every((choice) => choice.selfContradiction))
})

test('4막 콜백은 1막부터 3막까지의 거짓말 문장을 그대로 인용하고 세 갈래 대답을 제공한다', () => {
  const state = play(['lie', ...Array(17).fill('truth')])
  const source = state.testimonies.find((item) => item.type === 'player' && item.choice === 'lie')
  const callback = getCrossActCallback(state, getScene(state))

  assert.equal(getScene(state).act, 4)
  assert.equal(callback.quote, source.line)
  assert.ok(callback.prompt.includes(source.line))
  assert.deepEqual(callback.choices.map((choice) => choice.id), ['truth', 'lie', 'evade'])
})

test('4막 콜백은 현재 정본 장면으로 정규화하고 위조 장면의 화자와 순서를 무시한다', () => {
  const state = play(['lie', ...Array(17).fill('truth')])
  const scene = getScene(state)
  const forgedScene = { ...scene, speaker: '위조된 화자', index: 999, prompt: '위조된 질문' }

  const callback = getCrossActCallback(state, forgedScene)

  assert.equal(callback.prompt.includes('위조된 화자'), false)
  assert.equal(callback.prompt.includes(scene.speaker), true)
  assert.equal(callback.sourceSceneIndex, 0)
})

test('4막 콜백은 지정된 과거 장면에 거짓말이 있으면 그 기록을 우선 인용한다', () => {
  const state = play(Array.from({ length: 18 }, (_, index) => index === 8 ? 'lie' : 'truth'))
  const callback = getCrossActCallback(state, getScene(state))

  assert.equal(getScene(state).crossExamines, 'act-2-scene-3')
  assert.equal(callback.sourceSceneIndex, 8)
  assert.equal(callback.quote, state.testimonies[17].line)
})

test('대질 콜백은 현재 장면 ID나 진행 단계가 위조되면 노출되지 않는다', () => {
  const state = play(['lie', ...Array(17).fill('truth')])
  const scene = getScene(state)

  assert.equal(getCrossActCallback({ ...state, currentSceneId: scenes[19].id }, scene), null)
  assert.equal(getCrossActCallback({ ...state, phase: 'result' }, scene), null)
})

test('대질 콜백은 위조된 과거 진술을 기록으로 사용하지 않는다', () => {
  const state = play(['lie', ...Array(17).fill('truth')])
  const forged = {
    ...state,
    testimonies: state.testimonies.map((item) => item.type === 'player' && item.choice === 'lie' ? { ...item, line: '위조된 기록' } : item),
  }

  assert.equal(getCrossActCallback(forged, getScene(forged)), null)
})

test('대질 콜백은 핀·진행 축·카운터가 손상된 상태를 노출하지 않는다', () => {
  const state = play(['lie', ...Array(17).fill('truth')])
  const scene = getScene(state)

  for (const malformed of [
    { ...state, pins: [null] },
    { ...state, suspicion: Number.NaN },
    { ...state, truthCount: state.truthCount + 1 },
  ]) {
    assert.equal(getCrossActCallback(malformed, scene), null)
  }
})

test('4막 콜백의 대답은 화면 문장을 수첩·저장·재생에도 그대로 보존한다', () => {
  const state = play(['lie', ...Array(17).fill('truth')])
  const callback = getCrossActCallback(state, getScene(state))
  const answered = applyChoice(state, 'lie', getScene(state))
  const callbackChoice = callback.choices.find((choice) => choice.id === 'lie')

  assert.equal(answered.testimonies.at(-1).line, callbackChoice.text)
  assert.notEqual(answered.testimonies.at(-1).line, getScene(state).choices.find((choice) => choice.id === 'lie').text)

  const storage = memoryStorage()
  assert.equal(saveState(answered, storage), true)
  assert.equal(loadState(storage).testimonies.at(-1).line, callbackChoice.text)
  assert.equal(replayToScene(answered, answered.sceneIndex).testimonies.at(-1).line, callbackChoice.text)
})

test('해부 데이터는 막별 거짓말, 핀 결과, 다시 보기 지점을 보존한다', () => {
  const state = play(['lie', 'truth', 'evade', 'lie'])
  const autopsy = getAutopsy(state)

  assert.equal(autopsy.lieNodes.length, 2)
  assert.equal(autopsy.actBranches[0].lie, 2)
  assert.equal(autopsy.actBranches[0].truth, 1)
  assert.deepEqual(autopsy.replayPoints.map((point) => point.sceneIndex), [0, 3])
  assert.equal(autopsy.pinNodes.length, 0)
})

test('저장하고 불러온 상태는 핵심 기록과 현재 씬을 보존한다', () => {
  const storage = memoryStorage()
  const state = play(['truth', 'lie', 'evade'])
  assert.equal(saveState(state, storage), true)
  const loaded = loadState(storage)
  assert.deepEqual({ ...loaded, savedAt: null }, state)
  assert.equal(loaded.currentSceneId, state.currentSceneId)
  assert.equal(loaded.choices.length, 3)
})

test('이전 버전의 핀 저장 데이터는 현재 장면에서 생성된 기록으로 복원한다', () => {
  const storage = memoryStorage()
  const state = play(['truth', 'truth'])
  const clue = state.evidence[1]
  const target = state.testimonies.find((item) => item.id === clue.targetTestimonyId)
  const pinned = pinContradiction(state, clue.id, target.id)
  const legacy = { ...pinned, pins: pinned.pins.map(({ sceneIndex, ...pin }) => pin) }
  storage.setItem(SAVE_KEY, JSON.stringify(legacy))

  const loaded = loadState(storage)

  assert.deepEqual(loaded.pins, pinned.pins)
  assert.equal(loaded.sceneIndex, 2)
})

test('완료 상태의 핀 기록도 저장하고 다시 검증할 수 있다', () => {
  const storage = memoryStorage()
  const state = play(Array(36).fill('truth'), true)

  assert.equal(state.phase, 'result')
  assert.ok(state.pins.length > 0)
  assert.equal(saveState(state, storage), true)
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...state, savedAt: null })
})

test('불완전하거나 손상된 저장 데이터는 새 게임으로 안전하게 대체된다', () => {
  const storage = memoryStorage()
  storage.setItem('uncomfortable-lie-game-save-v3', '{bad json')
  assert.equal(loadState(storage), null)
  storage.setItem('uncomfortable-lie-game-save-v3', JSON.stringify({ sceneIndex: 2 }))
  assert.equal(loadState(storage), null)
})

test('저장 경계는 과도하게 큰 원시 슬롯을 파싱하지 않는다', () => {
  const storage = memoryStorage()
  const oversized = 'x'.repeat(128 * 1024 + 1)
  storage.setItem(SAVE_KEY, oversized)
  storage.setItem(`${SAVE_KEY}-backup`, oversized)

  assert.equal(loadState(storage), null)
})

test('저장 경계는 과도하게 큰 직렬화 결과를 기록하지 않는다', () => {
  const storage = memoryStorage()
  const state = play(['truth'])
  const originalToISOString = Date.prototype.toISOString
  Date.prototype.toISOString = () => 'x'.repeat(128 * 1024)

  try {
    assert.equal(saveState(state, storage), false)
    assert.equal(storage.getItem(SAVE_KEY), null)
    assert.equal(storage.getItem(`${SAVE_KEY}-backup`), null)
  } finally {
    Date.prototype.toISOString = originalToISOString
  }
})

test('저장소 quota 오류와 내부 필드 변조는 게임을 중단시키지 않는다', () => {
  const quotaStorage = { setItem: () => { throw new Error('quota exceeded') } }
  assert.equal(saveState(createInitialState(), quotaStorage), false)

  const storage = memoryStorage()
  const state = play(['truth', 'lie'])
  assert.equal(saveState(state, storage), true)
  const corrupted = JSON.parse(storage.getItem('uncomfortable-lie-game-save-v3'))
  corrupted.suspicion = 'high'
  storage.setItem('uncomfortable-lie-game-save-v3', JSON.stringify(corrupted))
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...state, savedAt: null })

  const backupCorrupted = JSON.parse(storage.getItem(`${SAVE_KEY}-backup`))
  backupCorrupted.suspicion = 'high'
  storage.setItem(`${SAVE_KEY}-backup`, JSON.stringify(backupCorrupted))
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...state, savedAt: null })
})

test('저장 슬롯의 타임스탬프는 유효한 날짜여야 한다', () => {
  const storage = memoryStorage()
  const state = play(['truth'])
  assert.equal(saveState(state, storage), true)
  const invalid = JSON.parse(storage.getItem(SAVE_KEY))
  invalid.savedAt = 'definitely-not-a-date'
  storage.setItem(SAVE_KEY, JSON.stringify(invalid))
  storage.setItem(`${SAVE_KEY}-backup`, JSON.stringify(invalid))
  assert.equal(loadState(storage), null)
})

test('문맥 단서는 모순 핀으로 저장할 수 없다', () => {
  const state = play(['truth'])
  const clue = state.evidence[0]
  const npc = state.testimonies.find((item) => item.type === 'npc')
  assert.equal(pinContradiction(state, clue.id, npc.id), state)
})

test('모순 핀은 현재 진행 중인 정본 단서만 변경한다', () => {
  const state = play(['truth', 'truth'])
  const clue = state.evidence[1]
  const target = state.testimonies.find((item) => item.id === clue.targetTestimonyId)
  const forged = { ...state, evidence: [...state.evidence, { ...clue, id: 'forged-clue', targetTestimonyId: target.id }] }
  assert.equal(pinContradiction(forged, 'forged-clue', target.id), forged)

  const completed = play(Array(36).fill('truth'))
  assert.equal(pinContradiction(completed, clue.id, target.id), completed)
})

test('모순 핀은 정본 질문으로 위장한 testimony를 받아들이지 않는다', () => {
  const state = play(['truth', 'truth'])
  const clue = state.evidence[1]
  const target = state.testimonies.find((item) => item.id === clue.targetTestimonyId)
  const forged = {
    ...state,
    testimonies: state.testimonies.map((item) => item.id === target.id ? { ...item, line: '위조된 질문' } : item),
  }

  assert.equal(pinContradiction(forged, clue.id, target.id), forged)
})

test('모순 핀은 NPC 정본으로 위장한 플레이어 기록과 잘못된 장면 번호를 거부한다', () => {
  const state = play(['truth', 'truth'])
  const clue = state.evidence[1]
  const target = state.testimonies.find((item) => item.id === clue.targetTestimonyId)

  const forgedType = {
    ...state,
    testimonies: state.testimonies.map((item) => item.id === target.id ? { ...item, type: 'player' } : item),
  }
  assert.equal(pinContradiction(forgedType, clue.id, target.id), forgedType)

  const forgedIndex = {
    ...state,
    testimonies: state.testimonies.map((item) => item.id === target.id ? { ...item, sceneIndex: 99 } : item),
  }
  assert.equal(pinContradiction(forgedIndex, clue.id, target.id), forgedIndex)
})

test('상태 전이는 정본 이력의 순서가 변조되면 원본을 그대로 돌려준다', () => {
  const state = play(['truth', 'lie'])
  const forged = {
    ...state,
    choices: state.choices.map((item, index) => index === 0 ? { ...item, sceneId: scenes[1].id } : item),
  }

  assert.equal(applyChoice(forged, 'truth'), forged)
})

test('상태 전이는 진행 배열과 심리 축이 위조되면 원본을 그대로 돌려준다', () => {
  const state = { ...createInitialState(), phase: 'playing' }
  const forged = { ...state, suspicion: Number.NaN, choices: [{ sceneId: 'forged' }] }

  assert.equal(applyChoice(forged, 'truth'), forged)
})

test('대질 전환은 손상된 과거 선택 기록에서 예외를 던지지 않는다', () => {
  const state = play(Array(18).fill('truth'))
  const forged = { ...state, choices: state.choices.map((item, index) => index === 0 ? null : item) }

  assert.equal(applyChoice(forged, 'truth'), forged)
})

test('상태 전이는 추가 필드와 재계산되지 않은 진행 값을 가진 이력을 거부한다', () => {
  const state = play(['truth', 'lie'])
  const extraField = {
    ...state,
    choices: state.choices.map((item, index) => index === 0 ? { ...item, forged: true } : item),
  }
  const forgedMetric = { ...state, suspicion: state.suspicion + 1 }

  assert.equal(applyChoice(extraField, 'truth'), extraField)
  assert.equal(applyChoice(forgedMetric, 'truth'), forgedMetric)
})

test('상태 전이는 기록된 자기모순 플래그가 이력과 다르면 원본을 보존한다', () => {
  const state = play([...Array(18).fill('truth'), 'lie'])
  const forged = {
    ...state,
    choices: state.choices.map((item, index) => index === 18 ? { ...item, selfContradiction: false } : item),
  }

  assert.equal(state.choices[18].selfContradiction, true)
  assert.equal(applyChoice(forged, 'truth'), forged)
})

test('모순 핀은 손상된 핀 배열과 비정상 심리 축을 그대로 전파하지 않는다', () => {
  const state = play(['truth', 'truth'])
  const clue = state.evidence[1]
  const target = state.testimonies.find((item) => item.id === clue.targetTestimonyId)

  const malformedPins = { ...state, pins: [null] }
  assert.equal(pinContradiction(malformedPins, clue.id, target.id), malformedPins)
  const malformedAxis = { ...state, suspicion: Number.NaN }
  assert.equal(pinContradiction(malformedAxis, clue.id, target.id), malformedAxis)
})

test('상태 전이는 위조된 기존 핀과 핀 카운터 불일치를 전파하지 않는다', () => {
  const state = play(['truth', 'truth'])
  const clue = state.evidence[1]
  const target = state.testimonies.find((item) => item.id === clue.targetTestimonyId)
  const pinned = pinContradiction(state, clue.id, target.id)
  const forgedPin = { ...pinned, pins: [...pinned.pins, { clueId: 'forged-clue', testimonyId: target.id, correct: true }], correctPins: pinned.correctPins + 1 }

  assert.equal(applyChoice(forgedPin, 'truth'), forgedPin)
  assert.equal(pinContradiction(forgedPin, clue.id, target.id), forgedPin)
})

test('외부 선택과 장면 인자는 현재 그래프 경계를 벗어나지 못한다', () => {
  const state = { ...createInitialState(), phase: 'playing' }
  const hostileId = { toString() { throw new Error('coercion should not run') } }

  assert.equal(applyChoice(state, 'toString', scenes[0]), state)
  assert.equal(applyChoice(state, '__proto__', scenes[0]), state)
  assert.equal(applyChoice(state, 'truth', scenes[1]), state)
  assert.equal(applyChoice(state, 'truth', { id: hostileId }), state)
  assert.equal(getScene({ currentSceneId: 'toString', sceneIndex: 0 }), null)
  assert.equal(getScene({ currentSceneId: scenes[1].id, sceneIndex: 0 }), null)
  assert.equal(getScene({ currentSceneId: '__proto__', sceneIndex: 99 }), null)
  assert.equal(getScene({ currentSceneId: hostileId, sceneIndex: 0 }), null)
})

test('장면 재생은 해당 장면 이후에 생성된 핀을 과거 상태에 적용하지 않는다', () => {
  const stateAtScene20 = play(Array(20).fill('truth'))
  const clue = stateAtScene20.evidence[1]
  const target = stateAtScene20.testimonies.find((item) => item.id === clue.targetTestimonyId)
  const pinnedLater = pinContradiction(stateAtScene20, clue.id, target.id)
  const replayed = replayToScene(pinnedLater, 3)

  assert.equal(pinnedLater.pins[0].sceneIndex, 20)
  assert.equal(replayed.sceneIndex, 3)
  assert.equal(replayed.suspicion, 22)
})

test('장면 재생은 핀의 원래 기록 시점과 상태를 보존한다', () => {
  let state = play(['truth', 'truth'])
  const clue = state.evidence[1]
  const target = state.testimonies.find((item) => item.id === clue.targetTestimonyId)
  state = pinContradiction(state, clue.id, target.id)
  state = applyChoice(state, 'truth')

  const replayed = replayToScene(state, 3)

  assert.deepEqual(replayed.pins, state.pins)
  assert.equal(replayed.suspicion, state.suspicion)
  assert.equal(replayed.truthPressure, state.truthPressure)
  assert.deepEqual(replayed.choices, state.choices)
})

test('장면 재생은 손상된 저장 이력을 안전하게 거부한다', () => {
  const state = play(['truth', 'lie', 'evade'])
  const forged = { ...state, choices: state.choices.map((choice, index) => index === 1 ? { ...choice, sceneId: scenes[0].id } : choice) }

  assert.equal(replayToScene(forged, 2), null)
})

test('장면 재생은 현재 저장 지점보다 앞선 장면을 만들어 내지 않는다', () => {
  const state = play(['truth', 'lie', 'evade'])

  assert.equal(replayToScene(state, state.sceneIndex + 1), null)
})

test('모순 핀은 종료 지점이나 위조된 현재 장면에 추가되지 않는다', () => {
  const state = play(['truth', 'truth'])
  const clue = state.evidence[1]
  const target = state.testimonies.find((item) => item.id === clue.targetTestimonyId)

  const forgedCurrentScene = { ...state, currentSceneId: scenes[0].id }
  assert.equal(pinContradiction(forgedCurrentScene, clue.id, target.id), forgedCurrentScene)

  const completed = play(Array(36).fill('truth'))
  const completedClue = completed.evidence[1]
  const completedTarget = completed.testimonies.find((item) => item.id === completedClue.targetTestimonyId)
  const forgedPlaying = { ...completed, phase: 'playing', currentSceneId: scenes.at(-1).id }
  assert.equal(pinContradiction(forgedPlaying, completedClue.id, completedTarget.id), forgedPlaying)
})

test('결말과 해부 투영은 외부의 불완전 입력에서 예외를 던지지 않는다', () => {
  assert.equal(getEnding(null).key, 'witness')
  assert.equal(getAutopsy(null).choiceTotal, 0)
  assert.equal(getAutopsy({ choices: [null], testimonies: [], evidence: [], pins: [] }).choiceTotal, 0)
})

test('공개 결말 API는 위조된 진행 카운터를 결말로 해석하지 않는다', () => {
  assert.equal(getEnding({ selfContradictions: 99, lieCount: 99 }).key, 'witness')
})

test('해부 투영은 모양만 맞춘 위조 기록을 결과 지도에 노출하지 않는다', () => {
  const forged = {
    choices: [{ sceneId: 'act-1-scene-1', sceneIndex: 0, act: 1, choice: 'lie', selfContradiction: false }],
    testimonies: [],
    evidence: [],
    pins: [],
    selfContradictions: 0,
    correctPins: 0,
    incorrectPins: 0,
    truthCount: 0,
    lieCount: 1,
    evadeCount: 0,
  }

  const autopsy = getAutopsy(forged)

  assert.equal(autopsy.choiceTotal, 0)
  assert.equal(autopsy.lieNodes.length, 0)
})

test('순환 참조가 섞인 선택·진술·단서 입력도 해부와 저장 경계를 넘지 못한다', () => {
  const state = play(['truth', 'truth'])
  const cases = [
    ['choice', (candidate) => {
      candidate.choices[0].extra = candidate.choices[0]
    }],
    ['tell', (candidate) => {
      const tell = candidate.testimonies[1].tell
      tell.extra = tell
    }],
    ['clue', (candidate) => {
      candidate.evidence[1].extra = candidate.evidence[1]
    }],
  ]

  for (const [kind, corrupt] of cases) {
    const candidate = structuredClone(state)
    corrupt(candidate)
    assert.doesNotThrow(() => getAutopsy(candidate), kind)
    assert.equal(getAutopsy(candidate).choiceTotal, 0, kind)
    assert.doesNotThrow(() => saveState(candidate, memoryStorage()), kind)
    assert.equal(saveState(candidate, memoryStorage()), false, kind)
  }
})

test('고정된 무작위 선택과 핀 경로는 모든 재생 지점의 상태 불변식을 지킨다', () => {
  let seed = 0x1badb002
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 0x100000000
  }
  const replayTargets = [0, 1, 5, 6, 17, 18, 35]

  for (let run = 0; run < 24; run += 1) {
    let state = { ...createInitialState(), phase: 'playing' }
    for (let index = 0; index < scenes.length; index += 1) {
      state = applyChoice(state, ['truth', 'lie', 'evade'][Math.floor(random() * 3)])
      const clue = state.evidence.at(-1)
      if (state.phase === 'playing' && clue?.targetTestimonyId && random() < 0.65) {
        const npcLines = state.testimonies.filter((item) => item.type === 'npc')
        const testimonyId = random() < 0.7
          ? clue.targetTestimonyId
          : npcLines[Math.floor(random() * npcLines.length)].id
        state = pinContradiction(state, clue.id, testimonyId)
      }
    }

    assert.equal(saveState(state, memoryStorage()), true)
    for (const target of replayTargets) {
      const replayed = replayToScene(state, target)
      assert.ok(replayed, `run ${run} scene ${target}`)
      assert.equal(saveState(replayed, memoryStorage()), true, `run ${run} scene ${target}`)
    }
  }
})

test('복원 불가능한 상태는 저장 성공으로 보고하지 않는다', () => {
  const storage = memoryStorage()
  const state = { ...createInitialState(), phase: 'playing' }

  assert.equal(saveState(state, storage), true)
  assert.equal(saveState({ ...state, choices: [{ sceneId: 'forged' }] }, storage), false)
  const loaded = loadState(storage)
  assert.deepEqual({ ...loaded, savedAt: null }, { ...state, savedAt: null })
})

test('동시 플레이 스트레스에서도 상태 전이와 배열이 서로 격리된다', async () => {
  const run = async (offset) => {
    let state = { ...createInitialState(), phase: 'playing' }
    for (let index = 0; index < scenes.length; index += 1) {
      state = applyChoice(state, ['truth', 'lie', 'evade'][(index + offset) % 3], getScene(state))
      if (index % 6 === 0) await Promise.resolve()
    }
    return state
  }

  const states = await Promise.all(Array.from({ length: 512 }, (_, index) => run(index)))
  assert.ok(states.every((state) => state.phase === 'result'))
  assert.ok(states.every((state) => state.choices.length === scenes.length && state.testimonies.length === scenes.length * 2))
  states[0].choices[0].choice = 'tampered'
  assert.notEqual(states[1].choices[0].choice, 'tampered')
})

test('저장 검증은 순서가 바뀌거나 중복된 기록을 유효한 진행으로 받아들이지 않는다', () => {
  const storage = memoryStorage()
  const state = play(['truth', 'lie', 'evade'])

  const duplicateChoice = JSON.parse(JSON.stringify(state))
  duplicateChoice.choices[1] = { ...duplicateChoice.choices[0] }
  saveState(duplicateChoice, storage)
  assert.equal(loadState(storage), null)

  const reorderedTestimonies = JSON.parse(JSON.stringify(state))
  ;[reorderedTestimonies.testimonies[0], reorderedTestimonies.testimonies[1]] = [reorderedTestimonies.testimonies[1], reorderedTestimonies.testimonies[0]]
  saveState(reorderedTestimonies, storage)
  assert.equal(loadState(storage), null)
})

test('저장 검증은 같은 단서에 두 번 꽂은 모순 핀을 거부한다', () => {
  const storage = memoryStorage()
  const state = play(['truth', 'truth'])
  const clue = state.evidence[1]
  const target = state.testimonies.find((item) => item.id === clue.targetTestimonyId)
  const pinned = pinContradiction(state, clue.id, target.id)
  const duplicatePin = JSON.parse(JSON.stringify(pinned))
  duplicatePin.pins.push({ ...duplicatePin.pins[0] })
  duplicatePin.correctPins += 1

  saveState(duplicatePin, storage)
  assert.equal(loadState(storage), null)
})

test('부분 저장과 재시도는 마지막 정상 스냅샷을 보존하고 최신 상태로 복구한다', () => {
  const values = new Map()
  let writeCount = 0
  let failOnWrite = null
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      writeCount += 1
      if (writeCount === failOnWrite) {
        values.set(key, value.slice(0, 9))
        throw new Error('simulated partial write')
      }
      values.set(key, value)
    },
    removeItem: (key) => values.delete(key),
  }
  const first = play(['truth'])
  const second = play(['truth', 'lie'])

  assert.equal(saveState(first, storage), true)
  failOnWrite = writeCount + 1
  assert.equal(saveState(second, storage), false)
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...first, savedAt: null })

  failOnWrite = null
  assert.equal(saveState(second, storage), true)
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...second, savedAt: null })
})

test('primary 쓰기가 유효한 오염 스냅샷으로 끝나도 backup 스냅샷으로 복구한다', () => {
  const values = new Map()
  let corruptPrimaryOnNextWrite = false
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      if (key === SAVE_KEY && corruptPrimaryOnNextWrite) {
        values.set(key, JSON.stringify({ ...play(['truth', 'lie', 'evade']), savedAt: '2026-01-01T00:00:00.000Z' }))
        corruptPrimaryOnNextWrite = false
        throw new Error('simulated valid partial overwrite')
      }
      values.set(key, value)
    },
    removeItem: (key) => values.delete(key),
  }
  const first = play(['truth'])
  const second = play(['truth', 'lie'])

  assert.equal(saveState(first, storage), true)
  corruptPrimaryOnNextWrite = true
  assert.equal(saveState(second, storage), false)
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...first, savedAt: null })
})

test('백업 슬롯의 부분 기록은 검증된 주 슬롯의 저장 성공을 가리지 않는다', () => {
  const values = new Map()
  let writeCount = 0
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      writeCount += 1
      if (writeCount === 4) {
        values.set(key, value.slice(0, 9))
        throw new Error('simulated backup partial write')
      }
      values.set(key, value)
    },
    removeItem: (key) => values.delete(key),
  }
  const first = play(['truth'])
  const second = play(['truth', 'lie'])

  assert.equal(saveState(first, storage), true)
  assert.equal(saveState(second, storage), true)
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...second, savedAt: null })
})

test('백업 슬롯을 갱신할 수 없으면 저장 성공으로 보고하지 않는다', () => {
  const storage = memoryStorage()
  const first = play(['truth'])
  const second = play(['truth', 'lie'])
  assert.equal(saveState(first, storage), true)
  const backupKey = `${SAVE_KEY}-backup`
  const failingStorage = {
    getItem: (key) => storage.getItem(key),
    setItem: (key, value) => {
      if (key === backupKey) throw new Error('backup unavailable')
      storage.setItem(key, value)
    },
    removeItem: (key) => storage.removeItem(key),
  }

  assert.equal(saveState(second, failingStorage), false)
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...second, savedAt: null })
  assert.equal(JSON.parse(storage.getItem(backupKey)).sceneIndex, first.sceneIndex)
})

test('백업 슬롯 복구가 다시 실패해도 최신 주 슬롯을 유지하고 다음 저장에서 재생한다', () => {
  const values = new Map()
  let writeCount = 0
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      writeCount += 1
      if ([4, 5, 6, 7].includes(writeCount)) {
        values.set(key, value.slice(0, 9))
        throw new Error('simulated repeated slot crash')
      }
      values.set(key, value)
    },
    removeItem: (key) => values.delete(key),
  }
  const first = play(['truth'])
  const second = play(['truth', 'lie'])

  assert.equal(saveState(first, storage), true)
  assert.equal(saveState(second, storage), false)
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...second, savedAt: null })
  assert.equal(saveState(second, storage), false)
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...second, savedAt: null })
  assert.equal(saveState(second, storage), true)
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...second, savedAt: null })
})

test('주 슬롯 커밋 뒤 백업 갱신 전에 중단되어도 다음 주 슬롯 실패가 구형 백업으로 되돌리지 않는다', () => {
  const storage = memoryStorage()
  const first = play(['truth'])
  const second = play(['truth', 'lie'])

  assert.equal(saveState(first, storage), true)
  storage.setItem(SAVE_KEY, JSON.stringify({ ...second, savedAt: '2099-01-01T00:00:00.000Z' }))

  let failPrimary = true
  const failingStorage = {
    getItem: (key) => storage.getItem(key),
    setItem: (key, value) => {
      if (key === SAVE_KEY && failPrimary) {
        failPrimary = false
        throw new Error('simulated transient primary failure')
      }
      storage.setItem(key, value)
    },
    removeItem: (key) => storage.removeItem(key),
  }

  assert.equal(saveState(second, failingStorage), false)
  assert.deepEqual({ ...loadState(failingStorage), savedAt: null }, { ...second, savedAt: null })
})

test('재기동 시 손상된 주 슬롯을 유효한 백업으로 복원하고 같은 저장을 반복해도 상태를 바꾸지 않는다', () => {
  const storage = memoryStorage()
  const state = play(['truth', 'lie'])
  assert.equal(saveState(state, storage), true)
  storage.setItem(SAVE_KEY, '{partial')

  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...state, savedAt: null })
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...state, savedAt: null })
  assert.deepEqual(JSON.parse(storage.getItem(SAVE_KEY)), JSON.parse(storage.getItem(`${SAVE_KEY}-backup`)))
})

test('완전한 기록 뒤 예외가 나도 저장 결과를 검증하고 같은 저장을 재생할 수 있다', () => {
  const values = new Map()
  let writeCount = 0
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      writeCount += 1
      values.set(key, value)
      if (writeCount === 3) throw new Error('simulated post-commit failure')
    },
    removeItem: (key) => values.delete(key),
  }
  const state = play(['truth', 'lie'])

  assert.equal(saveState(state, storage), true)
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...state, savedAt: null })
  assert.equal(saveState(state, storage), true)
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...state, savedAt: null })
})

test('유효한 백업이 더 최신처럼 보여도 커밋된 주 슬롯을 재생하지 않는다', () => {
  const storage = memoryStorage()
  const first = play(['truth'])
  const newerBackup = { ...play(['truth', 'lie']), savedAt: '2099-01-01T00:00:00.000Z' }

  assert.equal(saveState(first, storage), true)
  storage.setItem(`${SAVE_KEY}-backup`, JSON.stringify(newerBackup))
  assert.deepEqual({ ...loadState(storage), savedAt: null }, { ...first, savedAt: null })
})

test('리셋은 주 슬롯과 백업 슬롯을 함께 비운다', () => {
  const storage = memoryStorage()
  assert.equal(saveState(play(['truth']), storage), true)
  assert.equal(clearSavedState(storage), true)
  assert.equal(loadState(storage), null)
})

test('저장소가 삭제를 조용히 무시하면 리셋 성공으로 보고하지 않는다', () => {
  const storage = {
    getItem: () => JSON.stringify(play(['truth'])),
    setItem() {},
    removeItem() {},
  }

  assert.equal(clearSavedState(storage), false)
})

test('throwing proxy 입력은 저장·재생·해부 경계를 통과하며 예외를 던지지 않는다', () => {
  const hostile = new Proxy({}, {
    get() {
      throw new Error('hostile state access')
    },
    ownKeys() {
      throw new Error('hostile state enumeration')
    },
  })
  const storage = memoryStorage()

  assert.doesNotThrow(() => saveState(hostile, storage))
  assert.equal(saveState(hostile, storage), false)
  assert.doesNotThrow(() => replayToScene(hostile, 0))
  assert.equal(replayToScene(hostile, 0), null)
  assert.doesNotThrow(() => getAutopsy(hostile))
  assert.equal(getAutopsy(hostile).choiceTotal, 0)
})

test('공개 상태 전이·장면·대질 API는 적대적 getter 입력을 안전하게 흡수한다', () => {
  const hostile = new Proxy({}, {
    get() {
      throw new Error('hostile getter')
    },
    ownKeys() {
      throw new Error('hostile keys')
    },
  })

  assert.doesNotThrow(() => getScene(hostile))
  assert.equal(getScene(hostile), null)
  assert.doesNotThrow(() => applyChoice(hostile, 'truth'))
  assert.equal(applyChoice(hostile, 'truth'), hostile)
  assert.doesNotThrow(() => pinContradiction(hostile, 'act-1-scene-1-clue', 'act-1-scene-1-npc'))
  assert.equal(pinContradiction(hostile, 'act-1-scene-1-clue', 'act-1-scene-1-npc'), hostile)
  assert.doesNotThrow(() => getCrossActCallback(hostile))
  assert.equal(getCrossActCallback(hostile), null)
})

test('고동시성 재생은 상태 격리와 메모리 상한을 유지한다', async () => {
  const run = async (offset) => {
    let state = { ...createInitialState(), phase: 'playing' }
    for (let index = 0; index < scenes.length; index += 1) {
      state = applyChoice(state, ['truth', 'lie', 'evade'][(index + offset) % 3])
      if (index % 6 === 0) await Promise.resolve()
    }
    return { state }
  }
  const before = process.memoryUsage().heapUsed
  const results = await Promise.all(Array.from({ length: 256 }, (_, index) => run(index)))
  const heapGrowth = process.memoryUsage().heapUsed - before
  const serializedSize = Buffer.byteLength(JSON.stringify(results[0].state))

  assert.ok(results.every(({ state }) => state.phase === 'result' && state.choices.length === 36 && state.testimonies.length === 72))
  assert.ok(serializedSize < 64 * 1024, `single state grew to ${serializedSize} bytes`)
  assert.ok(heapGrowth < 128 * 1024 * 1024, `stress heap growth ${heapGrowth} bytes exceeded ceiling`)
  results[0].state.choices[0].choice = 'tampered'
  assert.notEqual(results[1].state.choices[0].choice, 'tampered')
})

test('저장소가 없으면 리셋 성공으로 보고하지 않는다', () => {
  assert.equal(clearSavedState(null), false)
})
