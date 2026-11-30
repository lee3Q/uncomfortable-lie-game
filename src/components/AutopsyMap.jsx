import { useId } from 'react'

const WIDTH = 760
const HEIGHT = 310
const actX = (act) => 58 + ((act - 1) * 128)
const lieY = (sceneIndex) => 116 + ((sceneIndex % 6) * 25)
const pinY = (sceneIndex) => 268 - ((sceneIndex % 6) * 20)

function activateOnKey(event, action) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    action()
  }
}

function objectList(value) {
  return Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') : []
}

function ActNode({ branch, index }) {
  const x = actX(index + 1)
  const total = branch.truth + branch.lie + branch.evade
  return (
    <g className="autopsy-act-node">
      <circle cx={x} cy="58" r="22" />
      <text x={x} y="54" textAnchor="middle">{String(index + 1).padStart(2, '0')}</text>
      <text className="autopsy-act-count" x={x} y="68" textAnchor="middle">{total}/6</text>
      <text className="autopsy-act-label" x={x} y="95" textAnchor="middle">{branch.lie ? `거짓 ${branch.lie}` : '기록 없음'}</text>
    </g>
  )
}

function LieNode({ node, onJump }) {
  const x = actX(node.act)
  const y = lieY(node.sceneIndex)
  const action = () => onJump(node.sceneIndex)
  return (
    <g
      className="autopsy-lie-node"
      role="button"
      tabIndex="0"
      aria-label={`SCENE ${String(node.sceneIndex + 1).padStart(2, '0')} 거짓말 다시 보기`}
      onClick={action}
      onKeyDown={(event) => activateOnKey(event, action)}
    >
      <title>{`SCENE ${String(node.sceneIndex + 1).padStart(2, '0')} · ${node.line}`}</title>
      <circle cx={x} cy={y} r="8" className={node.selfContradiction ? 'compounded' : ''} />
      <text x={x + 14} y={y + 4}>S{String(node.sceneIndex + 1).padStart(2, '0')}</text>
    </g>
  )
}

function PinNode({ pin }) {
  if (pin.sceneIndex === null) return null
  const x = actX(Math.floor((pin.sceneIndex ?? 0) / 6) + 1)
  const y = pinY(pin.sceneIndex)
  return (
    <g className={`autopsy-pin-node ${pin.correct ? 'success' : 'failed'}`}>
      <title>{`${pin.correct ? '정확한' : '틀린'} 모순 핀 · ${pin.label}`}</title>
      <path d={`M ${x} ${y - 7} l 7 7 l -7 7 l -7 -7 Z`} />
      <text x={x + 12} y={y + 4}>{pin.correct ? '핀 성공' : '핀 실패'}</text>
    </g>
  )
}

export default function AutopsyMap({ autopsy = {}, onJump = () => {} }) {
  const titleId = useId()
  const descriptionId = useId()
  const source = autopsy && typeof autopsy === 'object' ? autopsy : {}
  const jump = typeof onJump === 'function' ? onJump : () => {}
  const actBranches = objectList(source.actBranches)
  const lieNodes = objectList(source.lieNodes)
  const pinNodes = objectList(source.pinNodes)
  const replayPoints = objectList(source.replayPoints)
  const liesByAct = actBranches.map((branch) => branch.lie).join(' · ')
  return (
    <section className="autopsy-map" aria-labelledby={titleId}>
      <div className="section-label">SVG LIE AUTOPSY</div>
      <h2 id={titleId}>거짓말이 번진 경로</h2>
      <p id={descriptionId} className="autopsy-map-intro">막마다 쌓인 선택과 모순 핀을 한 장의 기록으로 겹쳐 보았다. 붉은 점을 선택하면 해당 장면부터 다시 심문한다.</p>
      <div className="autopsy-map-frame">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-labelledby={`${titleId} ${descriptionId}`}>
          <path className="autopsy-spine" d="M 58 58 H 698" />
          {actBranches.map((branch, index) => <ActNode branch={branch} index={index} key={branch.act ?? index} />)}
          {actBranches.slice(0, -1).map((branch, index) => <path className="autopsy-branch" d={`M ${actX(index + 1) + 22} 58 H ${actX(index + 2) - 22}`} key={`branch-${branch.act ?? index}`} />)}
          {lieNodes.map((node, index) => <LieNode node={node} onJump={jump} key={node.id ?? `lie-${index}`} />)}
          {pinNodes.map((pin, index) => <PinNode pin={pin} key={pin.clueId ?? `pin-${index}`} />)}
          <text className="autopsy-axis-label" x="10" y="120">거짓말</text>
          <text className="autopsy-axis-label" x="10" y="270">모순 핀</text>
        </svg>
      </div>
      <div className="autopsy-map-meta">
        <span><i className="legend-dot lie" />거짓말 · 막별 {liesByAct}</span>
        <span><i className="legend-dot pin" />정확한 핀 {pinNodes.filter((pin) => pin.correct).length}</span>
        <span><i className="legend-dot failed" />틀린 핀 {pinNodes.filter((pin) => !pin.correct).length}</span>
      </div>
      <div className="replay-points">
        <div className="section-label">REPLAY JUMP POINTS</div>
        {replayPoints.length === 0 && <p className="empty-state">다시 볼 거짓말이 아직 기록되지 않았다.</p>}
        {replayPoints.map((point, index) => <button className="replay-point" key={point.sceneId ?? `replay-${index}`} onClick={() => jump(point.sceneIndex)}>{point.label} <span>↗</span></button>)}
      </div>
    </section>
  )
}
