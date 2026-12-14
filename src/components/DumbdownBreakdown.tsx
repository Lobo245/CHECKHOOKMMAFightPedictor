import React, { useState } from 'react';
import { formatSecondsToMMSS } from '../data/fighters';
import { getP4pSignificanceScore } from '../data/ufcOfficialRankings';
import { FighterProfile, FightPredictionResult } from '../types/mma';
import { AutoFitContainer } from './AutoFit';
import { ChevronDown, ChevronRight, FileText } from 'lucide-react';

interface DumbdownBreakdownProps {
  redFighter: FighterProfile;
  blueFighter: FighterProfile;
  scheduledRounds: 3 | 5;
  prediction: FightPredictionResult;
}

export const DumbdownBreakdown: React.FC<DumbdownBreakdownProps> = ({
  redFighter,
  blueFighter,
  scheduledRounds,
  prediction,
}) => {
  const [isStatTranslationSelected, setIsStatTranslationSelected] = useState(false);
  const r = redFighter.stats;
  const b = blueFighter.stats;
  const rName = redFighter.name;
  const bName = blueFighter.name;

  const favored = prediction.redWinProb >= prediction.blueWinProb ? redFighter : blueFighter;
  const underdog = prediction.redWinProb >= prediction.blueWinProb ? blueFighter : redFighter;
  const favoredProb = Math.max(prediction.redWinProb, prediction.blueWinProb);
  const favoredMethods =
    prediction.redWinProb >= prediction.blueWinProb ? prediction.redMethods : prediction.blueMethods;

  const topMethodText =
    favoredMethods.koTko >= favoredMethods.submission &&
    favoredMethods.koTko >= favoredMethods.decision
      ? `knocking ${underdog.name} out (${favoredMethods.koTko}% chance)`
      : favoredMethods.submission >= favoredMethods.decision
      ? `making ${underdog.name} tap out via submission (${favoredMethods.submission}% chance)`
      : `winning on the judges' scorecards after ${scheduledRounds} rounds (${favoredMethods.decision}% chance)`;

  const getContrib = (num: number) =>
    prediction.metricContributions.find((m) => m.number === num);

  // 23 Plain-English Descriptive Sentences (including conditional omission notices & 5% / <5-pt parity rule)
  const simplifiedSentences: {
    num: number;
    title: string;
    sentence: string;
    edge: 'red' | 'blue' | 'even';
    omitted?: boolean;
  }[] = [
    {
      num: 1,
      title: 'Significant Strike Count (Output Pace)',
      edge: getContrib(1)?.advantageSide ?? 'even',
      sentence:
        getContrib(1)?.advantageSide === 'even'
          ? `${rName} (${r.sigStrikesPerRound.toFixed(1)}/rd) and ${bName} (${b.sigStrikesPerRound.toFixed(1)}/rd) differ by 5% or less in significant strike volume, so this parameter is treated as EVEN for both fighters.`
          : r.sigStrikesPerRound >= b.sigStrikesPerRound
          ? `${rName} is the busier striker, landing about ${r.sigStrikesPerRound.toFixed(1)} hard shots per round (${(r.sigStrikesPerRound * scheduledRounds).toFixed(0)} over a ${scheduledRounds}-round fight) compared to ${bName}'s ${b.sigStrikesPerRound.toFixed(1)} per round.`
          : `${bName} is the much busier volume striker, landing roughly ${b.sigStrikesPerRound.toFixed(1)} hard shots every round (${(b.sigStrikesPerRound * scheduledRounds).toFixed(0)} over ${scheduledRounds} rounds) compared to ${rName}'s ${r.sigStrikesPerRound.toFixed(1)} per round.`,
    },
    {
      num: 2,
      title: 'Strike Accuracy (Shot Precision)',
      edge: getContrib(2)?.advantageSide ?? 'even',
      sentence: `${rName} lands ${r.strikeAccuracy}% of the punches and kicks they throw, while ${bName} connects on ${b.strikeAccuracy}% of their attacks${
        getContrib(2)?.advantageSide === 'even'
          ? ' (within the <5 rating / ≤5% parity threshold, making this parameter EVEN).'
          : `—meaning ${r.strikeAccuracy >= b.strikeAccuracy ? rName : bName} wastes less energy missing in the air.`
      }`,
    },
    {
      num: 3,
      title: 'Striking Defense (Avoiding Damage)',
      edge: getContrib(3)?.advantageSide ?? 'even',
      sentence: `${rName} successfully blocks or dodges ${r.strikingDefense}% of incoming strikes, whereas ${bName} avoids ${b.strikingDefense}%${
        getContrib(3)?.advantageSide === 'even'
          ? ' (within the <5 rating / ≤5% parity threshold, making this parameter EVEN).'
          : `—making ${r.strikingDefense >= b.strikingDefense ? rName : bName} harder to hit cleanly on the feet.`
      }`,
    },
    {
      num: 4,
      title: 'KO/TKO per Fight (All UFC Bouts · No. of KO/TKO ÷ Total UFC Fights)',
      edge: getContrib(4)?.advantageSide ?? 'even',
      sentence: `Across every single bout they have fought in the UFC, ${rName} averages ${r.koTkoWins.toFixed(2)} KO/TKOs per fight (${(r.koTkoWins * 100).toFixed(0)}% · ${redFighter.contextual?.rawKoTkoCount ?? Math.round(r.koTkoWins * (redFighter.record.wins + redFighter.record.losses + redFighter.record.draws))} KO/TKOs in ${redFighter.contextual?.totalFightsCount ?? (redFighter.record.wins + redFighter.record.losses + redFighter.record.draws)} bouts) compared to ${bName}'s ${b.koTkoWins.toFixed(2)} KO/TKOs per fight (${(b.koTkoWins * 100).toFixed(0)}% · ${blueFighter.contextual?.rawKoTkoCount ?? Math.round(b.koTkoWins * (blueFighter.record.wins + blueFighter.record.losses + blueFighter.record.draws))} KO/TKOs in ${blueFighter.contextual?.totalFightsCount ?? (blueFighter.record.wins + blueFighter.record.losses + blueFighter.record.draws)} bouts)${
        getContrib(4)?.advantageSide === 'even'
          ? '—within 5% parity, making knockout rate EVEN for both corners.'
          : `, giving ${r.koTkoWins >= b.koTkoWins ? rName : bName} the higher per-bout knockout finish rate.`
      }`,
    },
    {
      num: 5,
      title: 'Knockdowns Per Fight (Past 4 Fights · Chin-Dropping Impact)',
      edge: getContrib(5)?.advantageSide ?? 'even',
      sentence: `Across their past 4 fights, ${rName} drops opponents to the canvas ${r.knockdownsPerFight.toFixed(2)} times per fight versus ${bName}'s ${b.knockdownsPerFight.toFixed(2)} knockdowns per fight, which heavily sways judges and creates sudden finish opportunities.`,
    },
    {
      num: 6,
      title: 'Takedowns Per Round & Fight (All UFC Bouts · Wrestling Frequency)',
      omitted: getContrib(6)?.omitted,
      edge: getContrib(6)?.advantageSide ?? 'even',
      sentence: getContrib(6)?.omitted
        ? `${getContrib(6)?.omittedReason}`
        : `Across every single bout fought in the UFC, ${rName} drags opponents to the mat ${r.takedownsPerRound.toFixed(1)} times per round (${(r.takedownsPerRound * scheduledRounds).toFixed(1)} per ${scheduledRounds}-round fight), while ${bName} scores ${b.takedownsPerRound.toFixed(1)} takedowns per round.`,
    },
    {
      num: 7,
      title: 'Control Time (Past 4 Fights · Holding the Opponent Down)',
      edge: getContrib(7)?.advantageSide ?? 'even',
      sentence: `Across the past 4 fights, out of every 5-minute round ${rName} typically pins or controls opponents for ${formatSecondsToMMSS(r.controlTimeSecPerRound)} compared to ${bName}'s ${formatSecondsToMMSS(b.controlTimeSecPerRound)}.`,
    },
    {
      num: 8,
      title: 'Decision Wins (All UFC Bouts · Full-Distance Stamina & Judge Appeal)',
      edge: getContrib(8)?.advantageSide ?? 'even',
      sentence: `Across every single bout fought in the UFC, ${rName} has won ${r.decisionWins} decisions on the judges' scorecards compared to ${bName}'s ${b.decisionWins} decision wins.`,
    },
    {
      num: 9,
      title: 'Ground Strikes (Past 4 Fights · Ground-and-Pound Damage)',
      edge: getContrib(9)?.advantageSide ?? 'even',
      sentence: `Once the fight hits the floor (across the past 4 fights), ${rName} lands ${r.groundStrikesPerRound.toFixed(1)} heavy ground strikes per round while ${bName} lands ${b.groundStrikesPerRound.toFixed(1)} per round from top position.`,
    },
    {
      num: 10,
      title: 'Submissions (Past 4 Fights · Chokes & Joint Locks)',
      edge: getContrib(10)?.advantageSide ?? 'even',
      sentence: `In their past 4 fights, ${rName} has forced ${r.submissionWins}/4 opponents to tap out versus ${bName}'s ${b.submissionWins}/4 submission wins, showing who is more dangerous when necks or limbs are exposed in scrambles.`,
    },
    {
      num: 11,
      title: 'Submission Defense (Past 4 Fights · Escaping Chokes & Locks)',
      edge: getContrib(11)?.advantageSide ?? 'even',
      sentence: `Across the past 4 fights, ${rName} escapes ${r.submissionDefense}% of submission attempts against them, while ${bName} escapes ${b.submissionDefense}%.`,
    },
    {
      num: 12,
      title: "Doctors' Stoppages (All UFC Bouts · Cuts & Facial Damage)",
      edge: getContrib(12)?.advantageSide ?? 'even',
      sentence: `Across every single bout fought in the UFC, ${rName} has won ${r.doctorStoppageWins} fight(s) via ringside doctor stoppage due to severe cuts or swelling, compared to ${bName}'s ${b.doctorStoppageWins}.`,
    },
    {
      num: 13,
      title: 'Takedown Defense (Past 4 Fights · Staying on the Feet)',
      omitted: getContrib(13)?.omitted,
      edge: getContrib(13)?.advantageSide ?? 'even',
      sentence: getContrib(13)?.omitted
        ? `${getContrib(13)?.omittedReason}`
        : `Over the past 4 fights, ${rName} stuffs ${r.takedownDefense}% of takedown attempts to keep the fight standing, whereas ${bName} stops ${b.takedownDefense}% of opponent wrestling shots.`,
    },
    {
      num: 14,
      title: 'Takedown Accuracy (Past 4 Fights · Finishing Wrestling Shots)',
      omitted: getContrib(14)?.omitted,
      edge: getContrib(14)?.advantageSide ?? 'even',
      sentence: getContrib(14)?.omitted
        ? `${getContrib(14)?.omittedReason}`
        : `Across the past 4 fights, when shooting for a takedown ${rName} completes it ${r.takedownAccuracy}% of the time compared to ${bName}'s ${b.takedownAccuracy}% conversion rate.`,
    },
    {
      num: 15,
      title: 'Winning Despite Landing Fewer Strikes (Past 4 Fights · Stealing Bouts)',
      edge: getContrib(15)?.advantageSide ?? 'even',
      sentence: `In their past 4 fights, ${rName} has won ${r.lesserSigStrikesWins}/4 bouts even when the opponent landed more total strikes (${prediction.lesserStrikesStealProbabilityRed}% steal index here), while ${bName} has pulled off ${b.lesserSigStrikesWins}/4 low-volume wins (${prediction.lesserStrikesStealProbabilityBlue}% steal index).`,
    },
    {
      num: 16,
      title: 'Performance vs Former Opponent Stylistically Similar to Current Opponent (All UFC Bouts)',
      edge: getContrib(16)?.advantageSide ?? 'even',
      sentence: `Looking at each fighter's performance against a former opponent who is a stylistically similar fighter to their current opponent, ${rName} faced former opponent ${prediction.redPeerComparisons[0]?.peerFighterName || 'a stylistic peer'} (${prediction.redPeerComparisons[0]?.similarityToOpponentPct ?? 80}% stylistic match to ${bName} · ${prediction.redPeerComparisons[0]?.historicalOutcome || 'Win'} via ${prediction.redPeerComparisons[0]?.method || 'Decision'}) with a ${r.vsSimilarStatsWinPct}% performance rating, while ${bName} faced former opponent ${prediction.bluePeerComparisons[0]?.peerFighterName || 'a stylistic peer'} (${prediction.bluePeerComparisons[0]?.similarityToOpponentPct ?? 80}% stylistic match to ${rName} · ${prediction.bluePeerComparisons[0]?.historicalOutcome || 'Win'} via ${prediction.bluePeerComparisons[0]?.method || 'Decision'}) with a ${b.vsSimilarStatsWinPct}% performance rating.`,
    },
    {
      num: 17,
      title: 'Comparison of the Very Previous Opponents of Each of the Fighters (Significant Parameter)',
      edge: getContrib(17)?.advantageSide ?? 'even',
      sentence: `Comparing the very previous opponent of each fighter with latest fight telemetry (Significant Parameter): ${rName}'s very previous opponent was ${
        redFighter.previousFight?.opponent || redFighter.contextual?.pastOpponents[0]?.opponentName || 'a ranked contender'
      } at ${redFighter.previousFight?.event || 'UFC'} (${
        redFighter.previousFight?.result || redFighter.contextual?.pastOpponents[0]?.result || 'Win'
      } via ${
        redFighter.previousFight?.method || redFighter.contextual?.pastOpponents[0]?.method || 'Decision'
      }, R${redFighter.previousFight?.roundFinished || redFighter.contextual?.pastOpponents[0]?.round || 3} · ${
        (redFighter.previousFight?.sigStrikesLanded ?? 45) - (redFighter.previousFight?.opponentSigStrikesLanded ?? 35) >= 0 ? '+' : ''
      }${(redFighter.previousFight?.sigStrikesLanded ?? 45) - (redFighter.previousFight?.opponentSigStrikesLanded ?? 35)} strike margin, ${
        redFighter.previousFight?.strikeAccuracyPct ?? 52
      }% strike accuracy, ${
        redFighter.previousFight?.knockdowns ?? 0
      } KD, ${
        formatSecondsToMMSS(redFighter.previousFight?.controlTimeSec || 60)
      } control) with a ${r.pastOpponentsQualityIndex ?? 80}/100 quality rating, whereas ${bName}'s very previous opponent was ${
        blueFighter.previousFight?.opponent || blueFighter.contextual?.pastOpponents[0]?.opponentName || 'a ranked contender'
      } at ${blueFighter.previousFight?.event || 'UFC'} (${
        blueFighter.previousFight?.result || blueFighter.contextual?.pastOpponents[0]?.result || 'Win'
      } via ${
        blueFighter.previousFight?.method || blueFighter.contextual?.pastOpponents[0]?.method || 'Decision'
      }, R${blueFighter.previousFight?.roundFinished || blueFighter.contextual?.pastOpponents[0]?.round || 3} · ${
        (blueFighter.previousFight?.sigStrikesLanded ?? 45) - (blueFighter.previousFight?.opponentSigStrikesLanded ?? 35) >= 0 ? '+' : ''
      }${(blueFighter.previousFight?.sigStrikesLanded ?? 45) - (blueFighter.previousFight?.opponentSigStrikesLanded ?? 35)} strike margin, ${
        blueFighter.previousFight?.strikeAccuracyPct ?? 52
      }% strike accuracy, ${
        blueFighter.previousFight?.knockdowns ?? 0
      } KD, ${
        formatSecondsToMMSS(blueFighter.previousFight?.controlTimeSec || 60)
      } control) with a ${b.pastOpponentsQualityIndex ?? 80}/100 quality rating.`,
    },
    {
      num: 18,
      title: 'Comeback Performance After a Loss',
      omitted: getContrib(18)?.omitted,
      edge: getContrib(18)?.advantageSide ?? 'even',
      sentence: getContrib(18)?.omitted
        ? `${getContrib(18)?.omittedReason} Because one or both fighters have never lost a professional fight, post-loss comeback stats are automatically omitted.`
        : `When bouncing back from a defeat, ${rName} wins ${r.comebackAfterLossWinPct ?? 80}% of their next fights (${redFighter.contextual?.comebackAfterLossRecord}), while ${bName} rebounds at a ${b.comebackAfterLossWinPct ?? 80}% rate (${blueFighter.contextual?.comebackAfterLossRecord}).`,
    },
    {
      num: 19,
      title: 'Short-Notice Fight Performance Stats',
      omitted: getContrib(19)?.omitted,
      edge: getContrib(19)?.advantageSide ?? 'even',
      sentence: getContrib(19)?.omitted
        ? `${getContrib(19)?.omittedReason} Since short-notice data does not exist for both fighters, this variable is omitted from the prediction.`
        : `In fights taken on less than 3 weeks' notice, ${rName} holds a ${r.shortNoticeWinPct ?? 75}% performance rating (${redFighter.contextual?.shortNoticeRecord}), whereas ${bName} scores ${b.shortNoticeWinPct ?? 75}% (${blueFighter.contextual?.shortNoticeRecord}).`,
    },
    {
      num: 20,
      title: 'Total Weight Cut (Favours Less Weight Cut)',
      edge: getContrib(20)?.advantageSide ?? 'even',
      sentence: `${rName} cuts ${(r.totalWeightCutLbs ?? 18).toFixed(1)} lbs of water weight while ${bName} cuts ${(b.totalWeightCutLbs ?? 18).toFixed(1)} lbs—this parameter favours the fighter with LESS total weight cut (${
        (r.totalWeightCutLbs ?? 18) <= (b.totalWeightCutLbs ?? 18) ? rName : bName
      }) because shedding less water preserves brain hydration, chin durability, and late-round cardio.`,
    },
    {
      num: 21,
      title: 'Comparison of Round Momentum of Very Last Fight won by decision of Red Corner & Blue Corner Fighters Separately',
      omitted: getContrib(21)?.omitted,
      edge: getContrib(21)?.advantageSide ?? 'even',
      sentence: getContrib(21)?.omitted
        ? `${getContrib(21)?.omittedReason} Round momentum in decision victories is evaluated only when both fighters have recorded a decision win in their careers.`
        : `Comparing the round momentum of the very last fight won by decision of Red Corner and Blue Corner fighters separately: Red Corner (${rName} in ${
            redFighter.contextual?.lastDecisionWinMomentum?.boutLabel ||
            redFighter.contextual?.past3FightsMomentum?.find((m) => m.boutLabel.toLowerCase().includes('decision'))?.boutLabel ||
            'their last decision win'
          }) posted round-by-round momentum scores of ${
            (
              redFighter.contextual?.lastDecisionWinMomentum?.rounds ||
              redFighter.contextual?.past3FightsMomentum?.find((m) => m.boutLabel.toLowerCase().includes('decision'))?.rounds ||
              []
            )
              .map((rd) => `R${rd.round}: ${rd.momentumScore}/100`)
              .join(', ') || 'strong round momentum'
          } (${r.past3FightsMomentumIndex ?? 82}/100 overall), while Blue Corner (${bName} in ${
            blueFighter.contextual?.lastDecisionWinMomentum?.boutLabel ||
            blueFighter.contextual?.past3FightsMomentum?.find((m) => m.boutLabel.toLowerCase().includes('decision'))?.boutLabel ||
            'their last decision win'
          }) posted round-by-round momentum scores of ${
            (
              blueFighter.contextual?.lastDecisionWinMomentum?.rounds ||
              blueFighter.contextual?.past3FightsMomentum?.find((m) => m.boutLabel.toLowerCase().includes('decision'))?.rounds ||
              []
            )
              .map((rd) => `R${rd.round}: ${rd.momentumScore}/100`)
              .join(', ') || 'strong round momentum'
          } (${b.past3FightsMomentumIndex ?? 82}/100 overall).`,
    },
    {
      num: 22,
      title: 'Common Former Opponents Comparison (Both Fighters’ Records)',
      omitted: getContrib(22)?.omitted,
      edge: getContrib(22)?.advantageSide ?? 'even',
      sentence: getContrib(22)?.omitted
        ? `${getContrib(22)?.omittedReason} Common Former Opponents Comparison is automatically omitted.`
        : `Comparing only former opponents common in both ${rName} and ${bName}'s records (${prediction.commonOpponents.map((c) => c.opponentName).join(', ')}): ${rName} posted a ${getContrib(22)?.redRaw ?? 85}/100 performance rating against their shared former opposition compared to ${bName}'s ${getContrib(22)?.blueRaw ?? 82}/100.`,
    },
    {
      num: 23,
      title: 'No Contest (NC) & Foul Stats',
      edge: getContrib(23)?.advantageSide ?? 'even',
      sentence: `Across their past 4 fights, ${rName} has ${r.noContestCount ?? 0} No Contest(s) and ${bName} has ${b.noContestCount ?? 0} No Contest(s), creating a ${prediction.noContestProb}% probability that this fight ends early due to an accidental eye poke or clash of heads.`,
    },
    {
      num: 24,
      title: 'Number of Ranked Opponents in the UFC Divided by Total Fights in the UFC (Significant Parameter)',
      edge: getContrib(24)?.advantageSide ?? 'even',
      sentence: `Significant Parameter — Number of ranked opponents in the UFC divided by total fights in the UFC: ${rName} has faced ${
        redFighter.contextual?.rankedOpponentsFacedCount ?? Math.round((r.rankedOpponentsPerUfcFight ?? 0.5) * (redFighter.contextual?.ufcBoutsCount ?? 8))
      } ranked UFC opponents across ${
        redFighter.contextual?.ufcBoutsCount ?? 8
      } total UFC fights (${(r.rankedOpponentsPerUfcFight ?? 0.5).toFixed(2)} ratio · ${((r.rankedOpponentsPerUfcFight ?? 0.5) * 100).toFixed(0)}%), compared to ${bName}'s ${
        blueFighter.contextual?.rankedOpponentsFacedCount ?? Math.round((b.rankedOpponentsPerUfcFight ?? 0.5) * (blueFighter.contextual?.ufcBoutsCount ?? 8))
      } ranked UFC opponents across ${
        blueFighter.contextual?.ufcBoutsCount ?? 8
      } total UFC fights (${(b.rankedOpponentsPerUfcFight ?? 0.5).toFixed(2)} ratio · ${((b.rankedOpponentsPerUfcFight ?? 0.5) * 100).toFixed(0)}%).`,
    },
    {
      num: 25,
      title: 'Pound-for-Pound (P4P) Rank (Higher Rank = More Significance)',
      omitted: getContrib(25)?.omitted,
      edge: getContrib(25)?.advantageSide ?? 'even',
      sentence: getContrib(25)?.omitted
        ? `${getContrib(25)?.omittedReason} Because neither fighter is ranked in the UFC Pound-for-Pound rankings, this parameter is automatically omitted.`
        : `Pound-for-Pound Rank (where the higher the P4P rank, the more significance the fighter has): ${rName} is ${
            (r.poundForPoundRank ?? 16) <= 15
              ? `ranked #${Math.round(r.poundForPoundRank ?? 16)} P4P (${getP4pSignificanceScore(r.poundForPoundRank)} significance points)`
              : 'Unranked in P4P (0 significance points)'
          }, whereas ${bName} is ${
            (b.poundForPoundRank ?? 16) <= 15
              ? `ranked #${Math.round(b.poundForPoundRank ?? 16)} P4P (${getP4pSignificanceScore(b.poundForPoundRank)} significance points)`
              : 'Unranked in P4P (0 significance points)'
          }.`,
    },
  ];

  return (
    <div className="space-y-6 min-w-0">
      {/* Section 1: Plain-English ("Dumbdown") Fight Summary */}
      <section id="dumbdown-section" className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-6 space-y-5 min-w-0 overflow-hidden">
        <div className="border-b border-[#e2e8f0]/10 pb-4">
          <div className="label-mono mb-1">Plain-English Narrative</div>
          <h2 className="text-2xl font-display font-extrabold text-[#e2e8f0] uppercase">
            Plain-English (&ldquo;Dumbdown&rdquo;) Fight Summary
          </h2>
          <p className="text-xs text-[#e2e8f0]/60 mt-1">
            Executive cage breakdown explaining the favored fighter, path to victory, and overall stylistic matchup in plain English.
          </p>
        </div>

        {/* Executive Plain-English Story Box */}
        <div className="bg-[#0f1012] border border-[#e2e8f0]/10 p-4 space-y-2.5">
          <div className="label-mono text-[#ff3e3e]">
            The Bottom Line in Plain English
          </div>
          <p className="text-sm text-[#e2e8f0]/90 leading-relaxed">
            If <strong>{rName}</strong> (training out of{' '}
            <span className="text-[#ff3e3e] font-semibold">
              {redFighter.gym || 'Elite MMA Camp'}
            </span>
            ) and <strong>{bName}</strong> (training out of{' '}
            <span className="text-[#ff3e3e] font-semibold">
              {blueFighter.gym || 'Elite MMA Camp'}
            </span>
            ) fight over <strong>{scheduledRounds} rounds</strong>, our 25-parameter model favors{' '}
            <strong className={favored.id === redFighter.id ? 'text-[#ff3e3e]' : 'text-[#3b82f6]'}>
              {favored.name} ({favoredProb}% chance to win)
            </strong>
            , with their most likely path to victory being <strong>{topMethodText}</strong>.{' '}
            {r.sigStrikesPerRound > b.sigStrikesPerRound
              ? `${rName} throws more volume on the feet (${r.sigStrikesPerRound} vs ${b.sigStrikesPerRound} strikes per round), `
              : `${bName} throws more volume on the feet (${b.sigStrikesPerRound} vs ${r.sigStrikesPerRound} strikes per round), `}
            while{' '}
            {r.controlTimeSecPerRound > b.controlTimeSecPerRound
              ? `${rName} dominates the wrestling and mat control (${formatSecondsToMMSS(r.controlTimeSecPerRound)} vs ${formatSecondsToMMSS(b.controlTimeSecPerRound)} per round). `
              : `${bName} holds the edge in wrestling and mat control (${formatSecondsToMMSS(b.controlTimeSecPerRound)} vs ${formatSecondsToMMSS(r.controlTimeSecPerRound)} per round). `}
            Even if {favored.name} gets out-struck on total volume, they carry a{' '}
            <strong>
              {favored.id === redFighter.id
                ? prediction.lesserStrikesStealProbabilityRed
                : prediction.lesserStrikesStealProbabilityBlue}
              % Low-Volume Steal Index
            </strong>{' '}
            to win rounds via heavier single-shot damage, takedowns, or submissions. There is also a{' '}
            <strong>{prediction.noContestProb}% No-Contest risk</strong> and{' '}
            <strong>{prediction.drawProb}% Draw chance</strong>.
          </p>

          {prediction.stylisticDynamic && (
            <div
              className={`p-3.5 border text-xs font-mono mt-3 ${
                prediction.stylisticDynamic.type === 'striker_vs_striker_omitted'
                  ? 'bg-amber-500/10 border-amber-400/50 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.12)]'
                  : prediction.stylisticDynamic.favoredSide === 'red'
                  ? 'bg-[#ff3e3e]/10 border-[#ff3e3e]/50 text-[#ff3e3e] shadow-[0_0_10px_rgba(255,62,62,0.12)]'
                  : 'bg-[#3b82f6]/10 border-[#3b82f6]/50 text-blue-200 shadow-[0_0_10px_rgba(59,130,246,0.12)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                <span className="font-bold uppercase tracking-wider text-sm">
                  {prediction.stylisticDynamic.title}
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold border rounded-xs uppercase bg-[#0f1012]">
                  {prediction.stylisticDynamic.badge}
                </span>
              </div>
              <p className="text-[11.5px] text-[#e2e8f0]/90 leading-relaxed">
                {prediction.stylisticDynamic.summary}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Separate 25-Stat Translation Section (Requires Selection to Show) */}
      <section
        id="stat-translation-section"
        className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-6 space-y-5 min-w-0 overflow-hidden"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
          <div className="min-w-0">
            <div className="label-mono text-[#ff3e3e] mb-1">
              25-Parameter Plain-English Breakdown
            </div>
            <h2 className="text-2xl font-display font-extrabold text-[#e2e8f0] uppercase">
              25-Stat Translation
            </h2>
            <p className="text-xs text-[#e2e8f0]/60 mt-1">
              Every raw number and conditional career rule translated into simple, everyday sentences explaining what actually happens inside the cage.
            </p>
          </div>

          <div className="sm:w-auto w-full shrink-0 max-w-full min-w-0">
            <AutoFitContainer
              baseFontPx={12}
              minFontPx={8}
              fitKey={isStatTranslationSelected ? 'open' : 'closed'}
            >
              <button
                type="button"
                onClick={() => setIsStatTranslationSelected((prev) => !prev)}
                className={`w-full sm:w-auto px-[1.15em] py-[0.75em] text-[1em] font-mono uppercase tracking-wider border transition-colors whitespace-nowrap flex items-center justify-center gap-[0.55em] cursor-pointer ${
                  isStatTranslationSelected
                    ? 'bg-[#ff3e3e] text-[#0f1012] border-[#ff3e3e] font-bold'
                    : 'bg-[#0f1012] text-[#e2e8f0] border-[#e2e8f0]/20 hover:border-[#ff3e3e] hover:text-[#ff3e3e]'
                }`}
              >
                <FileText className="w-[1.15em] h-[1.15em] shrink-0" />
                <span>{isStatTranslationSelected ? 'Hide 25-Stat Translation' : 'Select to Show 25-Stat Translation'}</span>
                {isStatTranslationSelected ? (
                  <ChevronDown className="w-[1.25em] h-[1.25em] shrink-0" />
                ) : (
                  <ChevronRight className="w-[1.25em] h-[1.25em] shrink-0" />
                )}
              </button>
            </AutoFitContainer>
          </div>
        </div>

        {isStatTranslationSelected && (
          <div className="pt-4 border-t border-[#e2e8f0]/10 grid grid-cols-1 md:grid-cols-2 gap-3.5 min-w-0">
            {simplifiedSentences.map((item) => (
              <div
                key={item.num}
                className={`bg-[#0f1012] border p-4 space-y-1.5 min-w-0 overflow-hidden ${
                  item.omitted ? 'border-[#e2e8f0]/5 opacity-70' : 'border-[#e2e8f0]/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-display font-extrabold uppercase text-[#e2e8f0]">
                    <span className="font-mono tabular-nums text-xs text-[#ff3e3e] mr-1.5">
                      {item.num < 10 ? `0${item.num}.` : `${item.num}.`}
                    </span>
                    {item.title}
                  </span>
                  <span className="label-mono shrink-0">
                    {item.omitted ? (
                      <span className="text-[#ff3e3e]">Omitted by Rule</span>
                    ) : item.edge === 'red' ? (
                      <span className="text-[#ff3e3e] font-bold">Favors {rName.split(' ').pop()}</span>
                    ) : item.edge === 'blue' ? (
                      <span className="text-[#3b82f6] font-bold">Favors {bName.split(' ').pop()}</span>
                    ) : (
                      <span className="text-[#e2e8f0]/50">Even</span>
                    )}
                  </span>
                </div>
                <p className="text-xs text-[#e2e8f0]/75 leading-relaxed">{item.sentence}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
