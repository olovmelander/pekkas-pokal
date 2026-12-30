import { describe, it, expect, vi } from 'vitest';
import { Color, Group, Matrix4, Vector3 } from 'three';
import { createPractice } from '../src/games/shared/discipline.js';
import { landingGuide } from '../src/games/shared/landing-guide.js';
import { transferForecast, transferOutlook, DEFAULT_SQUAD } from '../src/games/fantasy/rules.js';
import { buildRacingLine } from '../src/games/kart/ai.js';
import { createRoute } from '../src/games/kart/route.js';
import { createDrivingLine } from '../src/games/kart/guide.js';
import { advancePace, paceStep } from '../src/games/triathlon/rules.js';
import { placementTarget, hitsTarget } from '../src/games/pingis/rules.js';
import { timedParry } from '../src/games/fencing/combat-rules.js';
import { hookContact, lureCharges } from '../src/games/fishing/rules.js';
import { comboTimeLeft, advanceCombo } from '../src/games/pinball/combos.js';
import { ClayBody, N } from '../src/games/clay/clay.js';

describe('Single events and their records', () => {
  function tournament() {
    const game = {
      root: { classList: { toggle: vi.fn() } }, ui: { querySelector: vi.fn() },
      listen: vi.fn(), showPanel: vi.fn(), saveBest: vi.fn()
    };
    const select = vi.fn();
    const events = [{ name: 'A', kind: 'first' }, { name: 'B', kind: 'second' }];
    const practice = createPractice(game, 'cup', events, 500, select);
    const click = (id) => game.listen.mock.calls[0][2]({ target: { closest: () => ({ dataset: { practice: id } }) } });
    return { game, practice, select, click };
  }

  it('lets a cup continue, but intercepts a practice finish, retry and return to cup', () => {
    const { game, practice, select, click } = tournament();
    expect(practice.result(1, 300, 'cup')).toBe(false);
    click('1');
    expect(select).toHaveBeenLastCalledWith(1);
    expect(practice.result(1, 120, 'attempt')).toBe(true);
    expect(practice.menu()).toContain('300 p');
    game.showPanel.mock.calls.at(-1)[0].onStart();
    expect(practice.active).toBe(true);
    expect(select).toHaveBeenLastCalledWith(1);
    click('menu');
    game.showPanel.mock.calls.at(-1)[0].onStart();
    expect(practice.active).toBe(false);
    expect(select).toHaveBeenLastCalledWith(0);
    expect(game.saveBest).not.toHaveBeenCalled();
  });

  it('ignores corrupt records and saves each best to its own key', () => {
    const storage = { getItem: () => '999999', setItem: vi.fn() };
    vi.stubGlobal('localStorage', storage);
    try {
      const { practice } = tournament();
      expect(practice.menu()).not.toContain('999');
      for (const n of [100, 200, 190]) practice.result(0, n, '');
      expect(storage.setItem).toHaveBeenCalledTimes(2);
      expect(storage.setItem).toHaveBeenLastCalledWith('pp-cup-event-first', '200');
    } finally { vi.unstubAllGlobals(); }
  });

  it('distinguishes an ordinary landing, a hit and a penalty', () => {
    const marker = landingGuide(new Group(), 0.4);
    marker.aim(1, 4, false);
    expect(marker.children[1].visible).toBe(false);
    marker.aim(2, 5, true);
    expect(marker.children[1].visible).toBe(true);
    const hit = marker.children[0].material.color.clone();
    marker.aim(1, 2, true, true);
    expect(marker.children[0].material.color.equals(hit)).toBe(false);
    expect(marker.position.z).toBe(2);
    marker.disposeInk();
  });
});

describe('Planning and racing aids', () => {
  it('limits forecasts to actual remaining games and triples only the next fixture', () => {
    const args = [DEFAULT_SQUAD, 'brook', 4, 'ash'];
    const plan = { squad: DEFAULT_SQUAD, captain: 'brook', slot: 4, incoming: 'ash', seed: 123 };
    const delta = (round, triple) => transferForecast(...args, round, 123, triple).delta;
    expect(transferOutlook({ ...plan, round: 3, triple: true, rounds: 3 }).delta).toBeCloseTo(delta(3, true) + delta(4, false));
    expect(transferOutlook({ ...plan, round: 0, triple: false, rounds: 1 }).delta).toBeCloseTo(delta(0, false));
  });

  it('points chevrons down the actual route on either side of the start line', () => {
    const track = createRoute(), guide = createDrivingLine(track, buildRacingLine(track));
    const driver = { distance: -20, speed: 0 };
    guide.update(driver, true);
    const matrix = new Matrix4(), color = new Color();
    for (let i = 0; i < guide.mesh.count - 1; i++) {
      guide.mesh.getMatrixAt(i, matrix);
      const forward = new Vector3(0, 0, 1).transformDirection(matrix);
      const here = new Vector3().setFromMatrixPosition(matrix);
      guide.mesh.getMatrixAt(i + 1, matrix);
      expect(new Vector3().setFromMatrixPosition(matrix).sub(here).normalize().dot(forward)).toBeGreaterThan(0.7);
    }
    guide.mesh.getColorAt(0, color);
    expect(color.g).toBeGreaterThan(color.r);
    guide.update({ ...driver, speed: 100 }, true);
    guide.mesh.getColorAt(0, color);
    expect(color.r).toBeGreaterThan(color.g);
    guide.update({ ...driver, reversing: true }, true);
    expect(guide.mesh.visible).toBe(false);
    guide.update(driver, false);
    expect(guide.mesh.visible).toBe(false);
  });

  it('banks sprint time while resting and charges only for the uncovered part of a push', () => {
    const runner = { speed: 8, stage: 0, stamina: 50, reserve: 1.5, surge: true };
    expect(paceStep({ ...runner, surge: false }, 0.3).reserve).toBe(1.5);
    expect(paceStep(runner, 2)).toMatchObject({ stamina: 40.5, reserve: 0 });
    const finish = advancePace(runner, 1, 0.5);
    expect(finish.reserve).toBeCloseTo(1.5 - finish.time);
    expect(finish.stamina).toBe(50);
  });
});

describe('Skill rewards', () => {
  it('credits only a first legal player bounce inside one of four rotating rings', () => {
    const zones = Array.from({ length: 4 }, (_, n) => placementTarget(n));
    expect(new Set(zones.map(z => JSON.stringify(z))).size).toBe(4);
    const ball = { pos: zones[0], lastHitter: 'me', bounces: 0, floorBounces: 0 };
    expect(hitsTarget(ball, placementTarget(4))).toBe(true);
    for (const change of [{ bounces: 1 }, { floorBounces: 1 }, { lastHitter: 'ai' }, { pos: zones[1] }]) {
      expect(hitsTarget({ ...ball, ...change }, zones[0])).toBe(false);
    }
  });

  it('rewards a late legal change of guard, never a held guard or attack', () => {
    expect(timedParry('guard', 'high', 'high', 0.18)).toBe(true);
    for (const t of [-1, 0.181, Infinity]) expect(timedParry('guard', 'high', 'high', t)).toBe(false);
    expect(timedParry('lunge', 'high', 'high', 0.1)).toBe(false);
    expect(timedParry('guard', 'low', 'high', 0.1)).toBe(false);
  });

  it('reserves the luminous lure for otherwise missed catches on the way up', () => {
    expect([0, 1, 2, 4, 6, 8].map(lureCharges)).toEqual([0, 0, 1, 2, 3, 3]);
    expect(hookContact(0.7, 1, true, 2)).toBe('hook');
    expect(hookContact(-1.4, 1, true, 2)).toBe('glow');
    expect(hookContact(1.4, 1, false, 2)).toBeNull();
    expect(hookContact(1.4, 1, true, 0)).toBeNull();
    expect(hookContact(2, 1, true, 1)).toBeNull();
  });

  it('starts at one, refreshes the rolling window and grants one eligible third-shot save', () => {
    const first = advanceCombo({ n: 0, t: 0 }, 250, true, 0);
    expect(first.combo.n).toBe(1);
    const second = advanceCombo(first.combo, 3600, true, 0);
    expect(second.combo.n).toBe(2);
    expect(comboTimeLeft(second.combo, 5350)).toBeCloseTo(0.5);
    expect(advanceCombo(second.combo, 7100, true, 0).combo.n).toBe(1);
    expect(advanceCombo(second.combo, 6100, true, 0).saveUntil).toBe(9100);
    expect(advanceCombo(second.combo, 6100, true, 8500).saveUntil).toBe(11500);
    expect(advanceCombo(second.combo, 6100, false, 0).saveUntil).toBe(0);
  });
});

describe('Lerskulptur surface decoration', () => {
  it('wraps the unbroken exterior design without distorting the thrown shape', () => {
    const body = new ClayBody();
    const shape = new Float32Array(N).fill(0.74);
    body.update(shape);
    const plain = body.col.slice(), positions = body.pos.slice();
    for (const pattern of [1, 2]) {
      body.pattern = pattern;
      const fired = body.firedGeometry(shape, { color: 0x174687, rim: 0xdac483, metal: true });
      expect(positions.every((p, i) => body.pos[i] === p)).toBe(true);
      expect(body.col.some((c, i) => c !== plain[i])).toBe(true);
      for (const colors of [body.col, fired.attributes.color.array]) {
        for (let row = 1; row <= N; row++) {
          const start = row * 65 * 3, end = start + 64 * 3;
          expect(colors.slice(start, start + 3)).toEqual(colors.slice(end, end + 3));
        }
      }
      fired.dispose();
    }
    body.dispose();
  });
});
