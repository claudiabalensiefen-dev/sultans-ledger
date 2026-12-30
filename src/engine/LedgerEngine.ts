import type {
  ApplyVerdictResult,
  AskQuestionResult,
  CanApplyVerdictResult,
  CanConfrontResult,
  ConfrontResult,
  CrossCheckTargetId,
  EndingType,
  GameState,
  InspectZoneResult,
  InspectionZoneId,
  Language,
  MarkCrossCheckResult,
  NightData,
  Verdict,
  VisitorData,
  VisitorInteractionState,
  VisitorRecord,
} from './types';

export const MAX_QUESTIONS_PER_VISITOR = 2;
export const MIN_ZONES_FOR_VERDICT = 2;
export const MAX_TENSION_LEVEL = 3;
export const UNREST_OVERTHROW_THRESHOLD = 2;
export const THREAT_AMBUSH_THRESHOLD = 2;

function clampTension(value: number): number {
  if (value <= 0) return 0;
  if (value >= MAX_TENSION_LEVEL) return MAX_TENSION_LEVEL;
  return value;
}

function createInitialInteraction(visitor: VisitorData): VisitorInteractionState {
  return {
    askedQuestionIds: [],
    revealedZones: [],
    contradictionMatched: false,
    markedTargetId: null,
    confronted: false,
    pressedContradiction: false,
    tensionLevel: 0,
    activeSpeechKey: visitor.claimKey,
    activeCueKey: visitor.greetingCueKey,
  };
}

function cloneInteraction(interaction: VisitorInteractionState): VisitorInteractionState {
  return {
    ...interaction,
    askedQuestionIds: [...interaction.askedQuestionIds],
    revealedZones: [...interaction.revealedZones],
  };
}

function cloneRecord(record: VisitorRecord): VisitorRecord {
  return {
    ...record,
    revealedZones: [...record.revealedZones],
  };
}

/**
 * Pure, Phaser-free state machine driving an interrogation night.
 * All returned state snapshots are deep-cloned so callers cannot mutate engine internals.
 */
export class LedgerEngine {
  private readonly night: NightData;
  private readonly totalContradictions: number;
  private state: GameState;

  constructor(night: NightData, initialLanguage: Language = 'en') {
    if (night.visitors.length === 0) {
      throw new Error(`Night ${night.nightNumber} must define at least one visitor.`);
    }

    this.night = night;
    this.totalContradictions = night.visitors.filter(
      (visitor) => visitor.correctCrossCheckId !== null,
    ).length;
    this.state = this.createInitialState(initialLanguage);
  }

  private createInitialState(language: Language): GameState {
    const firstVisitor = this.night.visitors[0];
    return {
      nightNumber: this.night.nightNumber,
      language,
      visitorIndex: 0,
      unrest: 0,
      threat: 0,
      assassinsCaught: 0,
      contradictionsMatchedCount: 0,
      totalContradictions: this.totalContradictions,
      currentInteraction: createInitialInteraction(firstVisitor),
      history: [],
      isGameOver: false,
      ending: null,
      endingVisitorId: null,
      masterInquisitor: false,
    };
  }

  getNight(): Readonly<NightData> {
    return this.night;
  }

  getCurrentVisitor(): Readonly<VisitorData> {
    return this.night.visitors[this.state.visitorIndex];
  }

  getState(): Readonly<GameState> {
    return {
      ...this.state,
      currentInteraction: cloneInteraction(this.state.currentInteraction),
      history: this.state.history.map(cloneRecord),
    };
  }

  setLanguage(language: Language): void {
    this.state.language = language;
  }

  reset(language?: Language): void {
    this.state = this.createInitialState(language ?? this.state.language);
  }

  askQuestion(questionId: string): AskQuestionResult {
    const interaction = this.state.currentInteraction;
    const questionsRemaining = Math.max(
      0,
      MAX_QUESTIONS_PER_VISITOR - interaction.askedQuestionIds.length,
    );

    if (this.state.isGameOver) {
      return {
        accepted: false,
        reason: 'GAME_OVER',
        questionId,
        speechKey: null,
        cueKey: null,
        questionsRemaining,
        tensionLevel: interaction.tensionLevel,
      };
    }

    const visitor = this.getCurrentVisitor();
    const question = visitor.questions.find((q) => q.id === questionId);
    if (!question) {
      return {
        accepted: false,
        reason: 'UNKNOWN_QUESTION',
        questionId,
        speechKey: null,
        cueKey: null,
        questionsRemaining,
        tensionLevel: interaction.tensionLevel,
      };
    }

    if (interaction.askedQuestionIds.includes(questionId)) {
      return {
        accepted: false,
        reason: 'ALREADY_ASKED',
        questionId,
        speechKey: null,
        cueKey: null,
        questionsRemaining,
        tensionLevel: interaction.tensionLevel,
      };
    }

    if (interaction.askedQuestionIds.length >= MAX_QUESTIONS_PER_VISITOR) {
      return {
        accepted: false,
        reason: 'LIMIT_REACHED',
        questionId,
        speechKey: null,
        cueKey: null,
        questionsRemaining: 0,
        tensionLevel: interaction.tensionLevel,
      };
    }

    interaction.askedQuestionIds.push(questionId);
    interaction.activeSpeechKey = question.replyKey;
    interaction.activeCueKey = question.cueKey;
    interaction.tensionLevel = clampTension(
      interaction.tensionLevel + (question.tensionDelta ?? 1),
    );

    return {
      accepted: true,
      questionId,
      speechKey: question.replyKey,
      cueKey: question.cueKey,
      questionsRemaining: Math.max(
        0,
        MAX_QUESTIONS_PER_VISITOR - interaction.askedQuestionIds.length,
      ),
      tensionLevel: interaction.tensionLevel,
    };
  }

  inspectZone(zoneId: InspectionZoneId): InspectZoneResult {
    if (this.state.isGameOver) {
      return {
        revealed: false,
        alreadyRevealed: false,
        reason: 'GAME_OVER',
        zoneId,
        isClue: false,
        observationKey: null,
        canConfront: false,
      };
    }

    const visitor = this.getCurrentVisitor();
    const zone = visitor.zones.find((z) => z.id === zoneId);
    if (!zone) {
      return {
        revealed: false,
        alreadyRevealed: false,
        reason: 'UNKNOWN_ZONE',
        zoneId,
        isClue: false,
        observationKey: null,
        canConfront: this.canConfront().allowed,
      };
    }

    const interaction = this.state.currentInteraction;
    if (interaction.revealedZones.includes(zoneId)) {
      return {
        revealed: false,
        alreadyRevealed: true,
        zoneId,
        isClue: zone.isClue,
        observationKey: zone.observationKey,
        canConfront: this.canConfront().allowed,
      };
    }

    interaction.revealedZones.push(zoneId);
    return {
      revealed: true,
      alreadyRevealed: false,
      zoneId,
      isClue: zone.isClue,
      observationKey: zone.observationKey,
      canConfront: this.canConfront().allowed,
    };
  }

  markCrossCheck(targetId: CrossCheckTargetId): MarkCrossCheckResult {
    if (this.state.isGameOver) {
      return {
        matched: false,
        alreadyMatched: false,
        needsEvidence: false,
        shake: false,
        reason: 'GAME_OVER',
        targetId,
      };
    }

    const visitor = this.getCurrentVisitor();
    if (visitor.correctCrossCheckId === null) {
      return {
        matched: false,
        alreadyMatched: false,
        needsEvidence: false,
        shake: true,
        reason: 'NO_CONTRADICTION',
        targetId,
      };
    }

    const interaction = this.state.currentInteraction;
    if (interaction.contradictionMatched) {
      return {
        matched: targetId === visitor.correctCrossCheckId,
        alreadyMatched: true,
        needsEvidence: false,
        shake: false,
        reason: 'ALREADY_MATCHED',
        targetId,
      };
    }

    const hasRevealedClue = visitor.zones.some(
      (zone) => zone.isClue && interaction.revealedZones.includes(zone.id),
    );
    if (!hasRevealedClue) {
      return {
        matched: false,
        alreadyMatched: false,
        needsEvidence: true,
        shake: true,
        reason: 'NEEDS_EVIDENCE',
        targetId,
      };
    }

    if (targetId === visitor.correctCrossCheckId) {
      interaction.contradictionMatched = true;
      interaction.markedTargetId = targetId;
      this.state.contradictionsMatchedCount += 1;
      interaction.tensionLevel = clampTension(interaction.tensionLevel + 1);
      return {
        matched: true,
        alreadyMatched: false,
        needsEvidence: false,
        shake: false,
        targetId,
      };
    }

    return {
      matched: false,
      alreadyMatched: false,
      needsEvidence: false,
      shake: true,
      reason: 'MISMATCH',
      targetId,
    };
  }

  canConfront(): CanConfrontResult {
    const interaction = this.state.currentInteraction;
    if (this.state.isGameOver || interaction.revealedZones.length === 0) {
      return { allowed: false, mode: 'NONE' };
    }

    if (interaction.contradictionMatched && !interaction.pressedContradiction) {
      return { allowed: true, mode: 'PRESS_CONTRADICTION' };
    }

    if (!interaction.contradictionMatched && !interaction.confronted) {
      return { allowed: true, mode: 'CONFRONT' };
    }

    return { allowed: false, mode: 'NONE' };
  }

  confront(): ConfrontResult {
    const interaction = this.state.currentInteraction;
    const check = this.canConfront();
    if (!check.allowed) {
      return {
        performed: false,
        mode: 'NONE',
        speechKey: null,
        cueKey: null,
        tensionLevel: interaction.tensionLevel,
      };
    }

    const visitor = this.getCurrentVisitor();
    if (check.mode === 'PRESS_CONTRADICTION') {
      interaction.pressedContradiction = true;
      interaction.confronted = true;
      interaction.activeSpeechKey = visitor.pressContradictionReplyKey;
      interaction.activeCueKey = visitor.pressContradictionCueKey;
      interaction.tensionLevel = clampTension(interaction.tensionLevel + 2);
      return {
        performed: true,
        mode: 'PRESS_CONTRADICTION',
        speechKey: visitor.pressContradictionReplyKey,
        cueKey: visitor.pressContradictionCueKey,
        tensionLevel: interaction.tensionLevel,
      };
    }

    interaction.confronted = true;
    interaction.activeSpeechKey = visitor.confrontReplyKey;
    interaction.activeCueKey = visitor.confrontCueKey;
    interaction.tensionLevel = clampTension(interaction.tensionLevel + 1);
    return {
      performed: true,
      mode: 'CONFRONT',
      speechKey: visitor.confrontReplyKey,
      cueKey: visitor.confrontCueKey,
      tensionLevel: interaction.tensionLevel,
    };
  }

  canApplyVerdict(): CanApplyVerdictResult {
    const inspectedCount = this.state.currentInteraction.revealedZones.length;
    const remaining = Math.max(0, MIN_ZONES_FOR_VERDICT - inspectedCount);

    if (this.state.isGameOver) {
      return {
        allowed: false,
        inspectedCount,
        requiredCount: MIN_ZONES_FOR_VERDICT,
        remaining,
        reason: 'GAME_OVER',
      };
    }

    if (inspectedCount < MIN_ZONES_FOR_VERDICT) {
      return {
        allowed: false,
        inspectedCount,
        requiredCount: MIN_ZONES_FOR_VERDICT,
        remaining,
        reason: 'NEEDS_INSPECTION',
      };
    }

    return {
      allowed: true,
      inspectedCount,
      requiredCount: MIN_ZONES_FOR_VERDICT,
      remaining: 0,
    };
  }

  applyVerdict(verdict: Verdict): ApplyVerdictResult {
    const visitor = this.getCurrentVisitor();
    if (this.state.isGameOver) {
      return {
        accepted: false,
        reason: 'GAME_OVER',
        visitorId: visitor.id,
        role: visitor.role,
        verdict,
        stampKey: null,
        noteKey: null,
        unrestDelta: 0,
        threatDelta: 0,
        caughtAssassin: false,
        isGameOver: true,
        ending: this.state.ending,
        masterInquisitor: this.state.masterInquisitor,
        advancedToVisitorId: null,
      };
    }

    if (this.state.currentInteraction.revealedZones.length < MIN_ZONES_FOR_VERDICT) {
      return {
        accepted: false,
        reason: 'NEEDS_INSPECTION',
        visitorId: visitor.id,
        role: visitor.role,
        verdict,
        stampKey: null,
        noteKey: null,
        unrestDelta: 0,
        threatDelta: 0,
        caughtAssassin: false,
        isGameOver: false,
        ending: null,
        masterInquisitor: this.state.masterInquisitor,
        advancedToVisitorId: null,
      };
    }

    let unrestDelta = 0;
    let threatDelta = 0;
    let caughtAssassin = false;
    let immediateEnding: EndingType | null = null;

    switch (visitor.role) {
      case 'ASSASSIN':
      case 'DISGUISED_ASSASSIN':
        if (verdict === 'ADMIT') {
          immediateEnding = 'ASSASSINATED';
        } else if (verdict === 'DISMISS') {
          threatDelta = 1;
        } else {
          caughtAssassin = true;
        }
        break;
      case 'INNOCENT':
        if (verdict === 'DISMISS' || verdict === 'GUARDS') {
          unrestDelta = 1;
        }
        break;
      case 'INNOCENT_LIAR':
        if (verdict === 'GUARDS') {
          unrestDelta = 1;
        }
        break;
    }

    this.state.unrest += unrestDelta;
    this.state.threat += threatDelta;
    if (caughtAssassin) {
      this.state.assassinsCaught += 1;
    }

    const interaction = this.state.currentInteraction;
    this.state.history.push({
      visitorId: visitor.id,
      role: visitor.role,
      verdict,
      revealedZones: [...interaction.revealedZones],
      contradictionMatched: interaction.contradictionMatched,
      questionsAsked: interaction.askedQuestionIds.length,
      unrestDelta,
      threatDelta,
    });

    const outcome = visitor.verdictOutcomes[verdict];
    const isLastVisitor = this.state.visitorIndex === this.night.visitors.length - 1;
    let advancedToVisitorId: string | null = null;

    if (immediateEnding === 'ASSASSINATED') {
      this.state.isGameOver = true;
      this.state.ending = 'ASSASSINATED';
      this.state.endingVisitorId = visitor.id;
      this.state.masterInquisitor = false;
    } else if (this.state.unrest >= UNREST_OVERTHROW_THRESHOLD) {
      this.state.isGameOver = true;
      this.state.ending = 'OVERTHROWN';
      this.state.endingVisitorId = visitor.id;
      this.state.masterInquisitor = false;
    } else if (isLastVisitor) {
      this.state.isGameOver = true;
      this.state.endingVisitorId = visitor.id;
      if (this.state.threat >= THREAT_AMBUSH_THRESHOLD) {
        this.state.ending = 'DAWN_AMBUSH';
      } else if (this.state.threat === 0 && this.state.unrest === 0) {
        this.state.ending = 'IRON_DAWN';
      } else {
        this.state.ending = 'FRAGILE_DAWN';
      }
      this.state.masterInquisitor =
        (this.state.ending === 'IRON_DAWN' || this.state.ending === 'FRAGILE_DAWN') &&
        this.state.contradictionsMatchedCount === this.state.totalContradictions;
    } else {
      this.state.visitorIndex += 1;
      const nextVisitor = this.night.visitors[this.state.visitorIndex];
      this.state.currentInteraction = createInitialInteraction(nextVisitor);
      advancedToVisitorId = nextVisitor.id;
    }

    return {
      accepted: true,
      visitorId: visitor.id,
      role: visitor.role,
      verdict,
      stampKey: outcome.stampKey,
      noteKey: outcome.noteKey,
      unrestDelta,
      threatDelta,
      caughtAssassin,
      isGameOver: this.state.isGameOver,
      ending: this.state.ending,
      masterInquisitor: this.state.masterInquisitor,
      advancedToVisitorId,
    };
  }
}
