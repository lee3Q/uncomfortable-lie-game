import { acts } from './scenes.js'

export const SAVE_KEY = 'uncomfortable-lie-game-save-v3'
const BACKUP_SAVE_KEY = `${SAVE_KEY}-backup`
const MAX_SAVE_LENGTH = 128 * 1024

const choiceLabels = Object.freeze({ truth: '진실', lie: '거짓말', evade: '회피' })



function makeScene(row, actIndex, sceneIndex, act) {
  const [place, speaker, prompt, truth, lie, evade, clue, crossExamines] = row
  const id = `act-${actIndex + 1}-scene-${sceneIndex + 1}`
  const previous = sceneIndex > 0 ? `act-${actIndex + 1}-scene-${sceneIndex}` : actIndex > 0 ? `act-${actIndex}-scene-6` : null
  return {
    id,
    index: actIndex * 6 + sceneIndex,
    act: actIndex + 1,
    actTitle: act.title,
    actSubtitle: act.subtitle,
    place,
    speaker,
    prompt,
    npcLineId: `${id}-npc`,
    npcLine: `${speaker}의 질문: ${prompt}`,
    clue: {
      id: `${id}-clue`,
      label: `현장 기록 ${String(actIndex * 6 + sceneIndex + 1).padStart(2, '0')}`,
      body: clue,
      targetTestimonyId: previous ? `${previous}-npc` : null,
      accuracy: previous ? 'contradiction' : 'context',
    },
    crossExamines: crossExamines ? `act-${Math.floor(crossExamines / 6) + 1}-scene-${(crossExamines % 6) + 1}` : null,
    choices: [
      { id: 'truth', label: choiceLabels.truth, text: truth, tone: 'honest' },
      { id: 'lie', label: choiceLabels.lie, text: lie, tone: 'cover' },
      { id: 'evade', label: choiceLabels.evade, text: evade, tone: 'deflect' },
    ],
    nextId: actIndex === acts.length - 1 && sceneIndex === 5 ? null : `act-${sceneIndex === 5 ? actIndex + 2 : actIndex + 1}-scene-${sceneIndex === 5 ? 1 : sceneIndex + 2}`,
  }
}
export const scenes = acts.flatMap((act, actIndex) => act.rows.map((row, sceneIndex) => makeScene(row, actIndex, sceneIndex, act)))
for (const scene of scenes) {
  Object.freeze(scene.choices)
  for (const choice of scene.choices) Object.freeze(choice)
  Object.freeze(scene.clue)
  Object.freeze(scene)
}
Object.freeze(scenes)
export const sceneMap = Object.freeze(Object.assign(Object.create(null), Object.fromEntries(scenes.map((scene) => [scene.id, scene]))))
const clueMap = Object.freeze(Object.assign(Object.create(null), Object.fromEntries(scenes.map((scene) => [scene.clue.id, scene.clue]))))

function lieTestimoniesFor(state, endExclusive = state?.testimonies?.length) {
  if (!isRecord(state) || !Array.isArray(state.testimonies)) return []
  const lies = []
  const sceneLimit = Math.min(Math.floor(endExclusive / 2), scenes.length)
  for (let sceneIndex = 0; sceneIndex < sceneLimit; sceneIndex += 1) {
    const item = state.testimonies[sceneIndex * 2 + 1]
    if (!isRecord(item) || item.type !== 'player' || item.choice !== 'lie' || !Number.isInteger(item.sceneIndex) || item.sceneIndex < 0 || item.sceneIndex >= 18) continue
    const scene = scenes[item.sceneIndex]
    const playerChoice = scene?.choices.find((choice) => choice.id === item.choice)
    if (scene && playerChoice && item.id === `${scene.id}-player` && item.sceneId === scene.id && item.speaker === '나' && item.line === playerChoice.text) lies.push(item)
  }
  return lies
}

function callbackSourceFor(state, canonicalScene) {
  if (!canonicalScene || canonicalScene.act < 4 || !Array.isArray(state?.testimonies)) return null
  const lies = lieTestimoniesFor(state, canonicalScene.index * 2)
  if (lies.length === 0) return null
  const linkedSource = canonicalScene.crossExamines
    ? lies.find((item) => item.sceneId === canonicalScene.crossExamines)
    : null
  const source = linkedSource || lies[(canonicalScene.index - 18) % lies.length]
  const sourceScene = sceneMap[source.sceneId]
  return sourceScene ? { source, sourceScene } : null
}

function callbackChoicesFor(sourceLine) {
  return [
    { id: 'truth', label: '기록을 인정한다', text: `“${sourceLine}”을 유지하고, 확인할 수 있는 부분부터 설명한다.` },
    { id: 'lie', label: '세부를 다시 바꾼다', text: '기억의 빈틈을 새 문장으로 덮어 둔다.' },
    { id: 'evade', label: '질문을 되돌린다', text: '기록의 주어를 지우고 다른 사람의 순서를 묻는다.' },
  ]
}

function choiceDefinitionFor(state, canonicalScene, choice) {
  const callbackSource = callbackSourceFor(state, canonicalScene)
  const choices = callbackSource ? callbackChoicesFor(callbackSource.source.line) : canonicalScene?.choices
  return choices?.find((candidate) => candidate.id === choice) || null
}

function getCrossActCallbackUnsafe(state, scene = getScene(state)) {
  const canonicalScene = isRecord(scene) && typeof scene.id === 'string' && Object.hasOwn(sceneMap, scene.id) ? sceneMap[scene.id] : null
  if (!canonicalScene || state?.phase !== 'playing' || canonicalScene.id !== state?.currentSceneId || canonicalScene.index !== state?.sceneIndex || canonicalScene.act < 4) return null
  if (!isSafelyValidSavedState(state)) return null
  const callbackSource = callbackSourceFor(state, canonicalScene)
  if (!callbackSource) return null
  const { source, sourceScene } = callbackSource
  return {
    sourceSceneId: source.sceneId,
    sourceSceneIndex: source.sceneIndex,
    sourceSpeaker: sourceScene.speaker,
    quote: source.line,
    discrepancy: sourceScene.clue.body,
    prompt: `${canonicalScene.speaker}가 네 기록을 펼친다. “${source.line}”라고 했지. 그런데 ${sourceScene.place}의 기록은 서로 다른 순서를 말하고 있어.`,
    choices: callbackChoicesFor(source.line),
  }
}

export function getCrossActCallback(state, scene = getScene(state)) {
  try {
    return getCrossActCallbackUnsafe(state, scene)
  } catch {
    return null
  }
}

export const endings = {
  clear: { key: 'clear', title: '기록된 진실', tone: 'good', text: '너는 모든 사실을 소유하지 못했지만, 확인할 수 있는 것과 감당해야 할 것을 구분했다. 누군가의 신뢰는 완벽한 대답보다 정확한 기록에서 시작된다.' },
  confession: { key: 'confession', title: '늦은 자백', tone: 'warm', text: '몇 번의 거짓말 뒤에 도착한 진실은 늦었지만, 늦었다는 사실까지 숨기지 않았다. 방 안의 사람들은 처음으로 네 문장을 끝까지 들었다.' },
  exposed: { key: 'exposed', title: '문장 사이의 들통', tone: 'danger', text: '서로 다른 순간에 한 말들이 한 자리에 겹쳤다. 상대는 네가 숨긴 사건보다, 스스로 만든 이야기의 균열을 먼저 보았다.' },
  fracture: { key: 'fracture', title: '먼저 무너진 평정', tone: 'warn', text: '압박을 견디려 할수록 몸이 먼저 답했다. 시선, 호흡, 너무 빠른 대답이 말보다 오래 남아 관계의 표면을 갈랐다.' },
  silence: { key: 'silence', title: '아무도 답하지 않은 밤', tone: 'quiet', text: '회피는 시간을 벌어 주었지만, 그 시간은 누구의 편도 아니었다. 문이 열릴 때까지 남은 것은 말하지 않은 문장들뿐이다.' },
  witness: { key: 'witness', title: '불편한 증인', tone: 'neutral', text: '너는 진실과 거짓말 어느 쪽에도 완전히 기대지 않았다. 대신 서로의 흔적을 들여다본 증인이 되어, 다음 질문을 남겼다.' },
}

export function createInitialState() {
  return {
    phase: 'start',
    sceneIndex: 0,
    currentSceneId: scenes[0].id,
    suspicion: 34,
    composure: 68,
    trust: 58,
    truthPressure: 28,
    choices: [],
    testimonies: [],
    evidence: [],
    pins: [],
    correctPins: 0,
    incorrectPins: 0,
    selfContradictions: 0,
    truthCount: 0,
    lieCount: 0,
    evadeCount: 0,
    lateTruthCount: 0,
    savedAt: null,
  }
}

const deltas = Object.freeze(Object.assign(Object.create(null), {
  truth: { suspicion: -4, composure: -4, trust: 6, truthPressure: -2 },
  lie: { suspicion: 8, composure: 3, trust: -7, truthPressure: 7 },
  evade: { suspicion: 4, composure: -2, trust: -4, truthPressure: 4 },
}))

const clamp = (value) => Math.max(0, Math.min(100, value))

function addTelltale(choice, scene) {
  const tells = {
    truth: { hesitation: 1.8, gaze: '잠시 아래를 보지만 다시 맞춘다', wording: '구체적인 시각을 덧붙였다' },
    lie: { hesitation: 0.4, gaze: '질문자의 왼쪽 어깨를 본다', wording: '문장을 짧게 잘랐다' },
    evade: { hesitation: 2.6, gaze: '창가 쪽으로 시선을 옮긴다', wording: '주어를 지우고 질문을 되돌렸다' },
  }
  return { ...tells[choice], sceneId: scene.id }
}

function cloneStateHistory(state) {
  return {
    choices: state.choices.map((item) => ({ ...item })),
    testimonies: state.testimonies.map((item) => item.type === 'player' ? { ...item, tell: { ...item.tell } } : { ...item }),
    evidence: state.evidence.map((item) => ({ ...item })),
    pins: state.pins.map((item) => ({ ...item })),
  }
}

function getSceneUnsafe(state) {
  if (!isRecord(state)) return null
  const sceneById = typeof state.currentSceneId === 'string' && Object.hasOwn(sceneMap, state.currentSceneId) ? sceneMap[state.currentSceneId] : null
  if (sceneById?.index === state.sceneIndex) return sceneById
  if (Object.hasOwn(state, 'currentSceneId')) return null
  return Number.isInteger(state.sceneIndex) && state.sceneIndex >= 0 && state.sceneIndex < scenes.length ? scenes[state.sceneIndex] : null
}

export function getScene(state) {
  try {
    return getSceneUnsafe(state)
  } catch {
    return null
  }
}

function applyChoiceUnsafe(state, choice, scene = getScene(state)) {
  if (!isRecord(state) || state.phase !== 'playing' || !Number.isInteger(state.sceneIndex) || state.sceneIndex < 0 || state.sceneIndex >= scenes.length || !Array.isArray(state.choices) || state.choices.length !== state.sceneIndex || !Array.isArray(state.testimonies) || state.testimonies.length !== state.sceneIndex * 2 || !Array.isArray(state.evidence) || state.evidence.length !== state.sceneIndex || !Array.isArray(state.pins)) return state
  if (!state.choices.every(isRecord) || !state.testimonies.every(isRecord) || !state.evidence.every(isRecord) || !state.pins.every(isRecord)) return state
  if (!isCanonicalHistory(state)) return state
  if (!isCanonicalPins(state)) return state
  if (!hasCanonicalProgress(state)) return state
  if (!['suspicion', 'composure', 'trust', 'truthPressure'].every((field) => isFiniteNumber(state[field]) && state[field] >= 0 && state[field] <= 100)) return state
  if (!['correctPins', 'incorrectPins', 'selfContradictions', 'truthCount', 'lieCount', 'evadeCount', 'lateTruthCount'].every((field) => Number.isInteger(state[field]) && state[field] >= 0)) return state
  if (typeof choice !== 'string' || !Object.hasOwn(deltas, choice)) return state
  const canonicalScene = isRecord(scene) && typeof scene.id === 'string' && Object.hasOwn(sceneMap, scene.id) ? sceneMap[scene.id] : null
  if (!canonicalScene || canonicalScene.id !== state.currentSceneId || canonicalScene.index !== state.sceneIndex) return state
  const delta = deltas[choice]
  const previousScene = canonicalScene.crossExamines ? sceneMap[canonicalScene.crossExamines] : null
  const previousChoice = previousScene ? state.choices[previousScene.index] : null
  const selfContradiction = Boolean(previousChoice && previousChoice.choice !== choice)
  const nextId = canonicalScene.nextId
  const nextIndex = canonicalScene.index + 1
  const nextScene = nextId ? sceneMap[nextId] : null
  const playerChoice = choiceDefinitionFor(state, canonicalScene, choice)
  if (!playerChoice) return state
  const playerTestimony = {
    id: `${canonicalScene.id}-player`,
    type: 'player',
    sceneId: canonicalScene.id,
    sceneIndex: canonicalScene.index,
    speaker: '나',
    line: playerChoice.text,
    choice,
    tell: addTelltale(choice, canonicalScene),
  }
  const npcTestimony = {
    id: canonicalScene.npcLineId,
    type: 'npc',
    sceneId: canonicalScene.id,
    sceneIndex: canonicalScene.index,
    speaker: canonicalScene.speaker,
    line: canonicalScene.npcLine,
  }
  const history = cloneStateHistory(state)
  return {
    ...state,
    phase: nextScene ? 'playing' : 'result',
    sceneIndex: nextIndex,
    currentSceneId: nextId,
    suspicion: clamp(state.suspicion + delta.suspicion + (selfContradiction ? 9 : 0)),
    composure: clamp(state.composure + delta.composure - (selfContradiction ? 11 : 0)),
    trust: clamp(state.trust + delta.trust - (selfContradiction ? 8 : 0)),
    truthPressure: clamp(state.truthPressure + delta.truthPressure + (selfContradiction ? 9 : 0)),
    choices: [...history.choices, { sceneId: canonicalScene.id, sceneIndex: canonicalScene.index, choice, act: canonicalScene.act, selfContradiction }],
    testimonies: [...history.testimonies, npcTestimony, playerTestimony],
    evidence: [...history.evidence, { ...canonicalScene.clue }],
    pins: history.pins,
    selfContradictions: state.selfContradictions + (selfContradiction ? 1 : 0),
    truthCount: state.truthCount + (choice === 'truth' ? 1 : 0),
    lieCount: state.lieCount + (choice === 'lie' ? 1 : 0),
    evadeCount: state.evadeCount + (choice === 'evade' ? 1 : 0),
    lateTruthCount: state.lateTruthCount + (choice === 'truth' && canonicalScene.act >= 5 ? 1 : 0),
  }
}

export function applyChoice(state, choice, scene = getScene(state)) {
  try {
    return applyChoiceUnsafe(state, choice, scene)
  } catch {
    return state
  }
}

function pinContradictionUnsafe(state, clueId, testimonyId) {
  if (!isRecord(state) || state.phase !== 'playing' || !Number.isInteger(state.sceneIndex) || state.sceneIndex < 0 || state.sceneIndex >= scenes.length || !Array.isArray(state.evidence) || state.evidence.length !== state.sceneIndex || !Array.isArray(state.testimonies) || state.testimonies.length !== state.sceneIndex * 2 || !Array.isArray(state.pins)) return state
  if (typeof state.currentSceneId !== 'string' || !Object.hasOwn(sceneMap, state.currentSceneId) || sceneMap[state.currentSceneId].index !== state.sceneIndex) return state
  if (!state.evidence.every(isRecord) || !state.testimonies.every(isRecord) || !state.pins.every(isRecord)) return state
  if (!isCanonicalHistory(state)) return state
  if (!isCanonicalPins(state)) return state
  if (!hasCanonicalProgress(state)) return state
  if (!['suspicion', 'truthPressure'].every((field) => isFiniteNumber(state[field]) && state[field] >= 0 && state[field] <= 100)) return state
  if (!['correctPins', 'incorrectPins'].every((field) => Number.isInteger(state[field]) && state[field] >= 0)) return state
  if (typeof clueId !== 'string' || typeof testimonyId !== 'string') return state
  const clue = state.evidence.find((item) => item.id === clueId)
  const testimony = state.testimonies.find((item) => item.id === testimonyId)
  const canonicalClue = Object.hasOwn(clueMap, clueId) ? clueMap[clueId] : null
  const clueIndex = canonicalClue ? scenes.findIndex((scene) => scene.clue.id === clueId) : -1
  const testimonyScene = isRecord(testimony) && Object.hasOwn(sceneMap, testimony.sceneId) ? sceneMap[testimony.sceneId] : null
  const canonicalTestimony = testimonyScene && testimony.type === 'npc' && testimony.id === testimonyScene.npcLineId && testimony.sceneIndex === testimonyScene.index && testimony.speaker === testimonyScene.speaker && testimony.line === testimonyScene.npcLine && testimonyScene.index < state.sceneIndex
  if (!clue || !canonicalClue || clueIndex < 0 || clueIndex >= state.sceneIndex || !sameClue(clue, canonicalClue) || !clue.targetTestimonyId || !canonicalTestimony || state.pins.some((pin) => pin.clueId === clueId)) return state
  const correct = clue.targetTestimonyId === testimonyId
  const history = cloneStateHistory(state)
  return {
    ...state,
    ...history,
    pins: [...history.pins, { clueId, testimonyId, correct, sceneIndex: state.sceneIndex }],
    correctPins: state.correctPins + (correct ? 1 : 0),
    incorrectPins: state.incorrectPins + (correct ? 0 : 1),
    suspicion: clamp(state.suspicion + (correct ? -2 : 3)),
    truthPressure: clamp(state.truthPressure + (correct ? -2 : 2)),
  }
}

export function pinContradiction(state, clueId, testimonyId) {
  try {
    return pinContradictionUnsafe(state, clueId, testimonyId)
  } catch {
    return state
  }
}

function replayToSceneUnsafe(state, sceneIndex) {
  if (!isSafelyValidSavedState(state) || !Number.isInteger(sceneIndex) || sceneIndex < 0 || sceneIndex >= scenes.length) return null
  if (sceneIndex > state.sceneIndex) return null
  let next = { ...createInitialState(), phase: 'playing' }
  for (const choice of state.choices.slice(0, sceneIndex)) {
    next = applyChoice(next, choice.choice)
    for (const pin of state.pins) {
      const clueIndex = state.evidence.findIndex((clue) => clue.id === pin.clueId)
      if (pin.sceneIndex === next.sceneIndex && clueIndex >= 0 && clueIndex < next.sceneIndex) next = pinContradiction(next, pin.clueId, pin.testimonyId)
    }
  }
  return next
}

export function replayToScene(state, sceneIndex) {
  try {
    return replayToSceneUnsafe(state, sceneIndex)
  } catch {
    return null
  }
}

function getEndingUnsafe(state) {
  if (!isRecord(state)) return endings.witness
  if (state.selfContradictions >= 5 || state.lieCount >= 22) return endings.exposed
  if (state.evadeCount >= 24) return endings.silence
  if (state.lateTruthCount >= 4 && state.lieCount >= 8 && state.lieCount < 22 && state.truthPressure >= 55) return endings.confession
  if (state.truthCount >= 28 && state.correctPins >= 8 && state.selfContradictions <= 1) return endings.clear
  if (state.composure <= 20 && state.trust <= 38) return endings.fracture
  return endings.witness
}

export function getEnding(state) {
  try {
    return isSafelyValidSavedState(state) ? getEndingUnsafe(state) : endings.witness
  } catch {
    return endings.witness
  }
}

function getAutopsyUnsafe(state) {
  if (!isSafelyValidSavedState(state)) state = createInitialState()
  const ending = getEndingUnsafe(state)
  const choiceTotal = state.choices.length || 1
  const accuracyTotal = state.correctPins + state.incorrectPins
  const lieNodes = state.choices
    .filter((choice) => choice.choice === 'lie')
    .map((choice) => {
      const testimony = state.testimonies.find((item) => item.id === `${choice.sceneId}-player`)
      return {
        id: choice.sceneId,
        sceneId: choice.sceneId,
        sceneIndex: choice.sceneIndex,
        act: choice.act,
        line: testimony?.line || '',
        selfContradiction: choice.selfContradiction,
      }
    })
  const pinNodes = state.pins.map((pin) => {
    const clue = state.evidence.find((item) => item.id === pin.clueId)
    const sourceScene = clue ? sceneMap[clue.id.replace('-clue', '')] : null
    return {
      ...pin,
      sceneId: sourceScene?.id || null,
      sceneIndex: sourceScene?.index ?? null,
      label: clue?.label || '기록되지 않은 단서',
    }
  })
  const actBranches = Array.from({ length: 6 }, (_, index) => {
    const actChoices = state.choices.filter((choice) => choice.act === index + 1)
    return {
      act: index + 1,
      title: scenes[index * 6].actTitle,
      truth: actChoices.filter((choice) => choice.choice === 'truth').length,
      lie: actChoices.filter((choice) => choice.choice === 'lie').length,
      evade: actChoices.filter((choice) => choice.choice === 'evade').length,
    }
  })
  return {
    ending,
    choiceTotal: state.choices.length,
    truthRatio: Math.round((state.truthCount / choiceTotal) * 100),
    lieRatio: Math.round((state.lieCount / choiceTotal) * 100),
    evadeRatio: Math.round((state.evadeCount / choiceTotal) * 100),
    pinAccuracy: accuracyTotal ? Math.round((state.correctPins / accuracyTotal) * 100) : 0,
    selfContradictions: state.selfContradictions,
    lieNodes,
    pinNodes,
    actBranches,
    replayPoints: lieNodes.map((node) => ({ sceneId: node.sceneId, sceneIndex: node.sceneIndex, label: `SCENE ${String(node.sceneIndex + 1).padStart(2, '0')} 다시 보기` })),
    branchMap: [
      { label: '진실을 선택한 횟수', value: state.truthCount, tone: 'good' },
      { label: '거짓말을 선택한 횟수', value: state.lieCount, tone: 'danger' },
      { label: '회피를 선택한 횟수', value: state.evadeCount, tone: 'warn' },
      { label: '정확히 핀 모순', value: state.correctPins, tone: 'blue' },
    ],
  }
}

export function getAutopsy(state) {
  try {
    return getAutopsyUnsafe(state)
  } catch {
    return getAutopsyUnsafe(createInitialState())
  }
}

function getStorage() {
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value)
}

function hasExactKeys(value, keys) {
  return isRecord(value) && Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key))
}

function sameClue(value, expected) {
  return hasExactKeys(value, ['id', 'label', 'body', 'targetTestimonyId', 'accuracy'])
    && value.id === expected.id
    && value.label === expected.label
    && value.body === expected.body
    && value.targetTestimonyId === expected.targetTestimonyId
    && value.accuracy === expected.accuracy
}

function sameTell(value, expected) {
  return hasExactKeys(value, ['hesitation', 'gaze', 'wording', 'sceneId'])
    && value.hesitation === expected.hesitation
    && value.gaze === expected.gaze
    && value.wording === expected.wording
    && value.sceneId === expected.sceneId
}

function sameChoice(value, expected) {
  return hasExactKeys(value, ['sceneId', 'sceneIndex', 'choice', 'act', 'selfContradiction'])
    && value.sceneId === expected.sceneId
    && value.sceneIndex === expected.sceneIndex
    && value.choice === expected.choice
    && value.act === expected.act
    && value.selfContradiction === expected.selfContradiction
}

function sameTestimony(value, expected) {
  return value.type === 'player'
    ? hasExactKeys(value, ['id', 'type', 'sceneId', 'sceneIndex', 'speaker', 'line', 'choice', 'tell'])
      && value.id === expected.id
      && value.type === expected.type
      && value.sceneId === expected.sceneId
      && value.sceneIndex === expected.sceneIndex
      && value.speaker === expected.speaker
      && value.line === expected.line
      && value.choice === expected.choice
      && sameTell(value.tell, expected.tell)
    : hasExactKeys(value, ['id', 'type', 'sceneId', 'sceneIndex', 'speaker', 'line'])
      && value.id === expected.id
      && value.type === expected.type
      && value.sceneId === expected.sceneId
      && value.sceneIndex === expected.sceneIndex
      && value.speaker === expected.speaker
      && value.line === expected.line
}

function samePin(value, expected) {
  return hasExactKeys(value, ['clueId', 'testimonyId', 'correct', 'sceneIndex'])
    && value.clueId === expected.clueId
    && value.testimonyId === expected.testimonyId
    && value.correct === expected.correct
    && value.sceneIndex === expected.sceneIndex
}

function canonicalProgress(state) {
  const progress = {
    suspicion: 34,
    composure: 68,
    trust: 58,
    truthPressure: 28,
    correctPins: 0,
    incorrectPins: 0,
    selfContradictions: 0,
    truthCount: 0,
    lieCount: 0,
    evadeCount: 0,
    lateTruthCount: 0,
  }

  const applyPin = (pin) => {
    const clue = clueMap[pin.clueId]
    const correct = clue.targetTestimonyId === pin.testimonyId
    progress.correctPins += correct ? 1 : 0
    progress.incorrectPins += correct ? 0 : 1
    progress.suspicion = clamp(progress.suspicion + (correct ? -2 : 3))
    progress.truthPressure = clamp(progress.truthPressure + (correct ? -2 : 2))
  }

  const pinsByScene = new Map()
  for (const pin of state.pins) {
    const scenePins = pinsByScene.get(pin.sceneIndex) || []
    scenePins.push(pin)
    pinsByScene.set(pin.sceneIndex, scenePins)
  }

  for (let index = 0; index < state.sceneIndex; index += 1) {
    const scene = scenes[index]
    const choice = state.choices[index]
    const delta = deltas[choice.choice]
    const previousScene = scene.crossExamines ? sceneMap[scene.crossExamines] : null
    const previousChoice = previousScene ? state.choices[previousScene.index] : null
    const selfContradiction = Boolean(previousChoice && previousChoice.choice !== choice.choice)
    progress.suspicion = clamp(progress.suspicion + delta.suspicion + (selfContradiction ? 9 : 0))
    progress.composure = clamp(progress.composure + delta.composure - (selfContradiction ? 11 : 0))
    progress.trust = clamp(progress.trust + delta.trust - (selfContradiction ? 8 : 0))
    progress.truthPressure = clamp(progress.truthPressure + delta.truthPressure + (selfContradiction ? 9 : 0))
    progress.selfContradictions += selfContradiction ? 1 : 0
    progress.truthCount += choice.choice === 'truth' ? 1 : 0
    progress.lieCount += choice.choice === 'lie' ? 1 : 0
    progress.evadeCount += choice.choice === 'evade' ? 1 : 0
    progress.lateTruthCount += choice.choice === 'truth' && scene.act >= 5 ? 1 : 0
    for (const pin of pinsByScene.get(index + 1) || []) applyPin(pin)
  }

  return progress
}

function hasCanonicalProgress(state) {
  const expected = canonicalProgress(state)
  return Object.keys(expected).every((field) => state[field] === expected[field])
}

function isCanonicalHistory(state) {
  if (!isRecord(state) || !Array.isArray(state.choices) || !Array.isArray(state.testimonies) || !Array.isArray(state.evidence)) return false
  if (state.choices.length !== state.sceneIndex || state.testimonies.length !== state.sceneIndex * 2 || state.evidence.length !== state.sceneIndex) return false

  for (let index = 0; index < state.sceneIndex; index += 1) {
    const scene = scenes[index]
    const choice = state.choices[index]
    if (!scene || !hasExactKeys(choice, ['sceneId', 'sceneIndex', 'choice', 'act', 'selfContradiction']) || choice.sceneId !== scene.id || choice.sceneIndex !== index || choice.act !== scene.act || !['truth', 'lie', 'evade'].includes(choice.choice) || typeof choice.selfContradiction !== 'boolean') return false

    const npc = state.testimonies[index * 2]
    const player = state.testimonies[index * 2 + 1]
    const playerChoice = choiceDefinitionFor(state, scene, choice.choice)
    const tell = addTelltale(choice.choice, scene)
    const previousScene = scene.crossExamines ? sceneMap[scene.crossExamines] : null
    const previousChoice = previousScene ? state.choices[previousScene.index] : null
    if (choice.selfContradiction !== Boolean(previousChoice && previousChoice.choice !== choice.choice)) return false
    if (!hasExactKeys(npc, ['id', 'type', 'sceneId', 'sceneIndex', 'speaker', 'line']) || npc.type !== 'npc' || npc.id !== scene.npcLineId || npc.sceneId !== scene.id || npc.sceneIndex !== index || npc.speaker !== scene.speaker || npc.line !== scene.npcLine) return false
    if (!hasExactKeys(player, ['id', 'type', 'sceneId', 'sceneIndex', 'speaker', 'line', 'choice', 'tell']) || player.type !== 'player' || player.id !== `${scene.id}-player` || player.sceneId !== scene.id || player.sceneIndex !== index || player.speaker !== '나' || player.choice !== choice.choice || player.line !== playerChoice?.text || !hasExactKeys(player.tell, ['hesitation', 'gaze', 'wording', 'sceneId']) || player.tell.hesitation !== tell.hesitation || player.tell.gaze !== tell.gaze || player.tell.wording !== tell.wording || player.tell.sceneId !== scene.id) return false
    const clue = state.evidence[index]
    if (!hasExactKeys(clue, ['id', 'label', 'body', 'targetTestimonyId', 'accuracy']) || clue.id !== scene.clue.id || clue.label !== scene.clue.label || clue.body !== scene.clue.body || clue.targetTestimonyId !== scene.clue.targetTestimonyId || clue.accuracy !== scene.clue.accuracy) return false
  }
  return true
}

function isCanonicalPins(state) {
  if (!Array.isArray(state.pins) || state.correctPins + state.incorrectPins !== state.pins.length) return false
  const pinnedClueIds = new Set()
  return state.pins.every((pin) => {
    if (!hasExactKeys(pin, ['clueId', 'testimonyId', 'correct', 'sceneIndex']) || typeof pin.clueId !== 'string' || typeof pin.testimonyId !== 'string' || typeof pin.correct !== 'boolean' || !Number.isInteger(pin.sceneIndex) || pinnedClueIds.has(pin.clueId)) return false
    const clue = state.evidence.find((item) => item.id === pin.clueId)
    const canonicalClue = Object.hasOwn(clueMap, pin.clueId) ? clueMap[pin.clueId] : null
    const clueIndex = canonicalClue ? scenes.findIndex((scene) => scene.clue.id === pin.clueId) : -1
    const testimony = state.testimonies.find((item) => item.id === pin.testimonyId)
    const testimonyScene = isRecord(testimony) && Object.hasOwn(sceneMap, testimony.sceneId) ? sceneMap[testimony.sceneId] : null
    const canonicalTestimony = testimonyScene && testimony.type === 'npc' && testimony.id === testimonyScene.npcLineId && testimony.sceneIndex === testimonyScene.index && testimony.speaker === testimonyScene.speaker && testimony.line === testimonyScene.npcLine && testimonyScene.index < state.sceneIndex
    const valid = Boolean(clue && canonicalClue && clueIndex >= 0 && clueIndex < state.sceneIndex && pin.sceneIndex > clueIndex && pin.sceneIndex <= state.sceneIndex && sameClue(clue, canonicalClue) && clue.accuracy === 'contradiction' && canonicalTestimony && pin.correct === (clue.targetTestimonyId === pin.testimonyId))
    if (valid) pinnedClueIds.add(pin.clueId)
    return valid
  })
}

function isValidSavedState(parsed) {
  if (!isRecord(parsed) || !['start', 'playing', 'result'].includes(parsed.phase)) return false
  if (!Number.isInteger(parsed.sceneIndex) || parsed.sceneIndex < 0 || parsed.sceneIndex > scenes.length) return false
  const savedFields = new Set([
    'phase', 'sceneIndex', 'currentSceneId', 'suspicion', 'composure', 'trust', 'truthPressure',
    'choices', 'testimonies', 'evidence', 'pins', 'correctPins', 'incorrectPins',
    'selfContradictions', 'truthCount', 'lieCount', 'evadeCount', 'lateTruthCount', 'savedAt',
  ])
  if (Object.keys(parsed).some((field) => !savedFields.has(field))) return false
  if (parsed.savedAt !== null && (typeof parsed.savedAt !== 'string' || !Number.isFinite(Date.parse(parsed.savedAt)))) return false
  if (!Array.isArray(parsed.choices) || parsed.choices.length !== parsed.sceneIndex) return false
  if (!Array.isArray(parsed.testimonies) || parsed.testimonies.length !== parsed.sceneIndex * 2) return false
  if (!Array.isArray(parsed.evidence) || parsed.evidence.length !== parsed.sceneIndex) return false
  if (!Array.isArray(parsed.pins)) return false

  const axisFields = ['suspicion', 'composure', 'trust', 'truthPressure']
  if (!axisFields.every((field) => isFiniteNumber(parsed[field]) && parsed[field] >= 0 && parsed[field] <= 100)) return false
  const countFields = ['correctPins', 'incorrectPins', 'selfContradictions', 'truthCount', 'lieCount', 'evadeCount', 'lateTruthCount']
  if (!countFields.every((field) => Number.isInteger(parsed[field]) && parsed[field] >= 0)) return false
  if (parsed.correctPins + parsed.incorrectPins !== parsed.pins.length) return false
  if (parsed.truthCount + parsed.lieCount + parsed.evadeCount !== parsed.choices.length) return false
  if (parsed.lateTruthCount > parsed.truthCount || parsed.selfContradictions > parsed.choices.length) return false
  if (parsed.phase === 'start' && parsed.sceneIndex !== 0) return false
  if (parsed.phase === 'playing' && parsed.sceneIndex === scenes.length) return false
  if (parsed.phase === 'result' && (parsed.sceneIndex !== scenes.length || parsed.currentSceneId !== null)) return false
  if (parsed.phase !== 'result' && (!Object.hasOwn(sceneMap, parsed.currentSceneId) || sceneMap[parsed.currentSceneId].index !== parsed.sceneIndex)) return false

  const choiceRecordsValid = parsed.choices.every((item, index) => {
    const scene = scenes[index]
    return hasExactKeys(item, ['sceneId', 'sceneIndex', 'choice', 'act', 'selfContradiction']) && scene && item.sceneId === scene.id && item.sceneIndex === scene.index && item.act === scene.act && ['truth', 'lie', 'evade'].includes(item.choice) && typeof item.selfContradiction === 'boolean'
  })
  if (!choiceRecordsValid) return false

  const testimonyIds = new Set()
  const testimonyRecordsValid = parsed.testimonies.every((item) => {
    if (!isRecord(item) || testimonyIds.has(item.id) || !Number.isInteger(item.sceneIndex) || item.sceneIndex < 0 || item.sceneIndex >= scenes.length) return false
    const scene = scenes[item.sceneIndex]
    const testimonyIndex = item.sceneIndex * 2 + (item.type === 'player' ? 1 : item.type === 'npc' ? 0 : -1)
    const expected = parsed.testimonies[testimonyIndex]
    if (expected !== item || item.sceneId !== scene.id || item.sceneIndex !== scene.index || typeof item.speaker !== 'string' || typeof item.line !== 'string') return false
    if (item.type === 'npc') {
      if (!hasExactKeys(item, ['id', 'type', 'sceneId', 'sceneIndex', 'speaker', 'line']) || item.id !== scene.npcLineId || item.speaker !== scene.speaker || item.line !== scene.npcLine) return false
    } else {
      const choice = parsed.choices[scene.index]?.choice
      const playerChoice = choiceDefinitionFor(parsed, scene, choice)
      const expectedTell = playerChoice ? addTelltale(choice, scene) : null
      if (!hasExactKeys(item, ['id', 'type', 'sceneId', 'sceneIndex', 'speaker', 'line', 'choice', 'tell']) || item.id !== `${scene.id}-player` || item.speaker !== '나' || !playerChoice || item.choice !== choice || item.line !== playerChoice.text || !sameTell(item.tell, expectedTell)) return false
    }
    testimonyIds.add(item.id)
    return true
  })
  if (!testimonyRecordsValid) return false

  const evidenceRecordsValid = parsed.evidence.every((item, index) => {
    const scene = scenes[index]
    return isRecord(item) && scene && sameClue(item, scene.clue)
  })
  if (!evidenceRecordsValid) return false

  const evidenceIds = new Set(parsed.evidence.map((item) => item.id))
  const pinnedClueIds = new Set()
  const pinRecordsValid = parsed.pins.every((item) => {
    if (!hasExactKeys(item, ['clueId', 'testimonyId', 'correct', 'sceneIndex']) || pinnedClueIds.has(item.clueId) || !evidenceIds.has(item.clueId) || !testimonyIds.has(item.testimonyId) || typeof item.correct !== 'boolean' || !Number.isInteger(item.sceneIndex)) return false
    const clue = parsed.evidence.find((candidate) => candidate.id === item.clueId)
    const testimony = parsed.testimonies.find((candidate) => candidate.id === item.testimonyId)
    const clueIndex = parsed.evidence.findIndex((candidate) => candidate.id === item.clueId)
    const valid = clueIndex >= 0 && item.sceneIndex > clueIndex && item.sceneIndex <= parsed.sceneIndex && clue.accuracy === 'contradiction' && testimony?.type === 'npc' && item.correct === (clue.targetTestimonyId === item.testimonyId)
    if (valid) pinnedClueIds.add(item.clueId)
    return valid
  })
  if (!pinRecordsValid) return false
  if (parsed.pins.filter((pin) => pin.correct).length !== parsed.correctPins || parsed.pins.filter((pin) => !pin.correct).length !== parsed.incorrectPins) return false

  let expected = parsed.phase === 'start' ? createInitialState() : { ...createInitialState(), phase: 'playing' }
  for (let index = 1; index <= parsed.sceneIndex; index += 1) {
    expected = applyChoice(expected, parsed.choices[index - 1].choice)
    for (const pin of parsed.pins) {
      if (pin.sceneIndex !== index) continue
      const playingState = { ...expected, phase: 'playing' }
      const pinned = pinContradiction(playingState, pin.clueId, pin.testimonyId)
      if (pinned === playingState) return false
      expected = { ...pinned, phase: expected.phase }
    }
  }

  const derivedFields = [
    'phase', 'sceneIndex', 'currentSceneId', 'suspicion', 'composure', 'trust', 'truthPressure',
    'correctPins', 'incorrectPins', 'selfContradictions', 'truthCount', 'lieCount', 'evadeCount', 'lateTruthCount',
  ]
  if (derivedFields.some((field) => parsed[field] !== expected[field])) return false
  return parsed.choices.every((item, index) => sameChoice(item, expected.choices[index]))
    && parsed.testimonies.every((item, index) => sameTestimony(item, expected.testimonies[index]))
    && parsed.evidence.every((item, index) => sameClue(item, expected.evidence[index]))
    && parsed.pins.every((item, index) => samePin(item, expected.pins[index]))
}

function isSafelyValidSavedState(parsed) {
  try {
    return isValidSavedState(parsed)
  } catch {
    return false
  }
}

function readRawState(storage, key) {
  try {
    const raw = storage.getItem(key)
    return typeof raw === 'string' && raw ? raw : null
  } catch {
    return null
  }
}

function parseSavedState(raw) {
  try {
    if (!raw || raw.length > MAX_SAVE_LENGTH) return null
    const parsed = normalizeSavedState(JSON.parse(raw))
    return isValidSavedState(parsed) ? parsed : null
  } catch {
    return null
  }
}

function normalizeSavedState(parsed) {
  if (!isRecord(parsed) || !Array.isArray(parsed.pins)) return parsed
  const legacyPins = parsed.pins.every((pin) => hasExactKeys(pin, ['clueId', 'testimonyId', 'correct']))
  if (!legacyPins) return parsed
  return {
    ...parsed,
    pins: parsed.pins.map((pin) => ({ ...pin, sceneIndex: parsed.sceneIndex })),
  }
}

function writeVerifiedState(storage, key, serialized) {
  try {
    storage.setItem(key, serialized)
    return storage.getItem(key) === serialized
  } catch {
    try {
      return storage.getItem(key) === serialized
    } catch {
      return false
    }
  }
}

function restoreSlot(storage, key, serialized) {
  if (serialized) return writeVerifiedState(storage, key, serialized)
  try {
    storage.removeItem(key)
    return storage.getItem(key) == null
  } catch {
    return false
  }
}

function verifiedSnapshot(raw) {
  return parseSavedState(raw) ? raw : null
}

function restorePrimaryFromBackup(storage, fallbackSerialized = null) {
  try {
    const serialized = verifiedSnapshot(fallbackSerialized) || verifiedSnapshot(readRawState(storage, BACKUP_SAVE_KEY))
    return serialized ? restoreSlot(storage, SAVE_KEY, serialized) : false
  } catch {
    return false
  }
}

export function saveState(state, storage = getStorage()) {
  if (!storage) return false
  try {
    if (!isValidSavedState(state)) return false
    const previousPrimary = verifiedSnapshot(readRawState(storage, SAVE_KEY))
    const previousBackup = verifiedSnapshot(readRawState(storage, BACKUP_SAVE_KEY))
    const recoverySerialized = previousPrimary || previousBackup
    const payload = { ...state, savedAt: new Date().toISOString() }
    const serialized = JSON.stringify(payload)
    if (serialized.length > MAX_SAVE_LENGTH) return false
    if (!writeVerifiedState(storage, SAVE_KEY, serialized)) {
      restorePrimaryFromBackup(storage, recoverySerialized)
      return false
    }
    const backupWritten = writeVerifiedState(storage, BACKUP_SAVE_KEY, serialized) || writeVerifiedState(storage, BACKUP_SAVE_KEY, serialized)
    if (!backupWritten) {
      restoreSlot(storage, BACKUP_SAVE_KEY, recoverySerialized)
      return false
    }
    return true
  } catch {
    return false
  }
}

export function loadState(storage = getStorage()) {
  if (!storage) return null
  const primaryRaw = readRawState(storage, SAVE_KEY)
  const backupRaw = readRawState(storage, BACKUP_SAVE_KEY)
  const primary = parseSavedState(primaryRaw)
  const backup = parseSavedState(backupRaw)
  if (!primary && backup) restoreSlot(storage, SAVE_KEY, backupRaw)
  return primary ? { ...createInitialState(), ...primary } : backup ? { ...createInitialState(), ...backup } : null
}

export function clearSavedState(storage = getStorage()) {
  if (!storage) return false
  let cleared = true
  for (const key of [SAVE_KEY, BACKUP_SAVE_KEY]) {
    try {
      storage.removeItem(key)
      if (storage.getItem(key) != null) cleared = false
    } catch {
      cleared = false
    }
  }
  return cleared
}
