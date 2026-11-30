export const SAVE_KEY = 'uncomfortable-lie-game-save-v3'
const BACKUP_SAVE_KEY = `${SAVE_KEY}-backup`
const MAX_SAVE_LENGTH = 128 * 1024

const choiceLabels = Object.freeze({ truth: '진실', lie: '거짓말', evade: '회피' })

const acts = [
  {
    title: '1막 · 식기 아래의 이름',
    subtitle: '만찬이 시작되기 전, 아무도 같은 시계를 보지 않는다.',
    rows: [
      ['1:17 · 현관', '서윤', '현관의 센서등이 꺼진 뒤, 네가 먼저 들어왔지?', '응. 문이 잠겨 있어서 초인종을 눌렀어.', '아니. 복도 끝에서 기다리고 있었어.', '누가 먼저였는지는 중요하지 않아. 안으로 들어온 건 모두였잖아.', '젖은 우산 끝에서 물이 떨어지는데, 현관 매트에는 발자국이 하나뿐이다.'],
      ['1:24 · 식탁', '도현', '내 잔에 물을 따른 사람, 너였어?', '내가 따랐어. 손이 떨려서 조금 흘렸고.', '잔은 네 앞에 있었지만, 나는 손대지 않았어.', '물이 누가 따랐는지보다 왜 비어 있는지가 이상하지 않아?', '물병의 손잡이는 안쪽을 향해 있고, 잔 가장자리에는 다른 립밤 자국이 남아 있다.'],
      ['1:31 · 주방 문', '민아', '주방에서 금속 부딪히는 소리를 들었지?', '들었어. 서랍이 닫히는 소리였어.', '아무 소리도 못 들었어. 음악이 너무 컸으니까.', '소리 하나로 사람을 의심하면 밤새 아무도 못 믿어.', '주방 스피커는 1:29에 멈췄고, 소리가 난 시각에는 음악이 없었다.'],
      ['1:39 · 와인 냉장고', '태오', '네가 봉인 스티커를 뜯어 와인 냉장고를 열었지?', '열었어. 내 잔이 안에 있는 줄 알았어.', '봉인은 처음부터 들떠 있었어. 내가 뜯은 게 아니야.', '마실 와인보다 스티커에 관심이 많은 사람이 있나?', '봉인 가장자리의 접착제가 안쪽으로 눌렸고, 새 손톱 자국이 남아 있다.'],
      ['1:46 · 창가', '서윤', '창문을 열어 둔 건 바람 때문이었어?', '내가 열었어. 담배 냄새가 답답해서.', '창문은 닫혀 있었고, 바람은 환풍기에서 났어.', '누가 열었든 지금은 이미 닫혔잖아.', '커튼은 안쪽으로 흔들렸지만 창틀의 먼지는 바깥쪽에서만 끊겨 있다.'],
      ['1:53 · 첫 잔', '도현', '건배할 때 네가 내 말을 녹음했지?', '응. 나중에 잊을까 봐 기록했어.', '녹음기는 테이블에 없었어. 확인해 봐.', '이 자리에서 기억보다 녹음이 더 믿을 만해?', '도현의 휴대폰은 비행기 모드였지만, 테이블 아래에서 짧은 진동이 울렸다.'],
    ],
  },
  {
    title: '2막 · 젖은 복도의 시간',
    subtitle: '비가 멎은 뒤에도, 진술은 계속 젖어 간다.',
    rows: [
      ['2:08 · 복도', '민아', '네가 내 외투 주머니를 만진 건 우산을 찾으려던 거야?', '아니, 쪽지가 떨어진 걸 봤어.', '우산을 찾다가 스쳤을 뿐이야.', '주머니 속에 뭐가 있었는지부터 말해 줘.', '외투의 젖은 부분은 주머니 바깥이 아니라 안감에만 있다.'],
      ['2:15 · 계단참', '태오', '계단을 내려간 건 너와 나 둘뿐이었어?', '서윤도 한 계단 뒤에 있었어.', '나 혼자 내려갔어. 발소리는 빗소리였고.', '계단 수를 세는 사람은 대개 무언가 숨기고 있더라.', '난간의 먼지는 세 사람 높이에서 끊겼지만, 바닥에는 두 종류의 물자국만 있다.'],
      ['2:22 · 서재 앞', '서윤', '서재 문을 잠근 시간은 2시 전이지?', '2시 10분쯤이었어.', '시계를 보지 않아서 모르겠어.', '문이 잠겼다는 것만 확실하면 됐잖아.', '서재 시계는 2:04에 멈춰 있었고, 문손잡이의 온기는 그 뒤에 남았다.'],
      ['2:29 · 서재', '도현', '서랍 안의 사진을 보고도 못 봤다고 할 거야?', '봤어. 뒷면에 날짜가 적혀 있었어.', '서랍은 비어 있었어.', '사진이 누구 것인지부터 물어보는 게 순서 아니야?', '사진 유리에는 지문이 없지만, 뒤판의 먼지만 한쪽으로 밀려 있다.'],
      ['2:36 · 복도 끝', '민아', '네가 복도 끝에서 통화한 상대는 누구였어?', '편집자였어. 오늘 일과는 상관없어.', '통화하지 않았어. 벨소리만 들었어.', '여기서 목소리를 낮추면 누구나 비밀처럼 들려.', '통화 기록은 2:33에 48초였고, 그 시간 복도 CCTV에는 네 실루엣이 있다.'],
      ['2:43 · 창고', '태오', '창고의 예비 열쇠를 네가 가져갔어?', '잠깐 썼다가 제자리에 뒀어.', '열쇠는 항상 네가 관리했잖아.', '열쇠가 하나 사라진 것보다, 누가 세고 있는지가 더 무서워.', '열쇠 고리의 금속 가루가 네 소매 안쪽에서 발견된다.'],
    ],
  },
  {
    title: '3막 · 식은 국의 증언',
    subtitle: '증언은 사실을 말하는 대신, 서로의 순서를 흔든다.',
    rows: [
      ['3:02 · 식탁', '서윤', '국이 식기 전에 네가 자리를 비웠지?', '잠깐 화장실에 갔어.', '계속 여기 앉아 있었어.', '국이 식은 건 창문이 열려 있었기 때문이야.', '국 표면의 기름막은 문이 닫힌 뒤에만 생기는 모양으로 굳어 있다.'],
      ['3:09 · 세면대', '도현', '손을 씻은 뒤 수건을 접은 건 네 습관이야?', '그래. 물기를 남기는 게 싫어.', '수건은 처음부터 접혀 있었어.', '수건의 모서리까지 심문할 생각이야?', '수건 한쪽에는 비누 거품, 다른 쪽에는 잉크 가루가 묻어 있다.'],
      ['3:16 · 음악실', '민아', '레코드판을 바꾼 건 내가 아니라고 했지?', '네가 바꿨다고 말한 적은 없어.', '내가 바꿨어. 너무 조용해서.', '음악은 기억을 덮는 데 꽤 유용해.', '바늘의 먼지는 새 곡의 홈에만 있고, 교체용 장갑은 네 의자 밑에 있다.'],
      ['3:23 · 발코니', '태오', '발코니에서 울린 휴대폰을 받았어?', '받지 않았어. 진동만 멈추게 했어.', '휴대폰은 안 울렸어.', '그 진동이 누구에게는 신호였을 수도 있지.', '발코니 난간에 휴대폰 케이스와 같은 고무 자국이 있다.'],
      ['3:30 · 그림자', '서윤', '내가 뒤에서 말 걸었을 때 왜 못 들은 척했어?', '못 들은 게 아니라 대답할 준비가 없었어.', '나는 네가 말한 줄 몰랐어.', '그림자는 모든 말을 과장해 보여.', '그 순간 네 이어폰은 케이스 안에 있었고, 음악 재생 기록도 없다.'],
      ['3:37 · 찬장', '도현', '찬장 안의 봉투를 숨긴 건 네가 아니야?', '숨긴 게 아니라 안전한 곳에 옮겼어.', '봉투는 내가 본 적도 없어.', '봉투보다 네 손이 더 많이 말하고 있어.', '찬장 안쪽 먼지에는 봉투 모서리만큼의 깨끗한 직사각형이 남아 있다.'],
    ],
  },
  {
    title: '4막 · 되감긴 질문',
    subtitle: '두 막 전의 네 목소리가 돌아와, 이번에는 네 앞에 앉는다.',
    rows: [
      ['4:01 · 녹음실', '민아', '2막에서 서재 문은 2시 전이라고 했지. 지금도 그렇게 말할래?', '아니. 2시 10분쯤이었다고 정정할게.', '응. 2시 전이 맞아.', '시간을 틀린 건 네 쪽이었을 수도 있잖아.', '네 2막 진술에는 “2시 10분”이 남아 있다. 말이 바뀌면 압박이 오른다.', 6],
      ['4:08 · 녹음실', '태오', '예비 열쇠를 썼다고 했던 네 말을 기억해?', '기억해. 잠깐 썼고 돌려놨어.', '그런 말은 한 적 없어.', '열쇠 이야기는 이미 끝난 것 같은데.', '2막의 소매에서 금속 가루가 나왔다는 기록이 재생된다.', 7],
      ['4:15 · 암실', '서윤', '창문을 네가 열었다고 했던 건 담배 냄새 때문이었지?', '응. 그리고 그때 커튼이 안으로 흔들렸어.', '나는 창문에 손대지 않았어.', '바람의 방향까지 증언해야 해?', '1막의 창틀 먼지와 네가 말한 바람 방향이 어긋난다.', 8],
      ['4:22 · 복사실', '도현', '녹음기를 잃어버렸다고 했는데, 왜 네 수첩에 파일명이 있어?', '찾았어. 말하지 못했어.', '파일명은 내가 만든 게 아니야.', '파일명은 누구나 적어 둘 수 있잖아.', '첫 막의 건배 녹음과 네 수첩의 파일명이 같은 시각이다.', 9],
      ['4:29 · 복사실', '민아', '서랍 사진을 봤다고 한 진술은 확실해?', '확실해. 뒷면 날짜까지 읽었어.', '사진은 본 적 없어.', '사진은 이제 의미가 없다고 하지 않았어?', '2막 서재 유리에는 지문이 없지만 사진 뒤판 먼지가 밀려 있었다.', 10],
      ['4:36 · 계단', '태오', '계단을 혼자 내려갔다고 한 말, 다시 들려줄래?', '아니. 서윤이 한 계단 뒤에 있었어.', '혼자였어. 발소리는 빗소리였고.', '누군가의 발소리를 네 기억으로 만들지 마.', '2막 계단참에서 세 사람 높이의 먼지가 끊긴 기록이 재생된다.', 11],
    ],
  },
  {
    title: '5막 · 남의 입으로 한 말',
    subtitle: '이번에는 상대가 네가 하지 않은 말을 네 목소리로 읽는다.',
    rows: [
      ['5:04 · 작은 방', '서윤', '네가 “국은 식기 전 자리를 비웠다”고 했다고 적혀 있어.', '그 문장은 내가 한 말이 아니야. 하지만 자리를 비운 건 맞아.', '그런 문장을 말한 적 없어.', '기록은 사람보다 정직하다고 믿는 편이야?', '3막의 실제 진술과 서윤이 읽은 문장의 주어가 미묘하게 다르다.'],
      ['5:11 · 작은 방', '도현', '수건에 잉크가 묻었다고 네가 직접 말했지?', '내가 본 건 비누 거품이었어. 잉크는 추측이야.', '그 얘기는 하지 않았어.', '누군가 추측을 사실로 바꾸는 밤이네.', '세면대 사진의 잉크 가루는 수건이 아니라 네 수첩 가장자리에 있다.'],
      ['5:18 · 주방', '민아', '레코드판을 네가 바꿨다고 인정했잖아.', '바꾼 건 맞지만, 네가 말한 이유는 아니야.', '내가 바꾼 적은 없어.', '음악은 결국 누구의 것이었을까?', '3막의 바늘 먼지와 장갑 위치는 교체 사실을 지지하지만 이유는 지지하지 않는다.'],
      ['5:25 · 발코니', '태오', '휴대폰을 받지 않았다고 했는데, 발신자 이름을 왜 알아?', '화면에 떠서 봤어. 받지는 않았어.', '발신자 이름을 본 적 없어.', '전화를 받았는지보다, 보고도 침묵했는지가 문제야.', '발코니 통화 기록에는 수신이 아니라 화면 점등만 남아 있다.'],
      ['5:32 · 현관', '서윤', '사진 봉투를 안전한 곳으로 옮겼다고 했지?', '옮겼지만 숨기려던 건 아니야.', '봉투는 내 손에 없었어.', '안전과 은닉은 같은 서랍에 들어가나?', '찬장 안쪽의 깨끗한 직사각형은 봉투가 있었음을 보여 주지만 현재 위치는 비어 있다.'],
      ['5:39 · 현관', '도현', '처음부터 나를 믿었다고 말할 수 있어?', '처음부터는 아니야. 그래도 지금은 대답하겠어.', '처음부터 믿었어.', '믿음은 선언하는 순간 가장 얇아져.', '네 1막 진술에는 “확인해야 믿는다”는 단서가 남아 있다.'],
    ],
  },
  {
    title: '6막 · 새벽의 대질',
    subtitle: '마지막 질문은 상대에게서 오지만, 판결은 네가 내린다.',
    rows: [
      ['6:02 · 빈 식탁', '민아', '이 밤의 첫 거짓말은 누구의 것이었어?', '내 것이었어. 숨긴 이유도 내가 말할게.', '네 거짓말이었어.', '첫 거짓말을 찾는다고 진실에 가까워지는 건 아니야.', '식탁 아래 녹음에는 네가 숨을 들이마신 뒤 대답을 고른 시간이 남아 있다.'],
      ['6:09 · 빈 식탁', '태오', '네 수첩에서 가장 자주 반복된 단어는 뭐였지?', '“기억”이야. 기억은 거짓말을 오래 살게 하거든.', '“괜찮아”였을 거야.', '단어를 세는 동안에도 누군가는 문을 열 수 있어.', '진술 수첩에는 “괜찮아”보다 “모르겠어”가 두 배 많다.'],
      ['6:16 · 창가', '서윤', '내가 네 말을 믿어도 될까?', '전부는 아니야. 확인할 수 있는 것부터 믿어 줘.', '당연히 믿어야지.', '믿음은 허락이 아니라 감수할 위험이야.', '서윤은 처음으로 시선을 피하지 않고, 네 대답 뒤 1.8초를 기다린다.'],
      ['6:23 · 창가', '도현', '네가 끝까지 지키고 싶은 건 관계야, 사실이야?', '사실이 무너지면 관계도 오래 못 가.', '관계가 더 중요해.', '둘 중 하나만 고르는 질문은 늘 누군가를 버려.', '도현의 손가락이 컵 가장자리에서 멈춘다. 질문은 답보다 선택을 기다린다.'],
      ['6:30 · 현관', '민아', '문을 열기 전에, 누군가에게 사과할래?', '미안해. 그래도 내가 본 것을 숨기지는 않을게.', '사과할 일은 없어.', '문밖은 이 방보다 훨씬 조용할 거야.', '현관 센서등이 다시 켜지고, 첫 장면의 발자국 하나가 드러난다.'],
      ['6:37 · 현관', '모두', '이제 네 진술을 한 문장으로 남겨.', '나는 모순을 보았고, 내 모순도 기록했다.', '나는 아무것도 몰랐어.', '기록하지 않으면 누구도 틀리지 않은 밤이 되겠지.', '녹음 버튼이 꺼진 뒤에도 마지막 문장은 수첩에 남는다.'],
    ],
  },
]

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
export const rounds = scenes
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
  const source = lies[(canonicalScene.index - 18) % lies.length]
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
  if (!canonicalScene || state?.phase !== 'playing' || canonicalScene.id !== state?.currentSceneId || canonicalScene.index !== state?.sceneIndex || canonicalScene.act < 4 || !isCanonicalHistory(state)) return null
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

export const initialState = createInitialState()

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
  return {
    ...state,
    phase: nextScene ? 'playing' : 'result',
    sceneIndex: nextIndex,
    currentSceneId: nextId,
    suspicion: clamp(state.suspicion + delta.suspicion + (selfContradiction ? 9 : 0)),
    composure: clamp(state.composure + delta.composure - (selfContradiction ? 11 : 0)),
    trust: clamp(state.trust + delta.trust - (selfContradiction ? 8 : 0)),
    truthPressure: clamp(state.truthPressure + delta.truthPressure + (selfContradiction ? 9 : 0)),
    choices: [...state.choices, { sceneId: canonicalScene.id, sceneIndex: canonicalScene.index, choice, act: canonicalScene.act, selfContradiction }],
    testimonies: [...state.testimonies, npcTestimony, playerTestimony],
    evidence: [...state.evidence, { ...canonicalScene.clue }],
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
  return {
    ...state,
    pins: [...state.pins, { clueId, testimonyId, correct, sceneIndex: state.sceneIndex }],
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
    if (!writeVerifiedState(storage, BACKUP_SAVE_KEY, serialized) && !writeVerifiedState(storage, BACKUP_SAVE_KEY, serialized)) {
      restoreSlot(storage, BACKUP_SAVE_KEY, recoverySerialized)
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

export const choiceText = choiceLabels
