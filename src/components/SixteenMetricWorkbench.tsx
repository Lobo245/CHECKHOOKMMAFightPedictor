import React, { useState } from 'react';
import { METRIC_DEFINITIONS, formatSecondsToMMSS } from '../data/fighters';
import { UFC_OFFICIAL_RANKINGS_MAP, getP4pSignificanceScore } from '../data/ufcOfficialRankings';
import { normalizeFighterNameKey } from '../data/fullUfcRoster';
import {
  CategoryWeights,
  FighterProfile,
  FighterStats16,
  FightPredictionResult,
  MetricCategory,
} from '../types/mma';
import { RotateCcw, Sliders } from 'lucide-react';
import { AutoFitContainer } from './AutoFit';

interface SixteenMetricWorkbenchProps {
  redFighter: FighterProfile;
  blueFighter: FighterProfile;
  scheduledRounds: 3 | 5;
  prediction: FightPredictionResult;
  weights: CategoryWeights;
  onUpdateRedStat: (key: keyof FighterStats16, val: number) => void;
  onUpdateBlueStat: (key: keyof FighterStats16, val: number) => void;
  onUpdateWeights: (weights: CategoryWeights) => void;
  onResetToPresetDefaults: () => void;
}

export const SixteenMetricWorkbench: React.FC<SixteenMetricWorkbenchProps> = ({
  redFighter,
  blueFighter,
  scheduledRounds,
  prediction,
  weights,
  onUpdateRedStat,
  onUpdateBlueStat,
  onUpdateWeights,
  onResetToPresetDefaults,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | MetricCategory>('all');
  const [showWeightTuner, setShowWeightTuner] = useState(false);

  const filteredMetrics =
    activeTab === 'all'
      ? METRIC_DEFINITIONS
      : METRIC_DEFINITIONS.filter((m) => m.category === activeTab);

  const activeMetricsCount = prediction.metricContributions.filter((m) => !m.omitted).length;
  const omittedMetricsCount = prediction.metricContributions.filter((m) => m.omitted).length;

  const categoryLabels: { id: 'all' | MetricCategory; label: string }[] = [
    { id: 'all', label: 'All 25 Parameters' },
    { id: 'striking', label: 'Striking (1–3, 5)' },
    { id: 'grappling', label: 'Grappling & Control (6–7, 9, 13–14)' },
    { id: 'finishing', label: 'Finishing & Durability (4, 8, 10–12)' },
    { id: 'meta', label: 'Low-Strike & Peer Meta (15–16)' },
    { id: 'contextual', label: 'Contextual & History (17–25)' },
  ];

  return (
    <section id="metric-matrix" className="space-y-5 min-w-0">
      {/* Header & Interactive Category Filter Bar */}
      <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-6 min-w-0 overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#e2e8f0]/10 min-w-0">
          <div className="min-w-0">
            <div className="label-mono mb-1">Interactive Parameter Lab · All UFC Bouts &amp; Past 4 Fights Calibration</div>
            <h2 className="text-2xl font-display font-extrabold text-[#e2e8f0] uppercase">
              01. 25-Parameter Combat Telemetry &amp; Contextual History Workbench
            </h2>
            <p className="text-xs text-[#e2e8f0]/60 mt-1">
              Parameters #4 (KO/TKO per Fight), #6 (Takedowns Per Round &amp; Fight), #8 (Decision Wins), #12 (Doctors&apos; Stoppages), #16 (Performance vs Former Opponent Stylistically Similar to Current Opponent), #24 (Number of Ranked Opponents in the UFC ÷ Total Fights in the UFC), and #25 (Pound-for-Pound Rank, omitted if neither fighter is P4P ranked) include data across UFC bouts; with ≤5% / &lt;5-pt parity equalization.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setShowWeightTuner((prev) => !prev)}
              className={`px-3.5 py-2 text-xs font-mono uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                showWeightTuner
                  ? 'bg-[#ff3e3e]/15 border-[#ff3e3e] text-[#ff3e3e]'
                  : 'bg-[#0f1012] border-[#e2e8f0]/15 text-[#e2e8f0]/80 hover:text-white hover:border-[#e2e8f0]/40'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Model Category Weights
            </button>

            <button
              type="button"
              onClick={onResetToPresetDefaults}
              className="px-3.5 py-2 text-xs font-mono uppercase tracking-wider bg-[#0f1012] border border-[#e2e8f0]/15 text-[#e2e8f0]/80 hover:text-white hover:border-[#e2e8f0]/40 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Fighter Stats
            </button>
          </div>
        </div>

        {/* Optional Model Category Weight Tuner */}
        {showWeightTuner && (
          <div className="my-4 p-4 bg-[#0f1012] border border-[#e2e8f0]/15">
            <div className="flex items-center justify-between mb-3">
              <span className="label-mono text-[#ff3e3e]">
                Algorithmic Category Weighting Multipliers
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateWeights({ striking: 25, grappling: 25, finishing: 25, meta: 25 })
                }
                className="label-mono hover:text-white underline whitespace-nowrap shrink-0"
              >
                Restore Equal 25% Balance
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { key: 'striking' as const, label: 'Striking (Metrics 1, 2, 3, 5)' },
                { key: 'grappling' as const, label: 'Grappling (Metrics 6, 7, 9, 13, 14)' },
                { key: 'finishing' as const, label: 'Finishing (Metrics 4, 8, 10, 11, 12)' },
                { key: 'meta' as const, label: 'Meta & Contextual (Metrics 15–25)' },
              ].map((item) => (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="label-mono text-[#e2e8f0]">{item.label}</span>
                    <span className="font-mono tabular-nums text-xs text-[#ff3e3e] font-bold">
                      {weights[item.key]}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={60}
                    step={5}
                    value={weights[item.key]}
                    onChange={(e) =>
                      onUpdateWeights({
                        ...weights,
                        [item.key]: Number(e.target.value),
                      })
                    }
                    className="w-full telemetry-slider"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Interactive Category Segmented Filter Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 min-w-0">
          <div className="flex-1 min-w-0 max-w-full bg-[#0f1012] border border-[#e2e8f0]/10 p-1">
            <AutoFitContainer baseFontPx={11} minFontPx={7.5} fitKey={activeTab}>
              <div className="flex flex-wrap items-center gap-[0.35em]">
                {categoryLabels.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveTab(cat.id)}
                    className={`px-[0.9em] py-[0.45em] text-[1em] font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === cat.id
                        ? 'bg-[#ff3e3e] text-[#0f1012] font-bold'
                        : 'text-[#e2e8f0]/60 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </AutoFitContainer>
          </div>

          <div className="label-mono shrink-0">
            <span className="text-[#ff3e3e] font-bold">{activeMetricsCount} Active Parameters</span> · {omittedMetricsCount} Omitted · {scheduledRounds}R Scaling
          </div>
        </div>
      </div>

      {prediction.stylisticDynamic && (
        <div
          className={`p-4 border text-xs font-mono ${
            prediction.stylisticDynamic.type === 'striker_vs_striker_omitted'
              ? 'bg-amber-500/10 border-amber-400/50 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
              : prediction.stylisticDynamic.favoredSide === 'red'
              ? 'bg-[#ff3e3e]/10 border-[#ff3e3e]/50 text-[#ff3e3e] shadow-[0_0_12px_rgba(255,62,62,0.15)]'
              : 'bg-[#3b82f6]/10 border-[#3b82f6]/50 text-blue-200 shadow-[0_0_12px_rgba(59,130,246,0.15)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
            <span className="font-bold uppercase tracking-wider text-sm flex items-center gap-2">
              <span>{prediction.stylisticDynamic.title}</span>
            </span>
            <span className="px-2.5 py-0.5 text-[10px] font-bold border rounded-xs uppercase bg-[#0f1012]">
              {prediction.stylisticDynamic.badge}
            </span>
          </div>
          <p className="text-[11.5px] text-[#e2e8f0]/90 leading-relaxed">
            {prediction.stylisticDynamic.summary}
          </p>
        </div>
      )}

      {/* Contextual Deep-Dive Cards for Very Previous Opponents (#17), Common Opponents (#22), and Round Momentum (#21) */}
      {(activeTab === 'all' || activeTab === 'contextual') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-w-0">
          {/* Card 1: Comparison of the Very Previous Opponents of Each of the Fighters (#17 - Significant Parameter) */}
          <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-5 space-y-3.5 min-w-0 overflow-hidden">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="label-mono text-[#ff3e3e]">
                  17. Comparison of the Very Previous Opponents of Each of the Fighters
                </span>
                <span className="text-[10px] font-mono uppercase text-[#ff3e3e] border border-[#ff3e3e]/40 px-1.5 py-0.5 shrink-0">
                  Significant Parameter
                </span>
              </div>
              <p className="text-xs text-[#e2e8f0]/60 mt-1">
                Direct head-to-head comparison of each fighter&apos;s very previous opponent with latest fight telemetry:
              </p>
            </div>
            <div className="space-y-3 text-xs font-mono tabular-nums">
              {(() => {
                const redPrev = redFighter.contextual?.pastOpponents?.[0];
                const bluePrev = blueFighter.contextual?.pastOpponents?.[0];
                const redFight = redFighter.previousFight;
                const blueFight = blueFighter.previousFight;

                const redPrevName = redFight?.opponent || redPrev?.opponentName || 'Ranked Contender';
                const bluePrevName = blueFight?.opponent || bluePrev?.opponentName || 'Ranked Contender';
                const redResult = redFight?.result || redPrev?.result || 'Win';
                const blueResult = blueFight?.result || bluePrev?.result || 'Win';
                const redMethod = redFight?.method || redPrev?.method || 'Decision';
                const blueMethod = blueFight?.method || bluePrev?.method || 'Decision';
                const redRound = redFight?.roundFinished || redPrev?.round || 3;
                const blueRound = blueFight?.roundFinished || bluePrev?.round || 3;
                const redEvent = redFight?.event || redPrev?.event || 'UFC Event';
                const blueEvent = blueFight?.event || bluePrev?.event || 'UFC Event';

                const redRankInfo = UFC_OFFICIAL_RANKINGS_MAP.get(normalizeFighterNameKey(redPrevName));
                const blueRankInfo = UFC_OFFICIAL_RANKINGS_MAP.get(normalizeFighterNameKey(bluePrevName));

                const redCaliberLabel = redRankInfo
                  ? redRankInfo.divisionStatus === 'C' || redRankInfo.belt || redRankInfo.rankOrder === 0
                    ? 'UFC Champion'
                    : redRankInfo.divisionStatus === '#1' || redRankInfo.rankOrder === 1
                    ? '#1 Contender'
                    : redRankInfo.rankOrder <= 5
                    ? `Top 5 (#${redRankInfo.rankOrder})`
                    : redRankInfo.rankOrder <= 15
                    ? `Ranked #${redRankInfo.rankOrder}`
                    : 'Ranked Contender'
                  : redPrev?.opponentRecordAtFight || 'UFC Contender';

                const blueCaliberLabel = blueRankInfo
                  ? blueRankInfo.divisionStatus === 'C' || blueRankInfo.belt || blueRankInfo.rankOrder === 0
                    ? 'UFC Champion'
                    : blueRankInfo.divisionStatus === '#1' || blueRankInfo.rankOrder === 1
                    ? '#1 Contender'
                    : blueRankInfo.rankOrder <= 5
                    ? `Top 5 (#${blueRankInfo.rankOrder})`
                    : blueRankInfo.rankOrder <= 15
                    ? `Ranked #${blueRankInfo.rankOrder}`
                    : 'Ranked Contender'
                  : bluePrev?.opponentRecordAtFight || 'UFC Contender';

                const redLanded = redFight?.sigStrikesLanded ?? 44;
                const redAbsorbed = redFight?.opponentSigStrikesLanded ?? 32;
                const redDiff = redPrev?.sigStrikeDiff ?? (redLanded - redAbsorbed);

                const blueLanded = blueFight?.sigStrikesLanded ?? 44;
                const blueAbsorbed = blueFight?.opponentSigStrikesLanded ?? 32;
                const blueDiff = bluePrev?.sigStrikeDiff ?? (blueLanded - blueAbsorbed);

                const redQuality = redFighter.stats.pastOpponentsQualityIndex ?? 80;
                const blueQuality = blueFighter.stats.pastOpponentsQualityIndex ?? 80;

                return (
                  <>
                    {/* Red Corner Previous Fight Telemetry */}
                    <div className="bg-[#0f1012] border border-[#ff3e3e]/25 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[#ff3e3e] font-bold uppercase text-[11px]">
                          Red Corner ({redFighter.name}) · Previous Bout
                        </span>
                        <span className="text-[#ff3e3e] font-bold text-[11px] bg-[#ff3e3e]/10 border border-[#ff3e3e]/30 px-1.5 py-0.5">
                          {redQuality}/100 Quality
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-1 text-[11px]">
                        <div className="text-[#e2e8f0] font-bold truncate">
                          vs {redPrevName}{' '}
                          <span className="text-[#e2e8f0]/50 font-normal">
                            ({redCaliberLabel})
                          </span>
                        </div>
                        <strong
                          className={`shrink-0 ${
                            redResult === 'Win'
                              ? 'text-emerald-400'
                              : 'text-[#ff3e3e]'
                          }`}
                        >
                          {redResult} (R{redRound})
                        </strong>
                      </div>

                      <div className="text-[10px] text-[#e2e8f0]/60 truncate">
                        {redEvent} · {redMethod} {redFight?.scheduledRounds ? `· ${redFight.scheduledRounds}R scheduled (${redFight.fightDurationMinutes ?? (redRound * 5)}m)` : ''}
                      </div>

                      {/* Detailed In-Fight Telemetry */}
                      <div className="grid grid-cols-2 gap-1.5 text-[10.5px] border-t border-[#e2e8f0]/10 pt-1.5 text-[#e2e8f0]/80">
                        <div>
                          <span className="text-[#e2e8f0]/45 block text-[9.5px] uppercase">Striking Margin</span>
                          <span className="font-bold text-[#e2e8f0]">
                            {redLanded} / {redAbsorbed} str{' '}
                            <span className={redDiff >= 0 ? 'text-emerald-400 font-semibold' : 'text-[#ff3e3e] font-semibold'}>
                              ({redDiff >= 0 ? `+${redDiff}` : redDiff})
                            </span>
                          </span>
                        </div>
                        <div>
                          <span className="text-[#e2e8f0]/45 block text-[9.5px] uppercase">Acc &amp; Def</span>
                          <span>
                            {redFight?.strikeAccuracyPct ?? 52}% Acc · {redFight?.strikingDefensePct ?? 60}% Def
                          </span>
                        </div>
                        <div>
                          <span className="text-[#e2e8f0]/45 block text-[9.5px] uppercase">Control &amp; TDs</span>
                          <span>
                            {formatSecondsToMMSS(redFight?.controlTimeSec ?? redPrev?.controlTimeSec ?? 60)} ctrl · {redFight?.takedownsLanded ?? 0}/{redFight?.takedownsAttempted ?? (redFight?.takedownsLanded ?? 0)} TD
                          </span>
                        </div>
                        <div>
                          <span className="text-[#e2e8f0]/45 block text-[9.5px] uppercase">KD &amp; Submissions</span>
                          <span>
                            {redFight?.knockdowns ?? 0} KD · {redFight?.submissionAttempts ?? 0} Sub Att
                            {redFight?.groundStrikesLanded ? ` · ${redFight.groundStrikesLanded} GnP` : ''}
                            {redFight?.wonWithLesserSigStrikes ? ' · Won Low-Vol' : ''}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#e2e8f0]/45 block text-[9.5px] uppercase">Opp. Baseline</span>
                          <span>
                            {redPrev?.opponentAvgSlpm ?? 4.1} SLpM · {redPrev?.opponentTdDefensePct ?? 70}% TDD
                          </span>
                        </div>
                        <div>
                          <span className="text-[#e2e8f0]/45 block text-[9.5px] uppercase">Takedown Def</span>
                          <span>
                            {redFight?.takedownDefensePct ?? redPrev?.opponentTdDefensePct ?? 75}% Stuffed
                          </span>
                        </div>
                      </div>

                      <div className="h-1 w-full bg-white/5">
                        <div
                          className="h-full bg-[#ff3e3e]"
                          style={{ width: `${Math.max(10, Math.min(100, redQuality))}%` }}
                        />
                      </div>
                    </div>

                    {/* Blue Corner Previous Fight Telemetry */}
                    <div className="bg-[#0f1012] border border-[#3b82f6]/25 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[#3b82f6] font-bold uppercase text-[11px]">
                          Blue Corner ({blueFighter.name}) · Previous Bout
                        </span>
                        <span className="text-[#3b82f6] font-bold text-[11px] bg-[#3b82f6]/10 border border-[#3b82f6]/30 px-1.5 py-0.5">
                          {blueQuality}/100 Quality
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-1 text-[11px]">
                        <div className="text-[#e2e8f0] font-bold truncate">
                          vs {bluePrevName}{' '}
                          <span className="text-[#e2e8f0]/50 font-normal">
                            ({blueCaliberLabel})
                          </span>
                        </div>
                        <strong
                          className={`shrink-0 ${
                            blueResult === 'Win'
                              ? 'text-emerald-400'
                              : 'text-[#ff3e3e]'
                          }`}
                        >
                          {blueResult} (R{blueRound})
                        </strong>
                      </div>

                      <div className="text-[10px] text-[#e2e8f0]/60 truncate">
                        {blueEvent} · {blueMethod} {blueFight?.scheduledRounds ? `· ${blueFight.scheduledRounds}R scheduled (${blueFight.fightDurationMinutes ?? (blueRound * 5)}m)` : ''}
                      </div>

                      {/* Detailed In-Fight Telemetry */}
                      <div className="grid grid-cols-2 gap-1.5 text-[10.5px] border-t border-[#e2e8f0]/10 pt-1.5 text-[#e2e8f0]/80">
                        <div>
                          <span className="text-[#e2e8f0]/45 block text-[9.5px] uppercase">Striking Margin</span>
                          <span className="font-bold text-[#e2e8f0]">
                            {blueLanded} / {blueAbsorbed} str{' '}
                            <span className={blueDiff >= 0 ? 'text-emerald-400 font-semibold' : 'text-[#ff3e3e] font-semibold'}>
                              ({blueDiff >= 0 ? `+${blueDiff}` : blueDiff})
                            </span>
                          </span>
                        </div>
                        <div>
                          <span className="text-[#e2e8f0]/45 block text-[9.5px] uppercase">Acc &amp; Def</span>
                          <span>
                            {blueFight?.strikeAccuracyPct ?? 52}% Acc · {blueFight?.strikingDefensePct ?? 60}% Def
                          </span>
                        </div>
                        <div>
                          <span className="text-[#e2e8f0]/45 block text-[9.5px] uppercase">Control &amp; TDs</span>
                          <span>
                            {formatSecondsToMMSS(blueFight?.controlTimeSec ?? bluePrev?.controlTimeSec ?? 60)} ctrl · {blueFight?.takedownsLanded ?? 0}/{blueFight?.takedownsAttempted ?? (blueFight?.takedownsLanded ?? 0)} TD
                          </span>
                        </div>
                        <div>
                          <span className="text-[#e2e8f0]/45 block text-[9.5px] uppercase">KD &amp; Submissions</span>
                          <span>
                            {blueFight?.knockdowns ?? 0} KD · {blueFight?.submissionAttempts ?? 0} Sub Att
                            {blueFight?.groundStrikesLanded ? ` · ${blueFight.groundStrikesLanded} GnP` : ''}
                            {blueFight?.wonWithLesserSigStrikes ? ' · Won Low-Vol' : ''}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#e2e8f0]/45 block text-[9.5px] uppercase">Opp. Baseline</span>
                          <span>
                            {bluePrev?.opponentAvgSlpm ?? 4.1} SLpM · {bluePrev?.opponentTdDefensePct ?? 70}% TDD
                          </span>
                        </div>
                        <div>
                          <span className="text-[#e2e8f0]/45 block text-[9.5px] uppercase">Takedown Def</span>
                          <span>
                            {blueFight?.takedownDefensePct ?? bluePrev?.opponentTdDefensePct ?? 75}% Stuffed
                          </span>
                        </div>
                      </div>

                      <div className="h-1 w-full bg-white/5">
                        <div
                          className="h-full bg-[#3b82f6]"
                          style={{ width: `${Math.max(10, Math.min(100, blueQuality))}%` }}
                        />
                      </div>
                    </div>

                    {/* Head-to-Head Previous Opponent Comparison Matrix */}
                    <div className="bg-[#0f1012] border border-[#e2e8f0]/10 p-2.5 space-y-1.5 text-[11px] min-w-0 overflow-hidden">
                      <div className="flex items-center justify-between gap-2 flex-wrap font-bold text-[#e2e8f0]">
                        <span className="text-[#e2e8f0]/70 uppercase text-[10px] tracking-wide">
                          Previous Opponents Comparative Matrix
                        </span>
                        <span className={redQuality > blueQuality ? 'text-[#ff3e3e] font-bold' : redQuality < blueQuality ? 'text-[#3b82f6] font-bold' : 'text-emerald-400 font-bold'}>
                          {redQuality > blueQuality
                            ? `${redFighter.name.split(' ').pop()} (+${redQuality - blueQuality} pts)`
                            : redQuality < blueQuality
                            ? `${blueFighter.name.split(' ').pop()} (+${blueQuality - redQuality} pts)`
                            : 'Even Quality Caliber'}
                        </span>
                      </div>

                      <AutoFitContainer
                        baseFontPx={10}
                        minFontPx={7}
                        fitKey={`${redPrevName}-${bluePrevName}`}
                      >
                        <div className="grid grid-cols-3 gap-[0.4em] pt-[0.4em] border-t border-[#e2e8f0]/10 text-[1em] text-[#e2e8f0]/70">
                          <span className="font-semibold text-[#e2e8f0]/40 uppercase">Metric</span>
                          <span className="text-[#ff3e3e] font-semibold truncate text-center">{redFighter.name.split(' ').pop()}</span>
                          <span className="text-[#3b82f6] font-semibold truncate text-center">{blueFighter.name.split(' ').pop()}</span>

                          <span className="text-[#e2e8f0]/60">Opponent</span>
                          <span className="truncate text-center">{redPrevName}</span>
                          <span className="truncate text-center">{bluePrevName}</span>

                          <span className="text-[#e2e8f0]/60">Caliber</span>
                          <span className="truncate text-center text-[#ff3e3e]">{redCaliberLabel}</span>
                          <span className="truncate text-center text-[#3b82f6]">{blueCaliberLabel}</span>

                          <span className="text-[#e2e8f0]/60">Outcome</span>
                          <span className={`text-center font-bold ${redResult === 'Win' ? 'text-emerald-400' : 'text-[#ff3e3e]'}`}>
                            {redResult} (R{redRound})
                          </span>
                          <span className={`text-center font-bold ${blueResult === 'Win' ? 'text-emerald-400' : 'text-[#ff3e3e]'}`}>
                            {blueResult} (R{blueRound})
                          </span>

                          <span className="text-[#e2e8f0]/60">Str. Margin</span>
                          <span className={`text-center font-bold ${redDiff >= 0 ? 'text-emerald-400' : 'text-[#ff3e3e]'}`}>
                            {redDiff >= 0 ? `+${redDiff}` : redDiff}
                          </span>
                          <span className={`text-center font-bold ${blueDiff >= 0 ? 'text-emerald-400' : 'text-[#ff3e3e]'}`}>
                            {blueDiff >= 0 ? `+${blueDiff}` : blueDiff}
                          </span>

                          <span className="text-[#e2e8f0]/60">Knockdowns</span>
                          <span className="text-center font-mono">
                            {redFight?.knockdowns ?? 0} KD
                          </span>
                          <span className="text-center font-mono">
                            {blueFight?.knockdowns ?? 0} KD
                          </span>

                          <span className="text-[#e2e8f0]/60">Sub. Attempts</span>
                          <span className="text-center font-mono">
                            {redFight?.submissionAttempts ?? 0} Sub
                          </span>
                          <span className="text-center font-mono">
                            {blueFight?.submissionAttempts ?? 0} Sub
                          </span>

                          <span className="text-[#e2e8f0]/60">Takedowns</span>
                          <span className="text-center font-mono">
                            {redFight?.takedownsLanded ?? 0}/{redFight?.takedownsAttempted ?? (redFight?.takedownsLanded ?? 0)} TD
                          </span>
                          <span className="text-center font-mono">
                            {blueFight?.takedownsLanded ?? 0}/{blueFight?.takedownsAttempted ?? (blueFight?.takedownsLanded ?? 0)} TD
                          </span>

                          <span className="text-[#e2e8f0]/60">Control</span>
                          <span className="text-center font-mono">
                            {formatSecondsToMMSS(redFight?.controlTimeSec ?? redPrev?.controlTimeSec ?? 60)}
                          </span>
                          <span className="text-center font-mono">
                            {formatSecondsToMMSS(blueFight?.controlTimeSec ?? bluePrev?.controlTimeSec ?? 60)}
                          </span>
                        </div>
                      </AutoFitContainer>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>

          {/* Card 2: Comparison of Round Momentum of Very Last Fight won by decision of Red Corner & Blue Corner Fighters Separately (#21) */}
          <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-5 space-y-3 min-w-0 overflow-hidden">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="label-mono text-[#ff3e3e]">
                  21. Comparison of Round Momentum of Very Last Fight won by decision of Red Corner &amp; Blue Corner Fighters Separately
                </span>
                <span className="text-[10px] font-mono uppercase text-[#ff3e3e] border border-[#ff3e3e]/40 px-1.5 py-0.5 shrink-0">
                  {prediction.metricContributions.find((m) => m.key === 'past3FightsMomentumIndex')?.omitted
                    ? 'Omitted'
                    : 'Decisions Compared'}
                </span>
              </div>
              <p className="text-xs text-[#e2e8f0]/60 mt-1">
                Direct round-by-round momentum and score progression comparison in the very last fight won by decision by Red Corner and Blue Corner fighters separately:
              </p>
            </div>
            <div className="space-y-3 text-xs font-mono tabular-nums">
              {(() => {
                const contrib21 = prediction.metricContributions.find((m) => m.key === 'past3FightsMomentumIndex');
                const isOmitted = Boolean(contrib21?.omitted);

                if (isOmitted) {
                  return (
                    <div className="bg-[#0f1012] border border-[#e2e8f0]/10 p-3 text-[11px] font-mono text-[#e2e8f0]/70 space-y-1.5">
                      <div className="text-[#ff3e3e] font-bold">
                        {contrib21?.omittedReason || 'Omitted: One or both fighters have no recorded decision wins in their career.'}
                      </div>
                      <div className="text-[#e2e8f0]/50 text-[10px]">
                        Round momentum in decision victories evaluates endurance across full distance rounds (15–25 mins); fighters with 100% finish rates have no decision bouts to evaluate.
                      </div>
                    </div>
                  );
                }

                const redLastFight =
                  redFighter.contextual?.lastDecisionWinMomentum ||
                  redFighter.contextual?.past3FightsMomentum?.find((m) =>
                    m.boutLabel.toLowerCase().includes('decision')
                  );
                const blueLastFight =
                  blueFighter.contextual?.lastDecisionWinMomentum ||
                  blueFighter.contextual?.past3FightsMomentum?.find((m) =>
                    m.boutLabel.toLowerCase().includes('decision')
                  );

                const redScore = redLastFight?.overallScore ?? redFighter.stats.past3FightsMomentumIndex ?? 82;
                const blueScore = blueLastFight?.overallScore ?? blueFighter.stats.past3FightsMomentumIndex ?? 82;

                return (
                  <>
                    <div className="bg-[#0f1012] border border-[#ff3e3e]/25 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[#ff3e3e] font-bold uppercase text-[11px]">
                          Red Corner ({redFighter.name}) — Last Decision Win
                        </span>
                        <span className="text-[#ff3e3e] font-bold text-[11px] bg-[#ff3e3e]/10 border border-[#ff3e3e]/30 px-1.5 py-0.5">
                          {redScore}/100 Momentum
                        </span>
                      </div>
                      <div className="text-[11px] text-[#e2e8f0] font-bold truncate">
                        {redLastFight?.boutLabel ||
                          `vs ${redFighter.previousFight?.opponent || 'Opponent'} (Unanimous Decision)`}
                      </div>
                      <div className="space-y-1.5">
                        {(redLastFight?.rounds || []).map((rItem) => (
                          <div key={rItem.round} className="space-y-0.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-[#e2e8f0]/80">
                                Round {rItem.round}: <strong className="text-[#ff3e3e]">{rItem.momentumScore}/100</strong>
                              </span>
                              <span className="text-[10px] text-[#e2e8f0]/50 truncate max-w-[170px]">
                                {rItem.summary}
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-white/5">
                              <div
                                className="h-full bg-[#ff3e3e]"
                                style={{ width: `${Math.max(10, Math.min(100, rItem.momentumScore))}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-[#0f1012] border border-[#3b82f6]/25 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[#3b82f6] font-bold uppercase text-[11px]">
                          Blue Corner ({blueFighter.name}) — Last Decision Win
                        </span>
                        <span className="text-[#3b82f6] font-bold text-[11px] bg-[#3b82f6]/10 border border-[#3b82f6]/30 px-1.5 py-0.5">
                          {blueScore}/100 Momentum
                        </span>
                      </div>
                      <div className="text-[11px] text-[#e2e8f0] font-bold truncate">
                        {blueLastFight?.boutLabel ||
                          `vs ${blueFighter.previousFight?.opponent || 'Opponent'} (Unanimous Decision)`}
                      </div>
                      <div className="space-y-1.5">
                        {(blueLastFight?.rounds || []).map((rItem) => (
                          <div key={rItem.round} className="space-y-0.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-[#e2e8f0]/80">
                                Round {rItem.round}: <strong className="text-[#3b82f6]">{rItem.momentumScore}/100</strong>
                              </span>
                              <span className="text-[10px] text-[#e2e8f0]/50 truncate max-w-[170px]">
                                {rItem.summary}
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-white/5">
                              <div
                                className="h-full bg-[#3b82f6]"
                                style={{ width: `${Math.max(10, Math.min(100, rItem.momentumScore))}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Comparative Decision Surge Takeaway */}
                    <div className="p-2 bg-[#0f1012] border border-[#e2e8f0]/10 text-[11px] flex items-center justify-between">
                      <span className="text-[#e2e8f0]/60">Decision Round Momentum Edge:</span>
                      <span className={redScore > blueScore ? 'text-[#ff3e3e] font-bold' : redScore < blueScore ? 'text-[#3b82f6] font-bold' : 'text-emerald-400 font-bold'}>
                        {redScore > blueScore
                          ? `${redFighter.name.split(' ').pop()} (+${redScore - blueScore} pts)`
                          : redScore < blueScore
                          ? `${blueFighter.name.split(' ').pop()} (+${blueScore - redScore} pts)`
                          : 'Even Decision Momentum'}
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>

          {/* Card 3: Common Former Opponents (#22) & Weight Cut (#20) */}
          <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-5 flex flex-col justify-between gap-3 min-w-0 overflow-hidden">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="label-mono text-[#ff3e3e]">
                  22. Common Former Opponents Comparison
                </div>
                <span className="text-[10px] font-mono uppercase text-[#ff3e3e] border border-[#ff3e3e]/40 px-1.5 py-0.5 shrink-0">
                  {prediction.commonOpponents.length === 0
                    ? 'Omitted'
                    : `${prediction.commonOpponents.length} Shared`}
                </span>
              </div>
              {prediction.commonOpponents.length === 0 ? (
                <div className="bg-[#0f1012] border border-[#e2e8f0]/10 p-3 text-[11px] font-mono text-[#e2e8f0]/60">
                  Omitted: No former opponents in common in both {redFighter.name} and {blueFighter.name}&apos;s records.
                </div>
              ) : (
                <div className="space-y-2">
                  {prediction.commonOpponents.map((co) => (
                    <div key={co.opponentName} className="bg-[#0f1012] border border-[#e2e8f0]/10 p-2.5 text-xs space-y-1">
                      <div className="flex items-center justify-between font-bold text-[#e2e8f0]">
                        <span>vs {co.opponentName}</span>
                        <span className="text-[#ff3e3e] font-mono text-[11px]">
                          Edge: {co.edgeFighterName.split(' ').pop()}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-[#e2e8f0]/60 flex flex-col gap-0.5">
                        <span className="text-[#ff3e3e]">
                          Red ({redFighter.name.split(' ').pop()}): {co.redResult} ({co.redSigStrikeDiff >= 0 ? `+${co.redSigStrikeDiff}` : co.redSigStrikeDiff} Str)
                        </span>
                        <span className="text-[#3b82f6]">
                          Blue ({blueFighter.name.split(' ').pop()}): {co.blueResult} ({co.blueSigStrikeDiff >= 0 ? `+${co.blueSigStrikeDiff}` : co.blueSigStrikeDiff} Str)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#0f1012] border border-[#e2e8f0]/10 p-3 text-xs font-mono tabular-nums space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="label-mono text-[#ff3e3e]">
                  24. Number of Ranked Opponents in UFC ÷ Total UFC Fights
                </span>
                <span className="text-[10px] font-mono uppercase text-[#ff3e3e] border border-[#ff3e3e]/40 px-1.5 py-0.5 shrink-0">
                  Significant Parameter
                </span>
              </div>
              <div className="flex items-center justify-between text-[#e2e8f0]/80">
                <span>{redFighter.name}:</span>
                <span className="text-[#ff3e3e] font-bold">
                  {(redFighter.stats.rankedOpponentsPerUfcFight ?? 0.5).toFixed(2)} ({redFighter.contextual?.rankedOpponentsFacedCount ?? 4}/{redFighter.contextual?.ufcBoutsCount ?? 8} UFC Bouts · {(((redFighter.stats.rankedOpponentsPerUfcFight ?? 0.5) * 100)).toFixed(0)}%)
                </span>
              </div>
              <div className="flex items-center justify-between text-[#e2e8f0]/80">
                <span>{blueFighter.name}:</span>
                <span className="text-[#3b82f6] font-bold">
                  {(blueFighter.stats.rankedOpponentsPerUfcFight ?? 0.5).toFixed(2)} ({blueFighter.contextual?.rankedOpponentsFacedCount ?? 4}/{blueFighter.contextual?.ufcBoutsCount ?? 8} UFC Bouts · {(((blueFighter.stats.rankedOpponentsPerUfcFight ?? 0.5) * 100)).toFixed(0)}%)
                </span>
              </div>
              <div className="pt-1 border-t border-[#e2e8f0]/10 flex items-center justify-between text-[11px]">
                <span className="text-[#e2e8f0]/50">Ranked Caliber Edge:</span>
                <span className={
                  (redFighter.stats.rankedOpponentsPerUfcFight ?? 0) > (blueFighter.stats.rankedOpponentsPerUfcFight ?? 0)
                    ? 'text-[#ff3e3e] font-bold'
                    : (redFighter.stats.rankedOpponentsPerUfcFight ?? 0) < (blueFighter.stats.rankedOpponentsPerUfcFight ?? 0)
                    ? 'text-[#3b82f6] font-bold'
                    : 'text-emerald-400 font-bold'
                }>
                  {(redFighter.stats.rankedOpponentsPerUfcFight ?? 0) > (blueFighter.stats.rankedOpponentsPerUfcFight ?? 0)
                    ? `${redFighter.name.split(' ').pop()} (+${(((redFighter.stats.rankedOpponentsPerUfcFight ?? 0) - (blueFighter.stats.rankedOpponentsPerUfcFight ?? 0)) * 100).toFixed(0)}% more ranked opposition)`
                    : (redFighter.stats.rankedOpponentsPerUfcFight ?? 0) < (blueFighter.stats.rankedOpponentsPerUfcFight ?? 0)
                    ? `${blueFighter.name.split(' ').pop()} (+${(((blueFighter.stats.rankedOpponentsPerUfcFight ?? 0) - (redFighter.stats.rankedOpponentsPerUfcFight ?? 0)) * 100).toFixed(0)}% more ranked opposition)`
                    : 'Even Ranked Competition'}
                </span>
              </div>
            </div>

            <div className="bg-[#0f1012] border border-[#e2e8f0]/10 p-3 text-xs font-mono tabular-nums space-y-1">
              <div className="label-mono text-[#ff3e3e]">
                20. Total Weight Cut (Favours Less Weight Cut)
              </div>
              <div className="flex items-center justify-between text-[#e2e8f0]/80">
                <span>{redFighter.name}:</span>
                <span className="text-[#ff3e3e] font-bold">
                  Cuts {(redFighter.stats.totalWeightCutLbs ?? 18).toFixed(1)} lbs · Cage ~{redFighter.contextual?.cageWeightLbs} lbs
                </span>
              </div>
              <div className="flex items-center justify-between text-[#e2e8f0]/80">
                <span>{blueFighter.name}:</span>
                <span className="text-[#3b82f6] font-bold">
                  Cuts {(blueFighter.stats.totalWeightCutLbs ?? 18).toFixed(1)} lbs · Cage ~{blueFighter.contextual?.cageWeightLbs} lbs
                </span>
              </div>
            </div>

            <div className="bg-[#0f1012] border border-[#e2e8f0]/10 p-3 text-xs font-mono tabular-nums space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="label-mono text-[#ff3e3e]">
                  25. Pound-for-Pound Rank (Higher Rank = More Significance)
                </span>
                <span className="text-[10px] font-mono uppercase text-[#ff3e3e] border border-[#ff3e3e]/40 px-1.5 py-0.5 shrink-0">
                  {prediction.metricContributions.find((m) => m.key === 'poundForPoundRank')?.omitted
                    ? 'Omitted'
                    : 'Significant'}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#e2e8f0]/80">
                <span>{redFighter.name}:</span>
                <span className="text-[#ff3e3e] font-bold">
                  {(redFighter.stats.poundForPoundRank ?? 16) <= 15
                    ? `#${Math.round(redFighter.stats.poundForPoundRank ?? 16)} P4P (${getP4pSignificanceScore(redFighter.stats.poundForPoundRank)} Sig. Pts)`
                    : 'Unranked P4P'}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#e2e8f0]/80">
                <span>{blueFighter.name}:</span>
                <span className="text-[#3b82f6] font-bold">
                  {(blueFighter.stats.poundForPoundRank ?? 16) <= 15
                    ? `#${Math.round(blueFighter.stats.poundForPoundRank ?? 16)} P4P (${getP4pSignificanceScore(blueFighter.stats.poundForPoundRank)} Sig. Pts)`
                    : 'Unranked P4P'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fighter Gym & Training Camp Comparison Banner */}
      <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-[#ff3e3e] uppercase">Red Corner:</span>
          <span className="text-[#e2e8f0] font-bold uppercase">{redFighter.name}</span>
          <span className="text-[#e2e8f0]/30">·</span>
          <span className="text-[#e2e8f0]/50 uppercase">Gym:</span>
          <span className="text-[#e2e8f0]">
            {redFighter.gym || 'Elite MMA Camp'} {redFighter.gymLocation ? `(${redFighter.gymLocation})` : ''}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-[#3b82f6] uppercase">Blue Corner:</span>
          <span className="text-[#e2e8f0] font-bold uppercase">{blueFighter.name}</span>
          <span className="text-[#e2e8f0]/30">·</span>
          <span className="text-[#e2e8f0]/50 uppercase">Gym:</span>
          <span className="text-[#e2e8f0]">
            {blueFighter.gym || 'Elite MMA Camp'} {blueFighter.gymLocation ? `(${blueFighter.gymLocation})` : ''}
          </span>
        </div>
      </div>

      {/* 25-Parameter Interactive Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
        {filteredMetrics.map((def) => {
          const contrib = prediction.metricContributions.find((c) => c.key === def.key);
          const redVal =
            def.key === 'commonOpponentPerformanceIndex'
              ? Number(contrib?.redRaw ?? 0)
              : Number(redFighter.stats[def.key] ?? 0);
          const blueVal =
            def.key === 'commonOpponentPerformanceIndex'
              ? Number(contrib?.blueRaw ?? 0)
              : Number(blueFighter.stats[def.key] ?? 0);
          const edgeScore = contrib?.edgeScore ?? 0;
          const isOmitted = Boolean(contrib?.omitted);
          const isParityEven = contrib?.advantageSide === 'even';

          // Calculate visual bar split (50/50 when within 5% / <5 pts parity rule)
          const sum = redVal + blueVal;
          const redBarPct = isParityEven
            ? 50
            : def.key === 'poundForPoundRank'
            ? Math.max(10, Math.min(90, 50 + edgeScore * 0.4))
            : sum > 0
            ? Math.max(10, Math.min(90, (redVal / sum) * 100))
            : 50;

          return (
            <div
              key={def.key}
              className={`bg-[#1a1c1e] border p-5 flex flex-col justify-between gap-3 transition-colors min-w-0 overflow-hidden ${
                isOmitted
                  ? 'border-[#e2e8f0]/5 opacity-70'
                  : 'border-[#e2e8f0]/10 hover:border-[#e2e8f0]/25'
              }`}
            >
              {/* Top Row: Editorial Number + Metric Name + Differential Edge or Omission Notice */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-base font-display font-extrabold text-[#e2e8f0] uppercase">
                    <span className="font-mono tabular-nums text-xs text-[#ff3e3e] mr-2">
                      {def.number < 10 ? `0${def.number}.` : `${def.number}.`}
                    </span>
                    {def.label}
                  </h3>
                  <span className="label-mono shrink-0">
                    {isOmitted ? (
                      <span className="text-[#ff3e3e]">Omitted by Rule</span>
                    ) : isParityEven || edgeScore === 0 ? (
                      <span className="text-emerald-400 font-bold">Even (≤5% / &lt;5pt Parity)</span>
                    ) : edgeScore > 0 ? (
                      <span className="text-[#ff3e3e] font-bold">
                        Red +{edgeScore} Edge
                      </span>
                    ) : (
                      <span className="text-[#3b82f6] font-bold">
                        Blue +{Math.abs(edgeScore)} Edge
                      </span>
                    )}
                  </span>
                </div>
                <p className="text-xs text-[#e2e8f0]/60 mt-1.5 leading-relaxed">
                  {def.description}
                </p>
              </div>

              {isOmitted ? (
                <div className="bg-[#0f1012] border border-[#e2e8f0]/10 p-3 text-xs font-mono space-y-1.5">
                  <div className="text-[#ff3e3e]">
                    {contrib?.omittedReason}
                  </div>
                </div>
              ) : (
                <>
                  {/* Dual-Corner Sliders */}
                  <div className="space-y-3 pt-2 border-t border-[#e2e8f0]/10">
                    {/* Red Corner Slider */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor={`red-${def.key}`}
                          className="label-mono text-[#e2e8f0] truncate max-w-[180px]"
                        >
                          {redFighter.name} (Red)
                        </label>
                        <span className="label-mono text-[#ff3e3e] font-bold">
                          {def.formatValue(redVal, scheduledRounds)}
                        </span>
                      </div>
                      <input
                        id={`red-${def.key}`}
                        type="range"
                        min={def.min}
                        max={def.max}
                        step={def.step}
                        value={redVal}
                        onChange={(e) => onUpdateRedStat(def.key, Number(e.target.value))}
                        className="w-full telemetry-slider"
                      />
                    </div>

                    {/* Blue Corner Slider */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor={`blue-${def.key}`}
                          className="label-mono text-[#e2e8f0] truncate max-w-[180px]"
                        >
                          {blueFighter.name} (Blue)
                        </label>
                        <span className="label-mono text-[#3b82f6] font-bold">
                          {def.formatValue(blueVal, scheduledRounds)}
                        </span>
                      </div>
                      <input
                        id={`blue-${def.key}`}
                        type="range"
                        min={def.min}
                        max={def.max}
                        step={def.step}
                        value={blueVal}
                        onChange={(e) => onUpdateBlueStat(def.key, Number(e.target.value))}
                        className="w-full telemetry-slider"
                      />
                    </div>
                  </div>

                  {/* Bottom Comparative Proportion Bar & Insight */}
                  <div className="pt-1 space-y-1.5">
                    <div className="h-2 w-full bg-white/5 flex">
                      <div
                        className="bg-[#ff3e3e]"
                        style={{ width: `${redBarPct}%` }}
                      />
                      <div
                        className="bg-[#3b82f6]"
                        style={{ width: `${100 - redBarPct}%` }}
                      />
                    </div>
                    <div className="text-[11px] font-mono text-[#e2e8f0]/50 truncate">
                      {contrib?.insight}
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
