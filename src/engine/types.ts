export type Language = 'en' | 'tr';

export type InspectionZoneId = 'eyes' | 'neck' | 'hands' | 'sleeve_trim';

export type Verdict = 'ADMIT' | 'DISMISS' | 'GUARDS';

export type EndingType =
  | 'ASSASSINATED'
  | 'OVERTHROWN'
  | 'DAWN_AMBUSH'
  | 'FRAGILE_DAWN'
  | 'IRON_DAWN';

export type VisitorRole =
  | 'ASSASSIN'
  | 'INNOCENT'
  | 'INNOCENT_LIAR'
  | 'DISGUISED_ASSASSIN';

export type VisitorId = 'leyla' | 'dilruba' | 'mihrimah' | 'safiye' | (string & {});

export type SpyReportItemId = 'spy_A' | 'spy_B' | 'spy_C';

export type LedgerEntryId =
  | 'ledger_leyla'
  | 'ledger_dilruba'
  | 'ledger_mihrimah'
  | 'ledger_safiye';

export type CrossCheckTargetId = SpyReportItemId | LedgerEntryId | (string & {});

export type ConfrontMode = 'NONE' | 'CONFRONT' | 'PRESS_CONTRADICTION';

export interface InspectionZoneDef {
  id: InspectionZoneId;
  x: number;
  y: number;
  radius: number;
  holdMs: number;
  isClue: boolean;
  observationKey: string;
}

export interface PortraitFraming {
  originX: number;
  originY: number;
  scaleMultiplier: number;
}

export interface VideoStates {
  idle?: string;
  nervous?: string;
  confronted?: string;
}

export interface QuestionDef {
  id: string;
  textKey: string;
  replyKey: string;
  cueKey: string;
  tensionDelta?: number;
}

export interface VisitorVerdictOutcome {
  stampKey: string;
  noteKey: string;
}

export interface VisitorData {
  id: VisitorId;
  nameKey: string;
  titleKey: string;
  role: VisitorRole;
  portraitKey: string;
  portraitUrl: string;
  blinkPortraitUrl?: string;
  videoStates?: VideoStates;
  portraitFraming: PortraitFraming;
  ledgerEntryId: LedgerEntryId;
  ledgerRecordKey: string;
  claimKey: string;
  greetingCueKey: string;
  questions: QuestionDef[];
  zones: InspectionZoneDef[];
  correctCrossCheckId: CrossCheckTargetId | null;
  confrontReplyKey: string;
  confrontCueKey: string;
  pressContradictionReplyKey: string;
  pressContradictionCueKey: string;
  verdictOutcomes: Record<Verdict, VisitorVerdictOutcome>;
  trueIdentityKey: string;
}

export interface SpyReportItemDef {
  id: SpyReportItemId;
  labelKey: string;
  textKey: string;
}

export interface NightData {
  nightNumber: number;
  titleKey: string;
  spyReport: SpyReportItemDef[];
  visitors: VisitorData[];
  nextNightHookKey: string;
}

export interface VisitorInteractionState {
  askedQuestionIds: string[];
  revealedZones: InspectionZoneId[];
  contradictionMatched: boolean;
  markedTargetId: CrossCheckTargetId | null;
  confronted: boolean;
  pressedContradiction: boolean;
  tensionLevel: number;
  activeSpeechKey: string;
  activeCueKey: string;
}

export interface VisitorRecord {
  visitorId: VisitorId;
  role: VisitorRole;
  verdict: Verdict;
  revealedZones: InspectionZoneId[];
  contradictionMatched: boolean;
  questionsAsked: number;
  unrestDelta: number;
  threatDelta: number;
}

export interface GameState {
  nightNumber: number;
  language: Language;
  visitorIndex: number;
  unrest: number;
  threat: number;
  assassinsCaught: number;
  contradictionsMatchedCount: number;
  totalContradictions: number;
  currentInteraction: VisitorInteractionState;
  history: VisitorRecord[];
  isGameOver: boolean;
  ending: EndingType | null;
  endingVisitorId: VisitorId | null;
  masterInquisitor: boolean;
}

export interface AskQuestionResult {
  accepted: boolean;
  reason?: 'GAME_OVER' | 'UNKNOWN_QUESTION' | 'ALREADY_ASKED' | 'LIMIT_REACHED';
  questionId: string;
  speechKey: string | null;
  cueKey: string | null;
  questionsRemaining: number;
  tensionLevel: number;
}

export interface InspectZoneResult {
  revealed: boolean;
  alreadyRevealed: boolean;
  reason?: 'GAME_OVER' | 'UNKNOWN_ZONE';
  zoneId: InspectionZoneId;
  isClue: boolean;
  observationKey: string | null;
  canConfront: boolean;
}

export interface MarkCrossCheckResult {
  matched: boolean;
  alreadyMatched: boolean;
  needsEvidence: boolean;
  shake: boolean;
  reason?: 'GAME_OVER' | 'NEEDS_EVIDENCE' | 'NO_CONTRADICTION' | 'ALREADY_MATCHED' | 'MISMATCH';
  targetId: CrossCheckTargetId;
}

export interface CanConfrontResult {
  allowed: boolean;
  mode: ConfrontMode;
}

export interface CanApplyVerdictResult {
  allowed: boolean;
  inspectedCount: number;
  requiredCount: number;
  remaining: number;
  reason?: 'GAME_OVER' | 'NEEDS_INSPECTION';
}

export interface ConfrontResult {
  performed: boolean;
  mode: ConfrontMode;
  speechKey: string | null;
  cueKey: string | null;
  tensionLevel: number;
}

export interface ApplyVerdictResult {
  accepted: boolean;
  reason?: 'GAME_OVER' | 'NEEDS_INSPECTION';
  visitorId: VisitorId;
  role: VisitorRole;
  verdict: Verdict;
  stampKey: string | null;
  noteKey: string | null;
  unrestDelta: number;
  threatDelta: number;
  caughtAssassin: boolean;
  isGameOver: boolean;
  ending: EndingType | null;
  masterInquisitor: boolean;
  advancedToVisitorId: VisitorId | null;
}
