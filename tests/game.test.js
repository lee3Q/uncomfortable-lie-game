import test from 'node:test'
import assert from 'node:assert/strict'
import { applyChoice, getEnding, initialState, rounds } from '../src/game.js'

test('게임은 7개의 서로 다른 라운드를 제공한다', () => {
  assert.equal(rounds.length, 7)
  assert.equal(new Set(rounds.map((round) => round.prompt)).size, 7)
  assert.ok(rounds.every((round) => round.truth && round.lie && round.evade && round.cue))
})

test('선택은 의심·불안·관계 상태와 선택 기록을 변경한다', () => {
  const next = applyChoice(initialState, 'truth', rounds[0])
  assert.equal(next.round, 1)
  assert.deepEqual(next.choices, [{ round: 1, choice: 'truth' }])
  assert.ok(next.suspicion < initialState.suspicion)
  assert.ok(next.relationship > initialState.relationship)
  assert.ok(next.anxiety > initialState.anxiety)
})

test('극단적인 상태는 서로 다른 복수 엔딩으로 분기된다', () => {
  assert.equal(getEnding({ suspicion: 90, anxiety: 20, relationship: 40 }).key, 'exposed')
  assert.equal(getEnding({ suspicion: 10, anxiety: 20, relationship: 90 }).key, 'trust')
  assert.equal(getEnding({ suspicion: 45, anxiety: 80, relationship: 50 }).key, 'collapse')
  assert.equal(getEnding({ suspicion: 45, anxiety: 40, relationship: 50 }).key, 'open')
})
