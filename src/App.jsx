import { useState } from 'react'
import { applyChoice, getEnding, initialState, rounds } from './game'

const labels = { truth: '진실', lie: '거짓말', evade: '회피' }

function Meter({ label, value, className }) {
  return <div className="meter"><div className="meter-label"><span>{label}</span><strong>{value}</strong></div><div className="meter-track"><div className={`meter-fill ${className}`} style={{ width: `${value}%` }} /></div></div>
}

function Start({ onStart }) {
  return <main className="shell start-screen"><div className="eyebrow">ONE PLAYER · PSYCHOLOGICAL THRILLER</div><h1>불편한<br /><em>심리</em></h1><p className="lead">대답하는 순간, 상대는 네 말보다<br />말하지 않은 것을 기억한다.</p><div className="start-card"><p>7개의 대화 · 4개의 엔딩 · 한 번의 선택</p><button className="primary-button" onClick={onStart}>심문실 들어가기 <span>↗</span></button><p className="hint">키보드 Tab으로 이동 · Enter로 선택</p></div><p className="micro">이 게임에는 정답이 없습니다. 다만 결과는 남습니다.</p></main>
}

function Tutorial({ onStart }) {
  return <main className="shell tutorial"><div className="eyebrow">BRIEFING 00</div><h2>말은 세 가지.<br /><em>흔적은 더 많다.</em></h2><div className="tutorial-grid"><article><span className="number">01</span><h3>대답을 고른다</h3><p>매 라운드마다 진실, 거짓말, 회피 중 하나를 선택한다.</p></article><article><span className="number">02</span><h3>단서를 읽는다</h3><p>상대의 반응과 문장의 균열이 다음 질문의 방향을 바꾼다.</p></article><article><span className="number">03</span><h3>상태를 견딘다</h3><p>의심·불안·관계 수치가 7라운드 뒤 엔딩을 결정한다.</p></article></div><button className="primary-button" onClick={onStart}>알겠어, 시작할게 <span>↗</span></button></main>
}

function Game({ state, setState, onReset }) {
  const round = rounds[state.round]
  const [selected, setSelected] = useState(null)
  const [showCue, setShowCue] = useState(false)
  const done = state.round >= rounds.length
  const ending = done ? getEnding(state) : null
  const progress = done ? 100 : (state.round / rounds.length) * 100
  const choose = (choice) => { setSelected(choice); setShowCue(true) }
  const next = () => { if (selected) { setState(applyChoice(state, selected, round)); setSelected(null); setShowCue(false) } }
  if (done) return <main className="shell result"><div className="eyebrow">CASE CLOSED · 07 / 07</div><div className={`ending ${ending.tone}`}><p className="ending-kicker">YOUR ENDING</p><h2>{ending.title}</h2><p>{ending.text}</p></div><section className="summary"><h3>남겨진 흔적</h3><div className="meters"><Meter label="의심" value={state.suspicion} className="red" /><Meter label="불안" value={state.anxiety} className="yellow" /><Meter label="관계" value={state.relationship} className="blue" /></div><div className="choice-log">{state.choices.map((item) => <span key={item.round}><b>0{item.round}</b>{labels[item.choice]}</span>)}</div></section><button className="secondary-button" onClick={onReset}>처음부터 다시하기 <span>↺</span></button></main>
  return <main className="shell game"><header className="topbar"><span className="brand">불편한 심리</span><span className="round-count">ROUND <b>0{state.round + 1}</b> / 07</span><button className="reset-link" onClick={onReset}>리셋</button></header><div className="progress"><span style={{ width: `${progress}%` }} /></div><section className="game-layout"><aside className="status-panel"><div className="eyebrow">LIVE READOUT</div><h3>현재 상태</h3><Meter label="의심" value={state.suspicion} className="red" /><Meter label="불안" value={state.anxiety} className="yellow" /><Meter label="관계" value={state.relationship} className="blue" /><p className="status-note">수치는 매 대화의 여운을 기록합니다.</p></aside><div className="scene"><div className="scene-meta"><span>{round.place}</span><span>● 녹음 중</span></div><div className="dialogue"><div className="avatar">{round.speaker.slice(0, 1)}</div><div><p className="speaker">{round.speaker}</p><h2>“{round.prompt}”</h2></div></div><div className="choice-area"><p className="choice-label">어떻게 대답할까?</p><div className="choice-list">{Object.entries(labels).map(([key, label]) => <button key={key} className={`choice ${selected === key ? 'selected' : ''}`} onClick={() => choose(key)}><span className="choice-key">{key === 'truth' ? 'T' : key === 'lie' ? 'L' : 'E'}</span><span><strong>{label}</strong><small>{key === 'truth' ? round.truth : key === 'lie' ? round.lie : round.evade}</small></span><span className="arrow">→</span></button>)}</div>{showCue && <div className="cue"><span>관찰 기록</span><p>{round.cue}</p></div>}<button className="next-button" disabled={!selected} onClick={next}>{state.round === rounds.length - 1 ? '결과 확인' : '다음 대화'} <span>↗</span></button></div></div></section></main>
}

export default function App() {
  const [state, setState] = useState(initialState)
  const [screen, setScreen] = useState('start')
  const reset = () => { setState(initialState); setScreen('start') }
  const content = screen === 'start' ? <Start onStart={() => setScreen('tutorial')} /> : screen === 'tutorial' ? <Tutorial onStart={() => { setState({ ...initialState, started: true }); setScreen('game') }} /> : <Game state={state} setState={setState} onReset={reset} />
  return <div className="app"><div className="grain" />{content}<footer>불편한 심리 <span>© 2026</span></footer></div>
}
