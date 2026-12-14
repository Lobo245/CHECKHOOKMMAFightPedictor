import React from 'react';
import { formatSecondsToMMSS } from '../data/fighters';
import {
  FighterProfile,
  FightPredictionResult,
  MonteCarloRunSummary,
} from '../types/mma';
import { AutoFitContainer } from './AutoFit';
import { Play, RefreshCw } from 'lucide-react';

interface RoundSimulatorAndMonteCarloProps {
  redFighter: FighterProfile;
  blueFighter: FighterProfile;
  scheduledRounds: 3 | 5;
  prediction: FightPredictionResult;
  monteCarlo: MonteCarloRunSummary;
  onResimulateMonteCarlo: () => void;
}

export const RoundSimulatorAndMonteCarlo: React.FC<RoundSimulatorAndMonteCarloProps> = ({
  redFighter,
  blueFighter,
  scheduledRounds,
  prediction,
  monteCarlo,
  onResimulateMonteCarlo,
}) => {
  return (
    <section id="round-simulator" className="space-y-6">
      {/* Round-by-Round Telemetry Projection Table */}
      <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e2e8f0]/10">
          <div>
            <div className="label-mono mb-1">Round-by-Round Pacing</div>
            <h2 className="text-2xl font-display font-extrabold text-[#e2e8f0] uppercase">
              02. Round-by-Round Pacing &amp; Stoppage Hazard Table ({scheduledRounds} Rounds)
            </h2>
            <p className="text-xs text-[#e2e8f0]/60 mt-1">
              Models cardio decay, cumulative cut/facial attrition, mat control suppression, and 10-9 / 10-8 scorecard probabilities.
            </p>
          </div>
          <div className="label-mono shrink-0">
            5:00 Rounds · Unified MMA Scoring Criteria
          </div>
        </div>


        <AutoFitContainer
          baseFontPx={12}
          minFontPx={5.5}
          className="mt-4"
          fitKey={`${redFighter.id}-${blueFighter.id}-${scheduledRounds}`}
        >
          <table className="w-full text-left border-collapse text-[1em]">
            <thead>
              <tr className="border-b border-[#e2e8f0]/10 font-mono text-[0.86em] uppercase tracking-[0.06em] text-[#e2e8f0]/50">
                <th className="py-[0.65em] px-[0.65em]">Round</th>
                <th className="py-[0.65em] px-[0.65em] text-right">Net Sig. Strikes (R : B)</th>
                <th className="py-[0.65em] px-[0.65em] text-right">Proj. Takedowns (R : B)</th>
                <th className="py-[0.65em] px-[0.65em] text-right">Mat Control (R : B)</th>
                <th className="py-[0.65em] px-[0.65em] text-right">In-Round Finish Hazard</th>
                <th className="py-[0.65em] px-[0.65em] text-right">10-9 Card Edge</th>
                <th className="py-[0.65em] px-[0.65em]">Primary Tactical Driver</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]/10 text-[1em]">
              {prediction.roundProjections.map((rp) => (
                <tr key={rp.round} className="hover:bg-[#0f1012]/60 transition-colors">
                  <td className="py-[0.75em] px-[0.65em] font-mono tabular-nums font-bold text-[#e2e8f0] whitespace-nowrap">
                    Round {rp.round} {rp.round >= 4 ? '· Champ' : ''}
                  </td>
                  <td className="py-[0.75em] px-[0.65em] text-right font-mono tabular-nums whitespace-nowrap">
                    <span className="text-[#ff3e3e] font-bold">{rp.redExpectedSigStrikes}</span>
                    <span className="text-[#e2e8f0]/30 mx-[0.35em]">:</span>
                    <span className="text-[#3b82f6] font-bold">{rp.blueExpectedSigStrikes}</span>
                  </td>
                  <td className="py-[0.75em] px-[0.65em] text-right font-mono tabular-nums whitespace-nowrap">
                    <span className="text-[#ff3e3e]">{rp.redExpectedTakedowns.toFixed(1)}</span>
                    <span className="text-[#e2e8f0]/30 mx-[0.35em]">:</span>
                    <span className="text-[#3b82f6]">{rp.blueExpectedTakedowns.toFixed(1)}</span>
                  </td>
                  <td className="py-[0.75em] px-[0.65em] text-right font-mono tabular-nums whitespace-nowrap">
                    <span className="text-[#ff3e3e]">{formatSecondsToMMSS(rp.redExpectedControlSec)}</span>
                    <span className="text-[#e2e8f0]/30 mx-[0.35em]">:</span>
                    <span className="text-[#3b82f6]">{formatSecondsToMMSS(rp.blueExpectedControlSec)}</span>
                  </td>
                  <td className="py-[0.75em] px-[0.65em] text-right font-mono tabular-nums whitespace-nowrap">
                    <span className="text-[#ff3e3e]">{rp.redWinStoppageProb}%</span>
                    <span className="text-[#e2e8f0]/30 mx-[0.25em]">/</span>
                    <span className="text-[#3b82f6]">{rp.blueWinStoppageProb}%</span>
                  </td>
                  <td className="py-[0.75em] px-[0.65em] text-right font-mono tabular-nums font-bold whitespace-nowrap">
                    {rp.redRoundWinProb >= rp.blueRoundWinProb ? (
                      <span className="text-[#ff3e3e]">Red {rp.redRoundWinProb}%</span>
                    ) : (
                      <span className="text-[#3b82f6]">Blue {rp.blueRoundWinProb}%</span>
                    )}
                  </td>
                  <td className="py-[0.75em] px-[0.65em] text-[#e2e8f0]/75">
                    {rp.dominantFactor}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </AutoFitContainer>
      </div>

      {/* 10,000-Bout Monte Carlo Empirical Simulation Results */}
      <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e2e8f0]/10">
          <div>
            <div className="label-mono mb-1">Stochastic Verification</div>
            <h2 className="text-2xl font-display font-extrabold text-[#e2e8f0] uppercase">
              03. 10,000-Bout Monte Carlo Simulation Engine
            </h2>
            <p className="text-xs text-[#e2e8f0]/60 mt-1">
              Simulates 10,000 full fights with round-by-round strike variance, knockdown spikes, submission scrambles, and ringside doctor checks.
            </p>
          </div>
          <button
            type="button"
            onClick={onResimulateMonteCarlo}
            className="px-5 py-2.5 text-xs font-display font-extrabold uppercase text-[#0f1012] bg-[#ff3e3e] hover:bg-[#ff3e3e]/90 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Re-Run 10,000 Simulations
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#e2e8f0]/10 border border-[#e2e8f0]/10 my-5">
          <div className="bg-[#0f1012] p-4">
            <div className="label-mono">Red Corner Simulated Wins</div>
            <div className="text-2xl font-display font-extrabold text-[#ff3e3e] mt-1">
              {monteCarlo.redWins.toLocaleString()} <span className="text-xs font-mono text-[#e2e8f0]/50">/ 10,000</span>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#e2e8f0]/60 mt-1.5">
              {monteCarlo.redKoWins} KO · {monteCarlo.redSubWins} SUB · {monteCarlo.redDecWins} DEC · {monteCarlo.redDocWins} DOC
            </div>
          </div>

          <div className="bg-[#0f1012] p-4">
            <div className="label-mono">Blue Corner Simulated Wins</div>
            <div className="text-2xl font-display font-extrabold text-[#3b82f6] mt-1">
              {monteCarlo.blueWins.toLocaleString()} <span className="text-xs font-mono text-[#e2e8f0]/50">/ 10,000</span>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#e2e8f0]/60 mt-1.5">
              {monteCarlo.blueKoWins} KO · {monteCarlo.blueSubWins} SUB · {monteCarlo.blueDecWins} DEC · {monteCarlo.blueDocWins} DOC
            </div>
          </div>

          <div className="bg-[#0f1012] p-4">
            <div className="label-mono">Wins With Fewer Sig. Strikes (#15)</div>
            <div className="text-2xl font-display font-extrabold text-[#ff3e3e] mt-1">
              {(monteCarlo.redWonWithLesserStrikesCount + monteCarlo.blueWonWithLesserStrikesCount).toLocaleString()}{' '}
              <span className="text-xs font-mono text-[#e2e8f0]/50">bouts</span>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#e2e8f0]/60 mt-1.5">
              Red: {monteCarlo.redWonWithLesserStrikesCount} · Blue: {monteCarlo.blueWonWithLesserStrikesCount} low-volume wins
            </div>
          </div>

          <div className="bg-[#0f1012] p-4">
            <div className="label-mono">Avg. Fight Telemetry &amp; NC (#23)</div>
            <div className="text-xl font-display font-extrabold text-[#e2e8f0] mt-1">
              {monteCarlo.avgTotalSigStrikesRed} vs {monteCarlo.avgTotalSigStrikesBlue}{' '}
              <span className="text-xs font-mono text-[#e2e8f0]/50">Sig. Str</span>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#e2e8f0]/60 mt-2">
              Draws: {monteCarlo.draws} · No Contests: <span className="text-[#ff3e3e] font-bold">{monteCarlo.noContests}</span>
            </div>
          </div>
        </div>

        {/* Sample Simulated Bout Log & Peer Comparison Matrix */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-3 border-t border-[#e2e8f0]/10">
          {/* Sample Play-by-Play Bouts */}
          <div className="lg:col-span-7 space-y-2.5 min-w-0">
            <h3 className="label-mono text-[#e2e8f0] flex items-center gap-2">
              <Play className="w-3.5 h-3.5 text-[#ff3e3e]" />
              Sample Simulated Bouts from Current 10,000-Run Batch
            </h3>
            <div className="divide-y divide-[#e2e8f0]/10 bg-[#0f1012] border border-[#e2e8f0]/10">
              {monteCarlo.samplePlayByPlay.map((bout) => (
                <div key={bout.boutId} className="p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="text-[#e2e8f0]/40">Sim #{bout.boutId}</span>
                      <span>·</span>
                      <span
                        className={
                          bout.winner === 'Red'
                            ? 'text-[#ff3e3e] font-bold'
                            : bout.winner === 'Blue'
                            ? 'text-[#3b82f6] font-bold'
                            : 'text-[#ff3e3e] font-bold'
                        }
                      >
                        {bout.winner === 'Red'
                          ? redFighter.name
                          : bout.winner === 'Blue'
                          ? blueFighter.name
                          : 'Draw'}
                      </span>
                      <span>·</span>
                      <span className="text-[#e2e8f0]">{bout.method}</span>
                      <span>·</span>
                      <span className="text-[#e2e8f0]/60">
                        R{bout.round} ({bout.time})
                      </span>
                    </div>
                    <p className="text-[#e2e8f0]/60">{bout.narrative}</p>
                  </div>
                  {bout.wonWithLesserStrikes && (
                    <span className="label-mono text-[#ff3e3e] shrink-0">
                      Won w/ Lesser Strikes
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Former Opponent Similarity Breakdown (Metric #16) & Tactical Keys */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4 min-w-0">
            <div className="bg-[#0f1012] border border-[#e2e8f0]/10 p-4 space-y-3">
              <div className="label-mono text-[#ff3e3e]">
                Metric #16: Performance vs Former Opponent Stylistically Similar to Current Opponent
              </div>
              <p className="text-xs text-[#e2e8f0]/60">
                Performance of each fighter against a former opponent who is a stylistically similar fighter to their current opponent:
              </p>

              <div className="space-y-2.5 pt-1">
                <div className="text-xs font-mono font-bold text-[#ff3e3e]">
                  {redFighter.name} vs Former Opponents Similar to {blueFighter.name} ({redFighter.stats.vsSimilarStatsWinPct}% Perf.)
                </div>
                {prediction.redPeerComparisons.map((peer, idx) => (
                  <div
                    key={`red-peer-${idx}-${peer.peerFighterName}`}
                    className="flex items-center justify-between text-xs font-mono tabular-nums border-b border-[#e2e8f0]/10 pb-1.5"
                  >
                    <span className="text-[#e2e8f0]/80">
                      vs {peer.peerFighterName} ({peer.similarityToOpponentPct}% match to {blueFighter.name})
                    </span>
                    <span
                      className={
                        peer.historicalOutcome === 'Win' ? 'text-emerald-400 font-bold' : 'text-[#ff3e3e] font-bold'
                      }
                    >
                      {peer.historicalOutcome} · {peer.method}
                    </span>
                  </div>
                ))}

                <div className="text-xs font-mono font-bold text-[#3b82f6] pt-2">
                  {blueFighter.name} vs Former Opponents Similar to {redFighter.name} ({blueFighter.stats.vsSimilarStatsWinPct}% Perf.)
                </div>
                {prediction.bluePeerComparisons.map((peer, idx) => (
                  <div
                    key={`blue-peer-${idx}-${peer.peerFighterName}`}
                    className="flex items-center justify-between text-xs font-mono tabular-nums border-b border-[#e2e8f0]/10 pb-1.5"
                  >
                    <span className="text-[#e2e8f0]/80">
                      vs {peer.peerFighterName} ({peer.similarityToOpponentPct}% match to {redFighter.name})
                    </span>
                    <span
                      className={
                        peer.historicalOutcome === 'Win' ? 'text-emerald-400 font-bold' : 'text-[#ff3e3e] font-bold'
                      }
                    >
                      {peer.historicalOutcome} · {peer.method}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#0f1012] border border-[#e2e8f0]/10 p-4 space-y-2.5">
              <div className="label-mono text-[#ff3e3e]">
                Primary Statistical Keys to Victory
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="font-mono font-bold text-[#ff3e3e] uppercase">{redFighter.name} Path to Victory:</div>
                {prediction.tacticalKeysRed.map((k, idx) => (
                  <div key={idx} className="text-[#e2e8f0]/80 pl-2">
                    {idx + 1}. {k}
                  </div>
                ))}
                <div className="font-mono font-bold text-[#3b82f6] uppercase pt-2">{blueFighter.name} Path to Victory:</div>
                {prediction.tacticalKeysBlue.map((k, idx) => (
                  <div key={idx} className="text-[#e2e8f0]/80 pl-2">
                    {idx + 1}. {k}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
