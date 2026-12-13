import {
  FIGHTER_ROSTER,
  METRIC_DEFINITIONS,
  formatSecondsToMMSS,
  isParameterWithinParityThreshold,
} from '../data/fighters';
import { getP4pSignificanceScore } from '../data/ufcOfficialRankings';
import {
  CategoryWeights,
  CommonOpponentComparison,
  FighterProfile,
  FighterStats16,
  FightPredictionResult,
  MetricContribution,
  MonteCarloRunSummary,
  PeerMatchupComparison,
  RoundProjection,
  StylisticDynamicInfo,
} from '../types/mma';

export const STRIKER_ARCHETYPES = [
  'Volume Striker',
  'Knockout Artist',
  'Counter Sniper',
  'Precision Sniper',
  'Counter Striker',
] as const;

export const WRESTLER_ARCHETYPES = [
  'Pressure Wrestler',
  'Control Grappler',
] as const;

/**
 * Returns true if the fighter is primarily a striker
 */
export function isFighterStriker(fighter: FighterProfile): boolean {
  if (STRIKER_ARCHETYPES.some((a) => a === fighter.archetype)) {
    return true;
  }
  if (
    fighter.archetype !== 'Pressure Wrestler' &&
    fighter.archetype !== 'Control Grappler' &&
    fighter.archetype !== 'Submission Specialist'
  ) {
    const tdPerFight = (fighter.stats.takedownsPerRound ?? 0) * 3;
    if (tdPerFight < 2.5 && (fighter.stats.sigStrikesPerRound ?? 0) >= 12) {
      return true;
    }
  }
  return false;
}

/**
 * Returns true if the fighter is primarily a wrestler / wrestling-dominant grappler
 */
export function isFighterWrestler(fighter: FighterProfile): boolean {
  if (WRESTLER_ARCHETYPES.some((a) => a === fighter.archetype)) {
    return true;
  }
  const tdPerFight = (fighter.stats.takedownsPerRound ?? 0) * 3;
  if (
    tdPerFight >= 3.0 ||
    ((fighter.stats.takedownsPerRound ?? 0) >= 1.0 && (fighter.stats.controlTimeSecPerRound ?? 0) >= 90)
  ) {
    return true;
  }
  return false;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Calculates normalized statistical similarity (0-100%) between two fighter profiles
 */
export function computeProfileSimilarity(a: FighterStats16, b: FighterStats16): number {
  let sumSqDiff = 0;
  const baseDefs = METRIC_DEFINITIONS.slice(0, 16);
  for (const def of baseDefs) {
    const range = def.max - def.min || 1;
    const valA = Number(a[def.key] ?? 0);
    const valB = Number(b[def.key] ?? 0);
    const normA = (valA - def.min) / range;
    const normB = (valB - def.min) / range;
    const diff = normA - normB;
    sumSqDiff += diff * diff;
  }
  const rmsd = Math.sqrt(sumSqDiff / baseDefs.length);
  return clamp(Math.round((1 - rmsd * 1.15) * 100), 18, 99);
}

/**
 * Evaluates a fighter's performance against their former opponents who are most stylistically
 * similar to the current opponent (Metric #16).
 */
function findStatisticalPeers(
  fighter: FighterProfile,
  fighterStats: FighterStats16,
  targetOpponent: FighterProfile,
  targetOpponentStats: FighterStats16
): PeerMatchupComparison[] {
  const pastOpps = fighter.contextual?.pastOpponents || [];
  const targetSlpm = targetOpponentStats.sigStrikesPerRound / 5;
  const targetTdd = targetOpponentStats.takedownDefense;

  if (pastOpps.length > 0) {
    const seenOpponents = new Set<string>();
    const uniquePastOpps = pastOpps.filter((opp) => {
      const k = opp.opponentName.trim().toLowerCase();
      if (!k || k === targetOpponent.name.trim().toLowerCase() || seenOpponents.has(k)) {
        return false;
      }
      seenOpponents.add(k);
      return true;
    });

    const scoredFormerOpponents = uniquePastOpps
      .map((opp) => {
        const rosterMatch = FIGHTER_ROSTER.find(
          (f) => f.name.toLowerCase() === opp.opponentName.toLowerCase()
        );
        let similarity: number;
        if (rosterMatch) {
          const baseSim = computeProfileSimilarity(rosterMatch.stats, targetOpponentStats);
          const styleBonus =
            (rosterMatch.archetype === targetOpponent.archetype ? 6 : 0) +
            (rosterMatch.stance === targetOpponent.stance ? 3 : 0);
          similarity = clamp(baseSim + styleBonus, 55, 99);
        } else {
          const slpmDiff = Math.abs(opp.opponentAvgSlpm - targetSlpm) / 6.0;
          const tddDiff = Math.abs(opp.opponentTdDefensePct - targetTdd) / 70.0;
          similarity = clamp(Math.round((1 - (slpmDiff * 0.55 + tddDiff * 0.45)) * 100), 55, 98);
        }
        return {
          opp,
          similarity,
        };
      })
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 3);

    if (scoredFormerOpponents.length > 0) {
      return scoredFormerOpponents.map(({ opp, similarity }) => ({
        peerFighterName: opp.opponentName,
        similarityToOpponentPct: similarity,
        historicalOutcome: opp.result === 'Win' ? 'Win' : 'Loss',
        method: `${opp.method} (R${opp.round}, ${opp.sigStrikeDiff >= 0 ? '+' : ''}${opp.sigStrikeDiff} Sig. Str)`,
      }));
    }
  }

  const seenCandidateNames = new Set<string>();
  const candidates = FIGHTER_ROSTER.slice(0, 160)
    .filter((f) => {
      const k = f.name.toLowerCase();
      if (f.name === fighter.name || f.name === targetOpponent.name || seenCandidateNames.has(k)) {
        return false;
      }
      seenCandidateNames.add(k);
      return true;
    })
    .map((peer) => ({
      peer,
      similarity: computeProfileSimilarity(peer.stats, targetOpponentStats),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3);

  return candidates.map((item, idx) => {
    const winThreshold = fighterStats.vsSimilarStatsWinPct;
    const won =
      idx === 0
        ? winThreshold >= 55
        : idx === 1
        ? winThreshold >= 68
        : winThreshold >= 82;

    let method = 'Unanimous Decision';
    if (won) {
      if (fighterStats.submissionWins >= 2 && item.peer.stats.submissionDefense < 90) {
        method = 'Submission (Rear-Naked Choke)';
      } else if (fighterStats.koTkoWins >= 0.3 && fighterStats.knockdownsPerFight >= 0.8) {
        method = 'KO/TKO (Strikes)';
      } else if (fighterStats.lesserSigStrikesWins >= 2) {
        method = 'Split Decision (Low-Volume Control)';
      }
    } else {
      method = item.peer.stats.koTkoWins > 0.3 ? 'KO/TKO Loss' : 'Decision Loss';
    }

    return {
      peerFighterName: item.peer.name,
      similarityToOpponentPct: item.similarity,
      historicalOutcome: won ? 'Win' : 'Loss',
      method,
    };
  });
}

function canonicalOpponentKey(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-–—]/g, ' ')
    .replace(/['’`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreBoutAgainstCommonOpponent(opp: {
  result: 'Win' | 'Loss' | 'NC' | 'Draw' | 'DQ';
  method: string;
  round: number;
  sigStrikeDiff: number;
}): number {
  const m = opp.method.toLowerCase();
  const isFinish = !m.includes('decision') && !m.includes('draw') && !m.includes('no contest');
  let score =
    opp.result === 'Win'
      ? 82
      : opp.result === 'Draw' || opp.result === 'NC'
      ? 60
      : 44;
  if (opp.result === 'Win' && isFinish) {
    score += 7 + Math.max(0, 5 - (opp.round || 3)) * 1.5;
  } else if (opp.result === 'Loss' && isFinish) {
    score -= 5 + Math.max(0, 5 - (opp.round || 3)) * 1.2;
  }
  score += clamp(opp.sigStrikeDiff * 0.22, -10, 12);
  return clamp(Math.round(score), 25, 99);
}

/**
 * Finds common former opponents shared in BOTH the Red and Blue corner fighters' records (Metric #22).
 * Only includes former opponents present in both fighters' records; returns [] (omitted) if none exist.
 */
export function findCommonOpponents(
  redFighter: FighterProfile,
  blueFighter: FighterProfile
): CommonOpponentComparison[] {
  const redOpps = redFighter.contextual?.pastOpponents || [];
  const blueOpps = blueFighter.contextual?.pastOpponents || [];
  const redSelfKey = canonicalOpponentKey(redFighter.name);
  const blueSelfKey = canonicalOpponentKey(blueFighter.name);
  const common: CommonOpponentComparison[] = [];
  const seenCommon = new Set<string>();

  for (const rOpp of redOpps) {
    const oppKey = canonicalOpponentKey(rOpp.opponentName);
    if (!oppKey || oppKey === redSelfKey || oppKey === blueSelfKey || seenCommon.has(oppKey)) {
      continue;
    }

    const redBoutsVsOpp = redOpps.filter((o) => canonicalOpponentKey(o.opponentName) === oppKey);
    const blueBoutsVsOpp = blueOpps.filter((o) => canonicalOpponentKey(o.opponentName) === oppKey);

    if (redBoutsVsOpp.length > 0 && blueBoutsVsOpp.length > 0) {
      seenCommon.add(oppKey);

      const redAvgScore =
        redBoutsVsOpp.reduce((acc, b) => acc + scoreBoutAgainstCommonOpponent(b), 0) /
        redBoutsVsOpp.length;
      const blueAvgScore =
        blueBoutsVsOpp.reduce((acc, b) => acc + scoreBoutAgainstCommonOpponent(b), 0) /
        blueBoutsVsOpp.length;

      const redSigDiffAvg = Math.round(
        redBoutsVsOpp.reduce((acc, b) => acc + b.sigStrikeDiff, 0) / redBoutsVsOpp.length
      );
      const blueSigDiffAvg = Math.round(
        blueBoutsVsOpp.reduce((acc, b) => acc + b.sigStrikeDiff, 0) / blueBoutsVsOpp.length
      );

      const formatBoutSummary = (bouts: typeof redBoutsVsOpp) =>
        bouts
          .map((b) => `${b.result} (${b.method}, R${b.round})`)
          .join(' · ');

      const redBetter =
        redAvgScore !== blueAvgScore
          ? redAvgScore > blueAvgScore
          : redSigDiffAvg >= blueSigDiffAvg;

      common.push({
        opponentName: rOpp.opponentName,
        redResult: formatBoutSummary(redBoutsVsOpp),
        redSigStrikeDiff: redSigDiffAvg,
        blueResult: formatBoutSummary(blueBoutsVsOpp),
        blueSigStrikeDiff: blueSigDiffAvg,
        edgeFighterName: redBetter ? redFighter.name : blueFighter.name,
      });
    }
  }
  return common;
}

function probToAmericanOdds(probPct: number): string {
  const p = clamp(probPct / 100, 0.02, 0.98);
  if (Math.abs(p - 0.5) < 0.008) return 'EVEN (+100)';
  if (p > 0.5) {
    const odds = Math.round((-100 * p) / (1 - p));
    return `${odds}`;
  } else {
    const odds = Math.round((100 * (1 - p)) / p);
    return `+${odds}`;
  }
}

export function calculateFightPrediction(
  redFighter: FighterProfile,
  blueFighter: FighterProfile,
  scheduledRounds: 3 | 5,
  weights: CategoryWeights
): FightPredictionResult {
  // #22: Find common former opponents present in BOTH Red and Blue corner fighters' records (omit if none)
  const commonOpponents = findCommonOpponents(redFighter, blueFighter);
  const omitCommonOpponents = commonOpponents.length === 0;
  const omitCommonOpponentsReason = `Omitted: ${redFighter.name} and ${blueFighter.name} do not share any common former opponents in their records.`;

  // Compute dynamic performance scores strictly from the shared common former opponents
  const redOppsAll = redFighter.contextual?.pastOpponents || [];
  const blueOppsAll = blueFighter.contextual?.pastOpponents || [];
  const sharedKeys = new Set(commonOpponents.map((c) => canonicalOpponentKey(c.opponentName)));
  const redSharedBouts = redOppsAll.filter((o) => sharedKeys.has(canonicalOpponentKey(o.opponentName)));
  const blueSharedBouts = blueOppsAll.filter((o) => sharedKeys.has(canonicalOpponentKey(o.opponentName)));

  const computedRedCommonIdx =
    redSharedBouts.length > 0
      ? Math.round(
          redSharedBouts.reduce((acc, b) => acc + scoreBoutAgainstCommonOpponent(b), 0) /
            redSharedBouts.length
        )
      : 0;
  const computedBlueCommonIdx =
    blueSharedBouts.length > 0
      ? Math.round(
          blueSharedBouts.reduce((acc, b) => acc + scoreBoutAgainstCommonOpponent(b), 0) /
            blueSharedBouts.length
        )
      : 0;

  const rawR: FighterStats16 = {
    ...redFighter.stats,
    commonOpponentPerformanceIndex: omitCommonOpponents ? 0 : computedRedCommonIdx,
  };
  const rawB: FighterStats16 = {
    ...blueFighter.stats,
    commonOpponentPerformanceIndex: omitCommonOpponents ? 0 : computedBlueCommonIdx,
  };

  // Apply the 5% / <5 Rating Parity Rule:
  // If any parameter for both fighters differs by 5% or less (or < 5 for a rating out of 100),
  // make the parameter even for both fighters in all prediction calculations.
  const r: FighterStats16 = { ...rawR };
  const b: FighterStats16 = { ...rawB };
  for (const def of METRIC_DEFINITIONS) {
    const valR = Number(rawR[def.key] ?? 0);
    const valB = Number(rawB[def.key] ?? 0);
    if (isParameterWithinParityThreshold(def, valR, valB)) {
      const mid = (valR + valB) / 2;
      (r as any)[def.key] = mid;
      (b as any)[def.key] = mid;
    }
  }

  // Evaluate Conditional Omission Rules for Parameters #18, #19, #21, #22, #25 and Wrestling (#6, #13, #14):
  // Rule 1: If both fighters are strikers who shoot less than 3 takedowns per fight, omit wrestling offense and defense
  const redIsStriker = isFighterStriker(redFighter);
  const blueIsStriker = isFighterStriker(blueFighter);
  const redTdPerFight = (rawR.takedownsPerRound ?? 0) * 3;
  const blueTdPerFight = (rawB.takedownsPerRound ?? 0) * 3;
  const bothStrikersShootUnder3Tds =
    redIsStriker && blueIsStriker && redTdPerFight < 3.0 && blueTdPerFight < 3.0;
  const omitWrestlingOffenseDefense = bothStrikersShootUnder3Tds;
  const omitWrestlingReason = `Omitted: Both ${redFighter.name} (${redTdPerFight.toFixed(1)} TD/fight) and ${blueFighter.name} (${blueTdPerFight.toFixed(1)} TD/fight) are strikers who shoot less than 3 takedowns per fight (< 3.0 TD/fight). Wrestling offense (#6, #14) and defense (#13) are omitted from scoring parameters.`;

  // Rule 2: If one fighter is a striker and one fighter is a wrestler, give the wrestler an advantage.
  // But if the striker's takedown defense rate is higher than the wrestler's takedown offense rate, give an advantage to the striker.
  const redIsWrestler = isFighterWrestler(redFighter);
  const blueIsWrestler = isFighterWrestler(blueFighter);
  const isStrikerVsWrestler =
    (redIsStriker && blueIsWrestler && !redIsWrestler) ||
    (blueIsStriker && redIsWrestler && !blueIsWrestler);

  let stylisticDelta = 0; // positive favors Red, negative favors Blue
  let stylisticDynamic: StylisticDynamicInfo | undefined;

  if (bothStrikersShootUnder3Tds) {
    stylisticDynamic = {
      type: 'striker_vs_striker_omitted',
      favoredSide: 'even',
      title: 'Striker vs. Striker Matchup (< 3 TD/Fight)',
      badge: 'Wrestling Parameters Omitted',
      summary: `Both ${redFighter.name} (${redTdPerFight.toFixed(1)} TD/fight) and ${blueFighter.name} (${blueTdPerFight.toFixed(1)} TD/fight) are strikers who shoot less than 3 takedowns per fight. Parameters #6 (Takedowns/Rd), #13 (Takedown Defense), and #14 (Takedown Accuracy) are omitted, directing the outcome to pure stand-up striking volume and distance control.`,
      omittedMetrics: ['takedownsPerRound', 'takedownDefense', 'takedownAccuracy'],
    };
  } else if (isStrikerVsWrestler) {
    const redStriker = redIsStriker && !redIsWrestler;
    const strikerName = redStriker ? redFighter.name : blueFighter.name;
    const wrestlerName = redStriker ? blueFighter.name : redFighter.name;
    const strikerCorner = redStriker ? ('red' as const) : ('blue' as const);
    const wrestlerCorner = redStriker ? ('blue' as const) : ('red' as const);
    const strikerTdd = redStriker ? rawR.takedownDefense : rawB.takedownDefense;
    const wrestlerTdOffense = redStriker ? rawB.takedownAccuracy : rawR.takedownAccuracy;

    // Compare striker takedown defense rate vs wrestler takedown offense rate
    const strikerAdvantaged = strikerTdd > wrestlerTdOffense;
    const favoredSide = strikerAdvantaged ? strikerCorner : wrestlerCorner;
    const favoredName = strikerAdvantaged ? strikerName : wrestlerName;

    // Stylistic logit bonus (+16 to favored side)
    const advantageMagnitude = 16.0;
    stylisticDelta = favoredSide === 'red' ? advantageMagnitude : -advantageMagnitude;

    stylisticDynamic = {
      type: strikerAdvantaged ? 'striker_advantage' : 'wrestler_advantage',
      favoredFighterName: favoredName,
      favoredSide,
      title: strikerAdvantaged
        ? `Striker vs. Wrestler: Striker Advantage (${strikerName})`
        : `Striker vs. Wrestler: Wrestler Advantage (${wrestlerName})`,
      badge: strikerAdvantaged
        ? `${strikerName} Advantage (TDD ${strikerTdd}% > TD Offense ${wrestlerTdOffense}%)`
        : `${wrestlerName} Advantage (TD Offense ${wrestlerTdOffense}% ≥ TDD ${strikerTdd}%)`,
      summary: strikerAdvantaged
        ? `Striker vs. Wrestler matchup: ${strikerName}'s takedown defense rate (${strikerTdd}%) is higher than ${wrestlerName}'s takedown offense rate (${wrestlerTdOffense}%). The advantage is awarded to the striker (${strikerName}), who is projected to stuff takedown entries, control distance, and punish on the feet.`
        : `Striker vs. Wrestler matchup: Because ${wrestlerName} is a wrestler facing a striker, the advantage is awarded to the wrestler (${wrestlerName})—whose takedown offense rate (${wrestlerTdOffense}%) equals or exceeds ${strikerName}'s takedown defense rate (${strikerTdd}%). ${wrestlerName} holds the edge to complete takedowns and dominate via cage/mat control.`,
      strikerName,
      strikerCorner,
      strikerTdd,
      wrestlerName,
      wrestlerCorner,
      wrestlerTdOffense,
    };
  }

  // #18: Omit Comeback After a Loss if EITHER fighter is undefeated (0 losses)
  const omitComebackAfterLoss =
    redFighter.record.losses === 0 || blueFighter.record.losses === 0;
  const omitComebackReason =
    redFighter.record.losses === 0 && blueFighter.record.losses === 0
      ? `Omitted: Both ${redFighter.name} and ${blueFighter.name} are undefeated (0 career losses).`
      : redFighter.record.losses === 0
      ? `Omitted: ${redFighter.name} is undefeated (${redFighter.record.wins}-0).`
      : `Omitted: ${blueFighter.name} is undefeated (${blueFighter.record.wins}-0).`;

  // #19: Omit Short-Notice Fight Stats if EITHER fighter has 0 short-notice fights
  const redShortNoticeCount = redFighter.contextual?.shortNoticeBoutsCount ?? 1;
  const blueShortNoticeCount = blueFighter.contextual?.shortNoticeBoutsCount ?? 1;
  const omitShortNotice =
    redShortNoticeCount === 0 ||
    blueShortNoticeCount === 0 ||
    (r.shortNoticeWinPct ?? 0) === 0 ||
    (b.shortNoticeWinPct ?? 0) === 0;
  const omitShortNoticeReason =
    redShortNoticeCount === 0 || (r.shortNoticeWinPct ?? 0) === 0
      ? `Omitted: ${redFighter.name} has 0 recorded short-notice bouts.`
      : `Omitted: ${blueFighter.name} has 0 recorded short-notice bouts.`;

  // #21: Comparison of Round Momentum of Very Last Fight won by decision of Red Corner & Blue Corner Fighters Separately
  const redHasDecisionWin = Boolean(redFighter.contextual?.lastDecisionWinMomentum);
  const blueHasDecisionWin = Boolean(blueFighter.contextual?.lastDecisionWinMomentum);
  const omitRoundMomentum = !redHasDecisionWin || !blueHasDecisionWin;
  const omitRoundMomentumReason =
    !redHasDecisionWin && !blueHasDecisionWin
      ? `Omitted: Neither ${redFighter.name} nor ${blueFighter.name} has won a fight by decision on record (all career victories secured via KO/TKO or submission finish).`
      : !redHasDecisionWin
      ? `Omitted: ${redFighter.name} has no decision victories on record (all career victories secured via KO/TKO or submission finish).`
      : `Omitted: ${blueFighter.name} has no decision victories on record (all career victories secured via KO/TKO or submission finish).`;

  // #25: Omit Pound-for-Pound (P4P) Rank if NONE of the fighters are ranked in the P4P rankings
  const rP4pRank = Math.round(rawR.poundForPoundRank ?? 16);
  const bP4pRank = Math.round(rawB.poundForPoundRank ?? 16);
  const rIsP4pRanked = rP4pRank >= 1 && rP4pRank <= 15;
  const bIsP4pRanked = bP4pRank >= 1 && bP4pRank <= 15;
  const omitP4pRank = !rIsP4pRanked && !bIsP4pRanked;
  const omitP4pRankReason = `Omitted: Neither ${redFighter.name} nor ${blueFighter.name} is ranked in the UFC Pound-for-Pound Top 15 rankings.`;

  // Normalize category weights so average multiplier is 1.0
  const totalW = weights.striking + weights.grappling + weights.finishing + weights.meta || 1;
  const wStrike = (weights.striking / totalW) * 4;
  const wGrapple = (weights.grappling / totalW) * 4;
  const wFinish = (weights.finishing / totalW) * 4;
  const wMeta = (weights.meta / totalW) * 4;

  // Weight Cut Parameter (Metric #20): Favours the fighter with LESS total weight cut
  // (Less dehydration preserves chin resistance, grappling endurance, and 3/5-round cardio)
  const rWeightCut = r.totalWeightCutLbs ?? 18;
  const bWeightCut = b.totalWeightCutLbs ?? 18;
  const rHydrationAdvantage = clamp((bWeightCut - rWeightCut) * 0.015, -0.12, 0.12);

  // 1) Effective Striking Interaction (Metrics 1, 2, 3, 5)
  const redLandedFactor =
    r.sigStrikesPerRound * (r.strikeAccuracy / 50) * ((100 - b.strikingDefense) / 45);
  const blueLandedFactor =
    b.sigStrikesPerRound * (b.strikeAccuracy / 50) * ((100 - r.strikingDefense) / 45);

  // Mat control suppression (including less-weight-cut hydration & endurance leverage)
  let redEffectiveTdRate =
    r.takedownsPerRound *
    (r.takedownAccuracy / 48) *
    ((100 - b.takedownDefense) / 38) *
    (1 + rHydrationAdvantage);
  let blueEffectiveTdRate =
    b.takedownsPerRound *
    (b.takedownAccuracy / 48) *
    ((100 - r.takedownDefense) / 38) *
    (1 - rHydrationAdvantage);

  let redExpectedControlSec = clamp(
    r.controlTimeSecPerRound *
      (0.45 + 0.55 * (redEffectiveTdRate / Math.max(0.4, r.takedownsPerRound || 0.5))) *
      ((105 - b.takedownDefense * 0.45) / 70),
    5,
    245
  );
  let blueExpectedControlSec = clamp(
    b.controlTimeSecPerRound *
      (0.45 + 0.55 * (blueEffectiveTdRate / Math.max(0.4, b.takedownsPerRound || 0.5))) *
      ((105 - r.takedownDefense * 0.45) / 70),
    5,
    245
  );

  let redStandupShare = clamp(1 - blueExpectedControlSec / 340, 0.32, 0.98);
  let blueStandupShare = clamp(1 - redExpectedControlSec / 340, 0.32, 0.98);

  // Apply stylistic advantage modifications to physical combat dynamics
  if (omitWrestlingOffenseDefense) {
    redEffectiveTdRate = 0.02;
    blueEffectiveTdRate = 0.02;
    redExpectedControlSec = 8;
    blueExpectedControlSec = 8;
    redStandupShare = 0.98;
    blueStandupShare = 0.98;
  } else if (stylisticDynamic?.type === 'striker_advantage') {
    if (stylisticDynamic.strikerCorner === 'red') {
      blueEffectiveTdRate = clamp(blueEffectiveTdRate * 0.28, 0.03, 0.4);
      blueExpectedControlSec = clamp(blueExpectedControlSec * 0.28, 5, 35);
      redStandupShare = clamp(1 - blueExpectedControlSec / 340, 0.90, 0.98);
      blueStandupShare = clamp(1 - redExpectedControlSec / 340, 0.90, 0.98);
    } else {
      redEffectiveTdRate = clamp(redEffectiveTdRate * 0.28, 0.03, 0.4);
      redExpectedControlSec = clamp(redExpectedControlSec * 0.28, 5, 35);
      redStandupShare = clamp(1 - blueExpectedControlSec / 340, 0.90, 0.98);
      blueStandupShare = clamp(1 - redExpectedControlSec / 340, 0.90, 0.98);
    }
  } else if (stylisticDynamic?.type === 'wrestler_advantage') {
    if (stylisticDynamic.wrestlerCorner === 'red') {
      redEffectiveTdRate = redEffectiveTdRate * 1.35;
      redExpectedControlSec = clamp(redExpectedControlSec * 1.35, 75, 260);
      blueStandupShare = clamp(1 - redExpectedControlSec / 340, 0.25, 0.72);
    } else {
      blueEffectiveTdRate = blueEffectiveTdRate * 1.35;
      blueExpectedControlSec = clamp(blueExpectedControlSec * 1.35, 75, 260);
      redStandupShare = clamp(1 - blueExpectedControlSec / 340, 0.25, 0.72);
    }
  }

  const redNetStrikesPerRd =
    redLandedFactor * redStandupShare + r.groundStrikesPerRound * (redExpectedControlSec / 140);
  const blueNetStrikesPerRd =
    blueLandedFactor * blueStandupShare + b.groundStrikesPerRound * (blueExpectedControlSec / 140);

  // Compute former opponent comparisons most statistically similar to the current opponent (Metric #16)
  const redPeerComparisons = findStatisticalPeers(
    redFighter,
    r,
    blueFighter,
    b
  );
  const bluePeerComparisons = findStatisticalPeers(
    blueFighter,
    b,
    redFighter,
    r
  );

  // Individual 23 metric contributions (-100 Favors Blue to +100 Favors Red)
  const metricContributions: MetricContribution[] = METRIC_DEFINITIONS.map((def) => {
    const rVal = Number(rawR[def.key] ?? 0);
    const bVal = Number(rawB[def.key] ?? 0);

    // Check conditional omission
    let omitted = false;
    let omittedReason: string | undefined;
    if (
      (def.key === 'takedownsPerRound' ||
        def.key === 'takedownDefense' ||
        def.key === 'takedownAccuracy') &&
      omitWrestlingOffenseDefense
    ) {
      omitted = true;
      omittedReason = omitWrestlingReason;
    } else if (def.key === 'comebackAfterLossWinPct' && omitComebackAfterLoss) {
      omitted = true;
      omittedReason = omitComebackReason;
    } else if (def.key === 'shortNoticeWinPct' && omitShortNotice) {
      omitted = true;
      omittedReason = omitShortNoticeReason;
    } else if (def.key === 'past3FightsMomentumIndex' && omitRoundMomentum) {
      omitted = true;
      omittedReason = omitRoundMomentumReason;
    } else if (def.key === 'commonOpponentPerformanceIndex' && omitCommonOpponents) {
      omitted = true;
      omittedReason = omitCommonOpponentsReason;
    } else if (def.key === 'poundForPoundRank' && omitP4pRank) {
      omitted = true;
      omittedReason = omitP4pRankReason;
    }

    if (omitted) {
      return {
        key: def.key,
        number: def.number,
        label: def.label,
        category: def.category,
        redRaw: rVal,
        blueRaw: bVal,
        edgeScore: 0,
        advantageSide: 'even',
        insight: omittedReason || 'Omitted per conditional matchup rule.',
        omitted: true,
        omittedReason,
      };
    }

    // Check 5% / <5 Rating Parity Rule
    const isParityEven = isParameterWithinParityThreshold(def, rVal, bVal);
    if (isParityEven) {
      const isRating100 = def.unit === 'pts' || def.unit === '%';
      return {
        key: def.key,
        number: def.number,
        label: def.label,
        category: def.category,
        redRaw: rVal,
        blueRaw: bVal,
        edgeScore: 0,
        advantageSide: 'even',
        insight: isRating100
          ? `Even parameter: Difference is <5 rating points (${def.formatValue(rVal, scheduledRounds)} vs ${def.formatValue(bVal, scheduledRounds)}) — equalized for both fighters.`
          : `Even parameter: Differs by ≤5% (${def.formatValue(rVal, scheduledRounds)} vs ${def.formatValue(bVal, scheduledRounds)}) — equalized for both fighters.`,
        omitted: false,
      };
    }

    const range = def.max - def.min || 1;
    // Note: For totalWeightCutLbs (#20), noContestCount (#23), and poundForPoundRank (#25, where #1 < #15 < 16 Unranked), LOWER numeric value is favoured!
    const direction =
      def.key === 'noContestCount' ||
      def.key === 'totalWeightCutLbs' ||
      def.key === 'poundForPoundRank'
        ? -1
        : 1;
    let edgeScore: number;
    if (def.key === 'poundForPoundRank') {
      // Higher P4P rank (#1 > #2 > ... > #15 > Unranked) carries nonlinearly greater significance
      const rSig = getP4pSignificanceScore(rVal);
      const bSig = getP4pSignificanceScore(bVal);
      const bestRank = Math.min(rVal >= 1 && rVal <= 15 ? rVal : 16, bVal >= 1 && bVal <= 15 ? bVal : 16);
      const topRankBoost = 1 + (16 - bestRank) * 0.04; // #1 P4P gets up to 1.6x significance multiplier
      edgeScore = clamp(Math.round((rSig - bSig) * 0.95 * topRankBoost), -99, 99);
    } else {
      const rawDelta = ((rVal - bVal) / range) * 100 * direction;
      const significanceMult =
        def.key === 'pastOpponentsQualityIndex' || def.key === 'rankedOpponentsPerUfcFight'
          ? 1.65
          : 1.35;
      edgeScore = clamp(Math.round(rawDelta * significanceMult), -99, 99);
    }
    const advantageSide = Math.abs(edgeScore) < 3 ? 'even' : edgeScore > 0 ? 'red' : 'blue';

    let insight = '';
    const leader = edgeScore >= 0 ? redFighter.name : blueFighter.name;
    const absDiff = Math.abs(rVal - bVal);

    switch (def.key) {
      case 'sigStrikesPerRound':
        insight = `${leader} pushes +${absDiff.toFixed(1)} more sig. strikes/rd (+${(absDiff * scheduledRounds).toFixed(0)} over ${scheduledRounds}R) across the past 4 fights.`;
        break;
      case 'strikeAccuracy':
        insight = `${leader} connects at a +${absDiff.toFixed(0)}% higher clip across the past 4 fights, reducing wasted energy.`;
        break;
      case 'strikingDefense':
        insight = `${leader} absorbs ${absDiff.toFixed(0)}% fewer clean head/body shots on the feet across the past 4 fights.`;
        break;
      case 'koTkoWins':
        insight = `${leader} holds a +${absDiff.toFixed(2)} higher KO/TKO per fight rate across all UFC bouts (${rVal.toFixed(2)} vs ${bVal.toFixed(2)} KO/TKO ÷ total UFC fights).`;
        break;
      case 'knockdownsPerFight':
        insight = `${leader} averages +${absDiff.toFixed(2)} more knockdowns per fight across the past 4 fights, swinging 10-8/finish odds.`;
        break;
      case 'takedownsPerRound':
        insight = `${leader} initiates +${absDiff.toFixed(1)} more takedowns/rd across all UFC bouts to dictate geography.`;
        break;
      case 'controlTimeSecPerRound':
        insight = `${leader} banks +${formatSecondsToMMSS(absDiff)}/rd of top/cage control time across the past 4 fights.`;
        break;
      case 'decisionWins':
        insight = `${leader} brings +${absDiff} more decision wins (${rVal} vs ${bVal} DEC) across every single bout fought in the UFC.`;
        break;
      case 'groundStrikesPerRound':
        insight = `${leader} lands +${absDiff.toFixed(1)} more ground-and-pound strikes/rd across the past 4 fights.`;
        break;
      case 'submissionWins':
        insight = `${leader} carries +${absDiff} more submission finishes (${rVal}/4 vs ${bVal}/4 SUB) across the past 4 fights.`;
        break;
      case 'submissionDefense':
        insight = `${leader} boasts a +${absDiff.toFixed(0)}% higher choke/joint-lock escape rate across the past 4 fights.`;
        break;
      case 'doctorStoppageWins':
        insight = `${leader} has forced +${absDiff} more ringside doctor stoppages (${rVal} vs ${bVal} DOC) across every single bout fought in the UFC.`;
        break;
      case 'takedownDefense':
        insight = `${leader} stuffs +${absDiff.toFixed(0)}% more takedown shots across the past 4 fights to keep the bout upright.`;
        break;
      case 'takedownAccuracy':
        insight = `${leader} converts takedown entries at a +${absDiff.toFixed(0)}% more efficient rate across the past 4 fights.`;
        break;
      case 'lesserSigStrikesWins':
        insight = `${leader} has won +${absDiff} more bouts while being out-landed in total sig. strikes (${rVal}/4 vs ${bVal}/4) across the past 4 fights.`;
        break;
      case 'vsSimilarStatsWinPct': {
        const redFormerSim = redPeerComparisons[0];
        const blueFormerSim = bluePeerComparisons[0];
        insight = `${leader} holds a +${absDiff.toFixed(0)}% stronger performance against a former opponent stylistically similar to their current opponent (${redFighter.name} vs ${redFormerSim?.peerFighterName || 'former peer'} [${redFormerSim?.similarityToOpponentPct ?? 80}% stylistic match to ${blueFighter.name}: ${redFormerSim?.historicalOutcome || 'Win'}] vs ${blueFighter.name} vs ${blueFormerSim?.peerFighterName || 'former peer'} [${blueFormerSim?.similarityToOpponentPct ?? 80}% stylistic match to ${redFighter.name}: ${blueFormerSim?.historicalOutcome || 'Win'}]).`;
        break;
      }
      case 'pastOpponentsQualityIndex': {
        const redPrev = redFighter.contextual?.pastOpponents?.[0];
        const bluePrev = blueFighter.contextual?.pastOpponents?.[0];
        const redPrevOpp = redFighter.previousFight?.opponent || redPrev?.opponentName || 'Previous Opponent';
        const bluePrevOpp = blueFighter.previousFight?.opponent || bluePrev?.opponentName || 'Previous Opponent';
        const redPrevEvent = (redFighter.previousFight?.event || redPrev?.event || 'UFC').split(':')[0];
        const bluePrevEvent = (blueFighter.previousFight?.event || bluePrev?.event || 'UFC').split(':')[0];
        const redPrevResult = redFighter.previousFight?.result || redPrev?.result || 'Win';
        const bluePrevResult = blueFighter.previousFight?.result || bluePrev?.result || 'Win';
        const redMethod = redFighter.previousFight?.method || redPrev?.method || 'Decision';
        const blueMethod = blueFighter.previousFight?.method || bluePrev?.method || 'Decision';
        const redDiff = redPrev?.sigStrikeDiff ?? ((redFighter.previousFight?.sigStrikesLanded ?? 40) - (redFighter.previousFight?.opponentSigStrikesLanded ?? 30));
        const blueDiff = bluePrev?.sigStrikeDiff ?? ((blueFighter.previousFight?.sigStrikesLanded ?? 40) - (blueFighter.previousFight?.opponentSigStrikesLanded ?? 30));
        const redDiffStr = redDiff >= 0 ? `+${redDiff}` : `${redDiff}`;
        const blueDiffStr = blueDiff >= 0 ? `+${blueDiff}` : `${blueDiff}`;
        const redCtrl = formatSecondsToMMSS(redFighter.previousFight?.controlTimeSec ?? redPrev?.controlTimeSec ?? 60);
        const blueCtrl = formatSecondsToMMSS(blueFighter.previousFight?.controlTimeSec ?? bluePrev?.controlTimeSec ?? 60);
        const redRound = redFighter.previousFight?.roundFinished || redPrev?.round || 3;
        const blueRound = blueFighter.previousFight?.roundFinished || bluePrev?.round || 3;
        const redKd = redFighter.previousFight?.knockdowns ?? 0;
        const blueKd = blueFighter.previousFight?.knockdowns ?? 0;

        insight = `Significant Parameter: ${leader} holds a +${absDiff.toFixed(0)}-pt edge in previous opponent caliber and performance: ${redFighter.name} vs ${redPrevOpp} at ${redPrevEvent} (${redPrevResult} via ${redMethod} R${redRound}, ${redDiffStr} Str, ${redKd} KD, ${redCtrl} ctrl · ${rVal}/100) vs ${blueFighter.name} vs ${bluePrevOpp} at ${bluePrevEvent} (${bluePrevResult} via ${blueMethod} R${blueRound}, ${blueDiffStr} Str, ${blueKd} KD, ${blueCtrl} ctrl · ${bVal}/100).`;
        break;
      }
      case 'comebackAfterLossWinPct':
        insight = `${leader} rebounds stronger after a loss across the past 4 fights (${Math.max(rVal, bVal)}% vs ${Math.min(rVal, bVal)}% post-defeat win rate).`;
        break;
      case 'shortNoticeWinPct':
        insight = `${leader} outperforms in short-notice camp replacements across the past 4 fights (${Math.max(rVal, bVal)}% vs ${Math.min(rVal, bVal)}%).`;
        break;
      case 'totalWeightCutLbs':
        insight = `${leader} cuts less total weight across the past 4 fights (${Math.min(rVal, bVal).toFixed(1)} lbs vs ${Math.max(rVal, bVal).toFixed(1)} lbs, -${absDiff.toFixed(1)} lbs superior hydration & cardio edge).`;
        break;
      case 'past3FightsMomentumIndex': {
        const redDec =
          redFighter.contextual?.lastDecisionWinMomentum ||
          redFighter.contextual?.past3FightsMomentum?.find((m) =>
            m.boutLabel.toLowerCase().includes('decision')
          );
        const blueDec =
          blueFighter.contextual?.lastDecisionWinMomentum ||
          blueFighter.contextual?.past3FightsMomentum?.find((m) =>
            m.boutLabel.toLowerCase().includes('decision')
          );
        const redRoundsStr = (redDec?.rounds || [])
          .map((rd) => `R${rd.round}:${rd.momentumScore}`)
          .join('/');
        const blueRoundsStr = (blueDec?.rounds || [])
          .map((rd) => `R${rd.round}:${rd.momentumScore}`)
          .join('/');
        const redLabel = redDec?.boutLabel || 'Last Decision Win';
        const blueLabel = blueDec?.boutLabel || 'Last Decision Win';

        insight = `${leader} holds a +${absDiff.toFixed(0)}-pt edge in round momentum in their very last fight won by decision: ${redFighter.name} (${redLabel} [${redRoundsStr || `${rVal}/100`}], ${rVal}/100) vs ${blueFighter.name} (${blueLabel} [${blueRoundsStr || `${bVal}/100`}], ${bVal}/100).`;
        break;
      }
      case 'commonOpponentPerformanceIndex':
        insight = `${leader} posted superior results across ${commonOpponents.length} common former opponent(s) in both fighters' records (${commonOpponents.map((c) => c.opponentName).join(', ')}).`;
        break;
      case 'noContestCount':
        insight = `Past 4 fights No Contests: ${redFighter.name} (${rVal} NC) · ${blueFighter.name} (${bVal} NC).`;
        break;
      case 'rankedOpponentsPerUfcFight': {
        const rTotalUfc = redFighter.contextual?.ufcBoutsCount ?? 8;
        const bTotalUfc = blueFighter.contextual?.ufcBoutsCount ?? 8;
        const rRankedCount =
          redFighter.contextual?.rankedOpponentsFacedCount ?? Math.round(rVal * rTotalUfc);
        const bRankedCount =
          blueFighter.contextual?.rankedOpponentsFacedCount ?? Math.round(bVal * bTotalUfc);
        insight = `Significant Parameter: ${leader} holds a +${absDiff.toFixed(2)} (+${(absDiff * 100).toFixed(0)}%) higher ratio of ranked opponents fought in the UFC divided by total UFC fights (${redFighter.name}: ${rVal.toFixed(2)} [${rRankedCount}/${rTotalUfc} UFC fights] vs ${blueFighter.name}: ${bVal.toFixed(2)} [${bRankedCount}/${bTotalUfc} UFC fights]).`;
        break;
      }
      case 'poundForPoundRank': {
        const rSig = getP4pSignificanceScore(rVal);
        const bSig = getP4pSignificanceScore(bVal);
        const rLabel = rVal >= 1 && rVal <= 15 ? `#${Math.round(rVal)} P4P (${rSig} Sig. Pts)` : 'Unranked P4P (0 Sig. Pts)';
        const bLabel = bVal >= 1 && bVal <= 15 ? `#${Math.round(bVal)} P4P (${bSig} Sig. Pts)` : 'Unranked P4P (0 Sig. Pts)';
        insight = `Significant P4P Edge: ${leader} holds the higher Pound-for-Pound rank and carries +${Math.abs(rSig - bSig)} greater P4P significance points (${redFighter.name}: ${rLabel} vs ${blueFighter.name}: ${bLabel}).`;
        break;
      }
    }

    return {
      key: def.key,
      number: def.number,
      label: def.label,
      category: def.category,
      redRaw: rVal,
      blueRaw: bVal,
      edgeScore,
      advantageSide,
      insight,
      omitted: false,
    };
  });

  // Compute Category Composite Scores (0-100 scale for each fighter)
  const redStrikingComposite = clamp(
    (r.sigStrikesPerRound / 42) * 32 +
      (r.strikeAccuracy / 70) * 24 +
      (r.strikingDefense / 75) * 24 +
      (r.knockdownsPerFight / 2.0) * 20,
    12,
    98
  );
  const blueStrikingComposite = clamp(
    (b.sigStrikesPerRound / 42) * 32 +
      (b.strikeAccuracy / 70) * 24 +
      (b.strikingDefense / 75) * 24 +
      (b.knockdownsPerFight / 2.0) * 20,
    12,
    98
  );

  const redGrapplingComposite = omitWrestlingOffenseDefense
    ? 50
    : clamp(
        (r.takedownsPerRound / 3.0) * 22 +
          (r.controlTimeSecPerRound / 180) * 24 +
          (r.groundStrikesPerRound / 15) * 18 +
          (r.takedownDefense / 95) * 20 +
          (r.takedownAccuracy / 75) * 16,
        12,
        98
      );
  const blueGrapplingComposite = omitWrestlingOffenseDefense
    ? 50
    : clamp(
        (b.takedownsPerRound / 3.0) * 22 +
          (b.controlTimeSecPerRound / 180) * 24 +
          (b.groundStrikesPerRound / 15) * 18 +
          (b.takedownDefense / 95) * 20 +
          (b.takedownAccuracy / 75) * 16,
        12,
        98
      );

  const redFinishingComposite = clamp(
    (r.koTkoWins / 0.75) * 28 +
      (r.submissionWins / 4) * 26 +
      (r.submissionDefense / 100) * 18 +
      (r.decisionWins / 12) * 16 +
      (r.doctorStoppageWins / 3) * 12,
    12,
    98
  );
  const blueFinishingComposite = clamp(
    (b.koTkoWins / 0.75) * 28 +
      (b.submissionWins / 4) * 26 +
      (b.submissionDefense / 100) * 18 +
      (b.decisionWins / 12) * 16 +
      (b.doctorStoppageWins / 3) * 12,
    12,
    98
  );

  // Meta + Contextual Composite (Metrics 15–23 across Past 4 Fights, strictly respecting omitted flags!)
  const redOutlandedBonus =
    redNetStrikesPerRd < blueNetStrikesPerRd
      ? r.lesserSigStrikesWins * 4.5
      : r.lesserSigStrikesWins * 2.2;
  const blueOutlandedBonus =
    blueNetStrikesPerRd < redNetStrikesPerRd
      ? b.lesserSigStrikesWins * 4.5
      : b.lesserSigStrikesWins * 2.2;

  // Parameter #17 (pastOpponentsQualityIndex) and Parameter #24 (rankedOpponentsPerUfcFight) are Significant Parameters
  let redContextualBonus =
    ((r.pastOpponentsQualityIndex ?? 80) - 70) * 0.65 +
    ((r.rankedOpponentsPerUfcFight ?? 0.5) - 0.45) * 32 +
    (20 - rWeightCut) * 0.35;
  let blueContextualBonus =
    ((b.pastOpponentsQualityIndex ?? 80) - 70) * 0.65 +
    ((b.rankedOpponentsPerUfcFight ?? 0.5) - 0.45) * 32 +
    (20 - bWeightCut) * 0.35;

  if (!omitComebackAfterLoss) {
    redContextualBonus += ((r.comebackAfterLossWinPct ?? 75) - 70) * 0.18;
    blueContextualBonus += ((b.comebackAfterLossWinPct ?? 75) - 70) * 0.18;
  }
  if (!omitShortNotice) {
    redContextualBonus += ((r.shortNoticeWinPct ?? 75) - 70) * 0.15;
    blueContextualBonus += ((b.shortNoticeWinPct ?? 75) - 70) * 0.15;
  }
  if (!omitRoundMomentum) {
    redContextualBonus += ((r.past3FightsMomentumIndex ?? 80) - 70) * 0.28;
    blueContextualBonus += ((b.past3FightsMomentumIndex ?? 80) - 70) * 0.28;
  }
  if (!omitCommonOpponents) {
    redContextualBonus += ((r.commonOpponentPerformanceIndex ?? 80) - 70) * 0.32;
    blueContextualBonus += ((b.commonOpponentPerformanceIndex ?? 80) - 70) * 0.32;
  }
  if (!omitP4pRank) {
    // Higher P4P rank (#1 > #2 > ... > #15 > Unranked) grants exponentially greater significance
    const rP4pSig = getP4pSignificanceScore(r.poundForPoundRank ?? 16);
    const bP4pSig = getP4pSignificanceScore(b.poundForPoundRank ?? 16);
    redContextualBonus += (rP4pSig - bP4pSig) * 0.24;
    blueContextualBonus += (bP4pSig - rP4pSig) * 0.24;
  }

  const redMetaComposite = clamp(
    (r.lesserSigStrikesWins / 4) * 30 +
      redOutlandedBonus +
      (r.vsSimilarStatsWinPct / 100) * 42 +
      redContextualBonus,
    15,
    99
  );
  const blueMetaComposite = clamp(
    (b.lesserSigStrikesWins / 4) * 30 +
      blueOutlandedBonus +
      (b.vsSimilarStatsWinPct / 100) * 42 +
      blueContextualBonus,
    15,
    99
  );

  // Round-by-Round Projections & Cumulative Survival Curve
  const roundProjections: RoundProjection[] = [];
  let survivalProb = 1.0;
  let redCumulativeFinishProb = 0;
  let blueCumulativeFinishProb = 0;
  let redExpectedRoundsWon = 0;
  let blueExpectedRoundsWon = 0;

  for (let rd = 1; rd <= scheduledRounds; rd++) {
    // Weight cut impact (#20): favours the fighter with LESS total weight cut (superior hydration & cardio)
    const rWeightCutCardioMod = clamp((bWeightCut - rWeightCut) * (rd >= 3 ? 0.008 : 0.004), -0.06, 0.06);
    const bWeightCutCardioMod = clamp((rWeightCut - bWeightCut) * (rd >= 3 ? 0.008 : 0.004), -0.06, 0.06);

    // Past 3 fights momentum (#21, if not omitted)
    const rMomentumMod = !omitRoundMomentum ? ((r.past3FightsMomentumIndex ?? 80) - 78) * 0.003 : 0;
    const bMomentumMod = !omitRoundMomentum ? ((b.past3FightsMomentumIndex ?? 80) - 78) * 0.003 : 0;

    const cardioFactorRed =
      (rd >= 4 ? 0.92 + (r.decisionWins / 12) * 0.22 : 1.0 - (rd - 1) * 0.03) +
      rWeightCutCardioMod +
      rMomentumMod;
    const cardioFactorBlue =
      (rd >= 4 ? 0.92 + (b.decisionWins / 12) * 0.22 : 1.0 - (rd - 1) * 0.03) +
      bWeightCutCardioMod +
      bMomentumMod;

    const rdRedStrikes = Number((redNetStrikesPerRd * cardioFactorRed).toFixed(1));
    const rdBlueStrikes = Number((blueNetStrikesPerRd * cardioFactorBlue).toFixed(1));
    const rdRedTds = Number((redEffectiveTdRate * cardioFactorRed).toFixed(2));
    const rdBlueTds = Number((blueEffectiveTdRate * cardioFactorBlue).toFixed(2));
    const rdRedCtrl = Math.round(redExpectedControlSec * cardioFactorRed);
    const rdBlueCtrl = Math.round(blueExpectedControlSec * cardioFactorBlue);

    // Per-round stoppage hazard for Red and Blue (calibrated to Past 4 Fights stats)
    const redKoHazard =
      (0.025 + (r.knockdownsPerFight / 2.2) * 0.065 + (r.koTkoWins / 0.7) * 0.045) *
      ((100 - b.strikingDefense) / 48) *
      wFinish;
    const redSubHazard =
      (0.012 + (r.submissionWins / 4) * 0.065) *
      ((105 - b.submissionDefense) / 30) *
      (0.6 + rdRedCtrl / 160) *
      wGrapple;
    const redDocHazard =
      (0.004 + r.doctorStoppageWins * 0.015 + (r.groundStrikesPerRound / 20) * 0.012) *
      (rd * 0.45);

    const blueKoHazard =
      (0.025 + (b.knockdownsPerFight / 2.2) * 0.065 + (b.koTkoWins / 0.7) * 0.045) *
      ((100 - r.strikingDefense) / 48) *
      wFinish;
    const blueSubHazard =
      (0.012 + (b.submissionWins / 4) * 0.065) *
      ((105 - r.submissionDefense) / 30) *
      (0.6 + rdBlueCtrl / 160) *
      wGrapple;
    const blueDocHazard =
      (0.004 + b.doctorStoppageWins * 0.015 + (b.groundStrikesPerRound / 20) * 0.012) *
      (rd * 0.45);

    const rawRedStoppage = clamp(redKoHazard + redSubHazard + redDocHazard, 0.02, 0.36);
    const rawBlueStoppage = clamp(blueKoHazard + blueSubHazard + blueDocHazard, 0.02, 0.36);

    const redStopInRound = survivalProb * rawRedStoppage * (1 - rawBlueStoppage * 0.4);
    const blueStopInRound = survivalProb * rawBlueStoppage * (1 - rawRedStoppage * 0.4);

    redCumulativeFinishProb += redStopInRound;
    blueCumulativeFinishProb += blueStopInRound;
    survivalProb = Math.max(0.08, survivalProb - (redStopInRound + blueStopInRound));

    // Round scoring logit (10-9 / 10-8 judge evaluation including Metrics 15–22)
    const strikeScoreDelta = (rdRedStrikes - rdBlueStrikes) * 1.45 * wStrike;
    const grappleScoreDelta = ((rdRedCtrl - rdBlueCtrl) / 9.5 + (rdRedTds - rdBlueTds) * 7.5) * wGrapple;
    const damageAndContextualDelta =
      ((r.knockdownsPerFight - b.knockdownsPerFight) * 8.5 +
        (r.lesserSigStrikesWins - b.lesserSigStrikesWins) * 1.9 +
        (r.vsSimilarStatsWinPct - b.vsSimilarStatsWinPct) * 0.22 +
        (redContextualBonus - blueContextualBonus) * 0.45) *
      wMeta;

    const totalRoundDelta =
      strikeScoreDelta + grappleScoreDelta + damageAndContextualDelta + stylisticDelta;
    const redRdWinProb = clamp(1 / (1 + Math.exp(-totalRoundDelta / 16)), 0.12, 0.88);
    const blueRdWinProb = 1 - redRdWinProb;

    redExpectedRoundsWon += redRdWinProb;
    blueExpectedRoundsWon += blueRdWinProb;

    let dominantFactor = 'Balanced striking & clinch exchanges';
    if (omitWrestlingOffenseDefense) {
      dominantFactor =
        strikeScoreDelta >= 0
          ? `${redFighter.name} stand-up striking pace & angles`
          : `${blueFighter.name} stand-up striking accuracy & range`;
    } else if (stylisticDynamic?.type === 'striker_advantage') {
      dominantFactor = `${stylisticDynamic.strikerName} upright striking dominance & stuffed entries`;
    } else if (stylisticDynamic?.type === 'wrestler_advantage') {
      dominantFactor = `${stylisticDynamic.wrestlerName} wrestling control & canvas pressure`;
    } else if (Math.abs(grappleScoreDelta) > Math.abs(strikeScoreDelta) && Math.abs(grappleScoreDelta) > 5) {
      dominantFactor =
        grappleScoreDelta > 0
          ? `${redFighter.name} top control (${formatSecondsToMMSS(rdRedCtrl)}) & GnP`
          : `${blueFighter.name} mat control (${formatSecondsToMMSS(rdBlueCtrl)}) & rides`;
    } else if (Math.abs(strikeScoreDelta) > 5) {
      dominantFactor =
        strikeScoreDelta > 0
          ? `${redFighter.name} stand-up volume (${rdRedStrikes} sig. strikes)`
          : `${blueFighter.name} stand-up accuracy (${rdBlueStrikes} sig. strikes)`;
    } else if (Math.abs(damageAndContextualDelta) > 4) {
      dominantFactor =
        damageAndContextualDelta > 0
          ? `${redFighter.name} counter-impact & momentum surge`
          : `${blueFighter.name} heavy single-shot & schedule edge`;
    }

    roundProjections.push({
      round: rd,
      redWinStoppageProb: Number((redStopInRound * 100).toFixed(1)),
      blueWinStoppageProb: Number((blueStopInRound * 100).toFixed(1)),
      redExpectedSigStrikes: rdRedStrikes,
      blueExpectedSigStrikes: rdBlueStrikes,
      redExpectedTakedowns: rdRedTds,
      blueExpectedTakedowns: rdBlueTds,
      redExpectedControlSec: rdRedCtrl,
      blueExpectedControlSec: rdBlueCtrl,
      redRoundWinProb: Number((redRdWinProb * 100).toFixed(1)),
      blueRoundWinProb: Number((blueRdWinProb * 100).toFixed(1)),
      dominantFactor,
    });
  }

  // No Contest probability (#23) + Draw probability
  const combinedNcCount = (r.noContestCount ?? 0) + (b.noContestCount ?? 0);
  const noContestProb = Number(clamp(0.4 + combinedNcCount * 0.65, 0.4, 3.8).toFixed(1));
  const drawShare = 0.011;
  const drawProb = Number((survivalProb * drawShare * 100).toFixed(1));

  // Decision probability split for the remaining survival probability
  const decDiff =
    (redExpectedRoundsWon - blueExpectedRoundsWon) * 1.25 +
    ((r.decisionWins - b.decisionWins) / 10) * 0.55 * wFinish +
    ((r.lesserSigStrikesWins - b.lesserSigStrikesWins) / 4) * 0.4 * wMeta +
    ((redContextualBonus - blueContextualBonus) / 20) * 0.35 * wMeta;

  const redDecisionShare = clamp(1 / (1 + Math.exp(-decDiff * 2.1)), 0.1, 0.9);
  const redDecisionProb = survivalProb * (1 - drawShare) * redDecisionShare;
  const blueDecisionProb = survivalProb * (1 - drawShare) * (1 - redDecisionShare);

  const rawRedWin = (redCumulativeFinishProb + redDecisionProb) * 100;
  const rawBlueWin = (blueCumulativeFinishProb + blueDecisionProb) * 100;
  const normFactor = (100 - drawProb - noContestProb) / (rawRedWin + rawBlueWin || 1);

  const redWinProb = Number((rawRedWin * normFactor).toFixed(1));
  const blueWinProb = Number((100 - drawProb - noContestProb - redWinProb).toFixed(1));

  // Decompose finish probabilities into KO/TKO, Submission, and Doctor Stoppage
  const redKoWeight = (r.koTkoWins * 20 + 1.5) * (r.knockdownsPerFight + 0.35) * ((100 - b.strikingDefense) / 45);
  const redSubWeight = (r.submissionWins * 3.5 + 0.8) * (1 + r.controlTimeSecPerRound / 90) * ((105 - b.submissionDefense) / 35);
  const redDocWeight = (r.doctorStoppageWins * 2 + 0.35) * (1 + r.groundStrikesPerRound / 10) * 0.55;
  const redFinishTotalWeight = redKoWeight + redSubWeight + redDocWeight || 1;

  const redFinishScaled = redCumulativeFinishProb * 100 * normFactor;
  const redKoProb = Number(((redFinishScaled * redKoWeight) / redFinishTotalWeight).toFixed(1));
  const redSubProb = Number(((redFinishScaled * redSubWeight) / redFinishTotalWeight).toFixed(1));
  const redDocProb = Number(Math.max(0.2, redFinishScaled - redKoProb - redSubProb).toFixed(1));
  const redDecProbFinal = Number(Math.max(0.5, redWinProb - redKoProb - redSubProb - redDocProb).toFixed(1));

  const blueKoWeight = (b.koTkoWins * 20 + 1.5) * (b.knockdownsPerFight + 0.35) * ((100 - r.strikingDefense) / 45);
  const blueSubWeight = (b.submissionWins * 3.5 + 0.8) * (1 + b.controlTimeSecPerRound / 90) * ((105 - r.submissionDefense) / 35);
  const blueDocWeight = (b.doctorStoppageWins * 2 + 0.35) * (1 + b.groundStrikesPerRound / 10) * 0.55;
  const blueFinishTotalWeight = blueKoWeight + blueSubWeight + blueDocWeight || 1;

  const blueFinishScaled = blueCumulativeFinishProb * 100 * normFactor;
  const blueKoProb = Number(((blueFinishScaled * blueKoWeight) / blueFinishTotalWeight).toFixed(1));
  const blueSubProb = Number(((blueFinishScaled * blueSubWeight) / blueFinishTotalWeight).toFixed(1));
  const blueDocProb = Number(Math.max(0.2, blueFinishScaled - blueKoProb - blueSubProb).toFixed(1));
  const blueDecProbFinal = Number(Math.max(0.5, blueWinProb - blueKoProb - blueSubProb - blueDocProb).toFixed(1));

  // Confidence Tier
  const spread = Math.abs(redWinProb - blueWinProb);
  const confidenceTier =
    spread >= 28
      ? 'High-Conviction Lock'
      : spread >= 14
      ? 'Clear Tactical Edge'
      : spread >= 6
      ? 'Competitive Pick-Em'
      : 'Razor-Thin Split';

  // Expected Fight Duration
  let expectedRounds = 0;
  let probAliveAtStart = 1.0;
  for (const rp of roundProjections) {
    const stopRd = (rp.redWinStoppageProb + rp.blueWinStoppageProb) / 100;
    expectedRounds += (rp.round - 0.45) * stopRd;
    probAliveAtStart -= stopRd;
  }
  expectedRounds += scheduledRounds * Math.max(0, probAliveAtStart);

  // Probability of winning despite landing fewer significant strikes (Metric 15 insight, Past 4 Fights)
  const lesserStrikesStealProbabilityRed = clamp(
    Number(
      (
        (r.lesserSigStrikesWins * 6.8 +
          r.submissionWins * 2.2 +
          r.knockdownsPerFight * 5.2 +
          r.controlTimeSecPerRound / 22) *
        (r.sigStrikesPerRound < b.sigStrikesPerRound ? 1.35 : 0.75)
      ).toFixed(1)
    ),
    2.5,
    48.0
  );

  const lesserStrikesStealProbabilityBlue = clamp(
    Number(
      (
        (b.lesserSigStrikesWins * 6.8 +
          b.submissionWins * 2.2 +
          b.knockdownsPerFight * 5.2 +
          b.controlTimeSecPerRound / 22) *
        (b.sigStrikesPerRound < r.sigStrikesPerRound ? 1.35 : 0.75)
      ).toFixed(1)
    ),
    2.5,
    48.0
  );

  // Generate Specific Quantitative Tactical Keys (excluding omitted metrics)
  const topRedMetrics = [...metricContributions]
    .filter((m) => !m.omitted && m.edgeScore > 0)
    .sort((a, b) => b.edgeScore - a.edgeScore)
    .slice(0, 3);
  const topBlueMetrics = [...metricContributions]
    .filter((m) => !m.omitted && m.edgeScore < 0)
    .sort((a, b) => a.edgeScore - b.edgeScore)
    .slice(0, 3);

  const tacticalKeysRed =
    topRedMetrics.length > 0
      ? topRedMetrics.map((m) => m.insight)
      : [`Maintain defensive shell (${r.strikingDefense}%) and look for low-volume counter opportunities.`];

  const tacticalKeysBlue =
    topBlueMetrics.length > 0
      ? topBlueMetrics.map((m) => m.insight)
      : [`Exploit counter-timing and force scrambles to test ${redFighter.name}'s gas tank.`];

  // Prepend stylistic dynamic tactical guidance
  if (stylisticDynamic) {
    if (stylisticDynamic.type === 'striker_vs_striker_omitted') {
      tacticalKeysRed.unshift(
        `Stand-Up Matchup: Wrestling offense & defense parameters (#6, #13, #14) omitted (both fighters shoot <3 TD/fight); victory hinges strictly on striking volume, accuracy, and defense.`
      );
      tacticalKeysBlue.unshift(
        `Stand-Up Matchup: Wrestling offense & defense parameters (#6, #13, #14) omitted (both fighters shoot <3 TD/fight); victory hinges strictly on striking volume, accuracy, and defense.`
      );
    } else if (stylisticDynamic.favoredSide === 'red') {
      tacticalKeysRed.unshift(stylisticDynamic.summary);
    } else if (stylisticDynamic.favoredSide === 'blue') {
      tacticalKeysBlue.unshift(stylisticDynamic.summary);
    }
  }

  return {
    redWinProb,
    blueWinProb,
    drawProb,
    noContestProb,
    redMethods: {
      koTko: redKoProb,
      submission: redSubProb,
      decision: redDecProbFinal,
      doctorStoppage: redDocProb,
    },
    blueMethods: {
      koTko: blueKoProb,
      submission: blueSubProb,
      decision: blueDecProbFinal,
      doctorStoppage: blueDocProb,
    },
    confidenceTier,
    impliedOddsRed: probToAmericanOdds(redWinProb),
    impliedOddsBlue: probToAmericanOdds(blueWinProb),
    expectedFightDurationRounds: Number(clamp(expectedRounds, 1.1, scheduledRounds).toFixed(2)),
    stylisticSimilarityRedToBluePeers: redPeerComparisons[0]?.similarityToOpponentPct ?? 78,
    stylisticSimilarityBlueToRedPeers: bluePeerComparisons[0]?.similarityToOpponentPct ?? 78,
    redPeerComparisons,
    bluePeerComparisons,
    commonOpponents,
    categoryEdges: {
      striking: {
        red: Math.round(redStrikingComposite),
        blue: Math.round(blueStrikingComposite),
      },
      grappling: {
        red: Math.round(redGrapplingComposite),
        blue: Math.round(blueGrapplingComposite),
      },
      finishing: {
        red: Math.round(redFinishingComposite),
        blue: Math.round(blueFinishingComposite),
      },
      meta: {
        red: Math.round(redMetaComposite),
        blue: Math.round(blueMetaComposite),
      },
    },
    metricContributions,
    roundProjections,
    tacticalKeysRed,
    tacticalKeysBlue,
    lesserStrikesStealProbabilityRed,
    lesserStrikesStealProbabilityBlue,
    stylisticDynamic,
  };
}

/**
 * Runs a fast 10,000-bout Monte Carlo simulation including No Contest (#23) and
 * fights won with fewer significant strikes (#15).
 */
export function runMonteCarloSimulation(
  redFighter: FighterProfile,
  blueFighter: FighterProfile,
  scheduledRounds: 3 | 5,
  prediction: FightPredictionResult,
  seedOffset = 1
): MonteCarloRunSummary {
  const iterations = 10000;
  let seed = (redFighter.name.length * 997 + blueFighter.name.length * 613 + seedOffset * 7919) >>> 0;

  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let redWins = 0;
  let blueWins = 0;
  let draws = 0;
  let noContests = 0;
  let redKoWins = 0;
  let redSubWins = 0;
  let redDecWins = 0;
  let redDocWins = 0;
  let blueKoWins = 0;
  let blueSubWins = 0;
  let blueDecWins = 0;
  let blueDocWins = 0;
  let redWonWithLesserStrikesCount = 0;
  let blueWonWithLesserStrikesCount = 0;
  let totalSigRed = 0;
  let totalSigBlue = 0;
  let totalTdRed = 0;
  let totalTdBlue = 0;

  const samplePlayByPlay: MonteCarloRunSummary['samplePlayByPlay'] = [];

  for (let i = 0; i < iterations; i++) {
    let boutFinished = false;
    let boutWinner: 'Red' | 'Blue' | 'Draw' | 'NC' = 'Draw';
    let boutMethod = 'Unanimous Decision';
    let endRound = scheduledRounds;
    let endTime = '5:00';
    let redTotalStr = 0;
    let blueTotalStr = 0;
    let redRoundsScored = 0;
    let blueRoundsScored = 0;

    // Check for accidental foul / No Contest stoppage (#23)
    if (nextRand() * 100 < prediction.noContestProb) {
      boutFinished = true;
      boutWinner = 'NC';
      boutMethod = 'No Contest (Accidental Eye Poke / Clash of Heads)';
      endRound = 1 + Math.floor(nextRand() * Math.min(2, scheduledRounds));
      endTime = formatSecondsToMMSS(65 + Math.floor(nextRand() * 180));
      redTotalStr = 12 + Math.floor(nextRand() * 15);
      blueTotalStr = 11 + Math.floor(nextRand() * 15);
      noContests++;
    }

    for (let rdIdx = 0; !boutFinished && rdIdx < scheduledRounds; rdIdx++) {
      const rp = prediction.roundProjections[rdIdx];
      const rVar = 0.65 + nextRand() * 0.75;
      const bVar = 0.65 + nextRand() * 0.75;
      const rStr = Math.max(1, Math.round(rp.redExpectedSigStrikes * rVar));
      const bStr = Math.max(1, Math.round(rp.blueExpectedSigStrikes * bVar));
      const rTd = Math.round(rp.redExpectedTakedowns * (0.5 + nextRand()));
      const bTd = Math.round(rp.blueExpectedTakedowns * (0.5 + nextRand()));

      redTotalStr += rStr;
      blueTotalStr += bStr;
      totalTdRed += rTd;
      totalTdBlue += bTd;

      const finishRoll = nextRand() * 100;
      const rStopThresh = rp.redWinStoppageProb / (1 - rdIdx * 0.05);
      const bStopThresh = rp.blueWinStoppageProb / (1 - rdIdx * 0.05);

      if (finishRoll < rStopThresh) {
        boutFinished = true;
        boutWinner = 'Red';
        endRound = rdIdx + 1;
        const sec = 45 + Math.floor(nextRand() * 245);
        endTime = formatSecondsToMMSS(sec);

        const mRoll =
          nextRand() *
          (prediction.redMethods.koTko +
            prediction.redMethods.submission +
            prediction.redMethods.doctorStoppage);
        if (mRoll < prediction.redMethods.koTko) {
          boutMethod = 'KO/TKO (Strikes)';
          redKoWins++;
        } else if (mRoll < prediction.redMethods.koTko + prediction.redMethods.submission) {
          boutMethod = 'Submission';
          redSubWins++;
        } else {
          boutMethod = "Doctor's Stoppage (Cut)";
          redDocWins++;
        }
        redWins++;
        break;
      } else if (finishRoll < rStopThresh + bStopThresh) {
        boutFinished = true;
        boutWinner = 'Blue';
        endRound = rdIdx + 1;
        const sec = 45 + Math.floor(nextRand() * 245);
        endTime = formatSecondsToMMSS(sec);

        const mRoll =
          nextRand() *
          (prediction.blueMethods.koTko +
            prediction.blueMethods.submission +
            prediction.blueMethods.doctorStoppage);
        if (mRoll < prediction.blueMethods.koTko) {
          boutMethod = 'KO/TKO (Strikes)';
          blueKoWins++;
        } else if (mRoll < prediction.blueMethods.koTko + prediction.blueMethods.submission) {
          boutMethod = 'Submission';
          blueSubWins++;
        } else {
          boutMethod = "Doctor's Stoppage (Cut)";
          blueDocWins++;
        }
        blueWins++;
        break;
      }

      const redStealFactor = (redFighter.stats.lesserSigStrikesWins / 12) * 0.14;
      const blueStealFactor = (blueFighter.stats.lesserSigStrikesWins / 12) * 0.14;
      const rdRoll = nextRand();
      const adjRedRdProb = clamp(
        rp.redRoundWinProb / 100 + (rStr < bStr ? redStealFactor : -blueStealFactor),
        0.1,
        0.9
      );
      if (rdRoll < adjRedRdProb) {
        redRoundsScored++;
      } else {
        blueRoundsScored++;
      }
    }

    if (!boutFinished) {
      if (nextRand() * 100 < prediction.drawProb) {
        boutWinner = 'Draw';
        boutMethod = 'Majority Draw';
        draws++;
      } else if (redRoundsScored > blueRoundsScored) {
        boutWinner = 'Red';
        boutMethod =
          redRoundsScored - blueRoundsScored >= 2 ? 'Unanimous Decision' : 'Split Decision';
        redWins++;
        redDecWins++;
      } else {
        boutWinner = 'Blue';
        boutMethod =
          blueRoundsScored - redRoundsScored >= 2 ? 'Unanimous Decision' : 'Split Decision';
        blueWins++;
        blueDecWins++;
      }
    }

    totalSigRed += redTotalStr;
    totalSigBlue += blueTotalStr;

    const wonWithLesserStrikes =
      (boutWinner === 'Red' && redTotalStr < blueTotalStr) ||
      (boutWinner === 'Blue' && blueTotalStr < redTotalStr);

    if (boutWinner === 'Red' && redTotalStr < blueTotalStr) {
      redWonWithLesserStrikesCount++;
    } else if (boutWinner === 'Blue' && blueTotalStr < redTotalStr) {
      blueWonWithLesserStrikesCount++;
    }

    if (samplePlayByPlay.length < 8) {
      const winnerName =
        boutWinner === 'Red'
          ? redFighter.name
          : boutWinner === 'Blue'
          ? blueFighter.name
          : boutWinner === 'NC'
          ? 'No Contest'
          : 'Draw';
      const narrative =
        boutWinner === 'NC'
          ? `Bout halted in R${endRound} (${endTime}) and ruled a No Contest due to an accidental foul.`
          : wonWithLesserStrikes
          ? `${winnerName} prevailed via ${boutMethod} (R${endRound} ${endTime}) despite being out-landed ${Math.min(
              redTotalStr,
              blueTotalStr
            )} to ${Math.max(redTotalStr, blueTotalStr)} in significant strikes.`
          : `${winnerName} secured victory via ${boutMethod} (R${endRound} ${endTime}) with a ${redTotalStr}–${blueTotalStr} significant strike tally.`;

      samplePlayByPlay.push({
        boutId: i + 1,
        winner: boutWinner,
        method: boutMethod,
        round: endRound,
        time: endTime,
        redSigStrikes: redTotalStr,
        blueSigStrikes: blueTotalStr,
        wonWithLesserStrikes,
        narrative,
      });
    }
  }

  return {
    iterations,
    redWins,
    blueWins,
    draws,
    noContests,
    redKoWins,
    redSubWins,
    redDecWins,
    redDocWins,
    blueKoWins,
    blueSubWins,
    blueDecWins,
    blueDocWins,
    redWonWithLesserStrikesCount,
    blueWonWithLesserStrikesCount,
    avgTotalSigStrikesRed: Number((totalSigRed / iterations).toFixed(1)),
    avgTotalSigStrikesBlue: Number((totalSigBlue / iterations).toFixed(1)),
    avgTakedownsRed: Number((totalTdRed / iterations).toFixed(2)),
    avgTakedownsBlue: Number((totalTdBlue / iterations).toFixed(2)),
    samplePlayByPlay,
  };
}
