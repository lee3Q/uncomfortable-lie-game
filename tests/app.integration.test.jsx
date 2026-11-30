// @vitest-environment jsdom

import { readFileSync } from 'node:fs'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import AutopsyMap from '../src/components/AutopsyMap'
import { applyChoice, createInitialState, loadState, SAVE_KEY, saveState } from '../src/game'

const styles = readFileSync('src/styles.css', 'utf8')

function clickButton(name) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function press(key) {
  fireEvent.keyDown(window, { key })
}

function contrastRatio(foreground, background) {
  const luminance = (hex) => {
    const channels = hex.slice(1).match(/.{2}/g).map((value) => Number.parseInt(value, 16) / 255)
    const linear = channels.map((value) => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    return (0.2126 * linear[0]) + (0.7152 * linear[1]) + (0.0722 * linear[2])
  }
  const light = Math.max(luminance(foreground), luminance(background))
  const dark = Math.min(luminance(foreground), luminance(background))
  return (light + 0.05) / (dark + 0.05)
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
  window.localStorage.clear()
})

describe('불편한 거짓말 DOM과 키보드 통합 흐름', () => {
  it('타이틀부터 여섯 막, 모순 핀, 거짓말 해부까지 클릭과 키보드로 완주한다', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: /불편한\s*거짓말/ })).toBeTruthy()
    clickButton(/심문실 들어가기/)
    expect(screen.getByRole('heading', { name: /말은 세 가지/ })).toBeTruthy()
    clickButton(/첫 질문 받기/)
    expect(screen.getByText(/1막 · 식기 아래의 이름/)).toBeTruthy()
    expect(screen.getByText(/현관의 센서등이 꺼진 뒤/)).toBeTruthy()

    clickButton(/1번 진실/)
    clickButton(/다음 질문/)
    expect(screen.getByText(/1:24 · 식탁/)).toBeTruthy()

    press('1')
    press('Enter')
    expect(screen.getByText(/1:31 · 주방 문/)).toBeTruthy()

    press('2')
    press('Enter')
    press('3')
    press('Enter')
    press('1')
    press('Enter')
    press('2')
    press('Enter')
    expect(screen.getByText(/2막 · 젖은 복도의 시간/)).toBeTruthy()

    press('4')
    const board = screen.getByRole('dialog', { name: '단서·모순 보드' })
    expect(board).toBeTruthy()
    const contradictionTarget = screen.getAllByRole('article').find((article) => article.textContent.includes('SCENE 05'))
    expect(contradictionTarget).toBeTruthy()
    fireEvent.click(within(contradictionTarget).getByRole('button', { name: '핀 꽂기' }))
    expect(screen.getByRole('status').textContent).toMatch(/정확한 모순/)

    press('Escape')
    expect(screen.queryByRole('dialog', { name: '단서·모순 보드' })).toBeNull()

    for (let sceneIndex = 6; sceneIndex < 36; sceneIndex += 1) {
      press(String((sceneIndex % 3) + 1))
      press('Enter')
    }

    expect(screen.getByText(/CASE CLOSED · LIE AUTOPSY/)).toBeTruthy()
    expect(screen.getByText('거짓말 해부')).toBeTruthy()
    expect(screen.getByText(/가능한 여섯 결말/)).toBeTruthy()
    expect(screen.getByRole('group', { name: /거짓말이 번진 경로/ })).toBeTruthy()
    expect(screen.getByText('REPLAY JUMP POINTS')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /SCENE 03 다시 보기 ↗/ }))
    expect(screen.getByText(/1:31 · 주방 문/)).toBeTruthy()
    expect(JSON.parse(window.localStorage.getItem(SAVE_KEY)).sceneIndex).toBe(2)
  })

  it('Act 4에서 이전 막의 거짓말을 정확히 인용하고 대질 분기를 키보드로 고른다', () => {
    render(<App />)
    clickButton(/심문실 들어가기/)
    clickButton(/첫 질문 받기/)

    clickButton(/2번 거짓말/)
    clickButton(/다음 질문/)
    for (let sceneIndex = 1; sceneIndex < 18; sceneIndex += 1) {
      clickButton(/1번 진실/)
      clickButton(/다음 질문/)
    }

    expect(screen.getByText(/ACT 01 · 기록 콜백/)).toBeTruthy()
    expect(screen.getAllByText(/아니\. 복도 끝에서 기다리고 있었어\./).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /기록을 인정한다/ })).toBeTruthy()
    press('2')
    expect(screen.getByRole('button', { name: /세부를 다시 바꾼다/ }).getAttribute('aria-pressed')).toBe('true')
    press('Enter')
    expect(screen.getByText(/4:08 · 녹음실/)).toBeTruthy()
    press('l')
    const ledger = screen.getByRole('dialog', { name: '진술 수첩' })
    expect(ledger).toBeTruthy()
    expect(within(ledger).getByText('“기억의 빈틈을 새 문장으로 덮어 둔다.”')).toBeTruthy()
    press('Escape')
  })

  it('손상된 localStorage에서도 새 타이틀 화면으로 안전하게 복구한다', () => {
    window.localStorage.setItem(SAVE_KEY, '{not valid json')

    render(<App />)

    expect(screen.getByRole('heading', { name: /불편한\s*거짓말/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /이어서 기록 열기/ })).toBeNull()
  })

  it('저장소가 리셋을 무시하면 남은 기록을 다시 열 수 있게 보인다', () => {
    const saved = applyChoice({ ...createInitialState(), phase: 'playing' }, 'truth')
    expect(saveState(saved, window.localStorage)).toBe(true)
    expect(window.localStorage.getItem(SAVE_KEY)).toBeTruthy()
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {})

    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '게임을 처음부터 리셋' }))

    expect(window.localStorage.getItem(SAVE_KEY)).toBeTruthy()
    expect(loadState(window.localStorage)).toBeTruthy()
    expect(screen.getByRole('button', { name: /이어서 기록 열기/ })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /이어서 기록 열기/ }))
    expect(screen.getByText(/1:24 · 식탁/)).toBeTruthy()
  })

  it('시작 단계 저장은 진행 재개 버튼으로 잘못 노출되지 않는다', () => {
    expect(saveState(createInitialState(), window.localStorage)).toBe(true)

    render(<App />)

    expect(screen.queryByRole('button', { name: /이어서 기록 열기/ })).toBeNull()
  })

  it('선택 버튼을 처음 Enter로 고른 뒤 같은 버튼에서 다시 Enter로 확정한다', () => {
    render(<App />)
    clickButton(/심문실 들어가기/)
    clickButton(/첫 질문 받기/)

    const choice = screen.getByRole('button', { name: /1번 진실/ })
    fireEvent.click(choice)
    fireEvent.keyDown(choice, { key: 'Enter' })

    expect(screen.getByText(/1:24 · 식탁/)).toBeTruthy()
  })

  it('선택 뒤 상단 저장 버튼의 Enter는 질문을 넘기지 않는다', () => {
    render(<App />)
    clickButton(/심문실 들어가기/)
    clickButton(/첫 질문 받기/)
    clickButton(/1번 진실/)

    const saveButton = screen.getByRole('button', { name: '현재 기록 빠른 저장' })
    saveButton.focus()
    fireEvent.keyDown(saveButton, { key: 'Enter' })

    expect(screen.getByText(/1:17 · 현관/)).toBeTruthy()
    expect(screen.queryByText(/저장됨 · 이 브라우저에만 기록/)).toBeNull()
  })

  it('상단 컨트롤에 포커스가 있을 때 숫자 단축키가 선택을 바꾸지 않는다', () => {
    render(<App />)
    clickButton(/심문실 들어가기/)
    clickButton(/첫 질문 받기/)

    const saveButton = screen.getByRole('button', { name: '현재 기록 빠른 저장' })
    saveButton.focus()
    fireEvent.keyDown(saveButton, { key: '1' })

    expect(screen.getByRole('button', { name: /1번 진실/ }).getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByRole('button', { name: /2번 거짓말/ }).getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByRole('button', { name: /3번 회피/ }).getAttribute('aria-pressed')).toBe('false')
  })

  it('대화상자가 열리면 배경 게임을 보조기술과 키보드에서 격리한다', () => {
    render(<App />)
    clickButton(/심문실 들어가기/)
    clickButton(/첫 질문 받기/)
    press('4')

    const background = document.querySelector('.game-background')
    expect(background.getAttribute('aria-hidden')).toBe('true')
    expect(background.hasAttribute('inert')).toBe(true)

    press('Escape')
    expect(background.hasAttribute('inert')).toBe(false)
    expect(background.getAttribute('aria-hidden')).toBeNull()
  })

  it('수정키와 IME 조합 중 숫자 입력은 게임 선택 단축키를 가로채지 않는다', () => {
    render(<App />)
    clickButton(/심문실 들어가기/)
    clickButton(/첫 질문 받기/)

    const choice = screen.getByRole('button', { name: /1번 진실/ })
    fireEvent.keyDown(window, { key: '1', ctrlKey: true })
    fireEvent.keyDown(window, { key: '1', isComposing: true })

    expect(choice.getAttribute('aria-pressed')).toBe('false')
  })

  it('주요 버튼의 이름과 포커스·대비 스타일 가드레일을 유지한다', () => {
    render(<App />)

    const buttons = screen.getAllByRole('button')
    expect(buttons.length).toBeGreaterThan(0)
    for (const button of buttons) {
      expect(button.textContent.trim() || button.getAttribute('aria-label')).toBeTruthy()
    }

    expect(styles).toMatch(/button:focus-visible\s*\{/)
    expect(styles).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(contrastRatio('#f1eee8', '#101113')).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio('#c3c5ca', '#101113')).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio('#d0d0d0', '#1c1e23')).toBeGreaterThanOrEqual(4.5)
  })

  it('한 막의 첫 장면과 여섯 번째 장면 핀이 SVG에서 겹치지 않는다', () => {
    const autopsy = {
      actBranches: Array.from({ length: 6 }, (_, index) => ({ act: index + 1, truth: 0, lie: 0, evade: 0 })),
      lieNodes: [],
      pinNodes: [
        { clueId: 'clue-1', correct: true, label: '첫 단서', sceneIndex: 0 },
        { clueId: 'clue-6', correct: true, label: '여섯 번째 단서', sceneIndex: 5 },
      ],
      replayPoints: [],
    }

    const { container } = render(<AutopsyMap autopsy={autopsy} onJump={() => {}} />)
    const paths = [...container.querySelectorAll('.autopsy-pin-node path')].map((path) => path.getAttribute('d'))

    expect(new Set(paths).size).toBe(2)
  })

  it('손상된 해부 입력이 결과 지도 렌더링을 중단시키지 않는다', () => {
    expect(() => render(<AutopsyMap autopsy={null} onJump={null} />)).not.toThrow()

    expect(screen.getByRole('group', { name: /거짓말이 번진 경로/ })).toBeTruthy()
    expect(screen.getByText('다시 볼 거짓말이 아직 기록되지 않았다.')).toBeTruthy()
  })

  it('무작위로 손상된 해부 좌표와 문장은 SVG 속성으로 새지 않는다', () => {
    const malformed = {
      actBranches: [
        { truth: Infinity, lie: -4, evade: '많음' },
        { truth: Symbol('truth'), lie: Number.NaN, evade: null },
      ],
      lieNodes: [
        { sceneIndex: -1, id: 'discarded' },
        { sceneIndex: 99, id: 'discarded' },
        { sceneIndex: 2, id: {}, line: null },
      ],
      pinNodes: [
        { sceneIndex: undefined, clueId: 'discarded' },
        { sceneIndex: 3, label: null },
      ],
      replayPoints: [
        { sceneIndex: NaN, sceneId: 'discarded' },
        { sceneIndex: 4, label: null },
      ],
    }

    const { container, unmount } = render(<AutopsyMap autopsy={malformed} onJump={() => {}} />)
    const svgAttributes = [...container.querySelectorAll('svg *')].flatMap((element) => element.getAttributeNames().map((name) => element.getAttribute(name)))

    expect(svgAttributes.join(' ')).not.toMatch(/NaN|undefined/)
    expect(container.querySelectorAll('.autopsy-act-node')).toHaveLength(2)
    expect(container.querySelectorAll('.autopsy-lie-node')).toHaveLength(1)
    expect(container.querySelectorAll('.autopsy-pin-node')).toHaveLength(1)
    expect(container.querySelectorAll('.replay-point')).toHaveLength(1)
    unmount()

    let seed = 0x13579bdf
    const nextRandom = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 0x100000000
    }
    const randomSceneIndex = () => [NaN, -1, 36, String(Math.floor(nextRandom() * 36)), Math.floor(nextRandom() * 42) - 3][Math.floor(nextRandom() * 5)]
    const fuzzed = {
      actBranches: Array.from({ length: 12 }, () => ({ truth: nextRandom() * 10 - 5, lie: Infinity, evade: Symbol('evade') })),
      lieNodes: Array.from({ length: 48 }, (_, index) => ({ sceneIndex: randomSceneIndex(), id: index % 3 ? null : `fuzz-${index}`, line: index % 2 ? {} : '기록' })),
      pinNodes: Array.from({ length: 48 }, (_, index) => ({ sceneIndex: randomSceneIndex(), clueId: index % 2 ? null : `pin-${index}`, label: index % 3 ? {} : '단서' })),
      replayPoints: Array.from({ length: 48 }, (_, index) => ({ sceneIndex: randomSceneIndex(), sceneId: index % 2 ? null : `scene-${index}`, label: index % 3 ? {} : '다시 보기' })),
    }
    const fuzzedRender = render(<AutopsyMap autopsy={fuzzed} onJump={() => {}} />)
    const fuzzedAttributes = [...fuzzedRender.container.querySelectorAll('svg *')].flatMap((element) => element.getAttributeNames().map((name) => element.getAttribute(name)))

    expect(fuzzedAttributes.join(' ')).not.toMatch(/NaN|undefined/)
    fuzzedRender.unmount()

    const hostile = new Proxy({}, { get() { throw new Error('autopsy unavailable') } })
    expect(() => render(<AutopsyMap autopsy={hostile} onJump={null} />)).not.toThrow()
  })

  it('SVG 거짓말 노드는 Enter와 Space로 다시 보기 지점을 연다', () => {
    const onJump = vi.fn()
    const { container } = render(<AutopsyMap autopsy={{ lieNodes: [{ sceneIndex: 4, id: 'lie-4', line: '기록' }] }} onJump={onJump} />)
    const node = container.querySelector('.autopsy-lie-node')

    expect(node.getAttribute('role')).toBe('button')
    expect(node.getAttribute('tabindex')).toBe('0')
    fireEvent.keyDown(node, { key: 'Enter' })
    fireEvent.keyDown(node, { key: ' ' })

    expect(onJump).toHaveBeenNthCalledWith(1, 4)
    expect(onJump).toHaveBeenNthCalledWith(2, 4)
  })

  it('해부 지도 입력 배열은 화면 노드 수 상한을 넘기지 않는다', () => {
    const autopsy = {
      actBranches: [],
      lieNodes: Array.from({ length: 100 }, (_, sceneIndex) => ({ sceneIndex: sceneIndex % 36, id: `lie-${sceneIndex}` })),
      pinNodes: Array.from({ length: 100 }, (_, sceneIndex) => ({ sceneIndex: sceneIndex % 36, clueId: `pin-${sceneIndex}` })),
      replayPoints: Array.from({ length: 100 }, (_, sceneIndex) => ({ sceneIndex: sceneIndex % 36, sceneId: `scene-${sceneIndex}` })),
    }

    const { container } = render(<AutopsyMap autopsy={autopsy} onJump={() => {}} />)

    expect(container.querySelectorAll('.autopsy-lie-node')).toHaveLength(36)
    expect(container.querySelectorAll('.autopsy-pin-node')).toHaveLength(36)
    expect(container.querySelectorAll('.replay-point')).toHaveLength(36)
  })

  it('무효 항목이 앞에 쌓여도 유효한 해부 기록을 화면 상한 안에서 보존한다', () => {
    const validLie = { sceneIndex: 4, id: 'valid-lie', line: '기록' }
    const validPin = { sceneIndex: 4, clueId: 'valid-pin', label: '단서' }
    const validReplay = { sceneIndex: 4, sceneId: 'valid-scene', label: '다시 보기' }
    const autopsy = {
      actBranches: [{ truth: 0, lie: 1, evade: 0 }],
      lieNodes: [...Array.from({ length: 40 }, () => ({ sceneIndex: -1 })), validLie],
      pinNodes: [...Array.from({ length: 40 }, () => ({ sceneIndex: 99 })), validPin],
      replayPoints: [...Array.from({ length: 40 }, () => ({ sceneIndex: NaN })), validReplay],
    }

    const { container } = render(<AutopsyMap autopsy={autopsy} onJump={() => {}} />)

    expect(container.querySelectorAll('.autopsy-lie-node')).toHaveLength(1)
    expect(container.querySelectorAll('.autopsy-pin-node')).toHaveLength(1)
    expect(container.querySelectorAll('.replay-point')).toHaveLength(1)
  })

  it('해부 지도의 외부 문장 길이를 SVG 표시 상한 안에서 제한한다', () => {
    const hugeText = '기록 '.repeat(5000)
    const { container } = render(<AutopsyMap autopsy={{
      lieNodes: [{ sceneIndex: 4, id: 'long-lie', line: hugeText }],
      pinNodes: [{ sceneIndex: 4, clueId: 'long-pin', label: hugeText, correct: true }],
      replayPoints: [{ sceneIndex: 4, sceneId: 'long-scene', label: hugeText }],
    }} onJump={() => {}} />)

    const titles = [...container.querySelectorAll('svg title')].map((title) => title.textContent)
    expect(titles.every((title) => title.length <= 220)).toBe(true)
    expect(container.querySelector('.replay-point').textContent.length).toBeLessThanOrEqual(170)
  })

  it('비정상적으로 큰 해부 배열은 제한된 입력만 읽는다', () => {
    let propertyReads = 0
    const huge = new Proxy([{ sceneIndex: 4, id: 'first', clueId: 'first', sceneId: 'first', line: '기록', label: '단서' }], {
      get(target, property, receiver) {
        propertyReads += 1
        if (property === 'length') return 1_000_000
        return Reflect.get(target, property, receiver)
      },
    })

    const { container } = render(<AutopsyMap autopsy={{ actBranches: huge, lieNodes: huge, pinNodes: huge, replayPoints: huge }} onJump={() => {}} />)

    expect(container.querySelectorAll('.autopsy-lie-node')).toHaveLength(1)
    expect(propertyReads).toBeLessThan(1_100)
  })

  it('해부 지도 분기 수는 한 막의 여섯 선택을 넘겨 표시하지 않는다', () => {
    const { container } = render(<AutopsyMap autopsy={{ actBranches: [{ truth: 0, lie: Number.MAX_VALUE, evade: 0 }] }} onJump={() => {}} />)

    expect(container.querySelector('.autopsy-act-count').textContent).toBe('6/6')
  })

  it('단서 보드의 연속 핀 입력은 첫 번째 핀을 잃지 않는다', () => {
    render(<App />)
    clickButton(/심문실 들어가기/)
    clickButton(/첫 질문 받기/)
    clickButton(/1번 진실/)
    clickButton(/다음 질문/)
    clickButton(/1번 진실/)
    clickButton(/다음 질문/)
    clickButton(/단서 핀 꽂기/)

    const correctTarget = screen.getAllByRole('article').find((article) => article.textContent.includes('SCENE 01'))
    expect(correctTarget).toBeTruthy()

    act(() => {
      const button = within(correctTarget).getByRole('button', { name: '핀 꽂기' })
      fireEvent.click(button)
      fireEvent.click(button)
    })

    expect(screen.getByRole('status').textContent).toMatch(/정확한 모순/)
    expect(screen.getByText('핀 완료')).toBeTruthy()
  })

  it('심리 축 미터를 보조기술이 0부터 100까지의 현재 값으로 읽을 수 있다', () => {
    render(<App />)
    clickButton(/심문실 들어가기/)
    clickButton(/첫 질문 받기/)

    const meters = screen.getAllByRole('meter')
    expect(meters).toHaveLength(4)
    for (const meter of meters) {
      expect(meter.getAttribute('aria-valuemin')).toBe('0')
      expect(meter.getAttribute('aria-valuemax')).toBe('100')
      expect(Number(meter.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(0)
      expect(Number(meter.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(100)
    }
  })

  it('Act 5와 Act 6도 이전 거짓말 콜백을 화면과 수첩에 보존한다', () => {
    render(<App />)
    clickButton(/심문실 들어가기/)
    clickButton(/첫 질문 받기/)

    const answer = (key) => {
      press(key)
      press('Enter')
    }

    answer('2')
    for (let sceneIndex = 1; sceneIndex < 24; sceneIndex += 1) answer('1')
    expect(screen.getByText(/5:04 · 작은 방/)).toBeTruthy()
    expect(screen.getByText(/ACT 01 · 기록 콜백/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /기록을 인정한다/ })).toBeTruthy()

    for (let sceneIndex = 24; sceneIndex < 30; sceneIndex += 1) answer('1')
    expect(screen.getByText(/6:02 · 빈 식탁/)).toBeTruthy()
    expect(screen.getByText(/ACT 01 · 기록 콜백/)).toBeTruthy()
    answer('2')
    press('l')
    expect(screen.getByRole('dialog', { name: '진술 수첩' })).toBeTruthy()
    expect(screen.getByText('“기억의 빈틈을 새 문장으로 덮어 둔다.”')).toBeTruthy()
  })

  it('결과 수첩이 열리면 결과 화면을 보조기술에서 격리한다', () => {
    render(<App />)
    clickButton(/심문실 들어가기/)
    clickButton(/첫 질문 받기/)

    for (let sceneIndex = 0; sceneIndex < 36; sceneIndex += 1) {
      press('1')
      press('Enter')
    }

    clickButton(/진술 수첩 보기/)
    const result = document.querySelector('.result-shell')
    expect(result.getAttribute('aria-hidden')).toBe('true')
    expect(result.hasAttribute('inert')).toBe(true)
  })
})
