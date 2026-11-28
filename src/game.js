export const rounds = [
  { id: 1, place: '새벽 1:17 · 사무실', speaker: '서윤', prompt: '어제 내 파일을 열어봤어?', truth: '아니, 열어보지 않았어.', lie: '응. 잠깐 확인했어.', evade: '그 파일이 왜 갑자기 중요해졌는데?', cue: '대답하기 전, 마우스를 쥔 손에 힘이 들어간다.' },
  { id: 2, place: '비 오는 귀갓길', speaker: '도현', prompt: '네가 우리 대화를 다른 사람에게 보여줬지?', truth: '보여줬어. 미안해.', lie: '절대 보여주지 않았어.', evade: '그걸 본 사람이 있다고 누가 그래?', cue: '우산을 접지도 않은 채, 시선을 신호등으로 피한다.' },
  { id: 3, place: '잠기지 않은 회의실', speaker: '민아', prompt: '오늘 발표 순서, 네가 바꾼 거야?', truth: '내가 바꿨어. 더 나을 것 같았어.', lie: '아니, 원래 그렇게 정해져 있었어.', evade: '순서가 그렇게 중요한가?', cue: '말끝을 흐리고, 테이블 위 이름표를 한 번 뒤집는다.' },
  { id: 4, place: '편의점 앞 02:40', speaker: '태오', prompt: '내가 빌려준 녹음기를 잃어버렸어?', truth: '응, 잃어버렸어. 변상할게.', lie: '집에 잘 있어.', evade: '그걸 지금 여기서 꼭 확인해야 해?', cue: '주머니를 두 번 만지지만, 안에서는 아무 소리도 나지 않는다.' },
  { id: 5, place: '빈 전시관', speaker: '서윤', prompt: '아까 네가 울고 있던 걸 봤다는 사람이 있어.', truth: '맞아. 잠깐 무너졌어.', lie: '그 사람은 착각했을 거야.', evade: '사람들이 남의 표정을 그렇게 잘 봐?', cue: '웃으려다 멈춘다. 왼쪽 눈썹만 아주 조금 올라간다.' },
  { id: 6, place: '엘리베이터 13층', speaker: '도현', prompt: '이번 일이 끝나면 나를 떠날 거야?', truth: '모르겠어. 지금은 확답할 수 없어.', lie: '절대 안 떠나.', evade: '왜 꼭 지금 그런 말을 해야 해?', cue: '층수 표시를 보며 호흡을 세 번 고른다.' },
  { id: 7, place: '아침의 옥상', speaker: '민아', prompt: '처음부터 나를 믿지 않았지?', truth: '처음엔 믿지 못했어. 하지만 지금은 달라.', lie: '처음부터 완전히 믿었어.', evade: '믿음이 꼭 말로 증명돼야 해?', cue: '이번에는 피하지 않는다. 대신 대답이 늦어진다.' },
]

export const initialState = { suspicion: 36, anxiety: 24, relationship: 58, round: 0, choices: [], started: false }

export function applyChoice(state, choice, round) {
  const deltas = {
    truth: { suspicion: -8, anxiety: 7, relationship: 8 },
    lie: { suspicion: 13, anxiety: -3, relationship: -10 },
    evade: { suspicion: 7, anxiety: 5, relationship: -3 },
  }[choice]
  const next = {
    ...state,
    suspicion: Math.max(0, Math.min(100, state.suspicion + deltas.suspicion)),
    anxiety: Math.max(0, Math.min(100, state.anxiety + deltas.anxiety)),
    relationship: Math.max(0, Math.min(100, state.relationship + deltas.relationship)),
    round: state.round + 1,
    choices: [...state.choices, { round: round.id, choice }],
  }
  return next
}

export function getEnding(state) {
  if (state.suspicion >= 75 || state.relationship <= 25) return { key: 'exposed', title: '들통난 진심', tone: 'danger', text: '상대는 네 말보다 멈칫하는 순간들을 더 오래 기억했다. 문이 닫히기 전, 마지막 질문이 남는다.' }
  if (state.suspicion <= 25 && state.relationship >= 70) return { key: 'trust', title: '불편한 신뢰', tone: 'good', text: '완벽한 대답은 아니었지만, 네가 감당한 침묵과 진실이 관계를 붙잡았다.' }
  if (state.anxiety >= 68) return { key: 'collapse', title: '먼저 무너진 사람', tone: 'warn', text: '거짓말을 숨기는 동안 네가 먼저 흔들렸다. 상대는 결론보다 너의 표정을 믿었다.' }
  return { key: 'open', title: '닫히지 않은 문', tone: 'neutral', text: '진실과 회피 사이에서 둘 다 완전히 이기지 못했다. 그래도 다음 대화의 여지는 남았다.' }
}
