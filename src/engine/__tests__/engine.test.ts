import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { EN_LOCALE, TR_LOCALE, t } from '../../data/locales';
import { NIGHT_1 } from '../../data/nights/night1';
import { LedgerEngine } from '../LedgerEngine';
import type { InspectionZoneDef, InspectionZoneId } from '../types';

const ENGINE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function collectEngineSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      results.push(...collectEngineSourceFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      results.push(fullPath);
    }
  }
  return results;
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
}

function revealClueForVisitor(engine: LedgerEngine): void {
  const visitor = engine.getCurrentVisitor();
  const clueZone = visitor.zones.find((z) => z.isClue);
  if (clueZone) {
    engine.inspectZone(clueZone.id);
  }
}

function matchCurrentContradiction(engine: LedgerEngine): void {
  const visitor = engine.getCurrentVisitor();
  if (visitor.correctCrossCheckId === null) return;
  revealClueForVisitor(engine);
  const res = engine.markCrossCheck(visitor.correctCrossCheckId);
  expect(res.matched).toBe(true);
}

describe('1. Static architectural guard (src/engine/)', () => {
  it('contains zero phaser imports/references and zero DOM globals in executable code', () => {
    const files = collectEngineSourceFiles(ENGINE_DIR);
    expect(files.length).toBeGreaterThanOrEqual(2);

    const phaserImportPattern =
      /(?:from|import|require)\s*(?:\(\s*)?['"][^'"]*phaser[^'"]*['"]/i;
    const phaserTokenPattern = /\bphaser\b/i;
    const domGlobalPattern = /\b(?:window|document|HTMLCanvasElement)\b/;

    for (const file of files) {
      const raw = readFileSync(file, 'utf8');
      const codeOnly = stripComments(raw);

      expect(phaserImportPattern.test(raw), `phaser import in ${file}`).toBe(false);
      expect(phaserTokenPattern.test(codeOnly), `phaser reference in ${file}`).toBe(false);
      expect(domGlobalPattern.test(codeOnly), `DOM global in ${file}`).toBe(false);
    }
  });
});

describe('2. All 5 endings (precedence & thresholds)', () => {
  it('triggers ASSASSINATED immediately when admitting Leyla (visitor 0)', () => {
    const engine = new LedgerEngine(NIGHT_1);
    const res = engine.applyVerdict('ADMIT');
    const state = engine.getState();

    expect(res.accepted).toBe(true);
    expect(res.isGameOver).toBe(true);
    expect(res.ending).toBe('ASSASSINATED');
    expect(state.history).toHaveLength(1);
    expect(state.endingVisitorId).toBe('leyla');
    expect(state.masterInquisitor).toBe(false);
  });

  it('triggers ASSASSINATED when admitting Safiye (visitor 3) after surviving 0-2', () => {
    const engine = new LedgerEngine(NIGHT_1);
    expect(engine.applyVerdict('GUARDS').isGameOver).toBe(false);
    expect(engine.applyVerdict('ADMIT').isGameOver).toBe(false);
    expect(engine.applyVerdict('ADMIT').isGameOver).toBe(false);

    const res = engine.applyVerdict('ADMIT');
    const state = engine.getState();

    expect(res.ending).toBe('ASSASSINATED');
    expect(state.isGameOver).toBe(true);
    expect(state.history).toHaveLength(4);
    expect(state.endingVisitorId).toBe('safiye');
    expect(state.masterInquisitor).toBe(false);
  });

  it('triggers OVERTHROWN immediately when unrest reaches 2 before visitor 4', () => {
    const engine = new LedgerEngine(NIGHT_1);
    // Leyla GUARDS (unrest=0), Dilruba DISMISS (unrest=1), Mihrimah GUARDS (unrest=2)
    expect(engine.applyVerdict('GUARDS').isGameOver).toBe(false);
    expect(engine.applyVerdict('DISMISS').isGameOver).toBe(false);
    const res = engine.applyVerdict('GUARDS');
    const state = engine.getState();

    expect(res.ending).toBe('OVERTHROWN');
    expect(state.isGameOver).toBe(true);
    expect(state.unrest).toBe(2);
    expect(state.visitorIndex).toBe(2);
    expect(state.history).toHaveLength(3);
    expect(state.endingVisitorId).toBe('mihrimah');
    expect(state.masterInquisitor).toBe(false);
  });

  it('triggers DAWN_AMBUSH at night end when threat reaches 2', () => {
    const engine = new LedgerEngine(NIGHT_1);
    engine.applyVerdict('DISMISS');
    engine.applyVerdict('ADMIT');
    engine.applyVerdict('ADMIT');
    const res = engine.applyVerdict('DISMISS');
    const state = engine.getState();

    expect(res.ending).toBe('DAWN_AMBUSH');
    expect(state.isGameOver).toBe(true);
    expect(state.threat).toBe(2);
    expect(state.unrest).toBe(0);
    expect(state.assassinsCaught).toBe(0);
    expect(state.masterInquisitor).toBe(false);
  });

  it('triggers FRAGILE_DAWN for all three partial-error combinations', () => {
    // (threat=1, unrest=0)
    const threatOnly = new LedgerEngine(NIGHT_1);
    threatOnly.applyVerdict('DISMISS');
    threatOnly.applyVerdict('ADMIT');
    threatOnly.applyVerdict('ADMIT');
    threatOnly.applyVerdict('GUARDS');
    expect(threatOnly.getState()).toMatchObject({
      isGameOver: true,
      ending: 'FRAGILE_DAWN',
      threat: 1,
      unrest: 0,
      assassinsCaught: 1,
    });

    // (threat=0, unrest=1)
    const unrestOnly = new LedgerEngine(NIGHT_1);
    unrestOnly.applyVerdict('GUARDS');
    unrestOnly.applyVerdict('DISMISS');
    unrestOnly.applyVerdict('ADMIT');
    unrestOnly.applyVerdict('GUARDS');
    expect(unrestOnly.getState()).toMatchObject({
      isGameOver: true,
      ending: 'FRAGILE_DAWN',
      threat: 0,
      unrest: 1,
      assassinsCaught: 2,
    });

    // (threat=1, unrest=1)
    const both = new LedgerEngine(NIGHT_1);
    both.applyVerdict('DISMISS');
    both.applyVerdict('DISMISS');
    both.applyVerdict('ADMIT');
    both.applyVerdict('GUARDS');
    expect(both.getState()).toMatchObject({
      isGameOver: true,
      ending: 'FRAGILE_DAWN',
      threat: 1,
      unrest: 1,
      assassinsCaught: 1,
    });
  });

  it('triggers IRON_DAWN strictly when threat === 0 && unrest === 0 (Mihrimah ADMIT or DISMISS)', () => {
    const admitMihrimah = new LedgerEngine(NIGHT_1);
    admitMihrimah.applyVerdict('GUARDS');
    admitMihrimah.applyVerdict('ADMIT');
    admitMihrimah.applyVerdict('ADMIT');
    admitMihrimah.applyVerdict('GUARDS');
    expect(admitMihrimah.getState()).toMatchObject({
      isGameOver: true,
      ending: 'IRON_DAWN',
      threat: 0,
      unrest: 0,
      assassinsCaught: 2,
    });

    const dismissMihrimah = new LedgerEngine(NIGHT_1);
    dismissMihrimah.applyVerdict('GUARDS');
    dismissMihrimah.applyVerdict('ADMIT');
    dismissMihrimah.applyVerdict('DISMISS');
    dismissMihrimah.applyVerdict('GUARDS');
    expect(dismissMihrimah.getState()).toMatchObject({
      isGameOver: true,
      ending: 'IRON_DAWN',
      threat: 0,
      unrest: 0,
      assassinsCaught: 2,
    });
  });
});

describe('3. Contradiction map & Master Inquisitor', () => {
  it('defines the exact Night 1 contradiction map and totalContradictions === 3', () => {
    const map = Object.fromEntries(
      NIGHT_1.visitors.map((v) => [v.id, v.correctCrossCheckId]),
    );
    expect(map).toEqual({
      leyla: 'spy_B',
      dilruba: null,
      mihrimah: 'spy_A',
      safiye: 'ledger_safiye',
    });

    const engine = new LedgerEngine(NIGHT_1);
    expect(engine.getState().totalContradictions).toBe(3);
  });

  it('returns shake with zero penalty on wrong row and NO_CONTRADICTION on Dilruba', () => {
    const engine = new LedgerEngine(NIGHT_1);
    revealClueForVisitor(engine);

    const wrongLeyla = engine.markCrossCheck('spy_A');
    expect(wrongLeyla).toMatchObject({
      matched: false,
      alreadyMatched: false,
      needsEvidence: false,
      shake: true,
      reason: 'MISMATCH',
    });
    expect(engine.getState().unrest).toBe(0);
    expect(engine.getState().threat).toBe(0);

    engine.applyVerdict('GUARDS');
    expect(engine.getCurrentVisitor().id).toBe('dilruba');

    const dilrubaCheck = engine.markCrossCheck('ledger_dilruba');
    expect(dilrubaCheck).toMatchObject({
      matched: false,
      alreadyMatched: false,
      needsEvidence: false,
      shake: true,
      reason: 'NO_CONTRADICTION',
    });
    expect(engine.getState().unrest).toBe(0);
    expect(engine.getState().threat).toBe(0);
  });

  it('awards masterInquisitor on IRON_DAWN and FRAGILE_DAWN only when all 3 contradictions are matched', () => {
    const ironMaster = new LedgerEngine(NIGHT_1);
    matchCurrentContradiction(ironMaster);
    ironMaster.applyVerdict('GUARDS');
    ironMaster.applyVerdict('ADMIT');
    matchCurrentContradiction(ironMaster);
    ironMaster.applyVerdict('ADMIT');
    matchCurrentContradiction(ironMaster);
    ironMaster.applyVerdict('GUARDS');
    expect(ironMaster.getState()).toMatchObject({
      ending: 'IRON_DAWN',
      contradictionsMatchedCount: 3,
      masterInquisitor: true,
    });

    const fragileMaster = new LedgerEngine(NIGHT_1);
    matchCurrentContradiction(fragileMaster);
    fragileMaster.applyVerdict('DISMISS');
    fragileMaster.applyVerdict('ADMIT');
    matchCurrentContradiction(fragileMaster);
    fragileMaster.applyVerdict('ADMIT');
    matchCurrentContradiction(fragileMaster);
    fragileMaster.applyVerdict('GUARDS');
    expect(fragileMaster.getState()).toMatchObject({
      ending: 'FRAGILE_DAWN',
      contradictionsMatchedCount: 3,
      masterInquisitor: true,
    });

    const ironIncomplete = new LedgerEngine(NIGHT_1);
    matchCurrentContradiction(ironIncomplete);
    ironIncomplete.applyVerdict('GUARDS');
    ironIncomplete.applyVerdict('ADMIT');
    matchCurrentContradiction(ironIncomplete);
    ironIncomplete.applyVerdict('ADMIT');
    // Skip matching Safiye's contradiction (2/3)
    ironIncomplete.applyVerdict('GUARDS');
    expect(ironIncomplete.getState()).toMatchObject({
      ending: 'IRON_DAWN',
      contradictionsMatchedCount: 2,
      masterInquisitor: false,
    });
  });

  it('never awards masterInquisitor on ASSASSINATED, OVERTHROWN, or DAWN_AMBUSH even with contradictions matched', () => {
    // ASSASSINATED with 3/3 matched
    const assassinated = new LedgerEngine(NIGHT_1);
    matchCurrentContradiction(assassinated);
    assassinated.applyVerdict('GUARDS');
    assassinated.applyVerdict('ADMIT');
    matchCurrentContradiction(assassinated);
    assassinated.applyVerdict('ADMIT');
    matchCurrentContradiction(assassinated);
    assassinated.applyVerdict('ADMIT');
    expect(assassinated.getState()).toMatchObject({
      ending: 'ASSASSINATED',
      contradictionsMatchedCount: 3,
      masterInquisitor: false,
    });

    // DAWN_AMBUSH with 3/3 matched
    const ambush = new LedgerEngine(NIGHT_1);
    matchCurrentContradiction(ambush);
    ambush.applyVerdict('DISMISS');
    ambush.applyVerdict('ADMIT');
    matchCurrentContradiction(ambush);
    ambush.applyVerdict('ADMIT');
    matchCurrentContradiction(ambush);
    ambush.applyVerdict('DISMISS');
    expect(ambush.getState()).toMatchObject({
      ending: 'DAWN_AMBUSH',
      contradictionsMatchedCount: 3,
      masterInquisitor: false,
    });

    // OVERTHROWN with contradictions matched before falling
    const overthrown = new LedgerEngine(NIGHT_1);
    matchCurrentContradiction(overthrown);
    overthrown.applyVerdict('GUARDS');
    overthrown.applyVerdict('DISMISS');
    matchCurrentContradiction(overthrown);
    overthrown.applyVerdict('GUARDS');
    expect(overthrown.getState()).toMatchObject({
      ending: 'OVERTHROWN',
      contradictionsMatchedCount: 2,
      masterInquisitor: false,
    });
  });
});

describe('4. Exploit guards & state immutability', () => {
  it('enforces max 2 unique questions per visitor and rejects unknown/duplicate IDs', () => {
    const engine = new LedgerEngine(NIGHT_1);

    const unknown = engine.askQuestion('q999');
    expect(unknown).toMatchObject({ accepted: false, reason: 'UNKNOWN_QUESTION' });

    const first = engine.askQuestion('q1');
    expect(first).toMatchObject({ accepted: true, questionsRemaining: 1 });

    const dup = engine.askQuestion('q1');
    expect(dup).toMatchObject({ accepted: false, reason: 'ALREADY_ASKED', questionsRemaining: 1 });

    const second = engine.askQuestion('q2');
    expect(second).toMatchObject({ accepted: true, questionsRemaining: 0 });

    const third = engine.askQuestion('q3');
    expect(third).toMatchObject({ accepted: false, reason: 'LIMIT_REACHED', questionsRemaining: 0 });
  });

  it('guards confront and upgrades CONFRONT once to PRESS_CONTRADICTION after match', () => {
    const engine = new LedgerEngine(NIGHT_1);

    expect(engine.canConfront()).toEqual({ allowed: false, mode: 'NONE' });
    expect(engine.confront().performed).toBe(false);

    // Non-clue zone unlocks normal CONFRONT
    const eyeScan = engine.inspectZone('eyes');
    expect(eyeScan).toMatchObject({ revealed: true, alreadyRevealed: false, isClue: false, canConfront: true });
    expect(engine.inspectZone('eyes')).toMatchObject({ revealed: false, alreadyRevealed: true });

    expect(engine.canConfront()).toEqual({ allowed: true, mode: 'CONFRONT' });
    const confrontRes = engine.confront();
    expect(confrontRes).toMatchObject({
      performed: true,
      mode: 'CONFRONT',
      speechKey: 'v.leyla.confront.reply',
      cueKey: 'v.leyla.confront.cue',
    });

    // Duplicate CONFRONT locked
    expect(engine.canConfront()).toEqual({ allowed: false, mode: 'NONE' });
    expect(engine.confront().performed).toBe(false);

    // Reveal clue + match contradiction unlocks PRESS_CONTRADICTION once
    engine.inspectZone('hands');
    expect(engine.markCrossCheck('spy_B').matched).toBe(true);
    expect(engine.canConfront()).toEqual({ allowed: true, mode: 'PRESS_CONTRADICTION' });

    const pressRes = engine.confront();
    expect(pressRes).toMatchObject({
      performed: true,
      mode: 'PRESS_CONTRADICTION',
      speechKey: 'v.leyla.press.reply',
      cueKey: 'v.leyla.press.cue',
      tensionLevel: 3,
    });

    expect(engine.canConfront()).toEqual({ allowed: false, mode: 'NONE' });
    expect(engine.confront().performed).toBe(false);
  });

  it('requires an isClue zone before markCrossCheck locks (including Mihrimah sleeve_trim vs hands)', () => {
    const engine = new LedgerEngine(NIGHT_1);

    // Leyla: cannot lock before revealing clue
    expect(engine.markCrossCheck('spy_B')).toMatchObject({
      matched: false,
      needsEvidence: true,
      shake: true,
      reason: 'NEEDS_EVIDENCE',
    });
    engine.inspectZone('eyes');
    expect(engine.markCrossCheck('spy_B')).toMatchObject({
      matched: false,
      needsEvidence: true,
      shake: true,
      reason: 'NEEDS_EVIDENCE',
    });
    expect(engine.getState().contradictionsMatchedCount).toBe(0);

    engine.applyVerdict('GUARDS');
    engine.applyVerdict('ADMIT');
    expect(engine.getCurrentVisitor().id).toBe('mihrimah');

    // Mihrimah: eyes, neck, and hands are all non-clues
    expect(engine.inspectZone('eyes').isClue).toBe(false);
    expect(engine.inspectZone('neck').isClue).toBe(false);
    expect(engine.inspectZone('hands').isClue).toBe(false);
    expect(engine.markCrossCheck('spy_A')).toMatchObject({
      matched: false,
      needsEvidence: true,
      shake: true,
      reason: 'NEEDS_EVIDENCE',
    });
    expect(engine.getState().currentInteraction.contradictionMatched).toBe(false);

    // Revealing sleeve_trim unlocks spy_A
    expect(engine.inspectZone('sleeve_trim').isClue).toBe(true);
    expect(engine.markCrossCheck('spy_A')).toMatchObject({
      matched: true,
      alreadyMatched: false,
      needsEvidence: false,
      shake: false,
    });
  });

  it('never double-increments contradictionsMatchedCount on double-tap', () => {
    const engine = new LedgerEngine(NIGHT_1);
    engine.inspectZone('hands');

    expect(engine.markCrossCheck('spy_B').matched).toBe(true);
    expect(engine.getState().contradictionsMatchedCount).toBe(1);

    const repeat = engine.markCrossCheck('spy_B');
    expect(repeat).toMatchObject({
      matched: true,
      alreadyMatched: true,
      needsEvidence: false,
      shake: false,
      reason: 'ALREADY_MATCHED',
    });
    expect(engine.getState().contradictionsMatchedCount).toBe(1);

    const wrongAfterLock = engine.markCrossCheck('spy_A');
    expect(wrongAfterLock).toMatchObject({
      matched: false,
      alreadyMatched: true,
      shake: false,
      reason: 'ALREADY_MATCHED',
    });
    expect(engine.getState().contradictionsMatchedCount).toBe(1);
  });

  it('rejects all mutating commands cleanly after game over', () => {
    const engine = new LedgerEngine(NIGHT_1);
    engine.applyVerdict('ADMIT'); // ASSASSINATED
    expect(engine.getState().isGameOver).toBe(true);

    expect(engine.askQuestion('q1')).toMatchObject({ accepted: false, reason: 'GAME_OVER' });
    expect(engine.inspectZone('hands')).toMatchObject({ revealed: false, reason: 'GAME_OVER' });
    expect(engine.markCrossCheck('spy_B')).toMatchObject({ matched: false, reason: 'GAME_OVER' });
    expect(engine.canConfront()).toEqual({ allowed: false, mode: 'NONE' });
    expect(engine.confront()).toMatchObject({ performed: false, mode: 'NONE' });
    expect(engine.applyVerdict('GUARDS')).toMatchObject({ accepted: false, reason: 'GAME_OVER' });
  });

  it('returns cloned state snapshots so caller mutations cannot corrupt internals', () => {
    const engine = new LedgerEngine(NIGHT_1);
    engine.askQuestion('q1');
    engine.inspectZone('hands');
    engine.applyVerdict('GUARDS');

    const snap = engine.getState() as {
      unrest: number;
      currentInteraction: { askedQuestionIds: string[]; revealedZones: InspectionZoneId[] };
      history: { revealedZones: InspectionZoneId[] }[];
    };

    snap.unrest = 99;
    snap.currentInteraction.askedQuestionIds.push('hack');
    snap.currentInteraction.revealedZones.push('eyes');
    snap.history[0].revealedZones.push('neck');
    snap.history.push(snap.history[0]);

    const fresh = engine.getState();
    expect(fresh.unrest).toBe(0);
    expect(fresh.currentInteraction.askedQuestionIds).toEqual([]);
    expect(fresh.currentInteraction.revealedZones).toEqual([]);
    expect(fresh.history).toHaveLength(1);
    expect(fresh.history[0].revealedZones).toEqual(['hands']);
  });
});

describe('5. Reset (PLAY AGAIN) & live language switching', () => {
  it('resets all counters, history, ending flags, and current interaction on reset()', () => {
    const engine = new LedgerEngine(NIGHT_1, 'en');
    matchCurrentContradiction(engine);
    engine.askQuestion('q1');
    engine.confront();
    engine.applyVerdict('DISMISS');
    engine.applyVerdict('DISMISS');
    engine.setLanguage('tr');
    engine.applyVerdict('GUARDS'); // OVERTHROWN

    expect(engine.getState().isGameOver).toBe(true);
    engine.reset();

    expect(engine.getState()).toEqual({
      nightNumber: 1,
      language: 'tr',
      visitorIndex: 0,
      unrest: 0,
      threat: 0,
      assassinsCaught: 0,
      contradictionsMatchedCount: 0,
      totalContradictions: 3,
      currentInteraction: {
        askedQuestionIds: [],
        revealedZones: [],
        contradictionMatched: false,
        markedTargetId: null,
        confronted: false,
        pressedContradiction: false,
        tensionLevel: 0,
        activeSpeechKey: 'v.leyla.claim',
        activeCueKey: 'v.leyla.greeting_cue',
      },
      history: [],
      isGameOver: false,
      ending: null,
      endingVisitorId: null,
      masterInquisitor: false,
    });

    engine.reset('en');
    expect(engine.getState().language).toBe('en');
  });

  it('switches language live mid-interrogation without losing any progress', () => {
    const engine = new LedgerEngine(NIGHT_1, 'en');
    engine.askQuestion('q1');
    engine.inspectZone('hands');
    engine.markCrossCheck('spy_B');
    engine.confront();

    const before = engine.getState();
    engine.setLanguage('tr');
    const afterTr = engine.getState();
    engine.setLanguage('en');
    const afterEn = engine.getState();

    expect(afterTr.language).toBe('tr');
    expect({ ...afterTr, language: before.language }).toEqual(before);
    expect(afterEn).toEqual(before);
  });
});

describe('6. Night 1 data integrity, coordinates & EN/TR parity', () => {
  it('maintains exact key parity and zero blank strings across EN and TR locales', () => {
    const enKeys = Object.keys(EN_LOCALE).sort();
    const trKeys = Object.keys(TR_LOCALE).sort();
    expect(trKeys).toEqual(enKeys);

    for (const key of enKeys) {
      expect(EN_LOCALE[key as keyof typeof EN_LOCALE].trim().length, `EN empty: ${key}`).toBeGreaterThan(0);
      expect(TR_LOCALE[key as keyof typeof TR_LOCALE].trim().length, `TR empty: ${key}`).toBeGreaterThan(0);
    }
  });

  it('resolves every string key referenced by NIGHT_1 in both EN and TR', () => {
    const keys: string[] = [NIGHT_1.titleKey, NIGHT_1.nextNightHookKey];
    for (const item of NIGHT_1.spyReport) {
      keys.push(item.labelKey, item.textKey);
    }
    for (const v of NIGHT_1.visitors) {
      keys.push(
        v.nameKey,
        v.titleKey,
        v.ledgerRecordKey,
        v.claimKey,
        v.greetingCueKey,
        v.confrontReplyKey,
        v.confrontCueKey,
        v.pressContradictionReplyKey,
        v.pressContradictionCueKey,
        v.trueIdentityKey,
        v.verdictOutcomes.ADMIT.stampKey,
        v.verdictOutcomes.ADMIT.noteKey,
        v.verdictOutcomes.DISMISS.stampKey,
        v.verdictOutcomes.DISMISS.noteKey,
        v.verdictOutcomes.GUARDS.stampKey,
        v.verdictOutcomes.GUARDS.noteKey,
      );
      for (const q of v.questions) {
        keys.push(q.textKey, q.replyKey, q.cueKey);
      }
      for (const z of v.zones) {
        keys.push(z.observationKey);
      }
    }

    for (const key of keys) {
      expect(Object.prototype.hasOwnProperty.call(EN_LOCALE, key), `Missing EN key: ${key}`).toBe(true);
      expect(Object.prototype.hasOwnProperty.call(TR_LOCALE, key), `Missing TR key: ${key}`).toBe(true);
      const enVal = t('en', key);
      const trVal = t('tr', key);
      expect(enVal.trim().length, `Blank EN value: ${key}`).toBeGreaterThan(0);
      expect(trVal.trim().length, `Blank TR value: ${key}`).toBeGreaterThan(0);
      expect(enVal).not.toBe(key);
      expect(trVal).not.toBe(key);
    }
  });

  it('verifies exact normalized inspection coordinates, Safiye framing, portraitUrl, and videoStates hooks', () => {
    const defaultCoords: Record<InspectionZoneId, [number, number]> = {
      eyes: [0.5, 0.25],
      neck: [0.5, 0.48],
      hands: [0.5, 0.76],
      sleeve_trim: [0.24, 0.6],
    };
    const safiyeCoords: Record<InspectionZoneId, [number, number]> = {
      eyes: [0.52, 0.28],
      neck: [0.55, 0.55],
      hands: [0.45, 0.85],
      sleeve_trim: [0.21, 0.66],
    };

    expect(NIGHT_1.visitors).toHaveLength(4);
    for (const visitor of NIGHT_1.visitors) {
      expect(visitor.portraitUrl.trim().length).toBeGreaterThan(0);
      expect(visitor.videoStates).toBeDefined();
      expect(typeof visitor.videoStates).toBe('object');
      expect(visitor.zones).toHaveLength(4);

      const expectedMap = visitor.id === 'safiye' ? safiyeCoords : defaultCoords;
      const byId = Object.fromEntries(visitor.zones.map((z) => [z.id, z])) as Record<
        InspectionZoneId,
        InspectionZoneDef
      >;

      for (const id of ['eyes', 'neck', 'hands', 'sleeve_trim'] as const) {
        const zone = byId[id];
        expect(zone, `${visitor.id}.${id}`).toBeDefined();
        expect(zone.x).toBe(expectedMap[id][0]);
        expect(zone.y).toBe(expectedMap[id][1]);
        expect(zone.radius).toBe(0.13);
        expect(zone.holdMs).toBe(450);
      }
    }

    const safiye = NIGHT_1.visitors.find((v) => v.id === 'safiye');
    expect(safiye?.portraitFraming).toEqual({
      originX: 0.4,
      originY: 0.22,
      scaleMultiplier: 1.22,
    });
  });

  it('verifies the exact Turkish Spy Report A/B/C strings', () => {
    expect(t('tr', 'spy.A.text')).toBe(
      "Bu geceki sağanak Doğu Bahçesi'ni balçığa çevirdi.",
    );
    expect(t('tr', 'spy.B.text')).toBe(
      'Saray ecza dolabından soluk yeşil toz ve bir hançer eksildi.',
    );
    expect(t('tr', 'spy.C.text')).toBe(
      'Edirne kervanı fırtınada dağıldı; geç gelen konukların kimliği defterdeki kalıcı fiziksel izlerden doğrulanmalı.',
    );
  });
});
