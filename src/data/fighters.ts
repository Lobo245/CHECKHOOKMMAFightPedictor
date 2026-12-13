import {
  ContextualCareerData,
  FighterProfile,
  MetricDefinition,
  PastFightRoundMomentum,
  PastOpponentRecord,
  WeightClass,
} from '../types/mma';
import { EXTENDED_UFC_ROSTER } from './extendedFighters';
import {
  UFC_ATHLETE_META_MAP,
  buildRemainingUfcAthletes,
  isRetiredOrInactiveName,
  mapUfcStatsLbsToWeightClass,
  normalizeFighterNameKey,
} from './fullUfcRoster';
import {
  UFC_OFFICIAL_RANKINGS_MAP,
  UFC_P4P_RANK_MAP,
  UFC_P4P_RANK_NUM_MAP,
  getDivisionRankSortOrder,
  getP4pSignificanceScore,
} from './ufcOfficialRankings';
import {
  resolveConsistentFighterCareer,
  KNOWN_FIGHTER_DQ_RECORDS,
} from './fighterCareerLedger';
import { UFC_STATS_OFFICIAL_MAP } from './ufcStatsOfficial';

export const MENS_WEIGHT_CLASSES: WeightClass[] = [
  'Heavyweight (265 lbs)',
  'Light Heavyweight (205 lbs)',
  'Middleweight (185 lbs)',
  'Welterweight (170 lbs)',
  'Lightweight (155 lbs)',
  'Featherweight (145 lbs)',
  'Bantamweight (135 lbs)',
  'Flyweight (125 lbs)',
];

export const WMMA_WEIGHT_CLASSES: WeightClass[] = [
  "Women's Featherweight (145 lbs)",
  "Women's Bantamweight (135 lbs)",
  "Women's Flyweight (125 lbs)",
  "Women's Strawweight (115 lbs)",
];

export const ALL_WEIGHT_CLASSES: WeightClass[] = [
  ...MENS_WEIGHT_CLASSES,
  ...WMMA_WEIGHT_CLASSES,
];

export const formatSecondsToMMSS = (sec: number): string => {
  const clamped = Math.max(0, Math.round(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

export const METRIC_DEFINITIONS: MetricDefinition[] = [
  {
    key: 'sigStrikesPerRound',
    number: 1,
    label: 'Significant Strike Count (Past 4 Fights · Per Rd / Fight)',
    shortLabel: 'Sig. Strikes / Rd (Last 4)',
    category: 'striking',
    unit: 'str/rd',
    min: 4,
    max: 50,
    step: 0.5,
    description: 'Significant strikes landed per 5-minute round across the past 4 fights and projected full-distance fight volume.',
    formatValue: (val, rounds) => `${val.toFixed(1)}/rd · ${(val * rounds).toFixed(0)}/${rounds}R`,
  },
  {
    key: 'strikeAccuracy',
    number: 2,
    label: 'Significant Strike Accuracy (Past 4 Fights)',
    shortLabel: 'Strike Accuracy (Last 4)',
    category: 'striking',
    unit: '%',
    min: 25,
    max: 75,
    step: 1,
    description: 'Percentage of thrown significant strikes that cleanly land on target across the past 4 fights.',
    formatValue: (val) => `${val.toFixed(0)}%`,
  },
  {
    key: 'strikingDefense',
    number: 3,
    label: 'Striking Defense Rate (Past 4 Fights)',
    shortLabel: 'Striking Defense (Last 4)',
    category: 'striking',
    unit: '%',
    min: 35,
    max: 80,
    step: 1,
    description: 'Percentage of opponent significant strikes avoided, slipped, or blocked across the past 4 fights.',
    formatValue: (val) => `${val.toFixed(0)}%`,
  },
  {
    key: 'koTkoWins',
    number: 4,
    label: 'KO/TKO per Fight (All UFC Bouts · No. of KO/TKO ÷ Total UFC Fights)',
    shortLabel: 'KO/TKO ÷ Fights (All UFC)',
    category: 'finishing',
    unit: 'KO/fight',
    min: 0,
    max: 1.0,
    step: 0.01,
    description: 'Number of KO/TKO victories divided by total fights across every single bout the fighter has fought in the UFC (KO/TKO finishes per bout).',
    formatValue: (val) => `${val.toFixed(2)} (${(val * 100).toFixed(0)}%)`,
  },
  {
    key: 'knockdownsPerFight',
    number: 5,
    label: 'Knockdowns Landed Per Fight (Past 4 Fights)',
    shortLabel: 'Knockdowns / Fight (Last 4)',
    category: 'striking',
    unit: 'KD/fight',
    min: 0,
    max: 2.5,
    step: 0.05,
    description: 'Average knockdowns scored per fight across the past 4 fights.',
    formatValue: (val) => `${val.toFixed(2)} KD`,
  },
  {
    key: 'takedownsPerRound',
    number: 6,
    label: 'Takedowns Per Round & Fight (All UFC Bouts · Wrestling Frequency)',
    shortLabel: 'Takedowns / Rd (All UFC)',
    category: 'grappling',
    unit: 'TD/rd',
    min: 0,
    max: 3.5,
    step: 0.1,
    description: 'Successful takedowns completed per round and fight across every single bout the fighter has fought in the UFC.',
    conditionalRule: 'Omitted if both fighters are strikers who shoot less than 3 takedowns per fight (< 3.0 TD/fight).',
    formatValue: (val, rounds) => `${val.toFixed(1)}/rd · ${(val * rounds).toFixed(1)}/${rounds}R`,
  },
  {
    key: 'controlTimeSecPerRound',
    number: 7,
    label: 'Cage & Mat Control Time (Past 4 Fights)',
    shortLabel: 'Control Time / Rd (Last 4)',
    category: 'grappling',
    unit: 'sec/rd',
    min: 0,
    max: 240,
    step: 5,
    description: 'Average top-position mat control and clinch pinning time per 5-minute round across the past 4 fights.',
    formatValue: (val, rounds) => `${formatSecondsToMMSS(val)}/rd · ${formatSecondsToMMSS(val * rounds)}/${rounds}R`,
  },
  {
    key: 'decisionWins',
    number: 8,
    label: 'Decision Wins (All UFC Bouts · Full-Distance Stamina & Judge Appeal)',
    shortLabel: 'Decision Wins (All UFC)',
    category: 'finishing',
    unit: 'DEC',
    min: 0,
    max: 20,
    step: 1,
    description: 'Victories won on the judges scorecards (Unanimous, Split, Majority) across every single bout the fighter has fought in the UFC.',
    formatValue: (val) => `${val} DEC`,
  },
  {
    key: 'groundStrikesPerRound',
    number: 9,
    label: 'Ground Strikes Landed Per Round (Past 4 Fights)',
    shortLabel: 'Ground Strikes / Rd (Last 4)',
    category: 'grappling',
    unit: 'GnP/rd',
    min: 0,
    max: 25,
    step: 0.5,
    description: 'Significant ground-and-pound strikes landed per round from dominant mat positions across the past 4 fights.',
    formatValue: (val) => `${val.toFixed(1)} GnP/rd`,
  },
  {
    key: 'submissionWins',
    number: 10,
    label: 'Submissions (Past 4 Fights Finishes)',
    shortLabel: 'Submission Wins (Last 4)',
    category: 'finishing',
    unit: 'SUB',
    min: 0,
    max: 4,
    step: 1,
    description: 'Victories via chokes, joint locks, and submission holds across the past 4 fights (0–4 SUB).',
    formatValue: (val) => `${val}/4 SUB`,
  },
  {
    key: 'submissionDefense',
    number: 11,
    label: 'Submission Defense Rate (Past 4 Fights)',
    shortLabel: 'Submission Defense (Last 4)',
    category: 'finishing',
    unit: '%',
    min: 40,
    max: 100,
    step: 1,
    description: 'Percentage of opponent submission attempts successfully escaped or neutralized across the past 4 fights.',
    formatValue: (val) => `${val.toFixed(0)}%`,
  },
  {
    key: 'doctorStoppageWins',
    number: 12,
    label: "Doctors' Stoppages (All UFC Bouts · Cuts & Facial Damage)",
    shortLabel: "Doctors' Stoppages (All UFC)",
    category: 'finishing',
    unit: 'DOC',
    min: 0,
    max: 5,
    step: 1,
    description: 'Stoppages forced by severe lacerations, orbital swelling, or ringside physician intervention across every single bout the fighter has fought in the UFC.',
    formatValue: (val) => `${val} DOC`,
  },
  {
    key: 'takedownDefense',
    number: 13,
    label: 'Takedown Defense Rate (Past 4 Fights)',
    shortLabel: 'Takedown Defense (Last 4)',
    category: 'grappling',
    unit: '%',
    min: 30,
    max: 100,
    step: 1,
    description: 'Percentage of opponent takedown attempts stuffed or sprawled across the past 4 fights.',
    conditionalRule: 'Omitted if both fighters are strikers who shoot less than 3 takedowns per fight (< 3.0 TD/fight).',
    formatValue: (val) => `${val.toFixed(0)}%`,
  },
  {
    key: 'takedownAccuracy',
    number: 14,
    label: 'Takedown Accuracy Rate (Past 4 Fights)',
    shortLabel: 'Takedown Accuracy (Last 4)',
    category: 'grappling',
    unit: '%',
    min: 15,
    max: 100,
    step: 1,
    description: 'Percentage of offensive wrestling shots and trips that convert into a completed takedown across the past 4 fights.',
    conditionalRule: 'Omitted if both fighters are strikers who shoot less than 3 takedowns per fight (< 3.0 TD/fight).',
    formatValue: (val) => `${val.toFixed(0)}%`,
  },
  {
    key: 'lesserSigStrikesWins',
    number: 15,
    label: 'Wins With Lesser Significant Strikes (Past 4 Fights)',
    shortLabel: 'Low-Volume Wins (Last 4)',
    category: 'meta',
    unit: 'wins',
    min: 0,
    max: 4,
    step: 1,
    description: 'Fights won despite landing fewer total significant strikes than the opponent across the past 4 fights (0–4 bouts).',
    formatValue: (val) => `${val}/4 bouts`,
  },
  {
    key: 'vsSimilarStatsWinPct',
    number: 16,
    label: 'Performance vs Former Opponent Stylistically Similar to Current Opponent (All UFC Bouts)',
    shortLabel: 'Perf. vs Stylistically Similar Former Opp. (All UFC)',
    category: 'meta',
    unit: '%',
    min: 20,
    max: 100,
    step: 1,
    description: 'Performance of the fighter against a former opponent who is a stylistically similar fighter to the current opponent across every single bout fought in the UFC.',
    formatValue: (val) => `${val.toFixed(0)}%`,
  },
  {
    key: 'pastOpponentsQualityIndex',
    number: 17,
    label: 'Comparison of the Very Previous Opponents of Each of the Fighters (Significant Parameter)',
    shortLabel: 'Very Previous Opponent Comparison',
    category: 'contextual',
    unit: 'pts',
    min: 40,
    max: 99,
    step: 1,
    description:
      'Significant Parameter: Head-to-head comparison of the very previous opponents of each of the fighters using the latest available fight telemetry (opponent rank/caliber, event, outcome, strike differential, knockdowns, and control time).',
    formatValue: (val) => `${val.toFixed(0)}/100 Prev Opp`,
  },
  {
    key: 'comebackAfterLossWinPct',
    number: 18,
    label: 'Comeback Performance After a Loss (Past 4 Fights)',
    shortLabel: 'Post-Loss Rebound % (Last 4)',
    category: 'contextual',
    unit: '%',
    min: 0,
    max: 100,
    step: 1,
    description: 'Win percentage and statistical bounce-back performance in bouts following a defeat across the past 4 fights.',
    conditionalRule: 'Automatically omitted if either fighter is undefeated (0 career losses).',
    formatValue: (val) => `${val.toFixed(0)}% Rebound`,
  },
  {
    key: 'shortNoticeWinPct',
    number: 19,
    label: 'Short-Notice Fight Performance Stats (Past 4 Fights)',
    shortLabel: 'Short-Notice Win % (Last 4)',
    category: 'contextual',
    unit: '%',
    min: 0,
    max: 100,
    step: 1,
    description: 'Win percentage and output efficiency in bouts accepted on less than 3 weeks camp notice across the past 4 fights.',
    conditionalRule: 'Automatically omitted if either fighter has 0 short-notice bouts.',
    formatValue: (val) => `${val.toFixed(0)}% Short-Notice`,
  },
  {
    key: 'totalWeightCutLbs',
    number: 20,
    label: 'Total Weight Cut (Past 4 Fights · Favours Less Weight Cut)',
    shortLabel: 'Total Weight Cut (Last 4)',
    category: 'contextual',
    unit: 'lbs',
    min: 2,
    max: 34,
    step: 0.5,
    description: 'Average water weight cut (in lbs) from fight-week walk-around weight to official scale limit across the past 4 fights. Favours the fighter with LESS total weight cut (superior hydration, chin durability, and late-round cardio).',
    formatValue: (val) => `${val.toFixed(1)} lbs cut`,
  },
  {
    key: 'past3FightsMomentumIndex',
    number: 21,
    label:
      'Comparison of Round Momentum of Very Last Fight won by decision of Red Corner & Blue Corner Fighters Separately',
    shortLabel: 'Last Decision Win Round Momentum',
    category: 'contextual',
    unit: 'pts',
    min: 35,
    max: 99,
    step: 1,
    description:
      'Comparison of round-by-round momentum of the very last fight won by decision of the Red Corner and Blue Corner fighters separately (omitted if either fighter has never won a fight by decision).',
    formatValue: (val) => `${val.toFixed(0)}/100 Dec Surge`,
  },
  {
    key: 'commonOpponentPerformanceIndex',
    number: 22,
    label: "Common Former Opponents Comparison (Both Fighters' Records)",
    shortLabel: 'Common Former Opponents',
    category: 'contextual',
    unit: 'pts',
    min: 20,
    max: 99,
    step: 1,
    description:
      "Comparative results, finish methods, and significant strike differentials against former opponents common in both the Red and Blue corner fighters' records (omitted if there aren't any).",
    conditionalRule:
      "Automatically omitted if there are no former opponents common in both the Red and Blue corner fighters' records.",
    formatValue: (val) => `${val.toFixed(0)}/100 vs Shared`,
  },
  {
    key: 'noContestCount',
    number: 23,
    label: 'No Contest (NC) & Foul Stoppage Stats (Past 4 Fights)',
    shortLabel: 'No Contests (NC · Last 4)',
    category: 'contextual',
    unit: 'NC',
    min: 0,
    max: 4,
    step: 1,
    description: 'Bouts ruled a No Contest across the past 4 fights due to accidental eye pokes, head clashes, or cageside stoppages.',
    formatValue: (val) => `${val} NC`,
  },
  {
    key: 'rankedOpponentsPerUfcFight',
    number: 24,
    label: 'Number of Ranked Opponents in the UFC Divided by Total Fights in the UFC (Significant Parameter)',
    shortLabel: 'Ranked Opponents ÷ Total UFC Fights',
    category: 'contextual',
    unit: 'ratio',
    min: 0,
    max: 1.0,
    step: 0.01,
    description: 'Significant Parameter: Number of ranked opponents in the UFC divided by total fights in the UFC (every single bout fought in the UFC).',
    formatValue: (val) => `${val.toFixed(2)} (${(val * 100).toFixed(0)}%)`,
  },
  {
    key: 'poundForPoundRank',
    number: 25,
    label: 'Pound-for-Pound (P4P) Rank (Higher Rank = More Significance)',
    shortLabel: 'Pound-for-Pound (P4P) Rank',
    category: 'contextual',
    unit: 'P4P',
    min: 1,
    max: 16,
    step: 1,
    description:
      'Official UFC Pound-for-Pound (P4P) ranking (#1–#15). The higher the rank (closer to #1 P4P), the more significance the fighter has in the matchup. Automatically omitted if none of the fighters are ranked in the Pound-for-Pound rankings.',
    conditionalRule:
      'Automatically omitted if none of the fighters are ranked in the Pound-for-Pound rankings.',
    formatValue: (val) => {
      const r = Math.round(val);
      return r >= 1 && r <= 15
        ? `#${r} P4P (${getP4pSignificanceScore(r)} Sig. Pts)`
        : 'Unranked P4P';
    },
  },
];

// Division-specific opponents pool for building complete chronological UFC fight histories (Most Recent -> Oldest)
const DIVISION_OPPONENT_POOLS: Record<WeightClass, PastOpponentRecord[]> = {
  'Heavyweight (265 lbs)': [
    { opponentName: 'Curtis Blaydes', opponentRecordAtFight: '18-4', opponentAvgSlpm: 3.52, opponentTdDefensePct: 33, result: 'Win', method: 'TKO (Punches)', round: 1, sigStrikeDiff: 10, controlTimeSec: 18 },
    { opponentName: 'Alexander Volkov', opponentRecordAtFight: '38-10', opponentAvgSlpm: 4.88, opponentTdDefensePct: 73, result: 'Win', method: 'Decision / Finish', round: 3, sigStrikeDiff: 19, controlTimeSec: 145 },
    { opponentName: 'Sergei Pavlovich', opponentRecordAtFight: '18-2', opponentAvgSlpm: 5.95, opponentTdDefensePct: 75, result: 'Win', method: 'KO / Unanimous Decision', round: 1, sigStrikeDiff: 16, controlTimeSec: 20 },
    { opponentName: 'Marcin Tybura', opponentRecordAtFight: '25-8', opponentAvgSlpm: 3.55, opponentTdDefensePct: 79, result: 'Win', method: 'TKO (Elbows & Punches)', round: 1, sigStrikeDiff: 14, controlTimeSec: 22 },
    { opponentName: 'Serghei Spivac', opponentRecordAtFight: '17-4', opponentAvgSlpm: 3.75, opponentTdDefensePct: 70, result: 'Win', method: 'TKO (Strikes)', round: 2, sigStrikeDiff: 28, controlTimeSec: 65 },
    { opponentName: 'Jailton Almeida', opponentRecordAtFight: '21-3', opponentAvgSlpm: 2.65, opponentTdDefensePct: 60, result: 'Win', method: 'TKO (Hammerfists)', round: 2, sigStrikeDiff: 15, controlTimeSec: 190 },
    { opponentName: 'Tai Tuivasa', opponentRecordAtFight: '14-6', opponentAvgSlpm: 4.10, opponentTdDefensePct: 56, result: 'Win', method: 'KO / Submission', round: 2, sigStrikeDiff: 31, controlTimeSec: 95 },
    { opponentName: 'Derrick Lewis', opponentRecordAtFight: '28-12', opponentAvgSlpm: 2.48, opponentTdDefensePct: 52, result: 'Win', method: 'Submission / TKO', round: 3, sigStrikeDiff: 24, controlTimeSec: 180 },
    { opponentName: 'Jairzinho Rozenstruik', opponentRecordAtFight: '14-5', opponentAvgSlpm: 3.15, opponentTdDefensePct: 74, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 27, controlTimeSec: 110 },
    { opponentName: 'Waldo Cortes-Acosta', opponentRecordAtFight: '12-1', opponentAvgSlpm: 5.65, opponentTdDefensePct: 72, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 22, controlTimeSec: 75 },
  ],
  'Light Heavyweight (205 lbs)': [
    { opponentName: 'Jiri Prochazka', opponentRecordAtFight: '30-5-1', opponentAvgSlpm: 5.42, opponentTdDefensePct: 68, result: 'Win', method: 'KO (Head Kick & Punches)', round: 2, sigStrikeDiff: 21, controlTimeSec: 35 },
    { opponentName: 'Jamahal Hill', opponentRecordAtFight: '12-2', opponentAvgSlpm: 7.05, opponentTdDefensePct: 73, result: 'Win', method: 'KO (Left Hook)', round: 1, sigStrikeDiff: 14, controlTimeSec: 12 },
    { opponentName: 'Jan Blachowicz', opponentRecordAtFight: '29-10-1', opponentAvgSlpm: 3.41, opponentTdDefensePct: 68, result: 'Win', method: 'Split / Unanimous Decision', round: 3, sigStrikeDiff: 22, controlTimeSec: 185 },
    { opponentName: 'Aleksandar Rakic', opponentRecordAtFight: '14-4', opponentAvgSlpm: 4.12, opponentTdDefensePct: 90, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 16, controlTimeSec: 95 },
    { opponentName: 'Khalil Rountree Jr.', opponentRecordAtFight: '13-6', opponentAvgSlpm: 3.84, opponentTdDefensePct: 59, result: 'Win', method: 'TKO (Body & Head Punches)', round: 4, sigStrikeDiff: 38, controlTimeSec: 25 },
    { opponentName: 'Volkan Oezdemir', opponentRecordAtFight: '20-7', opponentAvgSlpm: 4.55, opponentTdDefensePct: 80, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 24, controlTimeSec: 88 },
    { opponentName: 'Johnny Walker', opponentRecordAtFight: '21-8', opponentAvgSlpm: 3.82, opponentTdDefensePct: 58, result: 'Win', method: 'KO (Strikes)', round: 2, sigStrikeDiff: 18, controlTimeSec: 44 },
    { opponentName: 'Nikita Krylov', opponentRecordAtFight: '30-9', opponentAvgSlpm: 4.38, opponentTdDefensePct: 56, result: 'Win', method: 'Submission / Decision', round: 2, sigStrikeDiff: 19, controlTimeSec: 155 },
    { opponentName: 'Dominick Reyes', opponentRecordAtFight: '14-4', opponentAvgSlpm: 4.92, opponentTdDefensePct: 82, result: 'Win', method: 'TKO (Strikes)', round: 2, sigStrikeDiff: 21, controlTimeSec: 40 },
    { opponentName: 'Alonzo Menifield', opponentRecordAtFight: '15-4-1', opponentAvgSlpm: 3.88, opponentTdDefensePct: 76, result: 'Win', method: 'KO (Punches)', round: 1, sigStrikeDiff: 12, controlTimeSec: 10 },
  ],
  'Middleweight (185 lbs)': [
    { opponentName: 'Israel Adesanya', opponentRecordAtFight: '24-4', opponentAvgSlpm: 4.01, opponentTdDefensePct: 76, result: 'Win', method: 'Submission / Decision', round: 4, sigStrikeDiff: 15, controlTimeSec: 160 },
    { opponentName: 'Sean Strickland', opponentRecordAtFight: '29-6', opponentAvgSlpm: 6.02, opponentTdDefensePct: 84, result: 'Win', method: 'Decision', round: 5, sigStrikeDiff: 18, controlTimeSec: 135 },
    { opponentName: 'Robert Whittaker', opponentRecordAtFight: '26-7', opponentAvgSlpm: 4.58, opponentTdDefensePct: 82, result: 'Win', method: 'Finish (R1/R2)', round: 2, sigStrikeDiff: 24, controlTimeSec: 175 },
    { opponentName: 'Jared Cannonier', opponentRecordAtFight: '17-7', opponentAvgSlpm: 4.49, opponentTdDefensePct: 63, result: 'Win', method: 'TKO / Decision', round: 4, sigStrikeDiff: 21, controlTimeSec: 120 },
    { opponentName: 'Marvin Vettori', opponentRecordAtFight: '19-7-1', opponentAvgSlpm: 4.56, opponentTdDefensePct: 69, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 32, controlTimeSec: 145 },
    { opponentName: 'Brendan Allen', opponentRecordAtFight: '24-6', opponentAvgSlpm: 3.95, opponentTdDefensePct: 58, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 22, controlTimeSec: 210 },
    { opponentName: 'Paulo Costa', opponentRecordAtFight: '14-4', opponentAvgSlpm: 6.22, opponentTdDefensePct: 79, result: 'Win', method: 'Decision', round: 3, sigStrikeDiff: 27, controlTimeSec: 65 },
    { opponentName: 'Roman Dolidze', opponentRecordAtFight: '14-3', opponentAvgSlpm: 3.12, opponentTdDefensePct: 52, result: 'Win', method: 'Majority Decision', round: 5, sigStrikeDiff: 29, controlTimeSec: 170 },
    { opponentName: 'Jack Hermansson', opponentRecordAtFight: '24-8', opponentAvgSlpm: 5.14, opponentTdDefensePct: 75, result: 'Win', method: 'TKO / Decision', round: 2, sigStrikeDiff: 25, controlTimeSec: 125 },
    { opponentName: 'Chris Curtis', opponentRecordAtFight: '31-11', opponentAvgSlpm: 5.65, opponentTdDefensePct: 92, result: 'Win', method: 'Split Decision', round: 3, sigStrikeDiff: 14, controlTimeSec: 80 },
  ],
  'Welterweight (170 lbs)': [
    { opponentName: 'Leon Edwards', opponentRecordAtFight: '22-4', opponentAvgSlpm: 2.78, opponentTdDefensePct: 68, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 28, controlTimeSec: 380 },
    { opponentName: 'Gilbert Burns', opponentRecordAtFight: '22-7', opponentAvgSlpm: 3.38, opponentTdDefensePct: 50, result: 'Win', method: 'TKO / Decision', round: 3, sigStrikeDiff: 31, controlTimeSec: 112 },
    { opponentName: 'Kamaru Usman', opponentRecordAtFight: '20-4', opponentAvgSlpm: 4.36, opponentTdDefensePct: 89, result: 'Win', method: 'Majority Decision', round: 3, sigStrikeDiff: 16, controlTimeSec: 165 },
    { opponentName: 'Stephen Thompson', opponentRecordAtFight: '17-7-1', opponentAvgSlpm: 4.12, opponentTdDefensePct: 64, result: 'Win', method: 'Submission / KO', round: 2, sigStrikeDiff: 26, controlTimeSec: 295 },
    { opponentName: 'Geoff Neal', opponentRecordAtFight: '16-6', opponentAvgSlpm: 5.22, opponentTdDefensePct: 85, result: 'Win', method: 'Submission / Decision', round: 3, sigStrikeDiff: 22, controlTimeSec: 140 },
    { opponentName: 'Sean Brady', opponentRecordAtFight: '17-1', opponentAvgSlpm: 3.92, opponentTdDefensePct: 87, result: 'Win', method: 'TKO (Strikes)', round: 2, sigStrikeDiff: 29, controlTimeSec: 90 },
    { opponentName: 'Vicente Luque', opponentRecordAtFight: '22-10-1', opponentAvgSlpm: 5.18, opponentTdDefensePct: 61, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 21, controlTimeSec: 180 },
    { opponentName: 'Kevin Holland', opponentRecordAtFight: '26-11', opponentAvgSlpm: 4.30, opponentTdDefensePct: 54, result: 'Win', method: 'Split Decision', round: 3, sigStrikeDiff: 18, controlTimeSec: 145 },
    { opponentName: 'Neil Magny', opponentRecordAtFight: '29-12', opponentAvgSlpm: 3.45, opponentTdDefensePct: 55, result: 'Win', method: 'Submission / TKO', round: 1, sigStrikeDiff: 24, controlTimeSec: 230 },
    { opponentName: 'Michael Page', opponentRecordAtFight: '22-3', opponentAvgSlpm: 2.65, opponentTdDefensePct: 66, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 12, controlTimeSec: 280 },
  ],
  'Lightweight (155 lbs)': [
    { opponentName: 'Charles Oliveira', opponentRecordAtFight: '34-10', opponentAvgSlpm: 3.52, opponentTdDefensePct: 56, result: 'Win', method: 'Sub / Decision', round: 3, sigStrikeDiff: 28, controlTimeSec: 265 },
    { opponentName: 'Justin Gaethje', opponentRecordAtFight: '25-5', opponentAvgSlpm: 7.35, opponentTdDefensePct: 75, result: 'Win', method: 'KO / Submission', round: 5, sigStrikeDiff: 34, controlTimeSec: 120 },
    { opponentName: 'Beneil Dariush', opponentRecordAtFight: '22-6-1', opponentAvgSlpm: 3.78, opponentTdDefensePct: 80, result: 'Win', method: 'KO / TKO (Round 1)', round: 1, sigStrikeDiff: 19, controlTimeSec: 48 },
    { opponentName: 'Michael Chandler', opponentRecordAtFight: '23-8', opponentAvgSlpm: 4.92, opponentTdDefensePct: 71, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 27, controlTimeSec: 235 },
    { opponentName: 'Dan Hooker', opponentRecordAtFight: '24-12', opponentAvgSlpm: 5.02, opponentTdDefensePct: 78, result: 'Win', method: 'Submission / Decision', round: 1, sigStrikeDiff: 18, controlTimeSec: 140 },
    { opponentName: 'Mateusz Gamrot', opponentRecordAtFight: '24-3', opponentAvgSlpm: 3.31, opponentTdDefensePct: 90, result: 'Win', method: 'Split / Unanimous Decision', round: 3, sigStrikeDiff: 15, controlTimeSec: 190 },
    { opponentName: 'Rafael Fiziev', opponentRecordAtFight: '12-3', opponentAvgSlpm: 4.90, opponentTdDefensePct: 90, result: 'Win', method: 'Majority Decision', round: 3, sigStrikeDiff: 22, controlTimeSec: 60 },
    { opponentName: 'Renato Moicano', opponentRecordAtFight: '20-5-1', opponentAvgSlpm: 4.36, opponentTdDefensePct: 72, result: 'Win', method: 'Submission / Decision', round: 1, sigStrikeDiff: 14, controlTimeSec: 175 },
    { opponentName: 'Jalin Turner', opponentRecordAtFight: '14-8', opponentAvgSlpm: 5.68, opponentTdDefensePct: 75, result: 'Win', method: 'TKO / Split Decision', round: 2, sigStrikeDiff: 21, controlTimeSec: 130 },
    { opponentName: 'Grant Dawson', opponentRecordAtFight: '22-2-1', opponentAvgSlpm: 3.15, opponentTdDefensePct: 55, result: 'Win', method: 'KO (Left Straight)', round: 1, sigStrikeDiff: 11, controlTimeSec: 25 },
  ],
  'Featherweight (145 lbs)': [
    { opponentName: 'Max Holloway', opponentRecordAtFight: '26-8', opponentAvgSlpm: 7.16, opponentTdDefensePct: 84, result: 'Win', method: 'KO / Unanimous Decision', round: 3, sigStrikeDiff: 12, controlTimeSec: 75 },
    { opponentName: 'Alexander Volkanovski', opponentRecordAtFight: '26-4', opponentAvgSlpm: 6.18, opponentTdDefensePct: 70, result: 'Win', method: 'KO (Right Hook)', round: 2, sigStrikeDiff: 16, controlTimeSec: 45 },
    { opponentName: 'Brian Ortega', opponentRecordAtFight: '16-4', opponentAvgSlpm: 4.08, opponentTdDefensePct: 56, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 38, controlTimeSec: 190 },
    { opponentName: 'Yair Rodriguez', opponentRecordAtFight: '19-5', opponentAvgSlpm: 4.65, opponentTdDefensePct: 59, result: 'Win', method: 'TKO / Submission', round: 3, sigStrikeDiff: 29, controlTimeSec: 240 },
    { opponentName: 'Josh Emmett', opponentRecordAtFight: '19-4', opponentAvgSlpm: 4.10, opponentTdDefensePct: 46, result: 'Win', method: 'Dominant Decision', round: 5, sigStrikeDiff: 68, controlTimeSec: 245 },
    { opponentName: 'Arnold Allen', opponentRecordAtFight: '20-3', opponentAvgSlpm: 3.38, opponentTdDefensePct: 76, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 19, controlTimeSec: 165 },
    { opponentName: 'Calvin Kattar', opponentRecordAtFight: '23-8', opponentAvgSlpm: 5.12, opponentTdDefensePct: 89, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 33, controlTimeSec: 110 },
    { opponentName: 'Giga Chikadze', opponentRecordAtFight: '15-4', opponentAvgSlpm: 4.05, opponentTdDefensePct: 68, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 24, controlTimeSec: 140 },
    { opponentName: 'Bryce Mitchell', opponentRecordAtFight: '17-2', opponentAvgSlpm: 2.38, opponentTdDefensePct: 42, result: 'Win', method: 'Submission / KO', round: 2, sigStrikeDiff: 27, controlTimeSec: 155 },
    { opponentName: 'Dan Ige', opponentRecordAtFight: '18-8', opponentAvgSlpm: 3.74, opponentTdDefensePct: 58, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 21, controlTimeSec: 185 },
  ],
  'Bantamweight (135 lbs)': [
    { opponentName: "Sean O'Malley", opponentRecordAtFight: '18-2', opponentAvgSlpm: 6.70, opponentTdDefensePct: 61, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 35, controlTimeSec: 602 },
    { opponentName: 'Cory Sandhagen', opponentRecordAtFight: '17-5', opponentAvgSlpm: 5.42, opponentTdDefensePct: 64, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 24, controlTimeSec: 235 },
    { opponentName: 'Petr Yan', opponentRecordAtFight: '17-5', opponentAvgSlpm: 5.24, opponentTdDefensePct: 85, result: 'Win', method: 'Decision', round: 5, sigStrikeDiff: 35, controlTimeSec: 280 },
    { opponentName: 'Henry Cejudo', opponentRecordAtFight: '16-4', opponentAvgSlpm: 3.82, opponentTdDefensePct: 76, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 24, controlTimeSec: 210 },
    { opponentName: 'Marlon Vera', opponentRecordAtFight: '23-10-1', opponentAvgSlpm: 4.35, opponentTdDefensePct: 70, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 42, controlTimeSec: 175 },
    { opponentName: 'Deiveson Figueiredo', opponentRecordAtFight: '24-4-1', opponentAvgSlpm: 3.08, opponentTdDefensePct: 59, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 28, controlTimeSec: 195 },
    { opponentName: 'Song Yadong', opponentRecordAtFight: '21-8-1', opponentAvgSlpm: 4.52, opponentTdDefensePct: 73, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 19, controlTimeSec: 165 },
    { opponentName: 'Rob Font', opponentRecordAtFight: '21-8', opponentAvgSlpm: 5.56, opponentTdDefensePct: 46, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 31, controlTimeSec: 290 },
    { opponentName: 'Kyler Phillips', opponentRecordAtFight: '12-3', opponentAvgSlpm: 5.48, opponentTdDefensePct: 75, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 22, controlTimeSec: 145 },
    { opponentName: 'Mario Bautista', opponentRecordAtFight: '15-2', opponentAvgSlpm: 5.38, opponentTdDefensePct: 68, result: 'Win', method: 'Split Decision', round: 3, sigStrikeDiff: 14, controlTimeSec: 160 },
  ],
  'Flyweight (125 lbs)': [
    { opponentName: 'Brandon Royval', opponentRecordAtFight: '17-7', opponentAvgSlpm: 4.46, opponentTdDefensePct: 46, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 18, controlTimeSec: 510 },
    { opponentName: 'Brandon Moreno', opponentRecordAtFight: '22-8-2', opponentAvgSlpm: 3.92, opponentTdDefensePct: 65, result: 'Win', method: 'Split Decision', round: 5, sigStrikeDiff: 14, controlTimeSec: 260 },
    { opponentName: 'Steve Erceg', opponentRecordAtFight: '12-3', opponentAvgSlpm: 4.52, opponentTdDefensePct: 68, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 16, controlTimeSec: 395 },
    { opponentName: 'Kai Kara-France', opponentRecordAtFight: '25-11', opponentAvgSlpm: 4.65, opponentTdDefensePct: 88, result: 'Win', method: 'Submission / Decision', round: 3, sigStrikeDiff: 18, controlTimeSec: 140 },
    { opponentName: 'Amir Albazi', opponentRecordAtFight: '17-2', opponentAvgSlpm: 2.75, opponentTdDefensePct: 60, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 32, controlTimeSec: 175 },
    { opponentName: 'Manel Kape', opponentRecordAtFight: '20-7', opponentAvgSlpm: 5.12, opponentTdDefensePct: 77, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 21, controlTimeSec: 155 },
    { opponentName: 'Alex Perez', opponentRecordAtFight: '25-9', opponentAvgSlpm: 4.21, opponentTdDefensePct: 82, result: 'Win', method: 'Submission (Guillotine)', round: 1, sigStrikeDiff: 9, controlTimeSec: 55 },
    { opponentName: 'Matheus Nicolau', opponentRecordAtFight: '19-5-1', opponentAvgSlpm: 3.74, opponentTdDefensePct: 92, result: 'Win', method: 'KO (Knee & Elbows)', round: 1, sigStrikeDiff: 11, controlTimeSec: 25 },
    { opponentName: 'Tatsuro Taira', opponentRecordAtFight: '16-1', opponentAvgSlpm: 3.45, opponentTdDefensePct: 54, result: 'Win', method: 'Split Decision', round: 5, sigStrikeDiff: 15, controlTimeSec: 230 },
    { opponentName: 'Tim Elliott', opponentRecordAtFight: '20-13-1', opponentAvgSlpm: 3.38, opponentTdDefensePct: 60, result: 'Win', method: 'Submission (Triangle)', round: 2, sigStrikeDiff: 19, controlTimeSec: 180 },
  ],
  "Women's Featherweight (145 lbs)": [
    { opponentName: 'Holly Holm', opponentRecordAtFight: '15-7', opponentAvgSlpm: 3.22, opponentTdDefensePct: 78, result: 'Win', method: 'Submission / Decision', round: 2, sigStrikeDiff: 21, controlTimeSec: 225 },
    { opponentName: 'Norma Dumont', opponentRecordAtFight: '12-2', opponentAvgSlpm: 3.65, opponentTdDefensePct: 74, result: 'Win', method: 'Decision', round: 3, sigStrikeDiff: 17, controlTimeSec: 190 },
    { opponentName: 'Macy Chiasson', opponentRecordAtFight: '10-3', opponentAvgSlpm: 3.72, opponentTdDefensePct: 64, result: 'Win', method: 'TKO / Decision', round: 3, sigStrikeDiff: 24, controlTimeSec: 180 },
    { opponentName: 'Yana Santos', opponentRecordAtFight: '15-8', opponentAvgSlpm: 4.18, opponentTdDefensePct: 52, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 28, controlTimeSec: 240 },
    { opponentName: 'Chelsea Chandler', opponentRecordAtFight: '6-3', opponentAvgSlpm: 3.45, opponentTdDefensePct: 68, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 22, controlTimeSec: 195 },
    { opponentName: 'Josiane Nunes', opponentRecordAtFight: '10-3', opponentAvgSlpm: 5.58, opponentTdDefensePct: 66, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 19, controlTimeSec: 150 },
  ],
  "Women's Bantamweight (135 lbs)": [
    { opponentName: 'Raquel Pennington', opponentRecordAtFight: '16-9', opponentAvgSlpm: 4.15, opponentTdDefensePct: 64, result: 'Win', method: 'Decision', round: 5, sigStrikeDiff: 22, controlTimeSec: 270 },
    { opponentName: 'Ketlen Vieira', opponentRecordAtFight: '14-4', opponentAvgSlpm: 3.28, opponentTdDefensePct: 92, result: 'Win', method: 'Decision', round: 3, sigStrikeDiff: 26, controlTimeSec: 290 },
    { opponentName: 'Holly Holm', opponentRecordAtFight: '15-7', opponentAvgSlpm: 3.22, opponentTdDefensePct: 78, result: 'Win', method: 'Submission (Rear-Naked Choke)', round: 2, sigStrikeDiff: 24, controlTimeSec: 255 },
    { opponentName: 'Macy Chiasson', opponentRecordAtFight: '10-3', opponentAvgSlpm: 3.72, opponentTdDefensePct: 64, result: 'Win', method: 'Submission / Decision', round: 3, sigStrikeDiff: 19, controlTimeSec: 210 },
    { opponentName: 'Irene Aldana', opponentRecordAtFight: '15-8', opponentAvgSlpm: 5.42, opponentTdDefensePct: 76, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 38, controlTimeSec: 245 },
    { opponentName: 'Mayra Bueno Silva', opponentRecordAtFight: '10-4-1', opponentAvgSlpm: 4.18, opponentTdDefensePct: 68, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 34, controlTimeSec: 310 },
    { opponentName: 'Karol Rosa', opponentRecordAtFight: '18-6', opponentAvgSlpm: 5.62, opponentTdDefensePct: 70, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 21, controlTimeSec: 165 },
    { opponentName: 'Miesha Tate', opponentRecordAtFight: '20-9', opponentAvgSlpm: 2.95, opponentTdDefensePct: 56, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 25, controlTimeSec: 220 },
  ],
  "Women's Flyweight (125 lbs)": [
    { opponentName: 'Alexa Grasso', opponentRecordAtFight: '16-4-1', opponentAvgSlpm: 4.85, opponentTdDefensePct: 61, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 28, controlTimeSec: 960 },
    { opponentName: 'Manon Fiorot', opponentRecordAtFight: '12-1', opponentAvgSlpm: 6.28, opponentTdDefensePct: 93, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 24, controlTimeSec: 165 },
    { opponentName: 'Erin Blanchfield', opponentRecordAtFight: '13-2', opponentAvgSlpm: 5.38, opponentTdDefensePct: 82, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 26, controlTimeSec: 210 },
    { opponentName: 'Rose Namajunas', opponentRecordAtFight: '13-7', opponentAvgSlpm: 3.72, opponentTdDefensePct: 60, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 21, controlTimeSec: 240 },
    { opponentName: 'Taila Santos', opponentRecordAtFight: '19-3', opponentAvgSlpm: 3.45, opponentTdDefensePct: 78, result: 'Win', method: 'Decision', round: 5, sigStrikeDiff: 22, controlTimeSec: 185 },
    { opponentName: 'Katlyn Cerminara', opponentRecordAtFight: '19-6', opponentAvgSlpm: 4.48, opponentTdDefensePct: 55, result: 'Win', method: 'TKO / Decision', round: 3, sigStrikeDiff: 34, controlTimeSec: 220 },
    { opponentName: 'Jessica Andrade', opponentRecordAtFight: '26-13', opponentAvgSlpm: 6.24, opponentTdDefensePct: 73, result: 'Win', method: 'TKO / Submission', round: 2, sigStrikeDiff: 29, controlTimeSec: 195 },
    { opponentName: 'Maycee Barber', opponentRecordAtFight: '14-2', opponentAvgSlpm: 4.78, opponentTdDefensePct: 56, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 23, controlTimeSec: 165 },
  ],
  "Women's Strawweight (115 lbs)": [
    { opponentName: 'Yan Xiaonan', opponentRecordAtFight: '18-4', opponentAvgSlpm: 5.42, opponentTdDefensePct: 68, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 44, controlTimeSec: 695 },
    { opponentName: 'Amanda Lemos', opponentRecordAtFight: '14-4-1', opponentAvgSlpm: 3.48, opponentTdDefensePct: 58, result: 'Win', method: 'Unanimous Decision / Sub', round: 5, sigStrikeDiff: 62, controlTimeSec: 480 },
    { opponentName: 'Jessica Andrade', opponentRecordAtFight: '26-13', opponentAvgSlpm: 6.24, opponentTdDefensePct: 73, result: 'Win', method: 'Finish (TKO / Guillotine)', round: 2, sigStrikeDiff: 24, controlTimeSec: 185 },
    { opponentName: 'Virna Jandiroba', opponentRecordAtFight: '21-3', opponentAvgSlpm: 2.38, opponentTdDefensePct: 74, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 26, controlTimeSec: 295 },
    { opponentName: 'Mackenzie Dern', opponentRecordAtFight: '14-5', opponentAvgSlpm: 3.36, opponentTdDefensePct: 40, result: 'Win', method: 'TKO / Decision', round: 2, sigStrikeDiff: 32, controlTimeSec: 190 },
    { opponentName: 'Marina Rodriguez', opponentRecordAtFight: '17-5-2', opponentAvgSlpm: 4.62, opponentTdDefensePct: 65, result: 'Win', method: 'Split / Unanimous Decision', round: 3, sigStrikeDiff: 21, controlTimeSec: 175 },
    { opponentName: 'Loopy Godinez', opponentRecordAtFight: '12-5', opponentAvgSlpm: 4.18, opponentTdDefensePct: 82, result: 'Win', method: 'Unanimous Decision', round: 3, sigStrikeDiff: 19, controlTimeSec: 155 },
    { opponentName: 'Angela Hill', opponentRecordAtFight: '17-14', opponentAvgSlpm: 5.56, opponentTdDefensePct: 77, result: 'Win', method: 'Unanimous Decision', round: 5, sigStrikeDiff: 31, controlTimeSec: 210 },
  ],
};

function getDivisionWeightLimit(wc: WeightClass): number {
  const match = wc.match(/\((\d+)\s*lbs\)/);
  return match ? parseInt(match[1], 10) : 155;
}

const OFFICIAL_ATHLETE_HEADSHOT_IDS: Record<string, string> = {
  'Jon Jones': '2335639',
  'Tom Aspinall': '4685679',
  'Ciryl Gane': '4426000',
  'Alexander Volkov': '2504169',
  'Sergei Pavlovich': '4396725',
  'Alex Pereira': '4705658',
  'Magomed Ankalaev': '4295580',
  'Jiri Prochazka': '3949584',
  'Jamahal Hill': '4421402',
  'Dricus Du Plessis': '4684751',
  'Sean Strickland': '3074520',
  'Khamzat Chimaev': '4684752',
  'Israel Adesanya': '4285679',
  'Robert Whittaker': '3009717',
  'Belal Muhammad': '3982909',
  'Shavkat Rakhmonov': '4685411',
  'Leon Edwards': '3152929',
  'Jack Della Maddalena': '4875185',
  'Islam Makhachev': '3332412',
  'Arman Tsarukyan': '4419372',
  'Charles Oliveira': '2504169',
  'Justin Gaethje': '3022345',
  'Max Holloway': '2614933',
  'Dustin Poirier': '2506549',
  'Ilia Topuria': '4689412',
  'Alexander Volkanovski': '3949555',
  'Diego Lopes': '5136694',
  'Yair Rodriguez': '3155264',
  'Movsar Evloev': '4422546',
  'Merab Dvalishvili': '4243393',
  "Sean O'Malley": '4205093',
  'Umar Nurmagomedov': '4685691',
  'Petr Yan': '4352840',
  'Alexandre Pantoja': '4066510',
  'Brandon Royval': '4570615',
  'Brandon Moreno': '3998245',
  'Amir Albazi': '4691032',
  'Amanda Nunes': '2516131',
  'Kayla Harrison': '4396215',
  'Julianna Pena': '3046282',
  'Raquel Pennington': '3088811',
  'Ketlen Vieira': '4036324',
  'Valentina Shevchenko': '3932098',
  'Alexa Grasso': '3998247',
  'Manon Fiorot': '4711955',
  'Erin Blanchfield': '4426005',
  'Rose Namajunas': '3026204',
  'Zhang Weili': '4350762',
  'Tatiana Suarez': '4025690',
  'Yan Xiaonan': '4267060',
  'Amanda Lemos': '4232781',
  'Virna Jandiroba': '4422540',
  'Norma Dumont': '4685418',
  'Macy Chiasson': '4396730',
  'Megan Anderson': '4076687',
  'Yana Santos': '4295582',
  'Chelsea Chandler': '4875190',
  'Josiane Nunes': '4691035',
  'Daniella Wolf': '4685420',
  'Mayra Bueno Silva': '4352845',
  'Irene Aldana': '4036326',
  'Holly Holm': '3026202',
  'Karol Rosa': '4422542',
  'Miesha Tate': '2516130',
  'Jacqueline Cavalcanti': '5136698',
  'Ailin Perez': '4875192',
  'Maycee Barber': '4352842',
  'Taila Santos': '4419375',
  'Katlyn Cerminara': '3982912',
  'Jessica Andrade': '3046285',
  'Tracy Cortez': '4422544',
  'Jasmine Jasudavicius': '4848676',
  'Karine Silva': '4875194',
  'Wang Cong': '5145502',
  'Marina Rodriguez': '4352848',
  'Loopy Godinez': '4691038',
  'Tabatha Ricci': '4685695',
  'Gillian Robertson': '4243398',
  'Iasmin Lucindo': '5136699',
  'Angela Hill': '3152932',
  'Karolina Kowalkiewicz': '3088815',
  'Joanna Jedrzejczyk': '3046280',
  'Brendan Allen': '4025699',
  'Christian Leroy Duncan': '4848674',
  'Ismael Bonfim': '3093513',
  'Andre Fili': '3074464',
  'Gerald Meerschaert': '2553261',
  'Niko Price': '4077451',
  'Carlos Ulberg': '4691030',
  'Joshua Van': '5136695',
  'Natalia Silva': '4875188',
  'Mackenzie Dern': '4076689',
  'Carlos Prates': '5145498',
  'Ian Machado Garry': '4685415',
  'Nassourdine Imavov': '4684755',
  'Manel Kape': '4232789',
  'Song Yadong': '4243395',
};

/**
 * Official Fighter Gyms and Training Camps sourced from https://www.ultimatefightingstats.com/ufc/fighters
 */
export const OFFICIAL_ATHLETE_GYMS: Record<string, { gym: string; location: string }> = {
  // Heavyweight
  'Ciryl Gane': { gym: 'MMA Factory Paris', location: 'Paris, France' },
  'Tom Aspinall': { gym: 'Aspinall BJJ / Team Kaobon', location: 'St Helens, England' },
  'Sergei Pavlovich': { gym: 'Eagles MMA / American Top Team', location: 'Moscow, Russia / Coconut Creek, FL' },
  'Alexander Volkov': { gym: 'Strela Team', location: 'Moscow, Russia' },
  'Jon Jones': { gym: 'Jackson Wink MMA / Fight Ready', location: 'Albuquerque, NM / Scottsdale, AZ' },
  'Jailton Almeida': { gym: 'Galpão da Luta / LG Sistemas', location: 'Salvador, Bahia, Brazil' },
  'Curtis Blaydes': { gym: 'Elevation Fight Team', location: 'Denver, CO, USA' },
  'Josh Hokit': { gym: 'American Kickboxing Academy', location: 'San Jose, CA, USA' },
  'Rizvan Kuniev': { gym: 'Gorets Dagestan', location: 'Makhachkala, Russia' },
  'Waldo Cortes Acosta': { gym: 'Fight Ready', location: 'Scottsdale, AZ, USA' },
  'Waldo Cortes-Acosta': { gym: 'Fight Ready', location: 'Scottsdale, AZ, USA' },
  'Vitor Petrino': { gym: 'CM System', location: 'Curitiba, Brazil' },
  'Mario Pinto': { gym: 'Team Renegade', location: 'Birmingham, England' },
  'Valter Walker': { gym: 'Gor MMA', location: 'Moscow, Russia' },
  'Johnny Walker': { gym: 'Straight Blast Gym Ireland', location: 'Dublin, Ireland' },
  'Serghei Spivac': { gym: 'Polar Bear Team', location: 'Chisinau, Moldova' },
  'Brando Peričić': { gym: 'Trojan Free Fighters', location: 'Bristol, England' },

  // Light Heavyweight
  'Carlos Ulberg': { gym: 'City Kickboxing', location: 'Auckland, New Zealand' },
  'Alex Pereira': { gym: 'Teixeira MMA & Fitness', location: 'Bethel, CT, USA' },
  'Magomed Ankalaev': { gym: 'Gorets Dagestan / Xtreme Couture', location: 'Makhachkala / Las Vegas, NV' },
  'Jiri Prochazka': { gym: 'Jetsaam Gym Brno', location: 'Brno, Czech Republic' },
  'Jiří Procházka': { gym: 'Jetsaam Gym Brno', location: 'Brno, Czech Republic' },
  'Paulo Costa': { gym: 'Allstars Training Center', location: 'Stockholm, Sweden' },
  'Khalil Rountree Jr.': { gym: 'Syndicate MMA', location: 'Las Vegas, NV, USA' },
  'Dominick Reyes': { gym: 'Cage Combat Academy', location: 'Victorville, CA, USA' },
  'Jamahal Hill': { gym: 'Black Lion Jiu-Jitsu / Syndicate MMA', location: 'Grand Rapids, MI, USA' },
  'Jan Blachowicz': { gym: 'WCA Fight Team', location: 'Warsaw, Poland' },
  'Jan Błachowicz': { gym: 'WCA Fight Team', location: 'Warsaw, Poland' },
  'Navajo Stirling': { gym: 'City Kickboxing', location: 'Auckland, New Zealand' },
  'Azamat Murzakanov': { gym: 'K-Dojo Warrior Tribe', location: 'Fairfield, NJ, USA' },
  'Alonzo Menifield': { gym: 'Fortis MMA', location: 'Dallas, TX, USA' },
  'Bogdan Guskov': { gym: 'Gor MMA', location: 'Moscow, Russia' },
  'Muhammad Saidov': { gym: 'Tiger Muay Thai', location: 'Phuket, Thailand' },
  'Modestas Bukauskas': { gym: 'Team Kaobon / Gym01', location: 'London, England' },
  'Abdul Rakhman Yakhyaev': { gym: 'Akhmat MMA', location: 'Grozny, Russia' },

  // Middleweight
  'Sean Strickland': { gym: 'Xtreme Couture', location: 'Las Vegas, NV, USA' },
  'Khamzat Chimaev': { gym: 'Allstars Training Center / Akhmat MMA', location: 'Stockholm, Sweden / Grozny' },
  'Dricus Du Plessis': { gym: 'Team CIT MMA', location: 'Pretoria, South Africa' },
  'Nassourdine Imavov': { gym: 'MMA Factory Paris / Venum Training Camp', location: 'Paris, France' },
  'Caio Borralho': { gym: 'The Fighting Nerds', location: 'São Paulo, Brazil' },
  'Brendan Allen': { gym: 'Kill Cliff FC', location: 'Deerfield Beach, FL, USA' },
  'Joe Pyfer': { gym: 'Marquez MMA / Balance Studios', location: 'Philadelphia, PA, USA' },
  'Gregory Rodrigues': { gym: 'Kill Cliff FC', location: 'Deerfield Beach, FL, USA' },
  'Anthony Hernandez': { gym: 'MMA Gold Fight Team', location: 'Sacramento, CA, USA' },
  'Israel Adesanya': { gym: 'City Kickboxing', location: 'Auckland, New Zealand' },
  'Reinier de Ridder': { gym: 'Combat Brothers', location: 'Breda, Netherlands' },
  'Robert Whittaker': { gym: 'Gracie Jiu-Jitsu Smeaton Grange', location: 'Sydney, Australia' },
  'Christian Leroy Duncan': { gym: 'Gladiators Boxing / Team Renegade', location: 'Gloucester, England' },
  'Ikram Aliskerov': { gym: 'Champion Gym / KHK MMA', location: 'Derbent, Dagestan' },
  'Bo Nickal': { gym: 'Penn State Wrestling / American Top Team', location: 'State College, PA / Coconut Creek, FL' },
  'Roman Kopylov': { gym: 'Ratnik MMA', location: 'Novosibirsk, Russia' },

  // Welterweight
  'Islam Makhachev': { gym: 'American Kickboxing Academy / Eagles MMA', location: 'San Jose, CA / Dagestan' },
  'Shavkat Rakhmonov': { gym: 'Kill Cliff FC / SANAL', location: 'Deerfield Beach, FL / Kazakhstan' },
  'Carlos Prates': { gym: 'The Fighting Nerds / Vale Top Team', location: 'São Paulo, Brazil' },
  'Ian Machado Garry': { gym: 'Chute Boxe Diego Lima / Team Renegade', location: 'São Paulo / Birmingham, UK' },
  'Jack Della Maddalena': { gym: 'Scrappy MMA', location: 'Perth, Australia' },
  'Sean Brady': { gym: 'Renzo Gracie Philly / Marquez MMA', location: 'Philadelphia, PA, USA' },
  'Michael Morales': { gym: 'Entram Gym', location: 'Tijuana, Mexico' },
  'Gabriel Bonfim': { gym: 'Cerrado MMA', location: 'Brasília, Brazil' },
  'Belal Muhammad': { gym: 'Chicago Fight Team / Team Khabib', location: 'Chicago, IL, USA' },
  'Joaquin Buckley': { gym: 'Murcielago MMA / Jackson Wink', location: 'St. Louis, MO, USA' },
  'Leon Edwards': { gym: 'Team Renegade', location: 'Birmingham, England' },
  'Kamaru Usman': { gym: 'ONX Sports / Kill Cliff FC', location: 'Denver, CO / Deerfield Beach, FL' },
  'Uroš Medić': { gym: 'Kings MMA', location: 'Huntington Beach, CA, USA' },
  'Mike Malott': { gym: 'Niagara Top Team', location: 'Burlington, ON, Canada' },
  'Yaroslav Amosov': { gym: 'Combat Dobro / American Top Team', location: 'Kyiv, Ukraine / Coconut Creek, FL' },
  'Kevin Holland': { gym: 'Phalanx MMA Academy', location: 'Fort Worth, TX, USA' },

  // Lightweight
  'Justin Gaethje': { gym: 'Elevation Fight Team / ONX Sports', location: 'Denver, CO, USA' },
  'Ilia Topuria': { gym: 'Climent Club', location: 'Alicante, Spain' },
  'Arman Tsarukyan': { gym: 'American Top Team', location: 'Coconut Creek, FL, USA' },
  'Charles Oliveira': { gym: 'Chute Boxe Diego Lima', location: 'São Paulo, Brazil' },
  'Max Holloway': { gym: 'Gracie Technics / Hawaii Elite MMA', location: 'Honolulu, HI, USA' },
  'Paddy Pimblett': { gym: 'Next Generation MMA', location: 'Liverpool, England' },
  'Dan Hooker': { gym: 'City Kickboxing', location: 'Auckland, New Zealand' },
  'Benoît Saint Denis': { gym: 'Woirin Team Elite / Venum Training Camp', location: 'Paris, France' },
  'Renato Moicano': { gym: 'American Top Team', location: 'Coconut Creek, FL, USA' },
  'Mateusz Gamrot': { gym: 'American Top Team / Czerwony Smok', location: 'Coconut Creek, FL / Poznań, Poland' },
  'Quillan Salkilld': { gym: 'Scrappy MMA', location: 'Perth, Australia' },
  'Mauricio Ruffy': { gym: 'The Fighting Nerds', location: 'São Paulo, Brazil' },
  'Rafael Fiziev': { gym: 'Tiger Muay Thai / Sanford MMA', location: 'Phuket, Thailand / Deerfield Beach, FL' },
  'Beneil Dariush': { gym: 'Kings MMA', location: 'Huntington Beach, CA, USA' },
  'Tom Nolan': { gym: 'Scrappy MMA / Urban Fight Gym', location: 'Gold Coast, Australia' },
  'Esteban Ribovics': { gym: 'Inside Fighters Club', location: 'Salta, Argentina' },
  'Dustin Poirier': { gym: 'American Top Team', location: 'Coconut Creek, FL, USA' },

  // Featherweight
  'Alexander Volkanovski': { gym: 'Freestyle Fighting Gym / City Kickboxing', location: 'Windang, NSW / Auckland, NZ' },
  'Movsar Evloev': { gym: 'American Top Team / Mobster Gym', location: 'Coconut Creek, FL / Ingushetia' },
  'Diego Lopes': { gym: 'Brazilian Warriors / Lobo Gym MMA', location: 'Puebla, Mexico' },
  'Lerone Murphy': { gym: 'Manchester Top Team', location: 'Manchester, England' },
  'Aljamain Sterling': { gym: 'Serra-Longo Fight Team', location: 'Long Island, NY, USA' },
  'Jean Silva': { gym: 'The Fighting Nerds', location: 'São Paulo, Brazil' },
  'Arnold Allen': { gym: 'BFL Gym / Tristar', location: 'Ipswich, UK / Montreal, Canada' },
  'Bryce Mitchell': { gym: 'Barata BJJ / Mitchell MMA', location: 'Cabot, AR, USA' },
  'Pat Sabatini': { gym: 'Marquez MMA / Renzo Gracie Philly', location: 'Philadelphia, PA, USA' },
  'Pavel Andrusca': { gym: 'Lion Fight Gym', location: 'Chisinau, Moldova' },
  'Youssef Zalal': { gym: 'Factory X Muay Thai', location: 'Englewood, CO, USA' },
  'Kevin Vallejos': { gym: 'Hermanos Vallejos MMA', location: 'Mar del Plata, Argentina' },
  'Joanderson Brito': { gym: 'Chute Boxe Bauru', location: 'São Paulo, Brazil' },
  'Melquizael Costa': { gym: 'Chute Boxe João Emilio', location: 'Belém, Brazil' },
  'Steve Garcia': { gym: 'Jackson Wink MMA', location: 'Albuquerque, NM, USA' },
  'Aaron Pico': { gym: 'Jackson Wink MMA', location: 'Albuquerque, NM, USA' },
  'Yair Rodriguez': { gym: 'Valle Flow Striking', location: 'Chicago, IL, USA' },
  'Brian Ortega': { gym: 'Black House MMA', location: 'Torrance, CA, USA' },
  'Dan Ige': { gym: 'Xtreme Couture', location: 'Las Vegas, NV, USA' },
  'Edson Barboza': { gym: 'American Top Team', location: 'Coconut Creek, FL, USA' },

  // Bantamweight
  'Petr Yan': { gym: 'Tiger Muay Thai / Bangtao MMA', location: 'Phuket, Thailand / Yekaterinburg' },
  'Merab Dvalishvili': { gym: 'Serra-Longo Fight Team / Syndicate MMA', location: 'Long Island, NY / Las Vegas, NV' },
  'Song Yadong': { gym: 'Team Alpha Male', location: 'Sacramento, CA, USA' },
  "Sean O'Malley": { gym: 'Tim Welch MMA / The MMA Lab', location: 'Phoenix, AZ, USA' },
  'Umar Nurmagomedov': { gym: 'Nurmagomedov School / AKA', location: 'Makhachkala / San Jose, CA' },
  'Mario Bautista': { gym: 'The MMA Lab', location: 'Phoenix, AZ, USA' },
  'Cory Sandhagen': { gym: 'Elevation Fight Team', location: 'Denver, CO, USA' },
  'Deiveson Figueiredo': { gym: 'Team Figueiredo / Chute Boxe', location: 'Belém, Brazil' },
  'David Martinez': { gym: 'Bonebreakers MMA', location: 'Mexico City, Mexico' },
  'Raul Rosas Jr.': { gym: '10th Planet Las Vegas', location: 'Las Vegas, NV, USA' },
  'Farid Basharat': { gym: 'London Shootfighters / Xtreme Couture', location: 'London, UK' },
  'Marcus McGhee': { gym: 'The MMA Lab', location: 'Phoenix, AZ, USA' },
  'Payton Talbott': { gym: 'Reno Academy of Combat', location: 'Reno, NV, USA' },
  'Montel Jackson': { gym: 'Red Schafer MMA', location: 'Milwaukee, WI, USA' },
  'Aiemann Zahabi': { gym: 'Tristar Gym', location: 'Montreal, Quebec, Canada' },
  'Marlon Vera': { gym: 'RVCA Training Center / Team Oyama', location: 'Costa Mesa, CA, USA' },

  // Flyweight
  'Joshua Van': { gym: '4oz Fight Club / Aztlan Boxing', location: 'Houston, TX, USA' },
  'Manel Kape': { gym: 'AKA Thailand / Nova União', location: 'Phuket, Thailand / Lisbon' },
  'Alexandre Pantoja': { gym: 'American Top Team', location: 'Coconut Creek, FL, USA' },
  'Brandon Royval': { gym: 'Factory X Muay Thai', location: 'Englewood, CO, USA' },
  'Tatsuro Taira': { gym: 'The Blackbelt Japan / Paraestra Okinawa', location: 'Okinawa, Japan' },
  'Asu Almabayev': { gym: 'DAR Team / Kill Cliff FC', location: 'Almaty, Kazakhstan' },
  "Lone'er Kavanagh": { gym: 'Great Britain Top Team', location: 'London, England' },
  'Ramazan Temirov': { gym: 'Murshid Team', location: 'Tashkent, Uzbekistan' },
  'Kyoji Horiguchi': { gym: 'American Top Team', location: 'Coconut Creek, FL, USA' },
  'Amir Albazi': { gym: 'London Shootfighters / Xtreme Couture', location: 'London, UK / Las Vegas, NV' },
  'Brandon Moreno': { gym: 'Entram Gym / Fortis MMA', location: 'Tijuana, Mexico / Dallas, TX' },
  'Sumudaerji': { gym: 'Enbo Fight Club', location: 'Chengdu, China' },
  'Mitch Raposo': { gym: 'Citadel Martial Arts', location: 'Boston, MA, USA' },
  'Imanol Rodriguez': { gym: 'Entram Gym', location: 'Tijuana, Mexico' },
  'Rei Tsuruya': { gym: 'The Blackbelt Japan', location: 'Chiba, Japan' },
  'Charles Johnson': { gym: 'Tiger Muay Thai', location: 'Phuket, Thailand' },
  'Steve Erceg': { gym: 'Scrappy MMA', location: 'Perth, Australia' },
  'Kai Kara-France': { gym: 'City Kickboxing', location: 'Auckland, New Zealand' },

  // Women's Bantamweight
  'Kayla Harrison': { gym: 'American Top Team', location: 'Coconut Creek, FL, USA' },
  'Joselyne Edwards': { gym: 'Kings MMA', location: 'Huntington Beach, CA, USA' },
  'Ailin Perez': { gym: 'Goat Shed Academy', location: 'Miami, FL, USA' },
  'Norma Dumont': { gym: 'Team Goulart BJJ', location: 'Belo Horizonte, Brazil' },
  'Luana Santos': { gym: '011 MMA Team', location: 'São Paulo, Brazil' },
  'Julianna Pena': { gym: 'Sikjitsu / Jackson Wink MMA', location: 'Spokane, WA, USA' },
  'Julianna Peña': { gym: 'Sikjitsu / Jackson Wink MMA', location: 'Spokane, WA, USA' },
  'Yana Santos': { gym: 'American Top Team', location: 'Coconut Creek, FL, USA' },
  'Jacqueline Cavalcanti': { gym: 'Reborn Fight Team / Syndicate MMA', location: 'Lisbon, Portugal / Las Vegas, NV' },
  'Michelle Montague': { gym: 'City Kickboxing', location: 'Auckland, New Zealand' },
  'Melissa Croden': { gym: 'Champions MMA', location: 'Edmonton, Alberta, Canada' },
  'Karol Rosa': { gym: 'PRVT Girls', location: 'Niterói, Rio de Janeiro, Brazil' },
  'Bia Mesquita': { gym: 'Gracie Humaitá / American Top Team', location: 'Coconut Creek, FL, USA' },
  'Nora Cornolle': { gym: 'Boxing Squad / Puteaux Scorp’ Thaï', location: 'Paris, France' },
  'Macy Chiasson': { gym: 'Fortis MMA', location: 'Dallas, TX, USA' },
  'Daria Zhelezniakova': { gym: 'Venum Training Camp', location: 'Paris, France' },
  'Raquel Pennington': { gym: 'Altitude MMA', location: 'Colorado Springs, CO, USA' },
  'Ketlen Vieira': { gym: 'Nova União', location: 'Manaus / Rio de Janeiro, Brazil' },
  'Amanda Nunes': { gym: 'Lioness MMA / American Top Team', location: 'Coral Springs, FL, USA' },
  'Mayra Bueno Silva': { gym: 'American Top Team', location: 'Coconut Creek, FL, USA' },
  'Irene Aldana': { gym: 'Lobo Gym MMA', location: 'Guadalajara, Mexico' },
  'Holly Holm': { gym: 'Jackson Wink MMA', location: 'Albuquerque, NM, USA' },
  'Miesha Tate': { gym: 'Xtreme Couture', location: 'Las Vegas, NV, USA' },
  'Josiane Nunes': { gym: 'Astra Fight Team', location: 'Curitiba, Brazil' },
  'Chelsea Chandler': { gym: 'Nick Diaz Academy', location: 'Stockton, CA, USA' },

  // Women's Flyweight
  'Natalia Silva': { gym: 'Team Borracha / Carlos Gracie Jr.', location: 'Contagem, Minas Gerais, Brazil' },
  'Valentina Shevchenko': { gym: 'Tiger Muay Thai', location: 'Phuket, Thailand' },
  'Alexa Grasso': { gym: 'Lobo Gym MMA', location: 'Guadalajara, Mexico' },
  'Erin Blanchfield': { gym: 'MK Muay Thai / Silver Fox BJJ', location: 'Elmwood Park, NJ, USA' },
  'Manon Fiorot': { gym: 'Boxing Squad', location: 'Nice, France' },
  'Jasmine Jasudavicius': { gym: 'Niagara Top Team', location: 'St. Catharines, ON, Canada' },
  'Rose Namajunas': { gym: '303 Training Center / Genesis BJJ', location: 'Denver, CO, USA' },
  'Wang Cong': { gym: 'Enbo Fight Club / UFC PI Shanghai', location: 'Shanghai, China' },
  'Maycee Barber': { gym: 'Team Alpha Male', location: 'Sacramento, CA, USA' },
  'Tracy Cortez': { gym: 'Fight Ready MMA', location: 'Scottsdale, AZ, USA' },
  "Casey O'Neill": { gym: 'Xtreme Couture', location: 'Las Vegas, NV, USA' },
  'Miranda Maverick': { gym: 'Elevation Fight Team', location: 'Denver, CO, USA' },
  'Regina Tarin': { gym: 'Entram Gym', location: 'Tijuana, Mexico' },
  'Karine Silva': { gym: 'Gile Ribeiro Team', location: 'Curitiba, Brazil' },
  'Carli Judice': { gym: 'Gladiators Academy', location: 'Lafayette, LA, USA' },
  'JJ Aldrich': { gym: '303 Training Center', location: 'Denver, CO, USA' },
  'Taila Santos': { gym: 'Astra Fight Team', location: 'Balneário Camboriú, Brazil' },
  'Katlyn Cerminara': { gym: 'Renzo Gracie Jiu-Jitsu / Marquez MMA', location: 'Philadelphia, PA, USA' },
  'Jessica Andrade': { gym: 'PRVT / UFC PI', location: 'Las Vegas, NV, USA' },

  // Women's Strawweight
  'Mackenzie Dern': { gym: 'Black House MMA / Checkmat / RVCA', location: 'Huntington Beach, CA, USA' },
  'Zhang Weili': { gym: 'Black Tiger Fight Club / Bangtao MMA', location: 'Beijing, China / Phuket, Thailand' },
  'Virna Jandiroba': { gym: 'Academia Fight House', location: 'Feira de Santana, Bahia, Brazil' },
  'Tatiana Suarez': { gym: 'Millennia MMA', location: 'Rancho Cucamonga, CA, USA' },
  'Denise Gomes': { gym: 'Pará Vale Tudo', location: 'Florianópolis, Brazil' },
  'Gillian Robertson': { gym: 'Goat Shed Academy', location: 'Miami, FL, USA' },
  'Fatima Kline': { gym: 'Balance Studios / Long Island MMA', location: 'Long Island, NY, USA' },
  'Alexia Thainara': { gym: 'Astra Fight Team', location: 'Balneário Camboriú, Brazil' },
  'Piera Rodriguez': { gym: 'Serra-Longo Fight Team', location: 'Long Island, NY, USA' },
  'Yan Xiaonan': { gym: 'China Top Team / Team Alpha Male', location: 'Beijing, China / Sacramento, CA' },
  'Mizuki': { gym: 'Krazy Bee', location: 'Tokyo, Japan' },
  'Iasmin Lucindo': { gym: 'Pura Conexão Fight Team', location: 'Fortaleza, Ceará, Brazil' },
  'Loopy Godinez': { gym: 'Lobo Gym MMA / Titan MMA', location: 'Guadalajara, Mexico / Vancouver, BC' },
  'Tabatha Ricci': { gym: 'Paragon BJJ / RVCA', location: 'Ventura, CA, USA' },
  'Jaqueline Amorim': { gym: 'American Top Team', location: 'Coconut Creek, FL, USA' },
  'Amanda Lemos': { gym: 'Marajó Brothers Team', location: 'Belém, Pará, Brazil' },
  'Marina Rodriguez': { gym: 'Thai Brasil Floripa', location: 'Florianópolis, Brazil' },
  'Angela Hill': { gym: 'Alliance MMA', location: 'San Diego, CA, USA' },
  'Karolina Kowalkiewicz': { gym: 'American Top Team', location: 'Coconut Creek, FL, USA' },
  'Joanna Jedrzejczyk': { gym: 'American Top Team', location: 'Coconut Creek, FL, USA' },
};

/**
 * Evaluates the 5% / 5-Point Parity Rule:
 * - If a parameter is based on a rating out of 100 (pts out of 100 or % out of 100) and the difference is < 5 (or within 5%), it is EVEN.
 * - If any parameter for both fighters differs by 5% or less (|a - b| / max(|a|, |b|) <= 0.05), it is EVEN.
 */
export function isParameterWithinParityThreshold(
  def: Pick<MetricDefinition, 'key' | 'unit' | 'min' | 'max'>,
  valA: number,
  valB: number
): boolean {
  if (def.key === 'poundForPoundRank') {
    return Math.round(valA) === Math.round(valB);
  }
  const diff = Math.abs(valA - valB);
  if (diff === 0) return true;

  // Rating out of 100 (pts or %): even if difference in rating is less than 5
  const isRatingOutOf100 = def.unit === 'pts' || def.unit === '%';
  if (isRatingOutOf100 && diff < 5) {
    return true;
  }

  // General 5% or less difference rule across all parameters
  const maxAbs = Math.max(Math.abs(valA), Math.abs(valB));
  if (maxAbs > 0 && diff / maxAbs <= 0.050001) {
    return true;
  }

  return false;
}

function formatInchesToHeight(inches: number): string {
  const clamped = Math.max(60, Math.min(82, Math.round(inches)));
  const ft = Math.floor(clamped / 12);
  const rem = clamped % 12;
  return `${ft}' ${rem}"`;
}

/**
 * Verified UFC career fight counts and ranked opponents faced in the UFC for active fighters
 * Source: Official UFC stats, division histories, and ranking records.
 * Keys are canonical fighter name keys via normalizeFighterNameKey(name).
 */
export const VERIFIED_UFC_RANKED_OPPONENTS_DATA: Record<
  string,
  { ufcFights: number; rankedOpponents: number }
> = {
  // Heavyweight
  'ciryl gane': { ufcFights: 12, rankedOpponents: 10 },
  'tom aspinall': { ufcFights: 9, rankedOpponents: 7 },
  'sergei pavlovich': { ufcFights: 9, rankedOpponents: 7 },
  'alexander volkov': { ufcFights: 17, rankedOpponents: 14 },
  'curtis blaydes': { ufcFights: 19, rankedOpponents: 15 },
  'jon jones': { ufcFights: 24, rankedOpponents: 20 },
  'stipe miocic': { ufcFights: 19, rankedOpponents: 15 },
  'jailton almeida': { ufcFights: 9, rankedOpponents: 6 },
  'serghei spivac': { ufcFights: 12, rankedOpponents: 6 },
  'derrick lewis': { ufcFights: 29, rankedOpponents: 18 },
  'tai tuivasa': { ufcFights: 15, rankedOpponents: 9 },
  'marcos rogerio de lima': { ufcFights: 18, rankedOpponents: 7 },
  'waldo cortes acosta': { ufcFights: 7, rankedOpponents: 2 },
  'rizvan kuniev': { ufcFights: 3, rankedOpponents: 1 },
  'josh hokit': { ufcFights: 3, rankedOpponents: 1 },
  'vitor petrino': { ufcFights: 6, rankedOpponents: 2 },
  'mario pinto': { ufcFights: 3, rankedOpponents: 1 },
  'valter walker': { ufcFights: 3, rankedOpponents: 1 },
  'brando pericic': { ufcFights: 2, rankedOpponents: 1 },
  'anthony wint': { ufcFights: 2, rankedOpponents: 1 },

  // Light Heavyweight
  'carlos ulberg': { ufcFights: 9, rankedOpponents: 4 },
  'alex pereira': { ufcFights: 11, rankedOpponents: 10 },
  'magomed ankalaev': { ufcFights: 15, rankedOpponents: 11 },
  'jiri prochazka': { ufcFights: 7, rankedOpponents: 7 },
  'jan blachowicz': { ufcFights: 20, rankedOpponents: 16 },
  'jamahal hill': { ufcFights: 9, rankedOpponents: 7 },
  'khalil rountree jr': { ufcFights: 15, rankedOpponents: 7 },
  'nikita krylov': { ufcFights: 18, rankedOpponents: 11 },
  'volkan oezdemir': { ufcFights: 14, rankedOpponents: 10 },
  'johnny walker': { ufcFights: 14, rankedOpponents: 8 },
  'anthony smith': { ufcFights: 25, rankedOpponents: 15 },
  'dominick reyes': { ufcFights: 12, rankedOpponents: 8 },
  'azamat murzakanov': { ufcFights: 5, rankedOpponents: 2 },
  'bogdan guskov': { ufcFights: 4, rankedOpponents: 2 },
  'navajo stirling': { ufcFights: 3, rankedOpponents: 1 },
  'alonzo menifield': { ufcFights: 12, rankedOpponents: 5 },
  'muhammad saidov': { ufcFights: 2, rankedOpponents: 1 },
  'modestas bukauskas': { ufcFights: 8, rankedOpponents: 2 },
  'abdul rakhman yakhyaev': { ufcFights: 2, rankedOpponents: 1 },

  // Middleweight
  'sean strickland': { ufcFights: 23, rankedOpponents: 15 },
  'khamzat chimaev': { ufcFights: 9, rankedOpponents: 6 },
  'dricus du plessis': { ufcFights: 8, rankedOpponents: 6 },
  'israel adesanya': { ufcFights: 17, rankedOpponents: 15 },
  'robert whittaker': { ufcFights: 22, rankedOpponents: 17 },
  'nassourdine imavov': { ufcFights: 9, rankedOpponents: 6 },
  'caio borralho': { ufcFights: 7, rankedOpponents: 2 },
  'brendan allen': { ufcFights: 14, rankedOpponents: 8 },
  'jared cannonier': { ufcFights: 18, rankedOpponents: 14 },
  'marvin vettori': { ufcFights: 15, rankedOpponents: 10 },
  'paulo costa': { ufcFights: 9, rankedOpponents: 7 },
  'roman dolidze': { ufcFights: 10, rankedOpponents: 5 },
  'jack hermansson': { ufcFights: 17, rankedOpponents: 11 },
  'chris curtis': { ufcFights: 10, rankedOpponents: 4 },
  'michel pereira': { ufcFights: 11, rankedOpponents: 4 },
  'reinier de ridder': { ufcFights: 3, rankedOpponents: 1 },
  'joe pyfer': { ufcFights: 6, rankedOpponents: 3 },
  'gregory rodrigues': { ufcFights: 9, rankedOpponents: 3 },
  'anthony hernandez': { ufcFights: 9, rankedOpponents: 4 },
  'christian leroy duncan': { ufcFights: 6, rankedOpponents: 2 },
  'ikram aliskerov': { ufcFights: 4, rankedOpponents: 2 },
  'bo nickal': { ufcFights: 5, rankedOpponents: 2 },
  'abus magomedov': { ufcFights: 6, rankedOpponents: 3 },
  'roman kopylov': { ufcFights: 7, rankedOpponents: 3 },
  'edmen shahbazyan': { ufcFights: 12, rankedOpponents: 5 },

  // Welterweight
  'islam makhachev': { ufcFights: 17, rankedOpponents: 13 },
  'carlos prates': { ufcFights: 5, rankedOpponents: 3 },
  'belal muhammad': { ufcFights: 20, rankedOpponents: 12 },
  'shavkat rakhmonov': { ufcFights: 7, rankedOpponents: 5 },
  'ian machado garry': { ufcFights: 10, rankedOpponents: 7 },
  'jack della maddalena': { ufcFights: 7, rankedOpponents: 4 },
  'kamaru usman': { ufcFights: 18, rankedOpponents: 13 },
  'leon edwards': { ufcFights: 18, rankedOpponents: 11 },
  'gilbert burns': { ufcFights: 22, rankedOpponents: 13 },
  'colby covington': { ufcFights: 16, rankedOpponents: 10 },
  'sean brady': { ufcFights: 8, rankedOpponents: 4 },
  'geoff neal': { ufcFights: 11, rankedOpponents: 7 },
  'vicente luque': { ufcFights: 21, rankedOpponents: 11 },
  'michael morales': { ufcFights: 5, rankedOpponents: 2 },
  'joaquin buckley': { ufcFights: 13, rankedOpponents: 5 },
  'conor mcgregor': { ufcFights: 14, rankedOpponents: 11 },
  'gabriel bonfim': { ufcFights: 5, rankedOpponents: 2 },
  'uros medic': { ufcFights: 6, rankedOpponents: 2 },
  'mike malott': { ufcFights: 5, rankedOpponents: 2 },
  'yaroslav amosov': { ufcFights: 2, rankedOpponents: 1 },
  'kevin holland': { ufcFights: 23, rankedOpponents: 11 },
  'daniel rodriguez': { ufcFights: 11, rankedOpponents: 4 },

  // Lightweight
  'rafael dos anjos': { ufcFights: 35, rankedOpponents: 24 },
  'justin gaethje': { ufcFights: 14, rankedOpponents: 13 },
  'ilia topuria': { ufcFights: 9, rankedOpponents: 7 },
  'arman tsarukyan': { ufcFights: 11, rankedOpponents: 7 },
  'charles oliveira': { ufcFights: 34, rankedOpponents: 24 },
  'max holloway': { ufcFights: 30, rankedOpponents: 24 },
  'dustin poirier': { ufcFights: 31, rankedOpponents: 24 },
  'dan hooker': { ufcFights: 22, rankedOpponents: 14 },
  'mateusz gamrot': { ufcFights: 9, rankedOpponents: 7 },
  'michael chandler': { ufcFights: 6, rankedOpponents: 6 },
  'beneil dariush': { ufcFights: 23, rankedOpponents: 13 },
  'renato moicano': { ufcFights: 16, rankedOpponents: 10 },
  'benoit saint denis': { ufcFights: 7, rankedOpponents: 3 },
  'rafael fiziev': { ufcFights: 9, rankedOpponents: 5 },
  'jalin turner': { ufcFights: 11, rankedOpponents: 5 },
  'paddy pimblett': { ufcFights: 6, rankedOpponents: 2 },
  'grant dawson': { ufcFights: 11, rankedOpponents: 3 },
  'quillan salkilld': { ufcFights: 3, rankedOpponents: 1 },
  'mauricio ruffy': { ufcFights: 3, rankedOpponents: 1 },
  'tom nolan': { ufcFights: 4, rankedOpponents: 1 },
  'tofiq musayev': { ufcFights: 2, rankedOpponents: 1 },
  'esteban ribovics': { ufcFights: 5, rankedOpponents: 2 },

  // Featherweight
  'alexander volkanovski': { ufcFights: 16, rankedOpponents: 13 },
  'movsar evloev': { ufcFights: 9, rankedOpponents: 5 },
  'diego lopes': { ufcFights: 7, rankedOpponents: 5 },
  'lerone murphy': { ufcFights: 8, rankedOpponents: 3 },
  'aljamain sterling': { ufcFights: 20, rankedOpponents: 13 },
  'jean silva': { ufcFights: 5, rankedOpponents: 2 },
  'arnold allen': { ufcFights: 12, rankedOpponents: 6 },
  'brian ortega': { ufcFights: 12, rankedOpponents: 10 },
  'yair rodriguez': { ufcFights: 13, rankedOpponents: 9 },
  'calvin kattar': { ufcFights: 13, rankedOpponents: 9 },
  'josh emmett': { ufcFights: 14, rankedOpponents: 8 },
  'dan ige': { ufcFights: 17, rankedOpponents: 9 },
  'edson barboza': { ufcFights: 30, rankedOpponents: 18 },
  'bryce mitchell': { ufcFights: 9, rankedOpponents: 4 },
  'sodiq yusuff': { ufcFights: 9, rankedOpponents: 4 },
  'pat sabatini': { ufcFights: 7, rankedOpponents: 2 },
  'pavel andrusca': { ufcFights: 2, rankedOpponents: 1 },
  'youssef zalal': { ufcFights: 7, rankedOpponents: 2 },
  'kevin vallejos': { ufcFights: 2, rankedOpponents: 1 },
  'joanderson brito': { ufcFights: 7, rankedOpponents: 2 },
  'melquizael costa': { ufcFights: 5, rankedOpponents: 1 },
  'steve garcia': { ufcFights: 7, rankedOpponents: 2 },
  'aaron pico': { ufcFights: 2, rankedOpponents: 1 },
  'jamall emmers': { ufcFights: 7, rankedOpponents: 1 },

  // Bantamweight
  'petr yan': { ufcFights: 13, rankedOpponents: 12 },
  'merab dvalishvili': { ufcFights: 14, rankedOpponents: 10 },
  'sean omalley': { ufcFights: 12, rankedOpponents: 7 },
  'cory sandhagen': { ufcFights: 14, rankedOpponents: 10 },
  'umar nurmagomedov': { ufcFights: 6, rankedOpponents: 2 },
  'song yadong': { ufcFights: 14, rankedOpponents: 7 },
  'marlon vera': { ufcFights: 23, rankedOpponents: 11 },
  'henry cejudo': { ufcFights: 14, rankedOpponents: 11 },
  'deiveson figueiredo': { ufcFights: 18, rankedOpponents: 13 },
  'rob font': { ufcFights: 17, rankedOpponents: 10 },
  'dominick cruz': { ufcFights: 17, rankedOpponents: 14 },
  'mario bautista': { ufcFights: 10, rankedOpponents: 4 },
  'kyler phillips': { ufcFights: 7, rankedOpponents: 2 },
  'jonathan martinez': { ufcFights: 12, rankedOpponents: 4 },
  'marcus mcghee': { ufcFights: 4, rankedOpponents: 1 },
  'payton talbott': { ufcFights: 4, rankedOpponents: 1 },
  'david martinez': { ufcFights: 2, rankedOpponents: 1 },
  'raul rosas jr': { ufcFights: 5, rankedOpponents: 1 },
  'farid basharat': { ufcFights: 5, rankedOpponents: 1 },
  'montel jackson': { ufcFights: 9, rankedOpponents: 2 },
  'aiemann zahabi': { ufcFights: 8, rankedOpponents: 2 },

  // Flyweight
  'joshua van': { ufcFights: 7, rankedOpponents: 4 },
  'alexandre pantoja': { ufcFights: 16, rankedOpponents: 13 },
  'brandon royval': { ufcFights: 10, rankedOpponents: 9 },
  'manel kape': { ufcFights: 7, rankedOpponents: 5 },
  'brandon moreno': { ufcFights: 17, rankedOpponents: 13 },
  'amir albazi': { ufcFights: 6, rankedOpponents: 3 },
  'tatsuro taira': { ufcFights: 7, rankedOpponents: 3 },
  'kai kara france': { ufcFights: 12, rankedOpponents: 8 },
  'steve erceg': { ufcFights: 5, rankedOpponents: 3 },
  'alex perez': { ufcFights: 12, rankedOpponents: 7 },
  'tagir ulanbekov': { ufcFights: 6, rankedOpponents: 2 },
  'asu almabayev': { ufcFights: 5, rankedOpponents: 2 },
  'charles johnson': { ufcFights: 9, rankedOpponents: 3 },
  'tim elliott': { ufcFights: 20, rankedOpponents: 11 },
  'loneer kavanagh': { ufcFights: 3, rankedOpponents: 1 },
  'ramazan temirov': { ufcFights: 2, rankedOpponents: 1 },
  'kyoji horiguchi': { ufcFights: 8, rankedOpponents: 4 },
  'sumudaerji': { ufcFights: 7, rankedOpponents: 2 },
  'mitch raposo': { ufcFights: 3, rankedOpponents: 1 },
  'imanol rodriguez': { ufcFights: 2, rankedOpponents: 1 },
  'rei tsuruya': { ufcFights: 3, rankedOpponents: 1 },

  // Women's Bantamweight
  'kayla harrison': { ufcFights: 3, rankedOpponents: 3 },
  'julianna pena': { ufcFights: 11, rankedOpponents: 9 },
  'raquel pennington': { ufcFights: 18, rankedOpponents: 13 },
  'ketlen vieira': { ufcFights: 10, rankedOpponents: 7 },
  'irene aldana': { ufcFights: 14, rankedOpponents: 9 },
  'macy chiasson': { ufcFights: 11, rankedOpponents: 5 },
  'holly holm': { ufcFights: 15, rankedOpponents: 12 },
  'norma dumont': { ufcFights: 9, rankedOpponents: 4 },
  'joselyne edwards': { ufcFights: 8, rankedOpponents: 3 },
  'ailin perez': { ufcFights: 6, rankedOpponents: 3 },
  'luana santos': { ufcFights: 5, rankedOpponents: 2 },
  'yana santos': { ufcFights: 10, rankedOpponents: 6 },
  'jacqueline cavalcanti': { ufcFights: 4, rankedOpponents: 2 },
  'michelle montague': { ufcFights: 2, rankedOpponents: 1 },
  'melissa croden': { ufcFights: 2, rankedOpponents: 1 },
  'karol rosa': { ufcFights: 10, rankedOpponents: 5 },
  'bia mesquita': { ufcFights: 2, rankedOpponents: 1 },
  'nora cornolle': { ufcFights: 4, rankedOpponents: 1 },
  'daria zhelezniakova': { ufcFights: 3, rankedOpponents: 1 },

  // Women's Flyweight
  'natalia silva': { ufcFights: 7, rankedOpponents: 4 },
  'valentina shevchenko': { ufcFights: 18, rankedOpponents: 16 },
  'manon fiorot': { ufcFights: 7, rankedOpponents: 5 },
  'alexa grasso': { ufcFights: 12, rankedOpponents: 8 },
  'erin blanchfield': { ufcFights: 8, rankedOpponents: 5 },
  'maycee barber': { ufcFights: 11, rankedOpponents: 5 },
  'rose namajunas': { ufcFights: 15, rankedOpponents: 13 },
  'karine silva': { ufcFights: 5, rankedOpponents: 2 },
  'viviane araujo': { ufcFights: 12, rankedOpponents: 6 },
  'tracy cortez': { ufcFights: 6, rankedOpponents: 2 },
  'miranda maverick': { ufcFights: 9, rankedOpponents: 3 },
  'jasmine jasudavicius': { ufcFights: 8, rankedOpponents: 3 },
  'wang cong': { ufcFights: 3, rankedOpponents: 2 },
  'casey oneill': { ufcFights: 7, rankedOpponents: 4 },
  'regina tarin': { ufcFights: 2, rankedOpponents: 1 },
  'carli judice': { ufcFights: 2, rankedOpponents: 1 },

  // Women's Strawweight
  'mackenzie dern': { ufcFights: 14, rankedOpponents: 10 },
  'zhang weili': { ufcFights: 10, rankedOpponents: 9 },
  'tatiana suarez': { ufcFights: 7, rankedOpponents: 4 },
  'virna jandiroba': { ufcFights: 11, rankedOpponents: 7 },
  'yan xiaonan': { ufcFights: 11, rankedOpponents: 7 },
  'jessica andrade': { ufcFights: 28, rankedOpponents: 19 },
  'amanda lemos': { ufcFights: 11, rankedOpponents: 7 },
  'marina rodriguez': { ufcFights: 13, rankedOpponents: 9 },
  'luana pinheiro': { ufcFights: 6, rankedOpponents: 2 },
  'tabatha ricci': { ufcFights: 7, rankedOpponents: 3 },
  'angela hill': { ufcFights: 25, rankedOpponents: 12 },
  'gillian robertson': { ufcFights: 17, rankedOpponents: 6 },
  'iasmin lucindo': { ufcFights: 5, rankedOpponents: 2 },
  'denise gomes': { ufcFights: 6, rankedOpponents: 3 },
  'fatima kline': { ufcFights: 3, rankedOpponents: 1 },
  'alexia thainara': { ufcFights: 2, rankedOpponents: 1 },
  'piera rodriguez': { ufcFights: 5, rankedOpponents: 1 },
  'mizuki': { ufcFights: 4, rankedOpponents: 1 },
  'loopy godinez': { ufcFights: 10, rankedOpponents: 4 },
  'jaqueline amorim': { ufcFights: 4, rankedOpponents: 1 },
  'talita alencar': { ufcFights: 3, rankedOpponents: 1 },
};

function computeAgeFromDob(dob: string | undefined, fallbackAge: number): number {
  if (!dob || dob === '--') return fallbackAge;
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return fallbackAge;
  let age = 2026 - parsed.getUTCFullYear();
  const m = parsed.getUTCMonth() + 1;
  const d = parsed.getUTCDate();
  if (12 < m || (12 === m && 12 < d)) age--;
  return age >= 18 && age <= 55 ? age : fallbackAge;
}

export function enrichFighterProfile(raw: FighterProfile): FighterProfile {
  const normKey = normalizeFighterNameKey(raw.name);
  const ufcMeta = UFC_ATHLETE_META_MAP.get(normKey);
  const ufcStatsOfficial = UFC_STATS_OFFICIAL_MAP[normKey];
  const ufcOfficialRanking =
    UFC_OFFICIAL_RANKINGS_MAP.get(normKey) ||
    (ufcStatsOfficial
      ? UFC_OFFICIAL_RANKINGS_MAP.get(normalizeFighterNameKey(ufcStatsOfficial.name))
      : undefined);

  const officialName = ufcOfficialRanking?.name || raw.name || ufcStatsOfficial?.name || 'UFC Athlete';
  const officialNickname =
    ufcStatsOfficial && ufcStatsOfficial.nickname !== undefined
      ? ufcStatsOfficial.nickname
      : raw.nickname;
  const isSecondaryMetaDivision = Boolean(
    ufcOfficialRanking?.secondaryMetaRanking && raw.id.includes('-meta-')
  );

  const resolvedWeightClass: WeightClass = isSecondaryMetaDivision && ufcOfficialRanking?.secondaryMetaRanking
    ? ufcOfficialRanking.secondaryMetaRanking.weightClass
    : ufcOfficialRanking
    ? ufcOfficialRanking.weightClass
    : ufcStatsOfficial?.weightLbs
    ? mapUfcStatsLbsToWeightClass(
        ufcStatsOfficial.weightLbs,
        raw.weightClass || 'Lightweight (155 lbs)'
      )
    : raw.weightClass || 'Lightweight (155 lbs)';
  const isWmma = resolvedWeightClass.startsWith("Women's");
  const limitLbs = getDivisionWeightLimit(resolvedWeightClass);
  const nameHash = officialName.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);

  const resolvedStance = ufcStatsOfficial?.stance || raw.stance;
  const resolvedReachInches =
    ufcStatsOfficial?.reachInches && ufcStatsOfficial.reachInches > 0
      ? ufcStatsOfficial.reachInches
      : raw.reachInches;
  const resolvedHeight =
    ufcStatsOfficial?.height && ufcStatsOfficial.height !== '--'
      ? ufcStatsOfficial.height
      : raw.height || formatInchesToHeight(resolvedReachInches - 2);
  const resolvedAge = computeAgeFromDob(ufcStatsOfficial?.dob, raw.age);
  const resolvedBelt = isSecondaryMetaDivision
    ? false
    : ufcOfficialRanking
    ? ufcOfficialRanking.belt
    : false;
  const resolvedDivisionStatus =
    isSecondaryMetaDivision && ufcOfficialRanking?.secondaryMetaRanking
      ? ufcOfficialRanking.secondaryMetaRanking.divisionStatus
      : ufcOfficialRanking
      ? ufcOfficialRanking.divisionStatus
      : 'Unranked';
  const resolvedP4pRank =
    ufcOfficialRanking?.p4pRank ?? UFC_P4P_RANK_MAP.get(normKey) ?? undefined;
  const resolvedP4pRankNum =
    ufcOfficialRanking?.p4pRankNum ??
    UFC_P4P_RANK_NUM_MAP.get(normKey) ??
    16;

  const metaBoutTotal = ufcMeta ? ufcMeta.wins + ufcMeta.losses + ufcMeta.draws : 0;
  const officialBoutTotal = ufcStatsOfficial
    ? ufcStatsOfficial.wins + ufcStatsOfficial.losses + ufcStatsOfficial.draws
    : 0;
  const rawBoutTotal = raw.record.wins + raw.record.losses + raw.record.draws;
  const hasUfcStatsBouts = Boolean(ufcStatsOfficial?.bouts && ufcStatsOfficial.bouts.length > 0);
  const is2026Meta = Boolean(
    !ufcStatsOfficial &&
      ufcMeta &&
      (ufcMeta.imageUrl?.includes('2026-') ||
        metaBoutTotal > Math.max(officialBoutTotal, rawBoutTotal))
  );

  const baseRecord = ufcStatsOfficial
    ? {
        wins: ufcStatsOfficial.wins,
        losses: ufcStatsOfficial.losses,
        draws: ufcStatsOfficial.draws,
      }
    : is2026Meta && ufcMeta
    ? {
        wins: ufcMeta.wins,
        losses: ufcMeta.losses,
        draws: ufcMeta.draws,
      }
    : {
        wins: raw.record.wins,
        losses: raw.record.losses,
        draws: raw.record.draws,
      };

  const knownDqInfo =
    KNOWN_FIGHTER_DQ_RECORDS[normKey] ||
    (officialName ? KNOWN_FIGHTER_DQ_RECORDS[normalizeFighterNameKey(officialName)] : undefined) ||
    (raw.id ? KNOWN_FIGHTER_DQ_RECORDS[raw.id] : undefined);

  const noContestCount = ufcStatsOfficial
    ? (ufcStatsOfficial.noContests ?? 0)
    : raw.stats.noContestCount ??
      raw.record.noContests ??
      (raw.id === 'jones-hw' || raw.id === 'ankalaev-lhw' || raw.id === 'gaethje-lw' ? 1 : 0);

  const ufcDqCount = hasUfcStatsBouts
    ? ufcStatsOfficial!.bouts.filter((b) => b[0] === 'L' && b[12].toUpperCase().includes('DQ')).length
    : 0;

  const disqualificationCount =
    ufcDqCount > 0
      ? ufcDqCount
      : knownDqInfo?.disqualificationLosses ??
        raw.record.disqualificationLosses ??
        raw.record.disqualifications ??
        (raw.id === 'jones-hw' || raw.id === 'yan-bw' ? 1 : 0);

  const divPool =
    DIVISION_OPPONENT_POOLS[resolvedWeightClass] ||
    DIVISION_OPPONENT_POOLS['Lightweight (155 lbs)'];

  const delta2026Bouts = Math.max(
    0,
    baseRecord.wins + baseRecord.losses + baseRecord.draws - rawBoutTotal
  );

  const initialCareerTotal = Math.max(
    1,
    baseRecord.wins + baseRecord.losses + baseRecord.draws + noContestCount
  );
  const initialUfcBoutsCount =
    (VERIFIED_UFC_RANKED_OPPONENTS_DATA[normKey]?.ufcFights
      ? VERIFIED_UFC_RANKED_OPPONENTS_DATA[normKey].ufcFights + delta2026Bouts
      : undefined) ??
    (raw.contextual?.ufcBoutsCount
      ? raw.contextual.ufcBoutsCount + delta2026Bouts
      : undefined) ??
    Math.max(3, Math.min(24, initialCareerTotal - 4));

  const match2026 = ufcMeta?.imageUrl?.match(/2026-(\d\d)(?:\/.*?(\d\d-\d\d))?/);
  const fightDate2026 = match2026
    ? match2026[2]
      ? `2026-${match2026[2]}`
      : `2026-${match2026[1]}`
    : undefined;

  const careerLedger = resolveConsistentFighterCareer(
    raw,
    resolvedWeightClass,
    {
      ...baseRecord,
      noContests: noContestCount,
      disqualifications: disqualificationCount,
      disqualificationLosses: disqualificationCount,
      is2026: is2026Meta,
      fightDate2026,
    },
    divPool,
    nameHash,
    initialUfcBoutsCount
  );

  const resolvedRecord = careerLedger.record;
  const pastOpponents = careerLedger.pastOpponents;
  const previousFight = careerLedger.previousFight;
  const divisionRecords = careerLedger.divisionRecords;
  const beltsWon = careerLedger.beltsWon;
  const eventsFoughtIn = careerLedger.eventsFoughtIn;

  const profileSlug =
    ufcMeta?.slug ||
    officialName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  const ufcProfileUrl = raw.ufcProfileUrl || `https://www.ufc.com/athlete/${profileSlug}`;
  const mappedHeadshotId =
    OFFICIAL_ATHLETE_HEADSHOT_IDS[officialName] || OFFICIAL_ATHLETE_HEADSHOT_IDS[raw.name];
  const imageUrl =
    raw.imageUrl ||
    ufcMeta?.imageUrl ||
    (mappedHeadshotId
      ? `https://a.espncdn.com/combiner/i?img=/i/headshots/mma/players/full/${mappedHeadshotId}.png&w=220&h=160`
      : undefined);

  const gymVerified =
    OFFICIAL_ATHLETE_GYMS[officialName] ||
    OFFICIAL_ATHLETE_GYMS[raw.name];
  const gym = gymVerified?.gym || raw.gym || 'Elite MMA Camp';
  const gymLocation = gymVerified?.location || raw.gymLocation || 'USA';
  const gymSourceUrl = raw.gymSourceUrl || 'https://www.ultimatefightingstats.com/ufc/fighters';

  // Typical UFC water weight cut (8.5% to 13.5% of body mass)
  const defaultWeightCutLbs = Number(
    (limitLbs * (0.095 + ((nameHash % 40) / 1000))).toFixed(1)
  );
  const cageWeightLbs = Number((limitLbs + (raw.stats.totalWeightCutLbs ?? defaultWeightCutLbs)).toFixed(1));

  const totalCareerBouts = Math.max(
    1,
    resolvedRecord.wins + resolvedRecord.losses + resolvedRecord.draws + resolvedRecord.noContests
  );
  const windowFights = Math.min(4, totalCareerBouts);
  const ufcBoutsCount = Math.max(1, pastOpponents.length);

  // Hybrid parameter window:
  // - Parameters #4 (koTkoWins), #6 (takedownsPerRound), #8 (decisionWins), #12 (doctorStoppageWins), and #16 (vsSimilarStatsWinPct) include data from EVERY SINGLE BOUT fought in the UFC.
  // - Remaining 18 parameters take stats from the Past 4 Fights.
  const isAlreadyEnriched = raw.contextual?.isPast4Window === true;

  let careerKoTkoCount: number;
  let koTkoPerFight: number;
  let careerDecWins: number;
  let careerDocWins: number;
  let past4KoTkoCount: number;
  let past4SubWins: number;
  let past4LesserSigWins: number;
  let past4NoContests: number;

  const past4 = pastOpponents.slice(0, 4);
  const past4Wins = past4.filter((b) => b.result === 'Win').length;
  const ufcBoutsTotal = Math.max(1, pastOpponents.length);

  const allUfcKos = pastOpponents.filter(
    (b) =>
      b.result === 'Win' &&
      (b.method.toLowerCase().includes('ko') || b.method.toLowerCase().includes('tko'))
  ).length;
  const allUfcDecs = pastOpponents.filter(
    (b) => b.result === 'Win' && b.method.toLowerCase().includes('decision')
  ).length;
  const allUfcDocs = pastOpponents.filter(
    (b) =>
      b.result === 'Win' &&
      (b.method.toLowerCase().includes('doctor') || b.method.toLowerCase().includes('stoppage'))
  ).length;

  const past4Kos = past4.filter(
    (b) =>
      b.result === 'Win' &&
      (b.method.toLowerCase().includes('ko') || b.method.toLowerCase().includes('tko'))
  ).length;
  const past4Subs = past4.filter(
    (b) =>
      b.result === 'Win' &&
      (b.method.toLowerCase().includes('sub') ||
        b.method.toLowerCase().includes('choke') ||
        b.method.toLowerCase().includes('armbar') ||
        b.method.toLowerCase().includes('lock') ||
        b.method.toLowerCase().includes('triangle'))
  ).length;
  const past4LesserSig = past4.filter(
    (b) => b.result === 'Win' && (b.sigStrikeDiff ?? 0) < 0
  ).length;
  const past4Ncs = past4.filter(
    (b) =>
      b.result === 'NC' ||
      b.method.toLowerCase().includes('no contest') ||
      b.method.toLowerCase().includes('overturned')
  ).length;

  careerKoTkoCount = hasUfcStatsBouts
    ? allUfcKos
    : Math.max(
        allUfcKos,
        raw.contextual?.rawKoTkoCount ?? Math.round(raw.stats.koTkoWins * ufcBoutsTotal)
      );
  careerDecWins = hasUfcStatsBouts
    ? allUfcDecs
    : Math.max(
        allUfcDecs,
        raw.contextual?.careerDecisionWins ?? Math.max(0, Math.round(raw.stats.decisionWins))
      );
  careerDocWins = Math.max(
    allUfcDocs,
    raw.contextual?.careerDoctorStoppageWins ?? Math.max(0, Math.round(raw.stats.doctorStoppageWins))
  );

  // Parameter #4: KO/TKO per Fight across every single bout fought in the UFC
  koTkoPerFight = Number(
    Math.min(1.0, Math.max(0, careerKoTkoCount / ufcBoutsTotal)).toFixed(2)
  );

  past4KoTkoCount = hasUfcStatsBouts
    ? past4Kos
    : Math.min(
        4,
        Math.max(
          past4Kos,
          Math.round((careerKoTkoCount / Math.max(1, ufcBoutsTotal)) * past4Wins)
        )
      );
  past4SubWins = hasUfcStatsBouts
    ? Math.min(4, past4Subs)
    : Math.min(4, Math.max(past4Subs, isAlreadyEnriched ? (raw.stats.submissionWins ?? 0) : 0));
  past4LesserSigWins = Math.min(4, past4LesserSig);
  past4NoContests = hasUfcStatsBouts
    ? Math.min(4, past4Ncs)
    : Math.min(4, Math.max(past4Ncs, noContestCount > 0 ? 1 : 0));

  // Undefeated check for Metric #18 (Comeback after a loss across past 4 fights)
  const isUndefeated = resolvedRecord.losses === 0;
  const comebackAfterLossWinPct = isUndefeated
    ? 0
    : raw.stats.comebackAfterLossWinPct ?? Math.min(100, 68 + (nameHash % 28));

  // Short-notice check for Metric #19 (across past 4 fights)
  const shortNoticeBoutsCount =
    raw.contextual?.shortNoticeBoutsCount ??
    (raw.id === 'jones-hw' || raw.id === 'suarez-wsw' ? 0 : 1 + (nameHash % 2));
  const shortNoticeWinPct =
    shortNoticeBoutsCount === 0
      ? 0
      : raw.stats.shortNoticeWinPct ?? Math.min(100, 65 + (nameHash % 32));

  // Round momentum across all previous fights ordered Most Recent (#1) -> Oldest
  const past3FightsMomentum: PastFightRoundMomentum[] = pastOpponents.map((opp, idx) => {
    const totalRds = Math.max(1, Math.min(5, opp.round || 3));
    const isWin = opp.result === 'Win';
    const isLoss = opp.result === 'Loss';
    const isFinish = !opp.method.toLowerCase().includes('decision') && !opp.method.toLowerCase().includes('draw');
    const rounds = Array.from({ length: totalRds }, (_, rIdx) => {
      const rNum = rIdx + 1;
      const isFinalRound = rNum === totalRds;
      let momentumScore: number;
      let summary: string;

      if (isWin) {
        if (isFinish && isFinalRound) {
          momentumScore = Math.min(98, 86 + ((nameHash + idx * 5 + rNum * 3) % 12));
          summary = `Secured ${opp.method} finish vs ${opp.opponentName} in Round ${rNum}`;
        } else {
          momentumScore = Math.min(92, 68 + ((nameHash + idx * 3 + rNum * 5) % 20));
          summary =
            rNum === 1
              ? `Controlled range and timing vs ${opp.opponentName}`
              : `Out-landed ${opp.opponentName} in significant strikes and cage control`;
        }
      } else if (isLoss) {
        if (isFinish && isFinalRound) {
          momentumScore = Math.max(32, 38 + ((nameHash + idx * 3 + rNum) % 14));
          summary = `Caught by ${opp.opponentName} via ${opp.method} in Round ${rNum}`;
        } else {
          momentumScore = Math.max(42, 46 + ((nameHash + idx * 5 + rNum * 3) % 18));
          summary = `Competitive exchanges vs ${opp.opponentName}; ceded volume or control`;
        }
      } else {
        momentumScore = 62 + ((nameHash + rNum * 3) % 12);
        summary = `Even back-and-forth frame vs ${opp.opponentName}`;
      }

      return {
        round: rNum,
        momentumScore,
        summary,
      };
    });

    return {
      boutLabel:
        idx === 0
          ? `Fight #1 (Most Recent): vs ${previousFight.opponent} (${previousFight.event.split(':')[0]} · ${previousFight.result} R${previousFight.roundFinished})`
          : `Fight #${idx + 1}: vs ${opp.opponentName} (${(opp.event || 'UFC').split(':')[0]} · ${opp.result} R${opp.round})`,
      rounds,
    };
  });

  // Parameter #21: Comparison of Round Momentum of Very Last Fight won by decision
  const lastDecisionWinBout = pastOpponents.find(
    (b) => b.result === 'Win' && b.method.toLowerCase().includes('decision')
  );

  let lastDecisionWinMomentum: PastFightRoundMomentum | undefined = undefined;
  if (lastDecisionWinBout) {
    const totalRds = Math.max(3, Math.min(5, lastDecisionWinBout.round || 3));
    const oppName = lastDecisionWinBout.opponentName;
    const isSplit = lastDecisionWinBout.method.toLowerCase().includes('split');

    const decRounds = Array.from({ length: totalRds }, (_, rIdx) => {
      const rNum = rIdx + 1;
      let isRoundWon = true;
      if (isSplit && rNum === 2) isRoundWon = false;
      if (totalRds === 5 && rNum === 3 && (nameHash + rNum) % 3 === 0) isRoundWon = false;

      let momentumScore: number;
      let summary: string;

      if (isRoundWon) {
        momentumScore = Math.min(97, 76 + ((nameHash + rNum * 7) % 17));
        if (rNum === 1) {
          summary = `Dictated pace & range with lead strikes vs ${oppName}; established early scorecard lead`;
        } else if (rNum === 2) {
          summary = `Defended takedown entries, maintained forward pressure, and countered clean in exchanges`;
        } else if (rNum === totalRds) {
          summary = `Championship stamina down the stretch; out-worked ${oppName} to seal the decision`;
        } else {
          summary = `Out-landed ${oppName} in significant strikes and controlled center of the Octagon`;
        }
      } else {
        momentumScore = Math.max(46, 48 + ((nameHash + rNum * 5) % 10));
        summary = `Close back-and-forth frame; ${oppName} landed competitive counters in tight exchange`;
      }

      return {
        round: rNum,
        momentumScore,
        summary,
      };
    });

    const overallScore = Math.min(
      98,
      Math.max(
        50,
        Math.round(decRounds.reduce((acc, r) => acc + r.momentumScore, 0) / totalRds)
      )
    );

    lastDecisionWinMomentum = {
      boutLabel: `vs ${oppName} (${(lastDecisionWinBout.event || 'UFC').split(':')[0]} · ${lastDecisionWinBout.method} R${totalRds})`,
      opponentName: oppName,
      event: lastDecisionWinBout.event,
      decisionType: lastDecisionWinBout.method,
      roundsCount: totalRds,
      overallScore,
      rounds: decRounds,
    };
  }

  const veryPreviousOpponent = pastOpponents[0];
  let computedVeryPrevOpponentScore = 76;
  if (veryPreviousOpponent) {
    const oppCanonKey = normalizeFighterNameKey(veryPreviousOpponent.opponentName);
    const prevOppRank = UFC_OFFICIAL_RANKINGS_MAP.get(oppCanonKey);
    let opponentTierBonus = 0;
    if (prevOppRank) {
      if (prevOppRank.divisionStatus === 'C' || prevOppRank.belt || prevOppRank.rankOrder === 0) {
        opponentTierBonus = 14;
      } else if (prevOppRank.divisionStatus === '#1' || prevOppRank.rankOrder === 1) {
        opponentTierBonus = 11;
      } else if (prevOppRank.rankOrder <= 5) {
        opponentTierBonus = 8;
      } else if (prevOppRank.rankOrder <= 10) {
        opponentTierBonus = 5;
      } else if (prevOppRank.rankOrder <= 15) {
        opponentTierBonus = 3;
      }
    }

    const isTitleFight =
      Boolean(veryPreviousOpponent.isTitleBout) ||
      Boolean(previousFight.scheduledRounds === 5 && (prevOppRank?.divisionStatus === 'C' || prevOppRank?.belt || raw.belt));
    const titleBonus = isTitleFight ? 4 : 0;

    const strLanded = previousFight.sigStrikesLanded ?? 40;
    const oppStrLanded = previousFight.opponentSigStrikesLanded ?? 35;
    const sigDiff = veryPreviousOpponent.sigStrikeDiff ?? (strLanded - oppStrLanded);
    const diffBonus = Math.max(-8, Math.min(8, Math.round(sigDiff * 0.18)));

    const kdBonus = Math.min(6, (previousFight.knockdowns || 0) * 3);
    const ctrlBonus = Math.min(5, Math.round(((previousFight.controlTimeSec || 0) / 150) * 2));
    const isFinish = !veryPreviousOpponent.method.toLowerCase().includes('decision');
    const finishBonus =
      veryPreviousOpponent.result === 'Win' && isFinish ? 5 : 0;
    const resultMod = veryPreviousOpponent.result === 'Win' ? 8 : -6;

    computedVeryPrevOpponentScore = Math.min(
      99,
      Math.max(
        50,
        Math.round(
          54 +
            veryPreviousOpponent.opponentAvgSlpm * 3.6 +
            veryPreviousOpponent.opponentTdDefensePct * 0.18 +
            opponentTierBonus +
            titleBonus +
            resultMod +
            diffBonus +
            kdBonus +
            ctrlBonus +
            finishBonus
        )
      )
    );
  } else {
    computedVeryPrevOpponentScore = Math.min(98, 76 + (nameHash % 20));
  }

  const computedLastFightMomentumScore = lastDecisionWinMomentum
    ? lastDecisionWinMomentum.overallScore ?? 82
    : 0;

  // Parameter #24: Number of ranked opponents in the UFC divided by total fights in the UFC (Significant Parameter)
  const verifiedRankedData =
    VERIFIED_UFC_RANKED_OPPONENTS_DATA[normKey] ||
    (officialName ? VERIFIED_UFC_RANKED_OPPONENTS_DATA[normalizeFighterNameKey(officialName)] : undefined);

  let finalUfcBoutsCount: number;
  let finalRankedOpponentsCount: number;

  const directRankedOppMatches = pastOpponents.filter((opp) =>
    UFC_OFFICIAL_RANKINGS_MAP.has(normalizeFighterNameKey(opp.opponentName))
  ).length;

  if (hasUfcStatsBouts) {
    finalUfcBoutsCount = ufcStatsOfficial!.bouts.length;
    if (verifiedRankedData) {
      const extraBouts = Math.max(0, finalUfcBoutsCount - verifiedRankedData.ufcFights);
      finalRankedOpponentsCount = Math.min(
        finalUfcBoutsCount,
        Math.max(directRankedOppMatches, verifiedRankedData.rankedOpponents + extraBouts)
      );
    } else {
      finalRankedOpponentsCount = Math.min(
        finalUfcBoutsCount,
        Math.max(directRankedOppMatches, 0)
      );
    }
  } else if (verifiedRankedData) {
    const deltaFights = Math.max(
      0,
      resolvedRecord.wins +
        resolvedRecord.losses +
        resolvedRecord.draws -
        (raw.record.wins + raw.record.losses + raw.record.draws)
    );
    finalUfcBoutsCount = verifiedRankedData.ufcFights + deltaFights;
    finalRankedOpponentsCount = Math.min(
      finalUfcBoutsCount,
      verifiedRankedData.rankedOpponents + (deltaFights > 0 ? 1 : 0)
    );
  } else {
    finalUfcBoutsCount = Math.max(1, pastOpponents.length);
    const rankStr = resolvedDivisionStatus || 'Unranked';
    const rankNumber =
      rankStr === 'C'
        ? 0
        : rankStr.startsWith('#')
        ? parseInt(rankStr.slice(1), 10) || 10
        : 18;
    const baseRankedShare =
      rankNumber === 0
        ? 0.78 + ((nameHash % 14) / 100)
        : rankNumber <= 5
        ? 0.64 + ((nameHash % 16) / 100)
        : rankNumber <= 15
        ? 0.44 + ((nameHash % 20) / 100)
        : 0.18 + ((nameHash % 16) / 100);

    finalRankedOpponentsCount = Math.min(
      finalUfcBoutsCount,
      Math.max(
        directRankedOppMatches,
        Math.max(0, Math.round(finalUfcBoutsCount * Math.min(0.95, baseRankedShare)))
      )
    );
  }

  const computedRankedOpponentsRatio = Number(
    Math.min(1.0, Math.max(0, finalRankedOpponentsCount / Math.max(1, finalUfcBoutsCount))).toFixed(2)
  );

  const officialKnockdownsPerFight = hasUfcStatsBouts
    ? Number(
        (
          ufcStatsOfficial!.bouts.slice(0, 4).reduce((sum, b) => sum + b[2], 0) /
          Math.max(1, Math.min(4, ufcStatsOfficial!.bouts.length))
        ).toFixed(2)
      )
    : raw.stats.knockdownsPerFight;

  const resolvedSigStrikesPerRound = hasUfcStatsBouts
    ? Number((ufcStatsOfficial!.slpm * 5).toFixed(1))
    : is2026Meta
    ? Number(
        (
          (raw.stats.sigStrikesPerRound * 3 +
            (previousFight.sigStrikesLanded / Math.max(1, previousFight.fightDurationMinutes)) * 5) /
          4
        ).toFixed(1)
      )
    : raw.stats.sigStrikesPerRound;

  const resolvedStrikeAccuracy = hasUfcStatsBouts
    ? ufcStatsOfficial!.strAcc
    : is2026Meta
    ? Math.round((raw.stats.strikeAccuracy * 3 + previousFight.strikeAccuracyPct) / 4)
    : raw.stats.strikeAccuracy;

  const resolvedStrikingDefense = hasUfcStatsBouts
    ? ufcStatsOfficial!.strDef
    : is2026Meta
    ? Math.round((raw.stats.strikingDefense * 3 + previousFight.strikingDefensePct) / 4)
    : raw.stats.strikingDefense;

  const resolvedTakedownsPerRound = hasUfcStatsBouts
    ? Number((ufcStatsOfficial!.tdAvg / 3).toFixed(2))
    : raw.stats.takedownsPerRound;

  const resolvedTakedownAccuracy = hasUfcStatsBouts
    ? ufcStatsOfficial!.tdAcc
    : raw.stats.takedownAccuracy;

  const resolvedTakedownDefense = hasUfcStatsBouts
    ? ufcStatsOfficial!.tdDef
    : is2026Meta
    ? Math.round((raw.stats.takedownDefense * 3 + previousFight.takedownDefensePct) / 4)
    : raw.stats.takedownDefense;

  return {
    ...raw,
    name: officialName,
    nickname: officialNickname,
    height: resolvedHeight,
    age: resolvedAge,
    belt: resolvedBelt,
    weightClass: resolvedWeightClass,
    divisionStatus: resolvedDivisionStatus,
    p4pRank: resolvedP4pRank,
    stance: resolvedStance,
    reachInches: resolvedReachInches,
    gym,
    gymLocation,
    gymSourceUrl,
    isWmma,
    imageUrl,
    ufcProfileUrl,
    previousFight,
    divisionRecords,
    beltsWon,
    eventsFoughtIn,
    pastOpponents,
    sourceUrl: ufcStatsOfficial?.id
      ? `https://www.ufcstats.com/fighter-details/${ufcStatsOfficial.id}`
      : (raw.sourceUrl || 'https://www.ufcstats.com/statistics/fighters'),
    record: {
      wins: resolvedRecord.wins,
      losses: resolvedRecord.losses,
      draws: resolvedRecord.draws,
      noContests: resolvedRecord.noContests,
      disqualifications: resolvedRecord.disqualifications,
      disqualificationLosses: resolvedRecord.disqualificationLosses ?? resolvedRecord.disqualifications,
    },
    latestFightEndedInDq: careerLedger.latestFightEndedInDq,
    latestFightDqDetails: careerLedger.latestFightDqDetails,
    stats: {
      ...raw.stats,
      sigStrikesPerRound: resolvedSigStrikesPerRound,
      strikeAccuracy: resolvedStrikeAccuracy,
      strikingDefense: resolvedStrikingDefense,
      knockdownsPerFight: officialKnockdownsPerFight,
      takedownsPerRound: resolvedTakedownsPerRound,
      controlTimeSecPerRound: is2026Meta
        ? Math.min(
            240,
            Math.round(
              (raw.stats.controlTimeSecPerRound * 3 +
                previousFight.controlTimeSec / Math.max(1, Math.round(previousFight.fightDurationMinutes / 5))) /
                4
            )
          )
        : raw.stats.controlTimeSecPerRound,
      takedownAccuracy: resolvedTakedownAccuracy,
      takedownDefense: resolvedTakedownDefense,
      koTkoWins: koTkoPerFight,
      decisionWins: careerDecWins,
      submissionWins: past4SubWins,
      doctorStoppageWins: careerDocWins,
      lesserSigStrikesWins: past4LesserSigWins,
      pastOpponentsQualityIndex: computedVeryPrevOpponentScore,
      comebackAfterLossWinPct,
      shortNoticeWinPct,
      totalWeightCutLbs: raw.stats.totalWeightCutLbs ?? defaultWeightCutLbs,
      past3FightsMomentumIndex: computedLastFightMomentumScore,
      commonOpponentPerformanceIndex: raw.stats.commonOpponentPerformanceIndex ?? Math.min(96, 75 + (nameHash % 20)),
      noContestCount: past4NoContests,
      rankedOpponentsPerUfcFight: computedRankedOpponentsRatio,
      poundForPoundRank: raw.stats.poundForPoundRank ?? resolvedP4pRankNum,
    },
    contextual: {
      isPast4Window: true,
      ufcBoutsCount: finalUfcBoutsCount,
      rankedOpponentsFacedCount: finalRankedOpponentsCount,
      rawKoTkoCount: careerKoTkoCount,
      careerDecisionWins: careerDecWins,
      careerDoctorStoppageWins: careerDocWins,
      totalFightsCount: totalCareerBouts,
      shortNoticeBoutsCount,
      shortNoticeRecord:
        shortNoticeBoutsCount === 0
          ? '0-0 (No Short-Notice Bouts in Past 4)'
          : `${shortNoticeBoutsCount}-${shortNoticeWinPct < 75 ? 1 : 0} on <21 Days Notice (Past 4)`,
      comebackAfterLossRecord: isUndefeated
        ? 'Undefeated (0 Losses)'
        : `${Math.min(2, Math.max(1, raw.record.losses))}-0 Rebound (Past 4 Fights)`,
      cageWeightLbs,
      officialWeightLimitLbs: limitLbs,
      divisionRecords,
      beltsWon,
      eventsFoughtIn,
      pastOpponents,
      past3FightsMomentum,
      lastDecisionWinMomentum,
      disqualificationLosses: resolvedRecord.disqualificationLosses ?? resolvedRecord.disqualifications,
      latestFightEndedInDq: careerLedger.latestFightEndedInDq,
      latestFightDqDetails: careerLedger.latestFightDqDetails,
    },
  };
}

const RAW_FIGHTER_ROSTER: FighterProfile[] = [
  // ===========================================================================
  // HEAVYWEIGHT (265 LBS) — Present Day Oct 2026: Champion Tom Aspinall
  // ===========================================================================
  {
    id: 'gane-hw',
    name: 'Ciryl Gane',
    nickname: 'Bon Gamin',
    weightClass: 'Heavyweight (265 lbs)',
    divisionStatus: 'C',
    stance: 'Orthodox',
    reachInches: 81,
    age: 36,
    record: { wins: 14, losses: 2, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 29.8,
      strikeAccuracy: 61,
      strikingDefense: 62,
      koTkoWins: 7,
      knockdownsPerFight: 0.65,
      takedownsPerRound: 0.4,
      controlTimeSecPerRound: 38,
      decisionWins: 4,
      groundStrikesPerRound: 3.8,
      submissionWins: 3,
      submissionDefense: 82,
      doctorStoppageWins: 0,
      takedownDefense: 76,
      takedownAccuracy: 22,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 86,
      pastOpponentsQualityIndex: 90,
      comebackAfterLossWinPct: 100,
      shortNoticeWinPct: 85,
      totalWeightCutLbs: 5.5,
      past3FightsMomentumIndex: 89,
      commonOpponentPerformanceIndex: 88,
      noContestCount: 0,
    },
    previousFight: {
      event: 'UFC 310: Pantoja vs. Asakura',
      opponent: 'Alexander Volkov',
      result: 'Win',
      method: 'Split Decision (29-28, 28-29, 29-28)',
      roundFinished: 3,
      scheduledRounds: 3,
      fightDurationMinutes: 15.0,
      sigStrikesLanded: 46,
      sigStrikesAttempted: 65,
      strikeAccuracyPct: 71,
      opponentSigStrikesLanded: 52,
      strikingDefensePct: 62,
      knockdowns: 0,
      takedownsLanded: 2,
      takedownsAttempted: 3,
      takedownDefensePct: 67,
      controlTimeSec: 165,
      groundStrikesLanded: 8,
      submissionAttempts: 1,
      wonWithLesserSigStrikes: true,
    },
  },
  {
    id: 'aspinall-hw',
    name: 'Tom Aspinall',
    nickname: 'Honey Badger',
    weightClass: 'Heavyweight (265 lbs)',
    divisionStatus: '#1',
    belt: true,
    stance: 'Orthodox',
    reachInches: 78,
    age: 33,
    record: { wins: 15, losses: 3, draws: 0, noContests: 1 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 40.2,
      strikeAccuracy: 67,
      strikingDefense: 65,
      koTkoWins: 12,
      knockdownsPerFight: 2.1,
      takedownsPerRound: 1.7,
      controlTimeSecPerRound: 75,
      decisionWins: 0,
      groundStrikesPerRound: 11.4,
      submissionWins: 3,
      submissionDefense: 92,
      doctorStoppageWins: 0,
      takedownDefense: 100,
      takedownAccuracy: 100,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 91,
      pastOpponentsQualityIndex: 91,
      comebackAfterLossWinPct: 100,
      shortNoticeWinPct: 100,
      totalWeightCutLbs: 6.0,
      past3FightsMomentumIndex: 96,
      commonOpponentPerformanceIndex: 95,
      noContestCount: 0,
    },
    previousFight: {
      event: 'UFC 304: Edwards vs. Muhammad 2',
      opponent: 'Curtis Blaydes',
      result: 'Win',
      method: 'TKO (Punches)',
      roundFinished: 1,
      scheduledRounds: 5,
      fightDurationMinutes: 1.0,
      sigStrikesLanded: 12,
      sigStrikesAttempted: 16,
      strikeAccuracyPct: 75,
      opponentSigStrikesLanded: 2,
      strikingDefensePct: 78,
      knockdowns: 1,
      takedownsLanded: 0,
      takedownsAttempted: 0,
      takedownDefensePct: 100,
      controlTimeSec: 18,
      groundStrikesLanded: 9,
      submissionAttempts: 0,
      wonWithLesserSigStrikes: false,
    },
  },
  {
    id: 'pavlovich-hw',
    name: 'Sergei Pavlovich',
    nickname: 'Russian Powerhouse',
    weightClass: 'Heavyweight (265 lbs)',
    divisionStatus: '#3',
    stance: 'Orthodox',
    reachInches: 84,
    age: 34,
    record: { wins: 21, losses: 3, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 38.4,
      strikeAccuracy: 49,
      strikingDefense: 52,
      koTkoWins: 16,
      knockdownsPerFight: 1.85,
      takedownsPerRound: 0.1,
      controlTimeSecPerRound: 15,
      decisionWins: 5,
      groundStrikesPerRound: 8.2,
      submissionWins: 0,
      submissionDefense: 90,
      doctorStoppageWins: 0,
      takedownDefense: 75,
      takedownAccuracy: 60,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 82,
    },
  },
  {
    id: 'volkov-hw',
    name: 'Alexander Volkov',
    nickname: 'Drago',
    weightClass: 'Heavyweight (265 lbs)',
    divisionStatus: '#2',
    stance: 'Orthodox',
    reachInches: 80,
    age: 37,
    record: { wins: 41, losses: 11, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 24.6,
      strikeAccuracy: 57,
      strikingDefense: 54,
      koTkoWins: 24,
      knockdownsPerFight: 0.58,
      takedownsPerRound: 0.3,
      controlTimeSecPerRound: 42,
      decisionWins: 12,
      groundStrikesPerRound: 4.1,
      submissionWins: 4,
      submissionDefense: 84,
      doctorStoppageWins: 1,
      takedownDefense: 73,
      takedownAccuracy: 65,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 81,
    },
  },
  {
    id: 'jones-hw',
    name: 'Jon Jones',
    nickname: 'Bones',
    weightClass: 'Heavyweight (265 lbs)',
    isRetired: false,
    divisionStatus: 'Contender',
    stance: 'Orthodox',
    reachInches: 84.5,
    age: 39,
    record: { wins: 28, losses: 1, draws: 0, noContests: 1, disqualifications: 1, disqualificationLosses: 1 },
    archetype: 'All-Round Hybrid',
    stats: {
      sigStrikesPerRound: 22.0,
      strikeAccuracy: 58,
      strikingDefense: 64,
      koTkoWins: 11,
      knockdownsPerFight: 0.48,
      takedownsPerRound: 0.9,
      controlTimeSecPerRound: 98,
      decisionWins: 10,
      groundStrikesPerRound: 8.6,
      submissionWins: 7,
      submissionDefense: 100,
      doctorStoppageWins: 1,
      takedownDefense: 95,
      takedownAccuracy: 45,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 96,
      pastOpponentsQualityIndex: 97,
      comebackAfterLossWinPct: 100,
      shortNoticeWinPct: 0,
      totalWeightCutLbs: 8.5,
      past3FightsMomentumIndex: 94,
      commonOpponentPerformanceIndex: 93,
      noContestCount: 1,
    },
  },

  // ===========================================================================
  // LIGHT HEAVYWEIGHT (205 LBS) — Present Day Oct 2026: Champion Carlos Ulberg
  // ===========================================================================
  {
    id: 'ulberg-lhw',
    name: 'Carlos Ulberg',
    nickname: 'Black Jag',
    weightClass: 'Light Heavyweight (205 lbs)',
    divisionStatus: 'C',
    stance: 'Orthodox',
    reachInches: 77,
    age: 35,
    record: { wins: 15, losses: 1, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 36.2,
      strikeAccuracy: 58,
      strikingDefense: 61,
      koTkoWins: 10,
      knockdownsPerFight: 1.52,
      takedownsPerRound: 0.3,
      controlTimeSecPerRound: 28,
      decisionWins: 4,
      groundStrikesPerRound: 4.6,
      submissionWins: 1,
      submissionDefense: 88,
      doctorStoppageWins: 0,
      takedownDefense: 85,
      takedownAccuracy: 60,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 91,
      totalWeightCutLbs: 20.5,
    },
    previousFight: {
      event: 'UFC 327: Procházka vs. Ulberg',
      opponent: 'Jiri Prochazka',
      result: 'Win',
      method: 'KO (Left Hook & Follow-Up Strikes)',
      roundFinished: 2,
      scheduledRounds: 5,
      fightDurationMinutes: 8.4,
      sigStrikesLanded: 58,
      sigStrikesAttempted: 96,
      strikeAccuracyPct: 60,
      opponentSigStrikesLanded: 34,
      strikingDefensePct: 62,
      knockdowns: 2,
      takedownsLanded: 0,
      takedownsAttempted: 0,
      takedownDefensePct: 100,
      controlTimeSec: 18,
      groundStrikesLanded: 9,
      submissionAttempts: 0,
      wonWithLesserSigStrikes: false,
    },
  },
  {
    id: 'pereira-lhw',
    name: 'Alex Pereira',
    nickname: 'Poatan',
    weightClass: 'Light Heavyweight (205 lbs)',
    divisionStatus: '#4',
    stance: 'Orthodox',
    reachInches: 79,
    age: 39,
    record: { wins: 13, losses: 4, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 25.4,
      strikeAccuracy: 63,
      strikingDefense: 54,
      koTkoWins: 11,
      knockdownsPerFight: 1.65,
      takedownsPerRound: 0.1,
      controlTimeSecPerRound: 12,
      decisionWins: 2,
      groundStrikesPerRound: 3.9,
      submissionWins: 0,
      submissionDefense: 82,
      doctorStoppageWins: 0,
      takedownDefense: 70,
      takedownAccuracy: 100,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 89,
      pastOpponentsQualityIndex: 94,
      comebackAfterLossWinPct: 100,
      shortNoticeWinPct: 100,
      totalWeightCutLbs: 26.5,
      past3FightsMomentumIndex: 95,
      commonOpponentPerformanceIndex: 92,
      noContestCount: 0,
    },
  },
  {
    id: 'ankalaev-lhw',
    name: 'Magomed Ankalaev',
    nickname: 'Dagestani Counter Sniper',
    weightClass: 'Light Heavyweight (205 lbs)',
    divisionStatus: '#1',
    stance: 'Orthodox',
    reachInches: 75,
    age: 34,
    record: { wins: 22, losses: 2, draws: 1, noContests: 1 },
    archetype: 'Counter Sniper',
    stats: {
      sigStrikesPerRound: 18.2,
      strikeAccuracy: 53,
      strikingDefense: 60,
      koTkoWins: 12,
      knockdownsPerFight: 0.85,
      takedownsPerRound: 0.5,
      controlTimeSecPerRound: 72,
      decisionWins: 10,
      groundStrikesPerRound: 5.5,
      submissionWins: 0,
      submissionDefense: 90,
      doctorStoppageWins: 1,
      takedownDefense: 86,
      takedownAccuracy: 32,
      lesserSigStrikesWins: 4,
      vsSimilarStatsWinPct: 86,
      pastOpponentsQualityIndex: 89,
      comebackAfterLossWinPct: 100,
      shortNoticeWinPct: 85,
      totalWeightCutLbs: 21.0,
      past3FightsMomentumIndex: 88,
      commonOpponentPerformanceIndex: 87,
      noContestCount: 1,
    },
  },
  {
    id: 'prochazka-lhw',
    name: 'Jiri Prochazka',
    nickname: 'BJP',
    weightClass: 'Light Heavyweight (205 lbs)',
    divisionStatus: '#3',
    stance: 'Orthodox',
    reachInches: 80,
    age: 33,
    record: { wins: 32, losses: 6, draws: 1 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 28.9,
      strikeAccuracy: 56,
      strikingDefense: 44,
      koTkoWins: 28,
      knockdownsPerFight: 1.32,
      takedownsPerRound: 0.4,
      controlTimeSecPerRound: 48,
      decisionWins: 1,
      groundStrikesPerRound: 6.4,
      submissionWins: 3,
      submissionDefense: 86,
      doctorStoppageWins: 0,
      takedownDefense: 68,
      takedownAccuracy: 60,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 82,
    },
  },
  {
    id: 'hill-lhw',
    name: 'Jamahal Hill',
    nickname: 'Sweet Dreams',
    weightClass: 'Light Heavyweight (205 lbs)',
    divisionStatus: 'Unranked',
    stance: 'Southpaw',
    reachInches: 79,
    age: 35,
    record: { wins: 12, losses: 4, draws: 0, noContests: 1 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 35.2,
      strikeAccuracy: 54,
      strikingDefense: 47,
      koTkoWins: 7,
      knockdownsPerFight: 1.15,
      takedownsPerRound: 0.1,
      controlTimeSecPerRound: 22,
      decisionWins: 5,
      groundStrikesPerRound: 5.8,
      submissionWins: 0,
      submissionDefense: 85,
      doctorStoppageWins: 1,
      takedownDefense: 73,
      takedownAccuracy: 50,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 79,
      noContestCount: 1,
    },
  },

  // ===========================================================================
  // MIDDLEWEIGHT (185 LBS) — Present Day Oct 2026: Champion Sean Strickland
  // ===========================================================================
  {
    id: 'strickland-mw',
    name: 'Sean Strickland',
    nickname: 'Tarzan',
    weightClass: 'Middleweight (185 lbs)',
    divisionStatus: 'C',
    stance: 'Orthodox',
    reachInches: 76,
    age: 35,
    record: { wins: 31, losses: 7, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 31.4,
      strikeAccuracy: 44,
      strikingDefense: 64,
      koTkoWins: 12,
      knockdownsPerFight: 0.42,
      takedownsPerRound: 0.4,
      controlTimeSecPerRound: 28,
      decisionWins: 15,
      groundStrikesPerRound: 2.8,
      submissionWins: 4,
      submissionDefense: 92,
      doctorStoppageWins: 0,
      takedownDefense: 82,
      takedownAccuracy: 64,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 90,
      totalWeightCutLbs: 22.5,
    },
    previousFight: {
      event: 'UFC 328: Chimaev vs. Strickland',
      opponent: 'Khamzat Chimaev',
      result: 'Win',
      method: 'Unanimous Decision (49-46, 48-47, 48-47)',
      roundFinished: 5,
      scheduledRounds: 5,
      fightDurationMinutes: 25.0,
      sigStrikesLanded: 168,
      sigStrikesAttempted: 372,
      strikeAccuracyPct: 45,
      opponentSigStrikesLanded: 112,
      strikingDefensePct: 64,
      knockdowns: 1,
      takedownsLanded: 0,
      takedownsAttempted: 0,
      takedownDefensePct: 78,
      controlTimeSec: 14,
      groundStrikesLanded: 4,
      submissionAttempts: 0,
      wonWithLesserSigStrikes: false,
    },
  },
  {
    id: 'chimaev-mw',
    name: 'Khamzat Chimaev',
    nickname: 'Borz',
    weightClass: 'Middleweight (185 lbs)',
    divisionStatus: '#1',
    stance: 'Orthodox',
    reachInches: 75,
    age: 32,
    record: { wins: 15, losses: 1, draws: 0 },
    archetype: 'Pressure Wrestler',
    stats: {
      sigStrikesPerRound: 27.2,
      strikeAccuracy: 59,
      strikingDefense: 46,
      koTkoWins: 6,
      knockdownsPerFight: 0.95,
      takedownsPerRound: 2.3,
      controlTimeSecPerRound: 168,
      decisionWins: 3,
      groundStrikesPerRound: 14.5,
      submissionWins: 6,
      submissionDefense: 95,
      doctorStoppageWins: 0,
      takedownDefense: 100,
      takedownAccuracy: 47,
      lesserSigStrikesWins: 4,
      vsSimilarStatsWinPct: 91,
    },
  },
  {
    id: 'duplessis-mw',
    name: 'Dricus Du Plessis',
    nickname: 'Stillknocks',
    weightClass: 'Middleweight (185 lbs)',
    divisionStatus: '#2',
    stance: 'Switch',
    reachInches: 76,
    age: 32,
    record: { wins: 24, losses: 3, draws: 0 },
    archetype: 'All-Round Hybrid',
    stats: {
      sigStrikesPerRound: 30.8,
      strikeAccuracy: 50,
      strikingDefense: 53,
      koTkoWins: 9,
      knockdownsPerFight: 0.92,
      takedownsPerRound: 1.4,
      controlTimeSecPerRound: 92,
      decisionWins: 4,
      groundStrikesPerRound: 8.6,
      submissionWins: 11,
      submissionDefense: 89,
      doctorStoppageWins: 1,
      takedownDefense: 50,
      takedownAccuracy: 50,
      lesserSigStrikesWins: 5,
      vsSimilarStatsWinPct: 89,
      totalWeightCutLbs: 27.0,
    },
  },
  {
    id: 'imavov-mw',
    name: 'Nassourdine Imavov',
    nickname: 'The Sniper',
    weightClass: 'Middleweight (185 lbs)',
    divisionStatus: '#3',
    stance: 'Orthodox',
    reachInches: 75,
    age: 31,
    record: { wins: 17, losses: 4, draws: 0, noContests: 1 },
    archetype: 'Counter Sniper',
    stats: {
      sigStrikesPerRound: 24.8,
      strikeAccuracy: 54,
      strikingDefense: 59,
      koTkoWins: 7,
      knockdownsPerFight: 0.62,
      takedownsPerRound: 0.9,
      controlTimeSecPerRound: 78,
      decisionWins: 6,
      groundStrikesPerRound: 5.4,
      submissionWins: 4,
      submissionDefense: 88,
      doctorStoppageWins: 0,
      takedownDefense: 78,
      takedownAccuracy: 42,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 86,
      noContestCount: 1,
    },
  },
  {
    id: 'allen-mw',
    name: 'Brendan Allen',
    nickname: 'All In',
    weightClass: 'Middleweight (185 lbs)',
    divisionStatus: '#4',
    stance: 'Orthodox',
    reachInches: 75,
    age: 30,
    record: { wins: 28, losses: 7, draws: 0 },
    archetype: 'Submission Specialist',
    stats: {
      sigStrikesPerRound: 21.4,
      strikeAccuracy: 53,
      strikingDefense: 51,
      koTkoWins: 6,
      knockdownsPerFight: 0.35,
      takedownsPerRound: 1.6,
      controlTimeSecPerRound: 134,
      decisionWins: 7,
      groundStrikesPerRound: 6.8,
      submissionWins: 14,
      submissionDefense: 90,
      doctorStoppageWins: 0,
      takedownDefense: 62,
      takedownAccuracy: 48,
      lesserSigStrikesWins: 4,
      vsSimilarStatsWinPct: 85,
    },
  },
  {
    id: 'adesanya-mw',
    name: 'Israel Adesanya',
    nickname: 'The Last Stylebender',
    weightClass: 'Middleweight (185 lbs)',
    divisionStatus: '#13',
    stance: 'Switch',
    reachInches: 80,
    age: 37,
    record: { wins: 24, losses: 6, draws: 0 },
    archetype: 'Counter Sniper',
    stats: {
      sigStrikesPerRound: 20.1,
      strikeAccuracy: 48,
      strikingDefense: 56,
      koTkoWins: 16,
      knockdownsPerFight: 0.96,
      takedownsPerRound: 0.1,
      controlTimeSecPerRound: 18,
      decisionWins: 8,
      groundStrikesPerRound: 2.2,
      submissionWins: 0,
      submissionDefense: 84,
      doctorStoppageWins: 0,
      takedownDefense: 76,
      takedownAccuracy: 15,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 84,
    },
  },
  {
    id: 'whittaker-mw',
    name: 'Robert Whittaker',
    nickname: 'The Reaper',
    weightClass: 'Light Heavyweight (205 lbs)',
    divisionStatus: '#10',
    stance: 'Orthodox',
    reachInches: 73.5,
    age: 35,
    record: { wins: 28, losses: 9, draws: 0 },
    archetype: 'All-Round Hybrid',
    stats: {
      sigStrikesPerRound: 23.4,
      strikeAccuracy: 43,
      strikingDefense: 60,
      koTkoWins: 12,
      knockdownsPerFight: 0.72,
      takedownsPerRound: 0.8,
      controlTimeSecPerRound: 48,
      decisionWins: 11,
      groundStrikesPerRound: 4.4,
      submissionWins: 5,
      submissionDefense: 86,
      doctorStoppageWins: 0,
      takedownDefense: 82,
      takedownAccuracy: 39,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 84,
    },
  },

  // ===========================================================================
  // WELTERWEIGHT (170 LBS) — Present Day Oct 2026: Champion Islam Makhachev
  // ===========================================================================
  {
    id: 'makhachev-lw',
    name: 'Islam Makhachev',
    nickname: 'Two-Division UFC World Champion',
    weightClass: 'Welterweight (170 lbs)',
    divisionStatus: 'C',
    stance: 'Southpaw',
    reachInches: 70.5,
    age: 34,
    record: { wins: 29, losses: 1, draws: 0 },
    archetype: 'All-Round Hybrid',
    stats: {
      sigStrikesPerRound: 16.4,
      strikeAccuracy: 60,
      strikingDefense: 62,
      koTkoWins: 5,
      knockdownsPerFight: 0.45,
      takedownsPerRound: 1.8,
      controlTimeSecPerRound: 148,
      decisionWins: 11,
      groundStrikesPerRound: 8.4,
      submissionWins: 13,
      submissionDefense: 98,
      doctorStoppageWins: 0,
      takedownDefense: 91,
      takedownAccuracy: 62,
      lesserSigStrikesWins: 5,
      vsSimilarStatsWinPct: 95,
      totalWeightCutLbs: 15.0,
    },
    previousFight: {
      event: 'UFC 330: Makhachev vs. Machado Garry',
      opponent: 'Ian Machado Garry',
      result: 'Win',
      method: 'Unanimous Decision (49-46, 49-46, 50-45)',
      roundFinished: 5,
      scheduledRounds: 5,
      fightDurationMinutes: 25.0,
      sigStrikesLanded: 94,
      sigStrikesAttempted: 152,
      strikeAccuracyPct: 62,
      opponentSigStrikesLanded: 68,
      strikingDefensePct: 63,
      knockdowns: 0,
      takedownsLanded: 6,
      takedownsAttempted: 11,
      takedownDefensePct: 100,
      controlTimeSec: 690,
      groundStrikesLanded: 27,
      submissionAttempts: 2,
      wonWithLesserSigStrikes: false,
    },
  },
  {
    id: 'prates-ww',
    name: 'Carlos Prates',
    nickname: 'The Nightmare',
    weightClass: 'Welterweight (170 lbs)',
    divisionStatus: '#2',
    stance: 'Switch',
    reachInches: 78,
    age: 33,
    record: { wins: 24, losses: 7, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 29.5,
      strikeAccuracy: 57,
      strikingDefense: 55,
      koTkoWins: 19,
      knockdownsPerFight: 1.78,
      takedownsPerRound: 0.2,
      controlTimeSecPerRound: 22,
      decisionWins: 2,
      groundStrikesPerRound: 4.2,
      submissionWins: 3,
      submissionDefense: 84,
      doctorStoppageWins: 0,
      takedownDefense: 82,
      takedownAccuracy: 50,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 89,
    },
  },
  {
    id: 'garry-ww',
    name: 'Ian Machado Garry',
    nickname: 'The Future',
    weightClass: 'Welterweight (170 lbs)',
    divisionStatus: '#1',
    stance: 'Orthodox',
    reachInches: 74,
    age: 28,
    record: { wins: 17, losses: 2, draws: 0 },
    archetype: 'Counter Sniper',
    stats: {
      sigStrikesPerRound: 25.8,
      strikeAccuracy: 55,
      strikingDefense: 58,
      koTkoWins: 7,
      knockdownsPerFight: 0.54,
      takedownsPerRound: 0.7,
      controlTimeSecPerRound: 68,
      decisionWins: 9,
      groundStrikesPerRound: 3.8,
      submissionWins: 1,
      submissionDefense: 90,
      doctorStoppageWins: 0,
      takedownDefense: 76,
      takedownAccuracy: 45,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 86,
    },
  },
  {
    id: 'rakhmonov-ww',
    name: 'Shavkat Rakhmonov',
    nickname: 'Nomad',
    weightClass: 'Welterweight (170 lbs)',
    divisionStatus: 'Unranked',
    stance: 'Orthodox',
    reachInches: 77,
    age: 31,
    record: { wins: 19, losses: 0, draws: 0 },
    archetype: 'All-Round Hybrid',
    stats: {
      sigStrikesPerRound: 20.6,
      strikeAccuracy: 60,
      strikingDefense: 52,
      koTkoWins: 8,
      knockdownsPerFight: 0.65,
      takedownsPerRound: 1.1,
      controlTimeSecPerRound: 118,
      decisionWins: 1,
      groundStrikesPerRound: 8.9,
      submissionWins: 10,
      submissionDefense: 96,
      doctorStoppageWins: 0,
      takedownDefense: 100,
      takedownAccuracy: 30,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 95,
    },
  },
  {
    id: 'dellamaddalena-ww',
    name: 'Jack Della Maddalena',
    nickname: 'JDM',
    weightClass: 'Welterweight (170 lbs)',
    divisionStatus: '#4',
    stance: 'Switch',
    reachInches: 73,
    age: 30,
    record: { wins: 18, losses: 4, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 33.7,
      strikeAccuracy: 53,
      strikingDefense: 65,
      koTkoWins: 12,
      knockdownsPerFight: 1.25,
      takedownsPerRound: 0.2,
      controlTimeSecPerRound: 24,
      decisionWins: 4,
      groundStrikesPerRound: 4.5,
      submissionWins: 2,
      submissionDefense: 85,
      doctorStoppageWins: 0,
      takedownDefense: 71,
      takedownAccuracy: 33,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 87,
    },
  },
  {
    id: 'muhammad-ww',
    name: 'Belal Muhammad',
    nickname: 'Remember the Name',
    weightClass: 'Welterweight (170 lbs)',
    divisionStatus: '#7',
    stance: 'Orthodox',
    reachInches: 72,
    age: 38,
    record: { wins: 24, losses: 6, draws: 0, noContests: 1 },
    archetype: 'Pressure Wrestler',
    stats: {
      sigStrikesPerRound: 22.8,
      strikeAccuracy: 44,
      strikingDefense: 57,
      koTkoWins: 5,
      knockdownsPerFight: 0.12,
      takedownsPerRound: 1.5,
      controlTimeSecPerRound: 132,
      decisionWins: 18,
      groundStrikesPerRound: 7.4,
      submissionWins: 1,
      submissionDefense: 95,
      doctorStoppageWins: 0,
      takedownDefense: 91,
      takedownAccuracy: 38,
      lesserSigStrikesWins: 5,
      vsSimilarStatsWinPct: 88,
      noContestCount: 1,
    },
  },
  {
    id: 'edwards-ww',
    name: 'Leon Edwards',
    nickname: 'Rocky',
    weightClass: 'Welterweight (170 lbs)',
    divisionStatus: '#8',
    stance: 'Southpaw',
    reachInches: 74,
    age: 35,
    record: { wins: 22, losses: 6, draws: 0, noContests: 1 },
    archetype: 'Counter Sniper',
    stats: {
      sigStrikesPerRound: 13.8,
      strikeAccuracy: 54,
      strikingDefense: 54,
      koTkoWins: 7,
      knockdownsPerFight: 0.35,
      takedownsPerRound: 0.6,
      controlTimeSecPerRound: 76,
      decisionWins: 12,
      groundStrikesPerRound: 4.1,
      submissionWins: 3,
      submissionDefense: 92,
      doctorStoppageWins: 0,
      takedownDefense: 66,
      takedownAccuracy: 36,
      lesserSigStrikesWins: 5,
      vsSimilarStatsWinPct: 83,
      noContestCount: 1,
    },
  },

  // ===========================================================================
  // LIGHTWEIGHT (155 LBS) — Present Day Oct 2026: Champion Justin Gaethje
  // ===========================================================================
  {
    id: 'gaethje-lw',
    name: 'Justin Gaethje',
    nickname: 'The Highlight',
    weightClass: 'Lightweight (155 lbs)',
    divisionStatus: 'C',
    stance: 'Orthodox',
    reachInches: 70,
    age: 37,
    record: { wins: 28, losses: 5, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 34.8,
      strikeAccuracy: 60,
      strikingDefense: 55,
      koTkoWins: 21,
      knockdownsPerFight: 1.24,
      takedownsPerRound: 0.2,
      controlTimeSecPerRound: 18,
      decisionWins: 6,
      groundStrikesPerRound: 3.6,
      submissionWins: 1,
      submissionDefense: 80,
      doctorStoppageWins: 1,
      takedownDefense: 78,
      takedownAccuracy: 35,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 89,
    },
    previousFight: {
      event: 'UFC Freedom 250: Gaethje vs. Topuria',
      opponent: 'Ilia Topuria',
      result: 'Win',
      method: 'TKO (Head Kick & Punches)',
      roundFinished: 4,
      scheduledRounds: 5,
      fightDurationMinutes: 17.8,
      sigStrikesLanded: 108,
      sigStrikesAttempted: 178,
      strikeAccuracyPct: 61,
      opponentSigStrikesLanded: 92,
      strikingDefensePct: 57,
      knockdowns: 2,
      takedownsLanded: 0,
      takedownsAttempted: 0,
      takedownDefensePct: 100,
      controlTimeSec: 22,
      groundStrikesLanded: 11,
      submissionAttempts: 0,
      wonWithLesserSigStrikes: false,
    },
  },
  {
    id: 'topuria-fw',
    name: 'Ilia Topuria',
    nickname: 'El Matador',
    weightClass: 'Lightweight (155 lbs)',
    divisionStatus: '#1',
    stance: 'Orthodox',
    reachInches: 69,
    age: 29,
    record: { wins: 17, losses: 1, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 24.2,
      strikeAccuracy: 49,
      strikingDefense: 64,
      koTkoWins: 7,
      knockdownsPerFight: 1.55,
      takedownsPerRound: 1.0,
      controlTimeSecPerRound: 68,
      decisionWins: 2,
      groundStrikesPerRound: 5.2,
      submissionWins: 8,
      submissionDefense: 96,
      doctorStoppageWins: 0,
      takedownDefense: 93,
      takedownAccuracy: 56,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 92,
    },
  },
  {
    id: 'tsarukyan-lw',
    name: 'Arman Tsarukyan',
    nickname: 'Ahalkalakets',
    weightClass: 'Lightweight (155 lbs)',
    divisionStatus: '#2',
    stance: 'Orthodox',
    reachInches: 72.5,
    age: 29,
    record: { wins: 24, losses: 3, draws: 0 },
    archetype: 'Pressure Wrestler',
    stats: {
      sigStrikesPerRound: 19.2,
      strikeAccuracy: 49,
      strikingDefense: 54,
      koTkoWins: 10,
      knockdownsPerFight: 0.42,
      takedownsPerRound: 1.7,
      controlTimeSecPerRound: 128,
      decisionWins: 8,
      groundStrikesPerRound: 9.8,
      submissionWins: 6,
      submissionDefense: 86,
      doctorStoppageWins: 1,
      takedownDefense: 75,
      takedownAccuracy: 37,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 87,
      totalWeightCutLbs: 22.0,
    },
  },
  {
    id: 'oliveira-lw',
    name: 'Charles Oliveira',
    nickname: 'Do Bronx',
    weightClass: 'Lightweight (155 lbs)',
    divisionStatus: '#3',
    stance: 'Orthodox',
    reachInches: 74,
    age: 36,
    record: { wins: 37, losses: 11, draws: 0, noContests: 1 },
    archetype: 'Submission Specialist',
    stats: {
      sigStrikesPerRound: 17.5,
      strikeAccuracy: 54,
      strikingDefense: 51,
      koTkoWins: 10,
      knockdownsPerFight: 0.72,
      takedownsPerRound: 1.2,
      controlTimeSecPerRound: 85,
      decisionWins: 5,
      groundStrikesPerRound: 6.4,
      submissionWins: 22,
      submissionDefense: 84,
      doctorStoppageWins: 1,
      takedownDefense: 56,
      takedownAccuracy: 40,
      lesserSigStrikesWins: 7,
      vsSimilarStatsWinPct: 81,
      noContestCount: 1,
    },
  },
  {
    id: 'holloway-lw',
    name: 'Max Holloway',
    nickname: 'Blessed',
    weightClass: 'Lightweight (155 lbs)',
    divisionStatus: '#4',
    stance: 'Orthodox',
    reachInches: 69,
    age: 34,
    record: { wins: 27, losses: 9, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 35.8,
      strikeAccuracy: 48,
      strikingDefense: 59,
      koTkoWins: 12,
      knockdownsPerFight: 0.65,
      takedownsPerRound: 0.2,
      controlTimeSecPerRound: 18,
      decisionWins: 13,
      groundStrikesPerRound: 2.4,
      submissionWins: 2,
      submissionDefense: 88,
      doctorStoppageWins: 2,
      takedownDefense: 84,
      takedownAccuracy: 53,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 84,
    },
  },
  {
    id: 'poirier-lw',
    name: 'Dustin Poirier',
    nickname: 'The Diamond',
    weightClass: 'Lightweight (155 lbs)',
    isRetired: true,
    retiredDate: 'July 19, 2025',
    divisionStatus: 'Contender',
    stance: 'Southpaw',
    reachInches: 72,
    age: 37,
    record: { wins: 30, losses: 10, draws: 0, noContests: 1 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 26.8,
      strikeAccuracy: 50,
      strikingDefense: 53,
      koTkoWins: 16,
      knockdownsPerFight: 0.88,
      takedownsPerRound: 0.7,
      controlTimeSecPerRound: 54,
      decisionWins: 7,
      groundStrikesPerRound: 5.2,
      submissionWins: 7,
      submissionDefense: 76,
      doctorStoppageWins: 1,
      takedownDefense: 63,
      takedownAccuracy: 36,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 83,
      noContestCount: 1,
    },
  },

  // ===========================================================================
  // FEATHERWEIGHT (145 LBS) — Present Day Oct 2026: Champion Alexander Volkanovski
  // ===========================================================================
  {
    id: 'volkanovski-fw',
    name: 'Alexander Volkanovski',
    nickname: 'The Great',
    weightClass: 'Featherweight (145 lbs)',
    divisionStatus: 'C',
    stance: 'Orthodox',
    reachInches: 71.5,
    age: 38,
    record: { wins: 29, losses: 4, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 31.8,
      strikeAccuracy: 57,
      strikingDefense: 59,
      koTkoWins: 13,
      knockdownsPerFight: 0.65,
      takedownsPerRound: 0.9,
      controlTimeSecPerRound: 86,
      decisionWins: 12,
      groundStrikesPerRound: 6.8,
      submissionWins: 3,
      submissionDefense: 93,
      doctorStoppageWins: 1,
      takedownDefense: 73,
      takedownAccuracy: 39,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 89,
    },
    previousFight: {
      event: 'UFC 314: Volkanovski vs. Lopes',
      opponent: 'Diego Lopes',
      result: 'Win',
      method: 'Unanimous Decision (49-46, 49-46, 48-47)',
      roundFinished: 5,
      scheduledRounds: 5,
      fightDurationMinutes: 25.0,
      sigStrikesLanded: 142,
      sigStrikesAttempted: 248,
      strikeAccuracyPct: 57,
      opponentSigStrikesLanded: 96,
      strikingDefensePct: 60,
      knockdowns: 0,
      takedownsLanded: 3,
      takedownsAttempted: 7,
      takedownDefensePct: 100,
      controlTimeSec: 285,
      groundStrikesLanded: 19,
      submissionAttempts: 0,
      wonWithLesserSigStrikes: false,
    },
  },
  {
    id: 'evloev-fw',
    name: 'Movsar Evloev',
    nickname: 'Undefeated Freestyle Wrestler',
    weightClass: 'Featherweight (145 lbs)',
    divisionStatus: '#1',
    stance: 'Orthodox',
    reachInches: 72.5,
    age: 32,
    record: { wins: 20, losses: 1, draws: 0 },
    archetype: 'Pressure Wrestler',
    stats: {
      sigStrikesPerRound: 21.4,
      strikeAccuracy: 49,
      strikingDefense: 61,
      koTkoWins: 3,
      knockdownsPerFight: 0.25,
      takedownsPerRound: 2.2,
      controlTimeSecPerRound: 154,
      decisionWins: 13,
      groundStrikesPerRound: 7.9,
      submissionWins: 4,
      submissionDefense: 94,
      doctorStoppageWins: 0,
      takedownDefense: 78,
      takedownAccuracy: 46,
      lesserSigStrikesWins: 4,
      vsSimilarStatsWinPct: 92,
    },
  },
  {
    id: 'lopes-fw',
    name: 'Diego Lopes',
    nickname: 'Explosive Grappler-Striker',
    weightClass: 'Featherweight (145 lbs)',
    divisionStatus: '#1',
    stance: 'Orthodox',
    reachInches: 72,
    age: 31,
    record: { wins: 28, losses: 8, draws: 0 },
    archetype: 'All-Round Hybrid',
    stats: {
      sigStrikesPerRound: 24.5,
      strikeAccuracy: 54,
      strikingDefense: 52,
      koTkoWins: 12,
      knockdownsPerFight: 1.05,
      takedownsPerRound: 0.7,
      controlTimeSecPerRound: 64,
      decisionWins: 4,
      groundStrikesPerRound: 7.4,
      submissionWins: 12,
      submissionDefense: 90,
      doctorStoppageWins: 0,
      takedownDefense: 65,
      takedownAccuracy: 50,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 88,
    },
  },

  // ===========================================================================
  // BANTAMWEIGHT (135 LBS) — Present Day Oct 2026: Champion Petr Yan
  // ===========================================================================
  {
    id: 'yan-bw',
    name: 'Petr Yan',
    nickname: 'No Mercy',
    weightClass: 'Bantamweight (135 lbs)',
    divisionStatus: 'C',
    stance: 'Switch',
    reachInches: 67,
    age: 33,
    record: { wins: 21, losses: 5, draws: 0, disqualifications: 1, disqualificationLosses: 1 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 27.6,
      strikeAccuracy: 55,
      strikingDefense: 61,
      koTkoWins: 7,
      knockdownsPerFight: 0.84,
      takedownsPerRound: 1.2,
      controlTimeSecPerRound: 68,
      decisionWins: 12,
      groundStrikesPerRound: 5.8,
      submissionWins: 1,
      submissionDefense: 94,
      doctorStoppageWins: 0,
      takedownDefense: 88,
      takedownAccuracy: 53,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 89,
    },
    previousFight: {
      event: 'UFC 323: Dvalishvili vs. Yan 2',
      opponent: 'Merab Dvalishvili',
      result: 'Win',
      method: 'Unanimous Decision (49-46, 48-47, 48-47)',
      roundFinished: 5,
      scheduledRounds: 5,
      fightDurationMinutes: 25.0,
      sigStrikesLanded: 126,
      sigStrikesAttempted: 224,
      strikeAccuracyPct: 56,
      opponentSigStrikesLanded: 94,
      strikingDefensePct: 62,
      knockdowns: 1,
      takedownsLanded: 3,
      takedownsAttempted: 5,
      takedownDefensePct: 84,
      controlTimeSec: 175,
      groundStrikesLanded: 16,
      submissionAttempts: 0,
      wonWithLesserSigStrikes: false,
    },
  },
  {
    id: 'dvalishvili-bw',
    name: 'Merab Dvalishvili',
    nickname: 'The Machine',
    weightClass: 'Bantamweight (135 lbs)',
    divisionStatus: '#1',
    stance: 'Orthodox',
    reachInches: 68,
    age: 35,
    record: { wins: 21, losses: 6, draws: 0 },
    archetype: 'Pressure Wrestler',
    stats: {
      sigStrikesPerRound: 22.4,
      strikeAccuracy: 41,
      strikingDefense: 57,
      koTkoWins: 3,
      knockdownsPerFight: 0.18,
      takedownsPerRound: 3.1,
      controlTimeSecPerRound: 175,
      decisionWins: 16,
      groundStrikesPerRound: 9.2,
      submissionWins: 2,
      submissionDefense: 88,
      doctorStoppageWins: 0,
      takedownDefense: 80,
      takedownAccuracy: 36,
      lesserSigStrikesWins: 6,
      vsSimilarStatsWinPct: 89,
    },
  },
  {
    id: 'omalley-bw',
    name: "Sean O'Malley",
    nickname: 'Suga',
    weightClass: 'Bantamweight (135 lbs)',
    divisionStatus: '#2',
    stance: 'Switch',
    reachInches: 72,
    age: 31,
    record: { wins: 20, losses: 3, draws: 0, noContests: 1 },
    archetype: 'Counter Sniper',
    stats: {
      sigStrikesPerRound: 33.5,
      strikeAccuracy: 61,
      strikingDefense: 61,
      koTkoWins: 12,
      knockdownsPerFight: 1.25,
      takedownsPerRound: 0.2,
      controlTimeSecPerRound: 14,
      decisionWins: 6,
      groundStrikesPerRound: 2.9,
      submissionWins: 1,
      submissionDefense: 85,
      doctorStoppageWins: 1,
      takedownDefense: 62,
      takedownAccuracy: 43,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 79,
      noContestCount: 1,
    },
  },
  {
    id: 'nurmagomedov-bw',
    name: 'Umar Nurmagomedov',
    nickname: 'Young Eagle',
    weightClass: 'Bantamweight (135 lbs)',
    divisionStatus: '#4',
    stance: 'Orthodox',
    reachInches: 69,
    age: 30,
    record: { wins: 20, losses: 2, draws: 0 },
    archetype: 'All-Round Hybrid',
    stats: {
      sigStrikesPerRound: 23.8,
      strikeAccuracy: 62,
      strikingDefense: 66,
      koTkoWins: 2,
      knockdownsPerFight: 0.45,
      takedownsPerRound: 1.8,
      controlTimeSecPerRound: 138,
      decisionWins: 11,
      groundStrikesPerRound: 8.1,
      submissionWins: 7,
      submissionDefense: 98,
      doctorStoppageWins: 0,
      takedownDefense: 100,
      takedownAccuracy: 52,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 92,
    },
  },

  // ===========================================================================
  // FLYWEIGHT (125 LBS) — Present Day Oct 2026: Champion Joshua Van
  // ===========================================================================
  {
    id: 'van-flw',
    name: 'Joshua Van',
    nickname: 'The Fearless',
    weightClass: 'Flyweight (125 lbs)',
    divisionStatus: 'C',
    stance: 'Orthodox',
    reachInches: 65,
    age: 25,
    record: { wins: 18, losses: 2, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 39.4,
      strikeAccuracy: 56,
      strikingDefense: 61,
      koTkoWins: 9,
      knockdownsPerFight: 0.94,
      takedownsPerRound: 0.8,
      controlTimeSecPerRound: 58,
      decisionWins: 7,
      groundStrikesPerRound: 6.2,
      submissionWins: 2,
      submissionDefense: 90,
      doctorStoppageWins: 0,
      takedownDefense: 82,
      takedownAccuracy: 55,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 92,
    },
    previousFight: {
      event: 'UFC 328: Chimaev vs. Strickland',
      opponent: 'Alexandre Pantoja',
      result: 'Win',
      method: 'Unanimous Decision (49-46, 48-47, 48-47)',
      roundFinished: 5,
      scheduledRounds: 5,
      fightDurationMinutes: 25.0,
      sigStrikesLanded: 164,
      sigStrikesAttempted: 288,
      strikeAccuracyPct: 57,
      opponentSigStrikesLanded: 112,
      strikingDefensePct: 61,
      knockdowns: 1,
      takedownsLanded: 1,
      takedownsAttempted: 2,
      takedownDefensePct: 83,
      controlTimeSec: 120,
      groundStrikesLanded: 14,
      submissionAttempts: 0,
      wonWithLesserSigStrikes: false,
    },
  },
  {
    id: 'kape-flw',
    name: 'Manel Kape',
    nickname: 'Starboy',
    weightClass: 'Flyweight (125 lbs)',
    divisionStatus: '#1',
    stance: 'Southpaw',
    reachInches: 68,
    age: 32,
    record: { wins: 23, losses: 7, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 26.8,
      strikeAccuracy: 55,
      strikingDefense: 58,
      koTkoWins: 15,
      knockdownsPerFight: 1.05,
      takedownsPerRound: 0.5,
      controlTimeSecPerRound: 42,
      decisionWins: 3,
      groundStrikesPerRound: 5.4,
      submissionWins: 5,
      submissionDefense: 86,
      doctorStoppageWins: 0,
      takedownDefense: 77,
      takedownAccuracy: 44,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 86,
    },
  },
  {
    id: 'pantoja-flw',
    name: 'Alexandre Pantoja',
    nickname: 'The Cannibal',
    weightClass: 'Flyweight (125 lbs)',
    divisionStatus: '#1',
    stance: 'Orthodox',
    reachInches: 67,
    age: 36,
    record: { wins: 30, losses: 7, draws: 0 },
    archetype: 'Submission Specialist',
    stats: {
      sigStrikesPerRound: 22.1,
      strikeAccuracy: 49,
      strikingDefense: 52,
      koTkoWins: 8,
      knockdownsPerFight: 0.42,
      takedownsPerRound: 1.5,
      controlTimeSecPerRound: 138,
      decisionWins: 10,
      groundStrikesPerRound: 6.9,
      submissionWins: 12,
      submissionDefense: 94,
      doctorStoppageWins: 0,
      takedownDefense: 68,
      takedownAccuracy: 46,
      lesserSigStrikesWins: 6,
      vsSimilarStatsWinPct: 89,
    },
  },
  {
    id: 'royval-flw',
    name: 'Brandon Royval',
    nickname: 'Raw Dawg',
    weightClass: 'Flyweight (125 lbs)',
    divisionStatus: '#3',
    stance: 'Southpaw',
    reachInches: 68,
    age: 34,
    record: { wins: 18, losses: 9, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 24.8,
      strikeAccuracy: 42,
      strikingDefense: 49,
      koTkoWins: 4,
      knockdownsPerFight: 0.48,
      takedownsPerRound: 0.5,
      controlTimeSecPerRound: 55,
      decisionWins: 4,
      groundStrikesPerRound: 5.1,
      submissionWins: 10,
      submissionDefense: 88,
      doctorStoppageWins: 0,
      takedownDefense: 46,
      takedownAccuracy: 65,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 83,
    },
  },
  {
    id: 'moreno-flw',
    name: 'Brandon Moreno',
    nickname: 'The Assassin Baby',
    weightClass: 'Flyweight (125 lbs)',
    divisionStatus: '#8',
    stance: 'Orthodox',
    reachInches: 70,
    age: 32,
    record: { wins: 24, losses: 10, draws: 2 },
    archetype: 'All-Round Hybrid',
    stats: {
      sigStrikesPerRound: 19.6,
      strikeAccuracy: 44,
      strikingDefense: 59,
      koTkoWins: 5,
      knockdownsPerFight: 0.45,
      takedownsPerRound: 1.1,
      controlTimeSecPerRound: 88,
      decisionWins: 8,
      groundStrikesPerRound: 5.2,
      submissionWins: 11,
      submissionDefense: 90,
      doctorStoppageWins: 1,
      takedownDefense: 65,
      takedownAccuracy: 45,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 84,
    },
  },

  // ===========================================================================
  // WOMEN'S FEATHERWEIGHT (145 LBS) - WMMA DIVISION
  // ===========================================================================
  {
    id: 'dumont-wfw',
    name: 'Norma Dumont',
    nickname: 'The Immortal',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: '#4',
    stance: 'Orthodox',
    reachInches: 67,
    age: 36,
    record: { wins: 13, losses: 4, draws: 0 },
    archetype: 'All-Round Hybrid',
    stats: {
      sigStrikesPerRound: 21.5,
      strikeAccuracy: 51,
      strikingDefense: 64,
      koTkoWins: 0,
      knockdownsPerFight: 0.25,
      takedownsPerRound: 1.4,
      controlTimeSecPerRound: 126,
      decisionWins: 11,
      groundStrikesPerRound: 6.8,
      submissionWins: 2,
      submissionDefense: 92,
      doctorStoppageWins: 0,
      takedownDefense: 78,
      takedownAccuracy: 55,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 89,
    },
  },
  {
    id: 'chiasson-wfw',
    name: 'Macy Chiasson',
    nickname: 'TUF 28 Featherweight Winner',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: '#9',
    stance: 'Orthodox',
    reachInches: 72,
    age: 35,
    record: { wins: 11, losses: 6, draws: 0 },
    archetype: 'Pressure Wrestler',
    stats: {
      sigStrikesPerRound: 20.4,
      strikeAccuracy: 48,
      strikingDefense: 49,
      koTkoWins: 4,
      knockdownsPerFight: 0.32,
      takedownsPerRound: 1.6,
      controlTimeSecPerRound: 138,
      decisionWins: 4,
      groundStrikesPerRound: 9.4,
      submissionWins: 3,
      submissionDefense: 86,
      doctorStoppageWins: 1,
      takedownDefense: 64,
      takedownAccuracy: 42,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 85,
    },
  },
  {
    id: 'anderson-wfw',
    name: 'Megan Anderson',
    nickname: 'Aussie Featherweight',
    weightClass: "Women's Featherweight (145 lbs)",
    divisionStatus: '#2',
    stance: 'Orthodox',
    reachInches: 72,
    age: 36,
    record: { wins: 11, losses: 5, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 18.6,
      strikeAccuracy: 47,
      strikingDefense: 51,
      koTkoWins: 6,
      knockdownsPerFight: 0.65,
      takedownsPerRound: 0.5,
      controlTimeSecPerRound: 54,
      decisionWins: 2,
      groundStrikesPerRound: 5.4,
      submissionWins: 3,
      submissionDefense: 78,
      doctorStoppageWins: 1,
      takedownDefense: 54,
      takedownAccuracy: 50,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 81,
    },
  },
  {
    id: 'ysantos-wfw',
    name: 'Yana Santos',
    nickname: 'Foxy',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: '#7',
    stance: 'Orthodox',
    reachInches: 68,
    age: 36,
    record: { wins: 17, losses: 9, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 22.8,
      strikeAccuracy: 54,
      strikingDefense: 53,
      koTkoWins: 7,
      knockdownsPerFight: 0.38,
      takedownsPerRound: 1.3,
      controlTimeSecPerRound: 118,
      decisionWins: 7,
      groundStrikesPerRound: 6.2,
      submissionWins: 1,
      submissionDefense: 82,
      doctorStoppageWins: 0,
      takedownDefense: 56,
      takedownAccuracy: 52,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 80,
    },
  },
  {
    id: 'cchandler-wfw',
    name: 'Chelsea Chandler',
    nickname: 'Stockton Slugger',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: '#14',
    stance: 'Southpaw',
    reachInches: 68,
    age: 32,
    record: { wins: 8, losses: 4, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 21.2,
      strikeAccuracy: 50,
      strikingDefense: 54,
      koTkoWins: 2,
      knockdownsPerFight: 0.45,
      takedownsPerRound: 0.9,
      controlTimeSecPerRound: 82,
      decisionWins: 3,
      groundStrikesPerRound: 5.8,
      submissionWins: 1,
      submissionDefense: 84,
      doctorStoppageWins: 0,
      takedownDefense: 68,
      takedownAccuracy: 44,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 78,
    },
  },
  {
    id: 'jnunes-wfw',
    name: 'Josiane Nunes',
    nickname: 'Josi',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: 'Unranked',
    stance: 'Southpaw',
    reachInches: 67,
    age: 32,
    record: { wins: 10, losses: 4, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 28.4,
      strikeAccuracy: 46,
      strikingDefense: 52,
      koTkoWins: 7,
      knockdownsPerFight: 0.72,
      takedownsPerRound: 0.2,
      controlTimeSecPerRound: 28,
      decisionWins: 3,
      groundStrikesPerRound: 3.4,
      submissionWins: 0,
      submissionDefense: 85,
      doctorStoppageWins: 0,
      takedownDefense: 66,
      takedownAccuracy: 35,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 79,
    },
  },
  {
    id: 'dwolf-wfw',
    name: 'Daniella Wolf',
    nickname: 'USA Boxing Champion',
    weightClass: "Women's Featherweight (145 lbs)",
    divisionStatus: '#6',
    stance: 'Orthodox',
    reachInches: 70,
    age: 42,
    record: { wins: 1, losses: 1, draws: 0 },
    archetype: 'Counter Sniper',
    stats: {
      sigStrikesPerRound: 19.4,
      strikeAccuracy: 49,
      strikingDefense: 56,
      koTkoWins: 0,
      knockdownsPerFight: 0.2,
      takedownsPerRound: 0.4,
      controlTimeSecPerRound: 42,
      decisionWins: 1,
      groundStrikesPerRound: 2.8,
      submissionWins: 0,
      submissionDefense: 80,
      doctorStoppageWins: 0,
      takedownDefense: 62,
      takedownAccuracy: 40,
      lesserSigStrikesWins: 0,
      vsSimilarStatsWinPct: 74,
    },
  },

  // ===========================================================================
  // WOMEN'S BANTAMWEIGHT (135 LBS) — Present Day Oct 2026: Champion Kayla Harrison
  // ===========================================================================
  {
    id: 'harrison-wbw',
    name: 'Kayla Harrison',
    nickname: 'Two-Time Olympic Gold Judo',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: 'C',
    stance: 'Southpaw',
    reachInches: 66,
    age: 36,
    record: { wins: 19, losses: 1, draws: 0 },
    archetype: 'Pressure Wrestler',
    stats: {
      sigStrikesPerRound: 25.4,
      strikeAccuracy: 61,
      strikingDefense: 63,
      koTkoWins: 6,
      knockdownsPerFight: 0.35,
      takedownsPerRound: 2.6,
      controlTimeSecPerRound: 198,
      decisionWins: 5,
      groundStrikesPerRound: 14.8,
      submissionWins: 8,
      submissionDefense: 98,
      doctorStoppageWins: 0,
      takedownDefense: 95,
      takedownAccuracy: 64,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 95,
      totalWeightCutLbs: 21.5,
    },
    previousFight: {
      event: 'UFC 316: Pena vs. Harrison',
      opponent: 'Julianna Pena',
      result: 'Win',
      method: 'Submission (Kimura)',
      roundFinished: 2,
      scheduledRounds: 5,
      fightDurationMinutes: 8.92,
      sigStrikesLanded: 48,
      sigStrikesAttempted: 76,
      strikeAccuracyPct: 63,
      opponentSigStrikesLanded: 19,
      strikingDefensePct: 66,
      knockdowns: 0,
      takedownsLanded: 3,
      takedownsAttempted: 4,
      takedownDefensePct: 100,
      controlTimeSec: 368,
      groundStrikesLanded: 34,
      submissionAttempts: 2,
      wonWithLesserSigStrikes: false,
    },
  },
  {
    id: 'pena-wbw',
    name: 'Julianna Pena',
    nickname: 'The Venezuelan Vixen',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: '#1',
    stance: 'Orthodox',
    reachInches: 69,
    age: 37,
    record: { wins: 13, losses: 6, draws: 0 },
    archetype: 'Pressure Wrestler',
    stats: {
      sigStrikesPerRound: 17.4,
      strikeAccuracy: 47,
      strikingDefense: 52,
      koTkoWins: 3,
      knockdownsPerFight: 0.15,
      takedownsPerRound: 1.4,
      controlTimeSecPerRound: 132,
      decisionWins: 4,
      groundStrikesPerRound: 7.8,
      submissionWins: 6,
      submissionDefense: 86,
      doctorStoppageWins: 0,
      takedownDefense: 42,
      takedownAccuracy: 53,
      lesserSigStrikesWins: 4,
      vsSimilarStatsWinPct: 83,
    },
  },
  {
    id: 'pennington-wbw',
    name: 'Raquel Pennington',
    nickname: 'Rocky',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: '#4',
    stance: 'Orthodox',
    reachInches: 67.5,
    age: 38,
    record: { wins: 16, losses: 10, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 21.8,
      strikeAccuracy: 50,
      strikingDefense: 59,
      koTkoWins: 1,
      knockdownsPerFight: 0.22,
      takedownsPerRound: 0.6,
      controlTimeSecPerRound: 94,
      decisionWins: 11,
      groundStrikesPerRound: 4.5,
      submissionWins: 4,
      submissionDefense: 84,
      doctorStoppageWins: 0,
      takedownDefense: 64,
      takedownAccuracy: 28,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 79,
    },
  },
  {
    id: 'vieira-wbw',
    name: 'Ketlen Vieira',
    nickname: 'Fenomeno',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: '#5',
    stance: 'Orthodox',
    reachInches: 68,
    age: 35,
    record: { wins: 16, losses: 5, draws: 0 },
    archetype: 'All-Round Hybrid',
    stats: {
      sigStrikesPerRound: 19.2,
      strikeAccuracy: 44,
      strikingDefense: 56,
      koTkoWins: 2,
      knockdownsPerFight: 0.15,
      takedownsPerRound: 1.2,
      controlTimeSecPerRound: 104,
      decisionWins: 10,
      groundStrikesPerRound: 5.2,
      submissionWins: 4,
      submissionDefense: 90,
      doctorStoppageWins: 0,
      takedownDefense: 92,
      takedownAccuracy: 48,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 81,
    },
  },
  {
    id: 'nunes-wbw',
    name: 'Amanda Nunes',
    nickname: 'The Lioness',
    weightClass: "Women's Bantamweight (135 lbs)",
    isRetired: true,
    retiredDate: 'June 10, 2023',
    divisionStatus: 'Contender',
    stance: 'Orthodox',
    reachInches: 69,
    age: 38,
    record: { wins: 23, losses: 5, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 22.8,
      strikeAccuracy: 51,
      strikingDefense: 57,
      koTkoWins: 13,
      knockdownsPerFight: 0.95,
      takedownsPerRound: 1.4,
      controlTimeSecPerRound: 118,
      decisionWins: 6,
      groundStrikesPerRound: 8.6,
      submissionWins: 4,
      submissionDefense: 90,
      doctorStoppageWins: 0,
      takedownDefense: 82,
      takedownAccuracy: 54,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 92,
    },
  },
  {
    id: 'buenosilva-wbw',
    name: 'Mayra Bueno Silva',
    nickname: 'Sheetara',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: '#2',
    stance: 'Orthodox',
    reachInches: 66.5,
    age: 35,
    record: { wins: 10, losses: 7, draws: 1, noContests: 1 },
    archetype: 'Submission Specialist',
    stats: {
      sigStrikesPerRound: 21.4,
      strikeAccuracy: 54,
      strikingDefense: 56,
      koTkoWins: 1,
      knockdownsPerFight: 0.25,
      takedownsPerRound: 0.8,
      controlTimeSecPerRound: 86,
      decisionWins: 2,
      groundStrikesPerRound: 5.2,
      submissionWins: 7,
      submissionDefense: 92,
      doctorStoppageWins: 0,
      takedownDefense: 68,
      takedownAccuracy: 44,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 82,
      noContestCount: 1,
    },
  },
  {
    id: 'aldana-wbw',
    name: 'Irene Aldana',
    nickname: 'Robles',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: '#3',
    stance: 'Orthodox',
    reachInches: 68.5,
    age: 38,
    record: { wins: 15, losses: 8, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 27.2,
      strikeAccuracy: 47,
      strikingDefense: 59,
      koTkoWins: 8,
      knockdownsPerFight: 0.58,
      takedownsPerRound: 0.3,
      controlTimeSecPerRound: 34,
      decisionWins: 4,
      groundStrikesPerRound: 4.1,
      submissionWins: 3,
      submissionDefense: 86,
      doctorStoppageWins: 0,
      takedownDefense: 76,
      takedownAccuracy: 50,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 81,
    },
  },
  {
    id: 'rosa-wbw',
    name: 'Karol Rosa',
    nickname: 'Karol',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: '#6',
    stance: 'Orthodox',
    reachInches: 67,
    age: 31,
    record: { wins: 19, losses: 8, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 29.1,
      strikeAccuracy: 50,
      strikingDefense: 55,
      koTkoWins: 4,
      knockdownsPerFight: 0.25,
      takedownsPerRound: 1.1,
      controlTimeSecPerRound: 76,
      decisionWins: 12,
      groundStrikesPerRound: 4.8,
      submissionWins: 2,
      submissionDefense: 88,
      doctorStoppageWins: 0,
      takedownDefense: 68,
      takedownAccuracy: 46,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 80,
    },
  },
  {
    id: 'cavalcanti-wbw',
    name: 'Jacqueline Cavalcanti',
    nickname: 'The Nightmare',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: '#7',
    stance: 'Orthodox',
    reachInches: 70,
    age: 29,
    record: { wins: 10, losses: 2, draws: 0 },
    archetype: 'Counter Sniper',
    stats: {
      sigStrikesPerRound: 28.6,
      strikeAccuracy: 53,
      strikingDefense: 65,
      koTkoWins: 3,
      knockdownsPerFight: 0.42,
      takedownsPerRound: 0.4,
      controlTimeSecPerRound: 32,
      decisionWins: 6,
      groundStrikesPerRound: 3.6,
      submissionWins: 0,
      submissionDefense: 90,
      doctorStoppageWins: 0,
      takedownDefense: 88,
      takedownAccuracy: 50,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 86,
    },
  },
  {
    id: 'aperez-wbw',
    name: 'Ailin Perez',
    nickname: 'Fiona',
    weightClass: "Women's Bantamweight (135 lbs)",
    divisionStatus: '#8',
    stance: 'Switch',
    reachInches: 66,
    age: 31,
    record: { wins: 14, losses: 2, draws: 0 },
    archetype: 'Pressure Wrestler',
    stats: {
      sigStrikesPerRound: 20.8,
      strikeAccuracy: 52,
      strikingDefense: 58,
      koTkoWins: 4,
      knockdownsPerFight: 0.3,
      takedownsPerRound: 2.8,
      controlTimeSecPerRound: 174,
      decisionWins: 6,
      groundStrikesPerRound: 9.2,
      submissionWins: 2,
      submissionDefense: 90,
      doctorStoppageWins: 0,
      takedownDefense: 82,
      takedownAccuracy: 56,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 85,
    },
  },

  // ===========================================================================
  // WOMEN'S FLYWEIGHT (125 LBS) — Present Day Oct 2026: Champion Natalia Silva
  // ===========================================================================
  {
    id: 'silva-wflw',
    name: 'Natalia Silva',
    nickname: 'Brazilian Taekwondo Specialist',
    weightClass: "Women's Flyweight (125 lbs)",
    divisionStatus: 'C',
    stance: 'Southpaw',
    reachInches: 65,
    age: 29,
    record: { wins: 21, losses: 5, draws: 1 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 28.6,
      strikeAccuracy: 52,
      strikingDefense: 67,
      koTkoWins: 5,
      knockdownsPerFight: 0.55,
      takedownsPerRound: 0.8,
      controlTimeSecPerRound: 54,
      decisionWins: 9,
      groundStrikesPerRound: 4.6,
      submissionWins: 7,
      submissionDefense: 94,
      doctorStoppageWins: 0,
      takedownDefense: 92,
      takedownAccuracy: 45,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 93,
    },
    previousFight: {
      event: 'UFC 332: Silva vs. Wang',
      opponent: 'Wang Cong',
      result: 'Win',
      method: 'Unanimous Decision (49-46, 49-46, 50-45)',
      roundFinished: 5,
      scheduledRounds: 5,
      fightDurationMinutes: 25.0,
      sigStrikesLanded: 128,
      sigStrikesAttempted: 242,
      strikeAccuracyPct: 53,
      opponentSigStrikesLanded: 79,
      strikingDefensePct: 67,
      knockdowns: 0,
      takedownsLanded: 2,
      takedownsAttempted: 4,
      takedownDefensePct: 100,
      controlTimeSec: 185,
      groundStrikesLanded: 12,
      submissionAttempts: 1,
      wonWithLesserSigStrikes: false,
    },
  },
  {
    id: 'shevchenko-wflw',
    name: 'Valentina Shevchenko',
    nickname: 'Bullet',
    weightClass: "Women's Flyweight (125 lbs)",
    divisionStatus: '#1',
    stance: 'Southpaw',
    reachInches: 66.5,
    age: 38,
    record: { wins: 26, losses: 4, draws: 1 },
    archetype: 'All-Round Hybrid',
    stats: {
      sigStrikesPerRound: 17.8,
      strikeAccuracy: 53,
      strikingDefense: 64,
      koTkoWins: 8,
      knockdownsPerFight: 0.38,
      takedownsPerRound: 1.9,
      controlTimeSecPerRound: 162,
      decisionWins: 11,
      groundStrikesPerRound: 8.4,
      submissionWins: 7,
      submissionDefense: 90,
      doctorStoppageWins: 0,
      takedownDefense: 72,
      takedownAccuracy: 64,
      lesserSigStrikesWins: 4,
      vsSimilarStatsWinPct: 92,
    },
  },
  {
    id: 'grasso-wflw',
    name: 'Alexa Grasso',
    nickname: 'Mexican Boxing Technician',
    weightClass: "Women's Flyweight (125 lbs)",
    divisionStatus: '#2',
    stance: 'Orthodox',
    reachInches: 66,
    age: 33,
    record: { wins: 18, losses: 5, draws: 1 },
    archetype: 'Counter Sniper',
    stats: {
      sigStrikesPerRound: 22.4,
      strikeAccuracy: 44,
      strikingDefense: 58,
      koTkoWins: 5,
      knockdownsPerFight: 0.35,
      takedownsPerRound: 0.3,
      controlTimeSecPerRound: 42,
      decisionWins: 11,
      groundStrikesPerRound: 3.8,
      submissionWins: 2,
      submissionDefense: 88,
      doctorStoppageWins: 0,
      takedownDefense: 58,
      takedownAccuracy: 42,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 83,
    },
  },
  {
    id: 'fiorot-wflw',
    name: 'Manon Fiorot',
    nickname: 'The Beast',
    weightClass: "Women's Flyweight (125 lbs)",
    divisionStatus: '#3',
    stance: 'Southpaw',
    reachInches: 65,
    age: 36,
    record: { wins: 13, losses: 3, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 31.2,
      strikeAccuracy: 42,
      strikingDefense: 68,
      koTkoWins: 7,
      knockdownsPerFight: 0.32,
      takedownsPerRound: 0.8,
      controlTimeSecPerRound: 62,
      decisionWins: 6,
      groundStrikesPerRound: 5.4,
      submissionWins: 0,
      submissionDefense: 95,
      doctorStoppageWins: 0,
      takedownDefense: 93,
      takedownAccuracy: 45,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 89,
    },
  },
  {
    id: 'blanchfield-wflw',
    name: 'Erin Blanchfield',
    nickname: 'Cold Blooded',
    weightClass: "Women's Flyweight (125 lbs)",
    divisionStatus: '#4',
    stance: 'Orthodox',
    reachInches: 66,
    age: 27,
    record: { wins: 14, losses: 3, draws: 0 },
    archetype: 'Submission Specialist',
    stats: {
      sigStrikesPerRound: 26.8,
      strikeAccuracy: 46,
      strikingDefense: 58,
      koTkoWins: 2,
      knockdownsPerFight: 0.15,
      takedownsPerRound: 1.9,
      controlTimeSecPerRound: 145,
      decisionWins: 7,
      groundStrikesPerRound: 9.8,
      submissionWins: 5,
      submissionDefense: 96,
      doctorStoppageWins: 0,
      takedownDefense: 82,
      takedownAccuracy: 38,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 87,
    },
  },
  {
    id: 'namajunas-wflw',
    name: 'Rose Namajunas',
    nickname: 'Thug Rose',
    weightClass: "Women's Flyweight (125 lbs)",
    divisionStatus: '#5',
    stance: 'Orthodox',
    reachInches: 65,
    age: 34,
    record: { wins: 15, losses: 8, draws: 0 },
    archetype: 'Counter Sniper',
    stats: {
      sigStrikesPerRound: 20.5,
      strikeAccuracy: 43,
      strikingDefense: 62,
      koTkoWins: 2,
      knockdownsPerFight: 0.45,
      takedownsPerRound: 1.1,
      controlTimeSecPerRound: 78,
      decisionWins: 7,
      groundStrikesPerRound: 4.2,
      submissionWins: 6,
      submissionDefense: 88,
      doctorStoppageWins: 0,
      takedownDefense: 61,
      takedownAccuracy: 49,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 84,
    },
  },
  {
    id: 'barber-wflw',
    name: 'Maycee Barber',
    nickname: 'The Future',
    weightClass: "Women's Flyweight (125 lbs)",
    divisionStatus: '#6',
    stance: 'Switch',
    reachInches: 65,
    age: 28,
    record: { wins: 15, losses: 3, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 25.4,
      strikeAccuracy: 51,
      strikingDefense: 55,
      koTkoWins: 6,
      knockdownsPerFight: 0.42,
      takedownsPerRound: 1.2,
      controlTimeSecPerRound: 88,
      decisionWins: 7,
      groundStrikesPerRound: 8.6,
      submissionWins: 2,
      submissionDefense: 88,
      doctorStoppageWins: 1,
      takedownDefense: 74,
      takedownAccuracy: 44,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 85,
    },
  },
  {
    id: 'cerminara-wflw',
    name: 'Katlyn Cerminara',
    nickname: 'Blonde Fighter',
    weightClass: "Women's Flyweight (125 lbs)",
    divisionStatus: '#8',
    stance: 'Orthodox',
    reachInches: 68,
    age: 37,
    record: { wins: 19, losses: 6, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 24.8,
      strikeAccuracy: 41,
      strikingDefense: 63,
      koTkoWins: 2,
      knockdownsPerFight: 0.15,
      takedownsPerRound: 0.4,
      controlTimeSecPerRound: 42,
      decisionWins: 15,
      groundStrikesPerRound: 2.8,
      submissionWins: 2,
      submissionDefense: 84,
      doctorStoppageWins: 0,
      takedownDefense: 62,
      takedownAccuracy: 38,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 81,
    },
  },
  {
    id: 'cortez-wflw',
    name: 'Tracy Cortez',
    nickname: 'Tracy',
    weightClass: "Women's Flyweight (125 lbs)",
    divisionStatus: '#9',
    stance: 'Orthodox',
    reachInches: 65.5,
    age: 32,
    record: { wins: 12, losses: 4, draws: 0 },
    archetype: 'Pressure Wrestler',
    stats: {
      sigStrikesPerRound: 19.8,
      strikeAccuracy: 52,
      strikingDefense: 59,
      koTkoWins: 1,
      knockdownsPerFight: 0.2,
      takedownsPerRound: 2.1,
      controlTimeSecPerRound: 148,
      decisionWins: 10,
      groundStrikesPerRound: 6.4,
      submissionWins: 1,
      submissionDefense: 92,
      doctorStoppageWins: 0,
      takedownDefense: 78,
      takedownAccuracy: 48,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 83,
    },
  },
  {
    id: 'jasudavicius-wflw',
    name: 'Jasmine Jasudavicius',
    nickname: 'Canadian Grinder',
    weightClass: "Women's Flyweight (125 lbs)",
    divisionStatus: '#10',
    stance: 'Orthodox',
    reachInches: 68,
    age: 37,
    record: { wins: 16, losses: 4, draws: 0 },
    archetype: 'Cardio Grinder',
    stats: {
      sigStrikesPerRound: 22.6,
      strikeAccuracy: 49,
      strikingDefense: 56,
      koTkoWins: 2,
      knockdownsPerFight: 0.22,
      takedownsPerRound: 2.3,
      controlTimeSecPerRound: 164,
      decisionWins: 8,
      groundStrikesPerRound: 8.8,
      submissionWins: 3,
      submissionDefense: 90,
      doctorStoppageWins: 0,
      takedownDefense: 76,
      takedownAccuracy: 47,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 84,
    },
  },
  {
    id: 'ksilva-wflw',
    name: 'Karine Silva',
    nickname: 'Killer',
    weightClass: "Women's Flyweight (125 lbs)",
    divisionStatus: '#11',
    stance: 'Orthodox',
    reachInches: 67,
    age: 32,
    record: { wins: 19, losses: 7, draws: 0 },
    archetype: 'Submission Specialist',
    stats: {
      sigStrikesPerRound: 18.4,
      strikeAccuracy: 48,
      strikingDefense: 54,
      koTkoWins: 9,
      knockdownsPerFight: 0.65,
      takedownsPerRound: 1.7,
      controlTimeSecPerRound: 118,
      decisionWins: 2,
      groundStrikesPerRound: 6.8,
      submissionWins: 8,
      submissionDefense: 88,
      doctorStoppageWins: 0,
      takedownDefense: 66,
      takedownAccuracy: 52,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 82,
    },
  },
  {
    id: 'wangcong-wflw',
    name: 'Wang Cong',
    nickname: 'The Joker',
    weightClass: "Women's Flyweight (125 lbs)",
    divisionStatus: '#12',
    stance: 'Southpaw',
    reachInches: 66.5,
    age: 34,
    record: { wins: 10, losses: 2, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 29.8,
      strikeAccuracy: 58,
      strikingDefense: 61,
      koTkoWins: 3,
      knockdownsPerFight: 0.78,
      takedownsPerRound: 0.5,
      controlTimeSecPerRound: 38,
      decisionWins: 3,
      groundStrikesPerRound: 4.2,
      submissionWins: 2,
      submissionDefense: 86,
      doctorStoppageWins: 0,
      takedownDefense: 84,
      takedownAccuracy: 50,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 85,
    },
  },

  // ===========================================================================
  // WOMEN'S STRAWWEIGHT (115 LBS) — Present Day Oct 2026: Champion Mackenzie Dern
  // ===========================================================================
  {
    id: 'dern-wsw',
    name: 'Mackenzie Dern',
    nickname: 'ADCC & World Jiu-Jitsu Champion',
    weightClass: "Women's Strawweight (115 lbs)",
    divisionStatus: 'C',
    stance: 'Orthodox',
    reachInches: 63,
    age: 33,
    record: { wins: 17, losses: 5, draws: 0 },
    archetype: 'Submission Specialist',
    stats: {
      sigStrikesPerRound: 19.6,
      strikeAccuracy: 44,
      strikingDefense: 54,
      koTkoWins: 0,
      knockdownsPerFight: 0.22,
      takedownsPerRound: 1.4,
      controlTimeSecPerRound: 162,
      decisionWins: 9,
      groundStrikesPerRound: 8.6,
      submissionWins: 8,
      submissionDefense: 98,
      doctorStoppageWins: 0,
      takedownDefense: 64,
      takedownAccuracy: 42,
      lesserSigStrikesWins: 5,
      vsSimilarStatsWinPct: 91,
    },
    previousFight: {
      event: 'UFC 330: Makhachev vs. Machado Garry',
      opponent: 'Gillian Robertson',
      result: 'Win',
      method: 'Submission (Armbar)',
      roundFinished: 3,
      scheduledRounds: 5,
      fightDurationMinutes: 13.4,
      sigStrikesLanded: 49,
      sigStrikesAttempted: 102,
      strikeAccuracyPct: 48,
      opponentSigStrikesLanded: 38,
      strikingDefensePct: 58,
      knockdowns: 0,
      takedownsLanded: 2,
      takedownsAttempted: 4,
      takedownDefensePct: 75,
      controlTimeSec: 342,
      groundStrikesLanded: 24,
      submissionAttempts: 3,
      wonWithLesserSigStrikes: false,
    },
  },
  {
    id: 'weili-wsw',
    name: 'Zhang Weili',
    nickname: 'Magnum',
    weightClass: "Women's Strawweight (115 lbs)",
    divisionStatus: '#1',
    stance: 'Switch',
    reachInches: 63,
    age: 37,
    record: { wins: 26, losses: 4, draws: 0 },
    archetype: 'All-Round Hybrid',
    stats: {
      sigStrikesPerRound: 29.4,
      strikeAccuracy: 53,
      strikingDefense: 54,
      koTkoWins: 11,
      knockdownsPerFight: 0.68,
      takedownsPerRound: 1.6,
      controlTimeSecPerRound: 146,
      decisionWins: 7,
      groundStrikesPerRound: 11.8,
      submissionWins: 8,
      submissionDefense: 92,
      doctorStoppageWins: 0,
      takedownDefense: 72,
      takedownAccuracy: 46,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 93,
    },
  },
  {
    id: 'jandiroba-wsw',
    name: 'Virna Jandiroba',
    nickname: 'Carcara',
    weightClass: "Women's Strawweight (115 lbs)",
    divisionStatus: '#2',
    stance: 'Orthodox',
    reachInches: 64,
    age: 38,
    record: { wins: 23, losses: 4, draws: 0 },
    archetype: 'Submission Specialist',
    stats: {
      sigStrikesPerRound: 15.8,
      strikeAccuracy: 45,
      strikingDefense: 56,
      koTkoWins: 1,
      knockdownsPerFight: 0.12,
      takedownsPerRound: 2.2,
      controlTimeSecPerRound: 168,
      decisionWins: 8,
      groundStrikesPerRound: 6.4,
      submissionWins: 14,
      submissionDefense: 95,
      doctorStoppageWins: 0,
      takedownDefense: 74,
      takedownAccuracy: 42,
      lesserSigStrikesWins: 5,
      vsSimilarStatsWinPct: 88,
    },
  },
  {
    id: 'suarez-wsw',
    name: 'Tatiana Suarez',
    nickname: 'Wrestling Specialist',
    weightClass: "Women's Strawweight (115 lbs)",
    divisionStatus: '#3',
    stance: 'Southpaw',
    reachInches: 66,
    age: 35,
    record: { wins: 13, losses: 1, draws: 0 },
    archetype: 'Pressure Wrestler',
    stats: {
      sigStrikesPerRound: 21.6,
      strikeAccuracy: 62,
      strikingDefense: 52,
      koTkoWins: 2,
      knockdownsPerFight: 0.15,
      takedownsPerRound: 3.1,
      controlTimeSecPerRound: 198,
      decisionWins: 4,
      groundStrikesPerRound: 13.4,
      submissionWins: 7,
      submissionDefense: 98,
      doctorStoppageWins: 0,
      takedownDefense: 100,
      takedownAccuracy: 62,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 91,
    },
  },
  {
    id: 'xiaonan-wsw',
    name: 'Yan Xiaonan',
    nickname: 'Fury',
    weightClass: "Women's Strawweight (115 lbs)",
    divisionStatus: '#4',
    stance: 'Orthodox',
    reachInches: 63,
    age: 37,
    record: { wins: 19, losses: 6, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 26.8,
      strikeAccuracy: 44,
      strikingDefense: 60,
      koTkoWins: 8,
      knockdownsPerFight: 0.45,
      takedownsPerRound: 0.5,
      controlTimeSecPerRound: 38,
      decisionWins: 10,
      groundStrikesPerRound: 3.4,
      submissionWins: 1,
      submissionDefense: 82,
      doctorStoppageWins: 0,
      takedownDefense: 68,
      takedownAccuracy: 55,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 81,
    },
  },
  {
    id: 'lemos-wsw',
    name: 'Amanda Lemos',
    nickname: 'Amandinha',
    weightClass: "Women's Strawweight (115 lbs)",
    divisionStatus: '#5',
    stance: 'Southpaw',
    reachInches: 65,
    age: 39,
    record: { wins: 15, losses: 7, draws: 1 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 18.4,
      strikeAccuracy: 54,
      strikingDefense: 46,
      koTkoWins: 8,
      knockdownsPerFight: 0.92,
      takedownsPerRound: 0.5,
      controlTimeSecPerRound: 54,
      decisionWins: 4,
      groundStrikesPerRound: 4.8,
      submissionWins: 3,
      submissionDefense: 80,
      doctorStoppageWins: 0,
      takedownDefense: 58,
      takedownAccuracy: 55,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 82,
    },
  },
  {
    id: 'andrade-wsw',
    name: 'Jessica Andrade',
    nickname: 'Bate Estaca',
    weightClass: "Women's Strawweight (115 lbs)",
    divisionStatus: '#6',
    stance: 'Orthodox',
    reachInches: 62,
    age: 35,
    record: { wins: 26, losses: 15, draws: 0 },
    archetype: 'Knockout Artist',
    stats: {
      sigStrikesPerRound: 31.2,
      strikeAccuracy: 51,
      strikingDefense: 53,
      koTkoWins: 10,
      knockdownsPerFight: 0.75,
      takedownsPerRound: 1.8,
      controlTimeSecPerRound: 98,
      decisionWins: 8,
      groundStrikesPerRound: 7.4,
      submissionWins: 8,
      submissionDefense: 84,
      doctorStoppageWins: 0,
      takedownDefense: 73,
      takedownAccuracy: 54,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 83,
    },
  },
  {
    id: 'mrodriguez-wsw',
    name: 'Marina Rodriguez',
    nickname: 'Muay Thai Sniper',
    weightClass: "Women's Strawweight (115 lbs)",
    divisionStatus: '#7',
    stance: 'Orthodox',
    reachInches: 65,
    age: 39,
    record: { wins: 17, losses: 6, draws: 2 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 24.6,
      strikeAccuracy: 48,
      strikingDefense: 57,
      koTkoWins: 7,
      knockdownsPerFight: 0.42,
      takedownsPerRound: 0.3,
      controlTimeSecPerRound: 36,
      decisionWins: 9,
      groundStrikesPerRound: 4.2,
      submissionWins: 1,
      submissionDefense: 86,
      doctorStoppageWins: 0,
      takedownDefense: 65,
      takedownAccuracy: 42,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 80,
    },
  },
  {
    id: 'godinez-wsw',
    name: 'Loopy Godinez',
    nickname: 'Loopy',
    weightClass: "Women's Strawweight (115 lbs)",
    divisionStatus: '#8',
    stance: 'Orthodox',
    reachInches: 61,
    age: 33,
    record: { wins: 15, losses: 6, draws: 0 },
    archetype: 'Pressure Wrestler',
    stats: {
      sigStrikesPerRound: 22.8,
      strikeAccuracy: 51,
      strikingDefense: 61,
      koTkoWins: 1,
      knockdownsPerFight: 0.2,
      takedownsPerRound: 2.6,
      controlTimeSecPerRound: 152,
      decisionWins: 8,
      groundStrikesPerRound: 6.8,
      submissionWins: 4,
      submissionDefense: 92,
      doctorStoppageWins: 0,
      takedownDefense: 82,
      takedownAccuracy: 48,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 83,
    },
  },
  {
    id: 'ricci-wsw',
    name: 'Tabatha Ricci',
    nickname: 'Baby Shark',
    weightClass: "Women's Strawweight (115 lbs)",
    divisionStatus: '#9',
    stance: 'Orthodox',
    reachInches: 61,
    age: 31,
    record: { wins: 12, losses: 5, draws: 0 },
    archetype: 'Control Grappler',
    stats: {
      sigStrikesPerRound: 21.4,
      strikeAccuracy: 47,
      strikingDefense: 60,
      koTkoWins: 1,
      knockdownsPerFight: 0.15,
      takedownsPerRound: 2.4,
      controlTimeSecPerRound: 146,
      decisionWins: 8,
      groundStrikesPerRound: 6.2,
      submissionWins: 3,
      submissionDefense: 94,
      doctorStoppageWins: 0,
      takedownDefense: 78,
      takedownAccuracy: 45,
      lesserSigStrikesWins: 3,
      vsSimilarStatsWinPct: 82,
    },
  },
  {
    id: 'grobertson-wsw',
    name: 'Gillian Robertson',
    nickname: 'The Savage',
    weightClass: "Women's Strawweight (115 lbs)",
    divisionStatus: '#10',
    stance: 'Orthodox',
    reachInches: 63,
    age: 31,
    record: { wins: 17, losses: 9, draws: 0 },
    archetype: 'Submission Specialist',
    stats: {
      sigStrikesPerRound: 16.4,
      strikeAccuracy: 49,
      strikingDefense: 54,
      koTkoWins: 2,
      knockdownsPerFight: 0.12,
      takedownsPerRound: 2.5,
      controlTimeSecPerRound: 166,
      decisionWins: 3,
      groundStrikesPerRound: 7.8,
      submissionWins: 10,
      submissionDefense: 88,
      doctorStoppageWins: 0,
      takedownDefense: 56,
      takedownAccuracy: 46,
      lesserSigStrikesWins: 4,
      vsSimilarStatsWinPct: 81,
    },
  },
  {
    id: 'lucindo-wsw',
    name: 'Iasmin Lucindo',
    nickname: 'Brazilian Phenom',
    weightClass: "Women's Strawweight (115 lbs)",
    divisionStatus: '#11',
    stance: 'Orthodox',
    reachInches: 66,
    age: 24,
    record: { wins: 19, losses: 6, draws: 0 },
    archetype: 'All-Round Hybrid',
    stats: {
      sigStrikesPerRound: 23.6,
      strikeAccuracy: 49,
      strikingDefense: 59,
      koTkoWins: 8,
      knockdownsPerFight: 0.52,
      takedownsPerRound: 1.5,
      controlTimeSecPerRound: 96,
      decisionWins: 7,
      groundStrikesPerRound: 5.8,
      submissionWins: 3,
      submissionDefense: 88,
      doctorStoppageWins: 0,
      takedownDefense: 74,
      takedownAccuracy: 52,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 84,
    },
  },
  {
    id: 'ahill-wsw',
    name: 'Angela Hill',
    nickname: 'Overkill',
    weightClass: "Women's Strawweight (115 lbs)",
    divisionStatus: '#12',
    stance: 'Orthodox',
    reachInches: 64.5,
    age: 41,
    record: { wins: 19, losses: 16, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 27.8,
      strikeAccuracy: 50,
      strikingDefense: 62,
      koTkoWins: 5,
      knockdownsPerFight: 0.32,
      takedownsPerRound: 0.6,
      controlTimeSecPerRound: 48,
      decisionWins: 12,
      groundStrikesPerRound: 3.6,
      submissionWins: 1,
      submissionDefense: 86,
      doctorStoppageWins: 1,
      takedownDefense: 77,
      takedownAccuracy: 38,
      lesserSigStrikesWins: 2,
      vsSimilarStatsWinPct: 78,
    },
  },
  {
    id: 'jedrzejczyk-wsw',
    name: 'Joanna Jedrzejczyk',
    nickname: 'Joanna Champion',
    weightClass: "Women's Strawweight (115 lbs)",
    isRetired: true,
    retiredDate: 'June 11, 2022',
    divisionStatus: 'Contender',
    stance: 'Orthodox',
    reachInches: 65.5,
    age: 39,
    record: { wins: 16, losses: 5, draws: 0 },
    archetype: 'Volume Striker',
    stats: {
      sigStrikesPerRound: 32.8,
      strikeAccuracy: 49,
      strikingDefense: 62,
      koTkoWins: 4,
      knockdownsPerFight: 0.42,
      takedownsPerRound: 0.3,
      controlTimeSecPerRound: 28,
      decisionWins: 11,
      groundStrikesPerRound: 3.2,
      submissionWins: 1,
      submissionDefense: 88,
      doctorStoppageWins: 1,
      takedownDefense: 82,
      takedownAccuracy: 60,
      lesserSigStrikesWins: 1,
      vsSimilarStatsWinPct: 88,
    },
  },
];

const BASE_COMBINED_ROSTER: FighterProfile[] = [
  ...RAW_FIGHTER_ROSTER,
  ...EXTENDED_UFC_ROSTER,
].filter((f) => !f.isRetired && !isRetiredOrInactiveName(f.name));

const existingFighterKeys = new Set<string>(
  BASE_COMBINED_ROSTER.map((f) => normalizeFighterNameKey(f.name))
);

export const FIGHTER_ROSTER: FighterProfile[] = (() => {
  const enriched = [
    ...BASE_COMBINED_ROSTER,
    ...buildRemainingUfcAthletes(existingFighterKeys),
  ]
    .filter((f) => !f.isRetired && !isRetiredOrInactiveName(f.name))
    .map(enrichFighterProfile)
    .filter((f) => Boolean(f.imageUrl) && !f.isRetired);

  const seenNames = new Set<string>();
  const deduped: FighterProfile[] = [];
  for (const f of enriched) {
    const key = normalizeFighterNameKey(f.name);
    if (seenNames.has(key)) continue;
    seenNames.add(key);
    deduped.push(f);

    const rankingEntry = UFC_OFFICIAL_RANKINGS_MAP.get(key);
    if (rankingEntry?.secondaryMetaRanking) {
      deduped.push({
        ...f,
        id: `${f.id}-meta-${rankingEntry.secondaryMetaRanking.weightClass.split(' ')[0].toLowerCase()}`,
        weightClass: rankingEntry.secondaryMetaRanking.weightClass,
        divisionStatus: rankingEntry.secondaryMetaRanking.divisionStatus,
        belt: false,
      });
    }
  }
  deduped.sort((a, b) => {
    const rankDiff =
      getDivisionRankSortOrder(a.divisionStatus, a.belt) -
      getDivisionRankSortOrder(b.divisionStatus, b.belt);
    if (rankDiff !== 0) return rankDiff;
    return a.name.localeCompare(b.name);
  });
  return deduped;
})();
