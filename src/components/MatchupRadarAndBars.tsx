import React from 'react';
import { FighterProfile, FightPredictionResult } from '../types/mma';

interface MatchupRadarAndBarsProps {
  redFighter: FighterProfile;
  blueFighter: FighterProfile;
  prediction: FightPredictionResult;
  scheduledRounds: 3 | 5;
}

export const MatchupRadarAndBars: React.FC<MatchupRadarAndBarsProps> = ({
  redFighter,
  blueFighter,
  prediction,
  scheduledRounds,
}) => {
  // 8-axis radar covering key dimensions from the 16 metrics
  const axes = [
    {
      label: 'Strike Volume',
      red: Math.min(100, (redFighter.stats.sigStrikesPerRound / 45) * 100),
      blue: Math.min(100, (blueFighter.stats.sigStrikesPerRound / 45) * 100),
    },
    {
      label: 'Strike Acc & Def',
      red: (redFighter.stats.strikeAccuracy + redFighter.stats.strikingDefense) / 1.5,
      blue: (blueFighter.stats.strikeAccuracy + blueFighter.stats.strikingDefense) / 1.5,
    },
    {
      label: 'KO & KD Power',
      red: Math.min(100, (redFighter.stats.koTkoWins / 0.7) * 50 + (redFighter.stats.knockdownsPerFight / 2.2) * 50),
      blue: Math.min(100, (blueFighter.stats.koTkoWins / 0.7) * 50 + (blueFighter.stats.knockdownsPerFight / 2.2) * 50),
    },
    {
      label: 'Wrestling Offense',
      red: Math.min(100, (redFighter.stats.takedownsPerRound / 3.2) * 55 + (redFighter.stats.takedownAccuracy / 85) * 45),
      blue: Math.min(100, (blueFighter.stats.takedownsPerRound / 3.2) * 55 + (blueFighter.stats.takedownAccuracy / 85) * 45),
    },
    {
      label: 'Control & GnP',
      red: Math.min(100, (redFighter.stats.controlTimeSecPerRound / 180) * 55 + (redFighter.stats.groundStrikesPerRound / 16) * 45),
      blue: Math.min(100, (blueFighter.stats.controlTimeSecPerRound / 180) * 55 + (blueFighter.stats.groundStrikesPerRound / 16) * 45),
    },
    {
      label: 'Sub Threat & Def',
      red: Math.min(100, (redFighter.stats.submissionWins / 4) * 55 + (redFighter.stats.submissionDefense / 100) * 45),
      blue: Math.min(100, (blueFighter.stats.submissionWins / 4) * 55 + (blueFighter.stats.submissionDefense / 100) * 45),
    },
    {
      label: 'TD Defense & Cardio',
      red: Math.min(100, (redFighter.stats.takedownDefense / 100) * 60 + (redFighter.stats.decisionWins / 12) * 40),
      blue: Math.min(100, (blueFighter.stats.takedownDefense / 100) * 60 + (blueFighter.stats.decisionWins / 12) * 40),
    },
    {
      label: 'Low-Str Win & Peer %',
      red: Math.min(100, (redFighter.stats.lesserSigStrikesWins / 4) * 45 + (redFighter.stats.vsSimilarStatsWinPct / 100) * 55),
      blue: Math.min(100, (blueFighter.stats.lesserSigStrikesWins / 4) * 45 + (blueFighter.stats.vsSimilarStatsWinPct / 100) * 55),
    },
  ];

  const cx = 150;
  const cy = 140;
  const maxR = 92;

  const getPolygonPoints = (key: 'red' | 'blue') => {
    return axes
      .map((axis, i) => {
        const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
        const val = Math.max(12, Math.min(100, axis[key]));
        const r = (val / 100) * maxR;
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const methodRows = [
    {
      label: 'KO / TKO Finish',
      metricRef: 'Metrics #4, #5, #2 vs #3',
      redVal: prediction.redMethods.koTko,
      blueVal: prediction.blueMethods.koTko,
    },
    {
      label: 'Submission Finish',
      metricRef: 'Metrics #10, #7 vs #11',
      redVal: prediction.redMethods.submission,
      blueVal: prediction.blueMethods.submission,
    },
    {
      label: "Judges' Decision",
      metricRef: 'Metrics #1, #7, #8, #15',
      redVal: prediction.redMethods.decision,
      blueVal: prediction.blueMethods.decision,
    },
    {
      label: "Doctor's Stoppage",
      metricRef: 'Metrics #12, #9 (Cut/Swelling)',
      redVal: prediction.redMethods.doctorStoppage,
      blueVal: prediction.blueMethods.doctorStoppage,
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left: 8-Axis Octagon Telemetry Radar */}
      <div className="lg:col-span-5 bg-[#1a1c1e] border border-[#e2e8f0]/10 p-6 flex flex-col justify-between">
        <div className="flex items-center justify-between border-b border-[#e2e8f0]/10 pb-3 mb-4">
          <div>
            <div className="label-mono mb-1">8-Vector Comparison</div>
            <h3 className="text-xl font-display font-extrabold text-[#e2e8f0] uppercase">
              Octagon Telemetry Overlay
            </h3>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono tabular-nums uppercase">
            <span className="text-[#ff3e3e]">Red</span>
            <span className="text-[#e2e8f0]/30">/</span>
            <span className="text-[#3b82f6]">Blue</span>
          </div>
        </div>

        <div className="flex items-center justify-center my-auto py-2">
          <svg viewBox="0 0 300 280" className="w-full max-w-[320px] h-auto overflow-visible">
            {/* Concentric Octagon Rings */}
            {[0.25, 0.5, 0.75, 1.0].map((scale, sIdx) => {
              const ringPts = axes
                .map((_, i) => {
                  const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
                  const r = maxR * scale;
                  return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
                })
                .join(' ');
              return (
                <polygon
                  key={sIdx}
                  points={ringPts}
                  fill="none"
                  stroke="rgba(226, 232, 240, 0.14)"
                  strokeWidth={scale === 1 ? '1.5' : '1'}
                  strokeDasharray={scale === 0.5 ? '2 2' : undefined}
                />
              );
            })}

            {/* Axis Spokes & Labels */}
            {axes.map((axis, i) => {
              const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
              const x2 = cx + maxR * Math.cos(angle);
              const y2 = cy + maxR * Math.sin(angle);
              const labelR = maxR + 22;
              const lx = cx + labelR * Math.cos(angle);
              const ly = cy + labelR * Math.sin(angle);

              return (
                <g key={axis.label}>
                  <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="rgba(226, 232, 240, 0.14)" strokeWidth="1" />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="fill-[#e2e8f0]/60 text-[9.5px] font-mono uppercase tracking-wider"
                  >
                    {axis.label}
                  </text>
                </g>
              );
            })}

            {/* Blue Corner Polygon */}
            <polygon
              points={getPolygonPoints('blue')}
              fill="rgba(59, 130, 246, 0.24)"
              stroke="#3b82f6"
              strokeWidth="2"
            />

            {/* Red Corner Polygon */}
            <polygon
              points={getPolygonPoints('red')}
              fill="rgba(255, 62, 62, 0.24)"
              stroke="#ff3e3e"
              strokeWidth="2"
            />
          </svg>
        </div>

        {/* 4 Category Composite Scores */}
        <div className="grid grid-cols-4 gap-px bg-[#e2e8f0]/10 border border-[#e2e8f0]/10 mt-4 text-center">
          {[
            { label: 'Striking', r: prediction.categoryEdges.striking.red, b: prediction.categoryEdges.striking.blue },
            { label: 'Grappling', r: prediction.categoryEdges.grappling.red, b: prediction.categoryEdges.grappling.blue },
            { label: 'Finishing', r: prediction.categoryEdges.finishing.red, b: prediction.categoryEdges.finishing.blue },
            { label: 'Meta / IQ', r: prediction.categoryEdges.meta.red, b: prediction.categoryEdges.meta.blue },
          ].map((cat) => (
            <div key={cat.label} className="bg-[#1a1c1e] px-2 py-2.5">
              <div className="label-mono mb-1">{cat.label}</div>
              <div className="text-xs font-mono tabular-nums font-bold">
                <span className="text-[#ff3e3e]">{cat.r}</span>
                <span className="text-[#e2e8f0]/40 mx-1">:</span>
                <span className="text-[#3b82f6]">{cat.b}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Method of Victory Matrix & Metrics #15 and #16 Breakdown */}
      <div className="lg:col-span-7 bg-[#1a1c1e] border border-[#e2e8f0]/10 p-6 flex flex-col justify-between gap-5">
        <div>
          <div className="flex items-center justify-between border-b border-[#e2e8f0]/10 pb-3 mb-5">
            <div>
              <div className="label-mono mb-1">Outcome Distribution</div>
              <h3 className="text-xl font-display font-extrabold text-[#e2e8f0] uppercase">
                Victory Matrix ({scheduledRounds} Rounds)
              </h3>
            </div>
            <div className="label-mono">
              Expected Length: <span className="text-[#ff3e3e] font-bold">{prediction.expectedFightDurationRounds} Rds</span>
            </div>
          </div>

          <div className="space-y-4">
            {methodRows.map((row) => {
              const totalRow = row.redVal + row.blueVal || 1;
              const redShare = (row.redVal / totalRow) * 100;
              return (
                <div key={row.label}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="label-mono text-[#e2e8f0]">
                      {row.label} <span className="text-[#e2e8f0]/40">· {row.metricRef}</span>
                    </span>
                    <span className="label-mono">
                      <span className="text-[#ff3e3e] font-bold">{row.redVal.toFixed(1)}%</span>
                      <span className="mx-1.5 text-[#e2e8f0]/30">|</span>
                      <span className="text-[#3b82f6] font-bold">{row.blueVal.toFixed(1)}%</span>
                    </span>
                  </div>
                  <div className="h-3 w-full bg-white/5 flex">
                    <div
                      className="bg-[#ff3e3e] h-full transition-all duration-200"
                      style={{ width: `${redShare}%` }}
                    />
                    <div
                      className="bg-[#3b82f6] h-full transition-all duration-200"
                      style={{ width: `${100 - redShare}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Dedicated Deep-Dive on Metric #15 (Winning with Lesser Sig. Strikes) & Metric #16 (Similar Profile Matchups) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-[#e2e8f0]/10 border border-[#e2e8f0]/10 mt-2">
          <div className="bg-[#0f1012] p-4">
            <div className="label-mono text-[#ff3e3e] mb-1.5">
              15. Low-Volume Victory Theft Index
            </div>
            <p className="text-xs text-[#e2e8f0]/60 leading-relaxed mb-3">
              Likelihood of winning the fight despite landing fewer total significant strikes (via single-shot knockdowns, top-control theft, or opportunistic chokes).
            </p>
            <div className="flex items-center justify-between text-xs font-mono tabular-nums border-t border-[#e2e8f0]/10 pt-2">
              <div>
                <span className="text-[#e2e8f0]/50 block text-[10px] uppercase">{redFighter.name}</span>
                <span className="text-[#ff3e3e] font-bold">
                  {redFighter.stats.lesserSigStrikesWins} bouts · {prediction.lesserStrikesStealProbabilityRed}% steal
                </span>
              </div>
              <div className="text-right">
                <span className="text-[#e2e8f0]/50 block text-[10px] uppercase">{blueFighter.name}</span>
                <span className="text-[#3b82f6] font-bold">
                  {blueFighter.stats.lesserSigStrikesWins} bouts · {prediction.lesserStrikesStealProbabilityBlue}% steal
                </span>
              </div>
            </div>
          </div>

          <div className="bg-[#0f1012] p-4">
            <div className="label-mono text-[#ff3e3e] mb-1.5">
              16. Performance vs Stylistically Similar Former Opponent
            </div>
            <p className="text-xs text-[#e2e8f0]/60 leading-relaxed mb-2">
              Performance of each fighter against a former opponent who is stylistically similar to their current opponent:
            </p>
            <div className="space-y-1.5 text-xs font-mono tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-[#e2e8f0]/80 truncate max-w-[155px]">
                  {redFighter.name} vs {prediction.redPeerComparisons[0]?.peerFighterName}
                </span>
                <span className="text-[#ff3e3e] font-bold">
                  {prediction.redPeerComparisons[0]?.similarityToOpponentPct}% sim · {prediction.redPeerComparisons[0]?.historicalOutcome} ({redFighter.stats.vsSimilarStatsWinPct}%)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#e2e8f0]/80 truncate max-w-[155px]">
                  {blueFighter.name} vs {prediction.bluePeerComparisons[0]?.peerFighterName}
                </span>
                <span className="text-[#3b82f6] font-bold">
                  {prediction.bluePeerComparisons[0]?.similarityToOpponentPct}% sim · {prediction.bluePeerComparisons[0]?.historicalOutcome} ({blueFighter.stats.vsSimilarStatsWinPct}%)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
