import { useEffect, useRef, useState } from 'react'
import {
  applyChoice,
  clearSavedState,
  createInitialState,
  getCrossActCallback,
  getAutopsy,
  getEnding,
  getScene,
  loadState,
  pinContradiction,
  replayToScene,
  saveState,
  scenes,
} from './game'
import { createAudioController } from './audio'
import AutopsyMap from './components/AutopsyMap'

const keys = { truth: '1', lie: '2', evade: '3' }
const focusableSelector = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function useDialogFocus(dialogRef, closeRef, onClose) {
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const previousFocus = document.activeElement
    closeRef.current?.focus()
    const dialog = dialogRef.current
    if (!dialog) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = [...dialog.querySelectorAll(focusableSelector)]
      if (focusable.length === 0) {
        event.preventDefault()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    dialog.addEventListener('keydown', onKeyDown)
    return () => {
      dialog.removeEventListener('keydown', onKeyDown)
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    }
  }, [closeRef, dialogRef])
}

function Meter({ label, value, tone, hint }) {
  return (
    <div className="meter" title={hint} role="meter" aria-label={label} aria-valuenow={value} aria-valuemin="0" aria-valuemax="100">
      <div className="meter-line"><span>{label}</span><strong>{value}</strong></div>
      <div className="meter-track" aria-hidden="true"><span className={tone} style={{ width: `${value}%` }} /></div>
    </div>
  )
}

function AudioToggle({ muted, onToggleMute }) {
  return <button className="utility-button audio-toggle" onClick={onToggleMute} aria-pressed={muted} aria-label={muted ? '소리 켜기' : '소리 끄기'}>{muted ? '소리 켜기' : '소리 끄기'}</button>
}

function Start({ hasSave, onStart, onResume, muted, onToggleMute }) {
  return (
    <main className="shell landing">
      <div className="eyebrow">CASE FILE 06 · OFFLINE / SINGLE PLAYER</div>
      <h1>불편한<br /><em>거짓말</em></h1>
      <p className="lead">대답하는 순간, 상대는 네 말보다<br />말하지 않은 것을 기억한다.</p>
      <div className="landing-card">
        <p>6막 · 36씬 · 6개의 결말</p>
        <AudioToggle muted={muted} onToggleMute={onToggleMute} />
        <button className="button button-primary" onClick={onStart}>심문실 들어가기 <span>↗</span></button>
        {hasSave && <button className="button button-quiet" onClick={onResume}>이어서 기록 열기 <span>→</span></button>}
        <p className="hint">1–3 선택 · 4 단서 보드 · L 진술 수첩 · E 보드 · S 저장 · Esc 닫기</p>
      </div>
      <p className="micro">이 게임에는 정답이 없습니다. 다만 결과는 남습니다.</p>
    </main>
  )
}

function Tutorial({ onBegin, onBack }) {
  return (
    <main className="shell briefing">
      <div className="eyebrow">BRIEFING 00 · BEFORE THE FIRST QUESTION</div>
      <h2>말은 세 가지.<br /><em>흔적은 더 많다.</em></h2>
      <div className="briefing-grid">
        <article><b>01</b><h3>대답을 고른다</h3><p>진실·거짓말·회피는 각각 의심, 평정심, 관계 신뢰, 진실 압박을 다르게 흔든다.</p></article>
        <article><b>02</b><h3>모순을 핀한다</h3><p>현장 단서를 수첩의 증언에 연결하라. 맞는 핀은 압박을 낮추고 틀린 핀은 기록으로 남는다.</p></article>
        <article><b>03</b><h3>네 말도 돌아온다</h3><p>두 막 뒤의 대질에서 예전 선택과 다른 답을 고르면 자기모순이 기록된다.</p></article>
      </div>
      <div className="briefing-actions"><button className="button button-primary" onClick={onBegin}>첫 질문 받기 <span>↗</span></button><button className="text-button" onClick={onBack}>돌아가기</button></div>
    </main>
  )
}

function TopBar({ onReset, onOpenLedger, onOpenBoard, onSave, notice, muted, onToggleMute }) {
  return (
    <header className="topbar">
      <div><span className="brand">불편한 거짓말</span><span className="case-id">CASE 06 / 오프라인 기록</span></div>
      <div className="top-actions">
        {notice && <span className="save-notice" role="status">{notice}</span>}
        <AudioToggle muted={muted} onToggleMute={onToggleMute} />
        <button className="utility-button" onClick={onSave} aria-label="현재 기록 빠른 저장">S 저장</button>
        <button className="utility-button" onClick={onOpenLedger} aria-label="진술 수첩 열기">L 수첩</button>
        <button className="utility-button" onClick={onOpenBoard} aria-label="단서와 모순 보드 열기">E 보드</button>
        <button className="utility-button danger-text" onClick={onReset} aria-label="게임을 처음부터 리셋">리셋</button>
      </div>
    </header>
  )
}

function Axes({ state }) {
  return (
    <section className="axes" aria-label="현재 심리 상태">
      <div className="eyebrow">LIVE READOUT</div>
      <h3>네가 남긴 압력</h3>
      <Meter label="의심도" value={state.suspicion} tone="red" hint="상대가 너를 의심하는 정도" />
      <Meter label="평정심" value={state.composure} tone="gold" hint="말과 몸이 일치하는 정도" />
      <Meter label="관계 신뢰" value={state.trust} tone="blue" hint="상대가 관계를 이어갈 의지" />
      <Meter label="진실 압박" value={state.truthPressure} tone="rose" hint="숨긴 사실이 돌아오는 압력" />
      <p className="axis-note">숫자는 판결이 아니라, 다음 질문의 온도다.</p>
    </section>
  )
}

function Ledger({ state, scene, onClose }) {
  const closeRef = useRef(null)
  const dialogRef = useRef(null)
  useDialogFocus(dialogRef, closeRef, onClose)
  const items = state.testimonies.slice().reverse()
  return (
    <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside ref={dialogRef} className="drawer" role="dialog" aria-modal="true" aria-labelledby="ledger-title">
        <div className="drawer-head"><div><div className="eyebrow">L · STATEMENT LEDGER</div><h2 id="ledger-title">진술 수첩</h2></div><button ref={closeRef} className="close-button" onClick={onClose} aria-label="진술 수첩 닫기">Esc</button></div>
        <p className="drawer-intro">네가 말한 문장과 상대의 질문은 같은 무게로 남는다. 대질은 이 기록을 다시 읽는다.</p>
        <div className="ledger-list">
          {items.length === 0 && <p className="empty-state">아직 기록된 문장이 없다. 첫 대답부터 수첩에 남는다.</p>}
          {items.map((item) => <article className={`ledger-entry ${item.type}`} key={item.id}><div className="entry-meta"><span>{item.type === 'player' ? '나의 진술' : item.speaker}</span><span>SCENE {String(item.sceneIndex + 1).padStart(2, '0')}</span></div><p>“{item.line}”</p>{item.tell && <div className="tell-grid"><span>멈춤 {item.tell.hesitation.toFixed(1)}초</span><span>시선 · {item.tell.gaze}</span><span>어휘 · {item.tell.wording}</span></div>}</article>)}
        </div>
        <div className="drawer-foot">현재 장면 · {scene?.actTitle || '결과 보고서'}</div>
      </aside>
    </div>
  )
}

function EvidenceBoard({ state, selectedClueId, setSelectedClueId, onPin, onClose, feedback }) {
  const closeRef = useRef(null)
  const dialogRef = useRef(null)
  useDialogFocus(dialogRef, closeRef, onClose)
  const selected = state.evidence.find((item) => item.id === selectedClueId) || state.evidence[state.evidence.length - 1]
  const npcLines = state.testimonies.filter((item) => item.type === 'npc').slice().reverse()
  return (
    <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside ref={dialogRef} className="drawer board-drawer" role="dialog" aria-modal="true" aria-labelledby="board-title">
        <div className="drawer-head"><div><div className="eyebrow">E · CLUE / CONTRADICTION BOARD</div><h2 id="board-title">단서·모순 보드</h2></div><button ref={closeRef} className="close-button" onClick={onClose} aria-label="단서 보드 닫기">Esc</button></div>
        <p className="drawer-intro">단서를 먼저 고른 뒤, 균열이 생긴 질문에 <strong>핀 꽂기</strong>를 눌러 연결한다.</p>
        <div className="board-layout">
          <section><h3>현장 단서 <span>{state.evidence.length}</span></h3><div className="clue-list">{state.evidence.slice().reverse().map((clue) => <button key={clue.id} className={`clue-card ${selected?.id === clue.id ? 'active' : ''}`} onClick={() => setSelectedClueId(clue.id)}><span>{clue.label}</span><b>{clue.body}</b>{state.pins.some((pin) => pin.clueId === clue.id) && <i>핀 완료</i>}</button>)}</div></section>
          <section><h3>기록된 질문 <span>{npcLines.length}</span></h3><div className="target-list">{npcLines.map((line) => <article className="target-card" key={line.id}><div><span>{line.speaker} · SCENE {String(line.sceneIndex + 1).padStart(2, '0')}</span><p>{line.line}</p></div><button disabled={!selected?.targetTestimonyId || state.pins.some((pin) => pin.clueId === selected.id)} onClick={() => onPin(selected.id, line.id)}>핀 꽂기</button></article>)}</div></section>
        </div>
        {selected && <div className="selected-clue"><span>선택한 단서 · {selected.label}</span><p>{selected.body}</p></div>}
        {feedback && <p className={`board-feedback ${feedback.ok ? 'ok' : 'bad'}`} role="status">{feedback.text}</p>}
      </aside>
    </div>
  )
}

function ChoiceButton({ choice, selected, onChoose }) {
  return <button data-choice-id={choice.id} className={`choice-card ${selected ? 'selected' : ''}`} onClick={onChoose} aria-pressed={selected} aria-label={`${keys[choice.id]}번 ${choice.label}: ${choice.text}`}><span className="choice-number">{keys[choice.id]}</span><span className="choice-copy"><strong>{choice.label}</strong><small>{choice.text}</small></span><span className="choice-arrow">→</span></button>
}

function Game({ state, setState, onReset, onSave, notice, setNotice, muted, onToggleMute, onAudioStart }) {
  const scene = getScene(state)
  const [selected, setSelected] = useState(null)
  const [panel, setPanel] = useState(null)
  const [selectedClueId, setSelectedClueId] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const nextButton = useRef(null)
  const stateRef = useRef(state)

  useEffect(() => { setSelected(null); setFeedback(null) }, [scene?.id])
  useEffect(() => { stateRef.current = state }, [state])
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.isComposing || event.key === 'Process' || event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'Escape') { setPanel(null); return }
      if (panel) return
      const target = event.target instanceof HTMLElement ? event.target : document.activeElement
      const choiceButton = target?.closest('[data-choice-id]')
      const interactiveTarget = target?.closest(focusableSelector)
      if (interactiveTarget && !choiceButton && target !== nextButton.current) return
      if (event.key.toLowerCase() === 'l') { setPanel('ledger'); return }
      if (event.key.toLowerCase() === 'e' || event.key === '4') { setPanel('board'); return }
      if (event.key.toLowerCase() === 's') { onSave(); return }
      if (/^[1-3]$/.test(event.key) && scene) {
        const choice = scene.choices[Number(event.key) - 1]
        onAudioStart()
        setSelected(choice.id)
        setFeedback({ ok: true, text: '선택이 기록 대기 중이다. Enter로 다음 질문으로 넘긴다.' })
      }
      if (event.key === 'Enter' && selected) {
        const isInteractiveTarget = Boolean(interactiveTarget)
        const isNextButton = target === nextButton.current
        if (isInteractiveTarget && !choiceButton && !isNextButton) return
        if (!choiceButton || choiceButton.dataset.choiceId === selected) {
          event.preventDefault()
          nextButton.current?.click()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [panel, scene, selected, onSave])
  if (!scene) return null
  const currentChoice = scene.choices.find((choice) => choice.id === selected)
  const choose = (choice) => { onAudioStart(); setSelected(choice); setFeedback(null) }
  const next = () => {
    if (!selected) return
    setState((current) => applyChoice(current, selected, scene))
    setSelected(null)
    setNotice('')
  }
  const pin = (clueId, testimonyId) => {
    const before = stateRef.current
    const after = pinContradiction(before, clueId, testimonyId)
    if (after === before) return
    stateRef.current = after
    setState(after)
    const pin = after.pins.find((item) => item.clueId === clueId)
    setFeedback({ ok: pin?.correct, text: pin?.correct ? '정확한 모순이다. 진술의 시간축이 맞물렸다.' : '이 연결은 기록에 남았지만 모순으로 확인되지 않았다.' })
  }
  const callback = getCrossActCallback(state, scene)
  const cross = scene.crossExamines && state.choices.find((item) => item.sceneId === scene.crossExamines)
  const visibleChoices = callback?.choices || scene.choices
  return (
    <>
      <div className="game-background" aria-hidden={panel ? 'true' : undefined} inert={panel ? true : undefined}>
        <main className="shell game-shell">
          <TopBar onReset={onReset} onOpenLedger={() => setPanel('ledger')} onOpenBoard={() => setPanel('board')} onSave={onSave} notice={notice} muted={muted} onToggleMute={onToggleMute} />
          <div className="progress-line"><span style={{ width: `${(state.sceneIndex / scenes.length) * 100}%` }} /></div>
          <div className="game-grid">
            <Axes state={state} />
            <section className="scene-column" aria-labelledby="scene-question">
              <div className="scene-kicker"><span>{scene.actTitle}</span><span>{String(scene.index + 1).padStart(2, '0')} / {scenes.length} · {scene.place}</span></div>
              <p className="scene-subtitle">{scene.actSubtitle}</p>
              <div className="question-block"><div className="avatar" aria-hidden="true">{scene.speaker.slice(0, 1)}</div><div><p className="speaker">{scene.speaker} · 질문을 바꿔 말하지 않는다</p><h2 id="scene-question">“{scene.prompt}”</h2></div></div>
              {callback && <div className="cross-exam dynamic-callback" role="note"><span>ACT {callback.sourceSceneIndex < 6 ? '01' : callback.sourceSceneIndex < 12 ? '02' : '03'} · 기록 콜백</span><p>“{callback.quote}”</p><strong>{callback.prompt}</strong><small>{callback.discrepancy}</small></div>}
              {!callback && cross && <div className="cross-exam" role="note"><span>두 막 전의 네 진술</span><p>“{state.testimonies.find((item) => item.id === `${cross.sceneId}-player`)?.line || '기록을 찾는 중'}”</p><small>이번 대답이 달라지면 자기모순으로 기록된다.</small></div>}
              <div className="choice-area"><p className="choice-label">{callback ? '대질에 어떻게 응할까?' : '어떻게 대답할까?'} <span>숫자키 1–3 · 4 보드</span></p><div className="choice-list">{visibleChoices.map((choice) => <ChoiceButton key={choice.id} choice={choice} selected={selected === choice.id} onChoose={() => choose(choice.id)} />)}</div></div>
              {selected && <div className="reaction" aria-live="polite"><div><span>미세 반응</span><p>{scene.clue.body}</p></div><div className="micro-tell"><span>네가 남긴 흔적</span><p>멈춤 {currentChoice.id === 'evade' ? '2.6' : currentChoice.id === 'lie' ? '0.4' : '1.8'}초 · {currentChoice.id === 'evade' ? '주어를 지웠다' : currentChoice.id === 'lie' ? '문장을 잘랐다' : '구체적인 시각을 덧붙였다'}</p></div></div>}
              <div className="scene-actions"><button ref={nextButton} className="button button-primary next-button" disabled={!selected} onClick={next}>{state.sceneIndex === scenes.length - 1 ? '최종 기록 남기기' : '다음 질문'} <span>↗</span></button><button className="button button-quiet" onClick={() => setPanel('board')}>단서 핀 꽂기 <span>E</span></button></div>
            </section>
          </div>
        </main>
      </div>
      {panel === 'ledger' && <Ledger state={state} scene={scene} onClose={() => setPanel(null)} />}
      {panel === 'board' && <EvidenceBoard state={state} selectedClueId={selectedClueId} setSelectedClueId={setSelectedClueId} onPin={pin} onClose={() => setPanel(null)} feedback={feedback} />}
    </>
  )
}

function Result({ state, onReplay, onReset, onOpenLedger, onJump, muted, onToggleMute, background = false }) {
  const autopsy = getAutopsy(state)
  const ending = getEnding(state)
  return (
    <main className="shell result-shell" aria-hidden={background ? 'true' : undefined} inert={background ? true : undefined}>
      <div className="eyebrow">CASE CLOSED · LIE AUTOPSY / BRANCH MAP</div>
      <div className={`ending-card ${ending.tone}`}><p>YOUR ENDING · {ending.key.toUpperCase()}</p><h1>{ending.title}</h1><blockquote>{ending.text}</blockquote></div>
      <section className="autopsy-grid">
        <div><div className="section-label">거짓말 해부</div><h2>남겨진 흔적</h2><div className="result-meters"><Meter label="의심도" value={state.suspicion} tone="red" /><Meter label="평정심" value={state.composure} tone="gold" /><Meter label="관계 신뢰" value={state.trust} tone="blue" /><Meter label="진실 압박" value={state.truthPressure} tone="rose" /></div></div>
        <div><div className="section-label">선택 비율</div><h2>분기 지도</h2><div className="branch-list">{autopsy.branchMap.map((item) => <div className="branch-row" key={item.label}><span>{item.label}</span><strong className={item.tone}>{item.value}</strong></div>)}</div><p className="autopsy-note">모순 핀 정확도 {autopsy.pinAccuracy}% · 자기모순 {autopsy.selfContradictions}회 · 총 진술 {autopsy.choiceTotal}개</p></div>
      </section>
      <AutopsyMap autopsy={autopsy} onJump={onJump} />
      <section className="ending-map"><div className="section-label">가능한 여섯 결말</div><div className="ending-map-grid">{Object.values({ clear: '기록된 진실', confession: '늦은 자백', exposed: '문장 사이의 들통', fracture: '먼저 무너진 평정', silence: '아무도 답하지 않은 밤', witness: '불편한 증인' }).map((title) => <span className={title === ending.title ? 'current' : ''} key={title}>{title}</span>)}</div></section>
      <div className="result-actions"><button className="button button-primary" onClick={onReplay}>다시 심문하기 <span>↺</span></button><button className="button button-quiet" onClick={onOpenLedger}>진술 수첩 보기 <span>L</span></button><AudioToggle muted={muted} onToggleMute={onToggleMute} /><button className="text-button" onClick={onReset}>시작 화면으로</button></div>
    </main>
  )
}

export default function App() {
  const [initialSavedState] = useState(() => loadState())
  const [state, setState] = useState(() => initialSavedState || createInitialState())
  const [screen, setScreen] = useState(() => {
    return initialSavedState?.phase === 'result' ? 'result' : initialSavedState?.phase === 'playing' ? 'game' : 'start'
  })
  const [notice, setNotice] = useState('')
  const [resultLedger, setResultLedger] = useState(false)
  const [muted, setMuted] = useState(false)
  const audioRef = useRef(null)
  const noticeTimerRef = useRef(null)
  const [hasSave, setHasSave] = useState(() => initialSavedState?.phase === 'playing')

  useEffect(() => {
    if (state.phase !== 'start' && saveState(state)) setHasSave(true)
  }, [state])
  useEffect(() => {
    audioRef.current = createAudioController()
    return () => audioRef.current?.stop()
  }, [])
  useEffect(() => {
    if (state.phase === 'result') {
      audioRef.current?.stop()
      return
    }
    audioRef.current?.setMuted(muted)
    audioRef.current?.update(state)
  }, [muted, state.phase, state.suspicion, state.truthPressure])
  useEffect(() => () => window.clearTimeout(noticeTimerRef.current), [])
  const save = () => {
    const saved = saveState(state)
    if (saved) setHasSave(true)
    setNotice(saved ? '저장됨 · 이 브라우저에만 기록' : '저장할 수 없음 · 브라우저 저장소를 확인')
    window.clearTimeout(noticeTimerRef.current)
    noticeTimerRef.current = window.setTimeout(() => setNotice(''), 2400)
  }
  const startAudio = () => audioRef.current?.start()
  const begin = () => { const next = { ...createInitialState(), phase: 'playing' }; startAudio(); setState(next); setScreen('game'); if (saveState(next)) setHasSave(true) }
  const reset = () => {
    audioRef.current?.stop()
    const cleared = clearSavedState()
    const remainingSave = cleared ? null : loadState()
    setHasSave(remainingSave?.phase === 'playing')
    setState(createInitialState())
    setScreen('start')
    setResultLedger(false)
  }
  const replay = () => { const next = { ...createInitialState(), phase: 'playing' }; startAudio(); setState(next); setScreen('game'); setResultLedger(false); if (saveState(next)) setHasSave(true) }
  const jumpToScene = (sceneIndex) => {
    if (!Number.isInteger(sceneIndex) || sceneIndex < 0 || sceneIndex >= scenes.length) return
    const next = replayToScene(state, sceneIndex)
    if (!next) return
    startAudio()
    setState(next)
    setScreen('game')
    setResultLedger(false)
    if (saveState(next)) setHasSave(true)
  }
  const toggleMute = () => setMuted((value) => !value)
  if (resultLedger) return <><Result state={state} onReplay={replay} onReset={reset} onOpenLedger={() => setResultLedger(false)} onJump={jumpToScene} muted={muted} onToggleMute={toggleMute} background /><Ledger state={state} scene={null} onClose={() => setResultLedger(false)} /></>
  if (screen === 'start') return <div className="app"><Start hasSave={hasSave} onStart={() => setScreen('tutorial')} onResume={() => { const saved = loadState(); if (saved?.phase !== 'playing') return; setState(saved); startAudio(); setScreen('game') }} muted={muted} onToggleMute={toggleMute} /></div>
  if (screen === 'tutorial') return <div className="app"><Tutorial onBegin={begin} onBack={() => setScreen('start')} /></div>
  if (screen === 'result' || state.phase === 'result') return <div className="app"><Result state={state} onReplay={replay} onReset={reset} onOpenLedger={() => setResultLedger(true)} onJump={jumpToScene} muted={muted} onToggleMute={toggleMute} /></div>
  return <div className="app"><Game state={state} setState={setState} onReset={reset} onSave={save} notice={notice} setNotice={setNotice} muted={muted} onToggleMute={toggleMute} onAudioStart={startAudio} /></div>
}
