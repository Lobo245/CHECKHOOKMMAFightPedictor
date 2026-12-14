export type WeightClass =
  | 'Heavyweight (265 lbs)'
  | 'Light Heavyweight (205 lbs)'
  | 'Middleweight (185 lbs)'
  | 'Welterweight (170 lbs)'
  | 'Lightweight (155 lbs)'
  | 'Featherweight (145 lbs)'
  | 'Bantamweight (135 lbs)'
  | 'Flyweight (125 lbs)'
  | "Women's Featherweight (145 lbs)"
  | "Women's Bantamweight (135 lbs)"
  | "Women's Flyweight (125 lbs)"
  | "Women's Strawweight (115 lbs)";

export type BoutWeightClass =
  | WeightClass
  | 'Catch Weight'
  | "Women's Atomweight (105 lbs)"
  | 'Open Weight';

export type FighterArchetype =
  | 'Volume Striker'
  | 'Knockout Artist'
  | 'Pressure Wrestler'
  | 'Submission Specialist'
  | 'Counter Sniper'
  | 'All-Round Hybrid'
  | 'Precision Sniper'
  | 'Counter Striker'
  | 'Cardio Grinder'
  | 'Control Grappler';

export type DivisionRankStatus =
  | 'C'
  | '#1'
  | '#2'
  | '#3'
  | '#4'
  | '#5'
  | '#6'
  | '#7'
  | '#8'
  | '#9'
  | '#10'
  | '#11'
  | '#12'
  | '#13'
  | '#14'
  | '#15'
  | 'Unranked'
  | 'Contender'
  | 'Top Contender'
  | 'Top Prospect'
  | 'Veteran Contender'
  | 'Ranked Contender';

export interface DivisionRecordEntry {
  weightClass: BoutWeightClass;
  wins: number;
  losses: number;
  draws: number;
  noContests?: number;
  disqualifications?: number;
  disqualificationLosses?: number;
  isPrimary?: boolean;
}

export interface PastOpponentRecord {
  boutOrderFromMostRecent?: number; // 1 = Most Recent Fight, 2 = 2nd Most Recent, ..., N = Oldest Fight
  event?: string;
  weightClass?: BoutWeightClass;
  isTitleBout?: boolean;
  opponentName: string;
  opponentRecordAtFight: string;
  opponentAvgSlpm: number;
  opponentTdDefensePct: number;
  result: 'Win' | 'Loss' | 'NC' | 'Draw' | 'DQ';
  method: string;
  round: number;
  sigStrikeDiff: number; // e.g., +24 or -11
  controlTimeSec: number;
}

export interface PastFightRoundMomentum {
  boutLabel: string; // e.g., "vs Diego Lopes (UFC 314 · Unanimous Decision R5)"
  opponentName?: string;
  event?: string;
  decisionType?: string; // "Unanimous Decision" | "Split Decision" | "Majority Decision"
  roundsCount?: number;
  overallScore?: number;
  rounds: {
    round: number;
    momentumScore: number; // 0 to 100 (positive = won/dominated round)
    summary: string;
  }[];
}

export interface PreviousFightTelemetry {
  event: string;
  opponent: string;
  result: 'Win' | 'Loss' | 'Draw' | 'NC' | 'DQ';
  method: string;
  roundFinished: number;
  scheduledRounds: 3 | 5;
  fightDurationMinutes: number;
  sigStrikesLanded: number;
  sigStrikesAttempted: number;
  strikeAccuracyPct: number;
  opponentSigStrikesLanded: number;
  strikingDefensePct: number;
  knockdowns: number;
  takedownsLanded: number;
  takedownsAttempted: number;
  takedownDefensePct: number;
  controlTimeSec: number;
  groundStrikesLanded: number;
  submissionAttempts: number;
  wonWithLesserSigStrikes: boolean;
}

export interface FighterStats16 {
  /** 1) Significant strike count per round across past 4 fights (also scales to per fight) */
  sigStrikesPerRound: number;
  /** 2) Strike accuracy (%) across past 4 fights */
  strikeAccuracy: number;
  /** 3) Striking defense (%) across past 4 fights */
  strikingDefense: number;
  /** 4) KO/TKO per fight across all UFC bouts (No. of KO/TKO divided by total UFC bouts) */
  koTkoWins: number;
  /** 5) Knockdowns per fight across past 4 fights (average per 15m bout) */
  knockdownsPerFight: number;
  /** 6) Takedowns per round & fight across all UFC bouts */
  takedownsPerRound: number;
  /** 7) Control time (seconds per round, 0 - 300s) across past 4 fights */
  controlTimeSecPerRound: number;
  /** 8) Decision wins across all UFC bouts (every single bout fought in the UFC) */
  decisionWins: number;
  /** 9) Ground strikes landed per round across past 4 fights */
  groundStrikesPerRound: number;
  /** 10) Submissions across past 4 fights (0 - 4) */
  submissionWins: number;
  /** 11) Submission defense (%) across past 4 fights */
  submissionDefense: number;
  /** 12) Doctors' Stoppage wins across all UFC bouts (every single bout fought in the UFC) */
  doctorStoppageWins: number;
  /** 13) Takedown defense (%) across past 4 fights */
  takedownDefense: number;
  /** 14) Takedown accuracy (%) across past 4 fights */
  takedownAccuracy: number;
  /** 15) Fights won with lesser significant strikes across past 4 fights (0 - 4) */
  lesserSigStrikesWins: number;
  /** 16) Performance of fighter against a former opponent who is a statistically similar fighter to the current opponent across all UFC bouts (%) */
  vsSimilarStatsWinPct: number;
  /** 17) Comparison of the very previous opponents of each of the fighters (Significant Parameter · 0-100) */
  pastOpponentsQualityIndex?: number;
  /** 18) Comeback performance after a loss rating across past 4 fights (0-100%; omitted if either fighter is undefeated) */
  comebackAfterLossWinPct?: number;
  /** 19) Performance stats from short notice fights across past 4 fights (0-100% win/efficiency index; omitted if 0 short notice fights) */
  shortNoticeWinPct?: number;
  /** 20) Total weight cut for fights across past 4 fights (lbs shed to make official scale limit; favours LESS total weight cut) */
  totalWeightCutLbs?: number;
  /** 21) Comparison of round momentum of very last fight of Red Corner and Blue Corner fighters separately (0-100 composite surge rating) */
  past3FightsMomentumIndex?: number;
  /** 22) Performance against common former opponents across past 4 fights (0-100 comparative rating; omitted if no common opponents) */
  commonOpponentPerformanceIndex?: number;
  /** 23) No Contest count across past 4 fights (0 - 4) */
  noContestCount?: number;
  /** 24) Number of ranked opponents in the UFC divided by total fights in the UFC (Significant Parameter · 0.00 - 1.00) */
  rankedOpponentsPerUfcFight?: number;
  /** 25) Pound-for-Pound (P4P) Rank (1 = #1 P4P ... 15 = #15 P4P, 16 = Unranked; omitted if none of the fighters are ranked in P4P; higher rank = more significance) */
  poundForPoundRank?: number;
}

export interface ContextualCareerData {
  isPast4Window?: boolean;
  ufcBoutsCount: number;
  rankedOpponentsFacedCount?: number;
  rawKoTkoCount?: number;
  careerDecisionWins?: number;
  careerDoctorStoppageWins?: number;
  totalFightsCount?: number;
  shortNoticeBoutsCount: number;
  shortNoticeRecord: string; // e.g., "2-0 (Past 4 Fights)"
  comebackAfterLossRecord: string; // e.g., "1-0 after a loss (Past 4)"
  cageWeightLbs: number;
  officialWeightLimitLbs: number;
  pastOpponents: PastOpponentRecord[];
  past3FightsMomentum: PastFightRoundMomentum[];
  lastDecisionWinMomentum?: PastFightRoundMomentum;
  divisionRecords?: DivisionRecordEntry[];
  beltsWon?: string[];
  eventsFoughtIn?: string[];
  disqualificationLosses?: number;
  latestFightEndedInDq?: boolean;
  latestFightDqDetails?: {
    result: 'DQ Loss' | 'DQ Win' | 'DQ';
    opponent: string;
    event?: string;
    method: string;
    round?: number;
  };
}

export interface FighterProfile {
  id: string;
  name: string;
  nickname: string;
  height?: string;
  belt?: boolean;
  beltsWon?: string[];
  divisionRecords?: DivisionRecordEntry[];
  eventsFoughtIn?: string[];
  pastOpponents?: PastOpponentRecord[];
  imageUrl?: string;
  ufcProfileUrl?: string;
  gym?: string;
  gymLocation?: string;
  gymSourceUrl?: string;
  weightClass: WeightClass;
  isWmma?: boolean;
  isRetired?: boolean;
  retiredDate?: string;
  divisionStatus?: DivisionRankStatus;
  p4pRank?: string;
  stance: 'Orthodox' | 'Southpaw' | 'Switch';
  reachInches: number;
  age: number;
  record: {
    wins: number;
    losses: number;
    draws: number;
    noContests?: number;
    disqualifications?: number;
    disqualificationLosses?: number;
  };
  archetype: FighterArchetype;
  stats: FighterStats16;
  contextual?: ContextualCareerData;
  previousFight?: PreviousFightTelemetry;
  sourceUrl?: string;
  latestFightEndedInDq?: boolean;
  latestFightDqDetails?: {
    result: 'DQ Loss' | 'DQ Win' | 'DQ';
    opponent: string;
    event?: string;
    method: string;
    round?: number;
  };
}

export type MetricCategory = 'striking' | 'grappling' | 'finishing' | 'meta' | 'contextual';

export interface MetricDefinition {
  key: keyof FighterStats16;
  number: number;
  label: string;
  shortLabel: string;
  category: MetricCategory;
  unit: string;
  min: number;
  max: number;
  step: number;
  description: string;
  conditionalRule?: string;
  formatValue: (val: number, scheduledRounds: 3 | 5) => string;
}

export interface CategoryWeights {
  striking: number;   // Metrics 1, 2, 3, 5
  grappling: number;  // Metrics 6, 7, 9, 13, 14
  finishing: number;  // Metrics 4, 8, 10, 11, 12
  meta: number;       // Metrics 15, 16 + Contextual 17-23
}

export interface MethodProbabilities {
  koTko: number;
  submission: number;
  decision: number;
  doctorStoppage: number;
}

export interface RoundProjection {
  round: number;
  redWinStoppageProb: number;
  blueWinStoppageProb: number;
  redExpectedSigStrikes: number;
  blueExpectedSigStrikes: number;
  redExpectedTakedowns: number;
  blueExpectedTakedowns: number;
  redExpectedControlSec: number;
  blueExpectedControlSec: number;
  redRoundWinProb: number;
  blueRoundWinProb: number;
  dominantFactor: string;
}

export interface MetricContribution {
  key: keyof FighterStats16;
  number: number;
  label: string;
  category: MetricCategory;
  redRaw: number;
  blueRaw: number;
  /** Positive favors Red, Negative favors Blue (-100 to +100) */
  edgeScore: number;
  advantageSide: 'red' | 'blue' | 'even';
  insight: string;
  omitted?: boolean;
  omittedReason?: string;
}

export interface PeerMatchupComparison {
  peerFighterName: string;
  similarityToOpponentPct: number;
  historicalOutcome: 'Win' | 'Loss';
  method: string;
}

export interface CommonOpponentComparison {
  opponentName: string;
  redResult: string;
  redSigStrikeDiff: number;
  blueResult: string;
  blueSigStrikeDiff: number;
  edgeFighterName: string;
}

export interface StylisticDynamicInfo {
  type: 'striker_vs_striker_omitted' | 'striker_advantage' | 'wrestler_advantage' | 'neutral';
  favoredFighterName?: string;
  favoredSide?: 'red' | 'blue' | 'even';
  title: string;
  badge: string;
  summary: string;
  strikerName?: string;
  strikerCorner?: 'red' | 'blue';
  strikerTdd?: number;
  wrestlerName?: string;
  wrestlerCorner?: 'red' | 'blue';
  wrestlerTdOffense?: number;
  omittedMetrics?: string[];
}

export interface FightPredictionResult {
  redWinProb: number;
  blueWinProb: number;
  drawProb: number;
  noContestProb: number;
  redMethods: MethodProbabilities;
  blueMethods: MethodProbabilities;
  confidenceTier: 'High-Conviction Lock' | 'Clear Tactical Edge' | 'Competitive Pick-Em' | 'Razor-Thin Split';
  impliedOddsRed: string;
  impliedOddsBlue: string;
  expectedFightDurationRounds: number;
  stylisticSimilarityRedToBluePeers: number;
  stylisticSimilarityBlueToRedPeers: number;
  redPeerComparisons: PeerMatchupComparison[];
  bluePeerComparisons: PeerMatchupComparison[];
  commonOpponents: CommonOpponentComparison[];
  categoryEdges: {
    striking: { red: number; blue: number };
    grappling: { red: number; blue: number };
    finishing: { red: number; blue: number };
    meta: { red: number; blue: number };
  };
  metricContributions: MetricContribution[];
  roundProjections: RoundProjection[];
  tacticalKeysRed: string[];
  tacticalKeysBlue: string[];
  lesserStrikesStealProbabilityRed: number;
  lesserStrikesStealProbabilityBlue: number;
  stylisticDynamic?: StylisticDynamicInfo;
}

export interface MonteCarloRunSummary {
  iterations: number;
  redWins: number;
  blueWins: number;
  draws: number;
  noContests: number;
  redKoWins: number;
  redSubWins: number;
  redDecWins: number;
  redDocWins: number;
  blueKoWins: number;
  blueSubWins: number;
  blueDecWins: number;
  blueDocWins: number;
  redWonWithLesserStrikesCount: number;
  blueWonWithLesserStrikesCount: number;
  avgTotalSigStrikesRed: number;
  avgTotalSigStrikesBlue: number;
  avgTakedownsRed: number;
  avgTakedownsBlue: number;
  samplePlayByPlay: {
    boutId: number;
    winner: 'Red' | 'Blue' | 'Draw' | 'NC';
    method: string;
    round: number;
    time: string;
    redSigStrikes: number;
    blueSigStrikes: number;
    wonWithLesserStrikes: boolean;
    narrative: string;
  }[];
}

export interface RecentMatchup {
  id: string;
  timestamp: number;
  weightClass: WeightClass;
  scheduledRounds: 3 | 5;
  weights: CategoryWeights;
  redFighter: FighterProfile;
  blueFighter: FighterProfile;
  redWinProb: number;
  blueWinProb: number;
  impliedOddsRed: string;
  impliedOddsBlue: string;
  favoredWinnerName: string;
  favoredCorner: 'red' | 'blue';
  expectedRounds: number;
  simulatedBoutsCount?: number;
}

