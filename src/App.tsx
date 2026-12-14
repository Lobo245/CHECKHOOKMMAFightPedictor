/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  FIGHTER_ROSTER,
  MENS_WEIGHT_CLASSES,
  WMMA_WEIGHT_CLASSES,
  enrichFighterProfile,
} from './data/fighters';
import { getDivisionRankSortOrder, getP4pSignificanceScore } from './data/ufcOfficialRankings';
import {
  calculateFightPrediction,
  runMonteCarloSimulation,
} from './engine/predictionEngine';
import {
  CategoryWeights,
  FighterProfile,
  FighterStats16,
  RecentMatchup,
  WeightClass,
} from './types/mma';
import { MatchupRadarAndBars } from './components/MatchupRadarAndBars';
import { SixteenMetricWorkbench } from './components/SixteenMetricWorkbench';
import { RoundSimulatorAndMonteCarlo } from './components/RoundSimulatorAndMonteCarlo';
import { FighterRosterTable } from './components/FighterRosterTable';
import { CheckhookLogo } from './components/CheckhookLogo';
import { DumbdownBreakdown } from './components/DumbdownBreakdown';
import { FighterAvatar } from './components/FighterAvatar';
import { RecentMatchupsSidebar } from './components/RecentMatchupsSidebar';
import { CheckhookMerchSection } from './components/CheckhookMerchSection';
import { AutoFitContainer, AutoFitText } from './components/AutoFit';
import { AlertTriangle, ArrowLeftRight, ArrowRight, CheckCircle2, History, Lock, Play, RotateCcw, Search, ShoppingBag } from 'lucide-react';

type ActivePage = 'versus' | 'database' | 'merch';

function addHoursToIso(isoTimestamp: string, hours: number): string {
  const normalized = isoTimestamp.includes('T') ? isoTimestamp : `${isoTimestamp}T00:00:00Z`;
  const d = new Date(normalized);
  d.setUTCHours(d.getUTCHours() + hours);
  const minDate = new Date('2026-10-10T00:00:00Z');
  if (isNaN(d.getTime()) || d < minDate) return '2026-10-10T00:00:00Z';
  return d.toISOString().slice(0, 19) + 'Z';
}

function formatRankSuffix(fighter: FighterProfile): string {
  if (fighter.divisionStatus === 'C') return ' (C)';
  if (fighter.divisionStatus && fighter.divisionStatus.startsWith('#')) {
    return ` (${fighter.divisionStatus})`;
  }
  return '';
}

interface CornerFighterPanelProps {
  corner: 'red' | 'blue';
  stepLabel: string;
  fighter: FighterProfile;
  isSelected: boolean;
  otherFighterId?: string;
  canSelectFighters: boolean;
  versusWeightClass: WeightClass | null;
  divisionFighters: FighterProfile[];
  suggestions: FighterProfile[];
  nameInput: string;
  inputFocused: boolean;
  onNameInputChange: (val: string) => void;
  onInputFocusChange: (focused: boolean) => void;
  onSelectFighter: (fighter: FighterProfile) => void;
  onSelectById: (id: string) => void;
  simulationRun: boolean;
  winProb: number;
  impliedOdds: string;
}

const CornerFighterPanel: React.FC<CornerFighterPanelProps> = ({
  corner,
  stepLabel,
  fighter,
  isSelected,
  otherFighterId,
  canSelectFighters,
  versusWeightClass,
  divisionFighters,
  suggestions,
  nameInput,
  inputFocused,
  onNameInputChange,
  onInputFocusChange,
  onSelectFighter,
  onSelectById,
  simulationRun,
  winProb,
  impliedOdds,
}) => {
  const isRed = corner === 'red';
  const cornerLabel = isRed ? 'Red Corner' : 'Blue Corner';
  const textAccent = isRed ? 'text-[#ff3e3e]' : 'text-[#3b82f6]';
  const bgAccent = isRed ? 'bg-[#ff3e3e]' : 'bg-[#3b82f6]';
  const badgeClasses = isRed
    ? 'bg-[#ff3e3e]/15 border-[#ff3e3e]/40 text-[#ff3e3e]'
    : 'bg-[#3b82f6]/15 border-[#3b82f6]/40 text-[#3b82f6]';
  const inputBorderClasses = isRed
    ? 'hover:border-[#ff3e3e]/60 focus:border-[#ff3e3e]'
    : 'hover:border-[#3b82f6]/60 focus:border-[#3b82f6]';
  const dropdownBorderClasses = isRed ? 'border-[#ff3e3e]/50' : 'border-[#3b82f6]/50';
  const dropdownItemHover = isRed ? 'hover:bg-[#ff3e3e]/15' : 'hover:bg-[#3b82f6]/15';
  const emptyBoxBorder = isRed ? 'border-[#ff3e3e]/30' : 'border-[#3b82f6]/30';
  const lockIconColor = isRed ? 'text-[#ff3e3e]/60' : 'text-[#3b82f6]/60';

  const telemetryBars = [
    {
      label: 'Strike Vol',
      valueText: `${fighter.stats.sigStrikesPerRound.toFixed(1)}/rd`,
      pct: ((fighter.stats.sigStrikesPerRound - 4) / (50 - 4)) * 100,
    },
    {
      label: 'Accuracy',
      valueText: `${fighter.stats.strikeAccuracy}%`,
      pct: ((fighter.stats.strikeAccuracy - 25) / (75 - 25)) * 100,
    },
    {
      label: 'Takedowns/Rd',
      valueText: fighter.stats.takedownsPerRound.toFixed(1),
      pct: (fighter.stats.takedownsPerRound / 5) * 100,
    },
    {
      label: 'TD Defense',
      valueText: `${fighter.stats.takedownDefense}%`,
      pct: ((fighter.stats.takedownDefense - 30) / (100 - 30)) * 100,
    },
    {
      label: 'Ranked Opp ÷ UFC Fights (#24)',
      valueText: `${(fighter.stats.rankedOpponentsPerUfcFight ?? 0.5).toFixed(2)} (${fighter.contextual?.rankedOpponentsFacedCount ?? 4}/${fighter.contextual?.ufcBoutsCount ?? 8})`,
      pct: (fighter.stats.rankedOpponentsPerUfcFight ?? 0.5) * 100,
    },
    {
      label: 'Pound-for-Pound Rank (#25)',
      valueText:
        (fighter.stats.poundForPoundRank ?? 16) <= 15
          ? `#${Math.round(fighter.stats.poundForPoundRank ?? 16)} P4P (${getP4pSignificanceScore(fighter.stats.poundForPoundRank)} Sig.)`
          : 'Unranked P4P',
      pct: getP4pSignificanceScore(fighter.stats.poundForPoundRank),
    },
  ];

  return (
    <aside className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-6 flex flex-col gap-4 min-w-0 overflow-hidden">
      <div className="flex items-center justify-between">
        <div className={`label-mono ${textAccent}`}>
          {stepLabel} · {cornerLabel}
          {isSelected &&
          fighter.divisionStatus &&
          fighter.divisionStatus !== 'C' &&
          fighter.divisionStatus !== 'Unranked'
            ? ` · ${fighter.divisionStatus}`
            : ''}
        </div>
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#e2e8f0]/50">
          {isSelected ? 'Selected' : 'Awaiting Pick'}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search
            className={`w-3.5 h-3.5 ${textAccent} absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none`}
          />
          <input
            type="text"
            aria-label={`Type ${cornerLabel} Fighter Name`}
            value={nameInput}
            onFocus={() => onInputFocusChange(true)}
            onBlur={() => setTimeout(() => onInputFocusChange(false), 180)}
            onChange={(e) => {
              onNameInputChange(e.target.value);
              onInputFocusChange(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && suggestions.length > 0) {
                e.preventDefault();
                onSelectFighter(suggestions[0]);
              }
            }}
            placeholder={
              canSelectFighters
                ? `Type ${versusWeightClass?.split(' (')[0]} fighter name...`
                : `Type ${cornerLabel} fighter name...`
            }
            className={`w-full pl-8 pr-3 py-2 text-xs font-mono bg-[#0f1012] border border-[#e2e8f0]/20 ${inputBorderClasses} text-[#e2e8f0] placeholder:text-[#e2e8f0]/40 focus:outline-none`}
          />
          {inputFocused && suggestions.length > 0 && (
            <div
              className={`absolute left-0 right-0 top-full mt-1 z-20 bg-[#0f1012] border ${dropdownBorderClasses} max-h-56 overflow-y-auto divide-y divide-[#e2e8f0]/10 shadow-xl`}
            >
              {suggestions.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onSelectFighter(f);
                  }}
                  className={`w-full px-3 py-2 text-left text-xs font-mono ${dropdownItemHover} flex items-center justify-between gap-2 cursor-pointer`}
                >
                  <span className="text-[#e2e8f0] font-bold truncate">
                    {f.name}
                    {formatRankSuffix(f)}
                  </span>
                  <span className="text-[10px] text-[#e2e8f0]/50 shrink-0">
                    {f.weightClass.split(' (')[0]} · {f.record.wins}-{f.record.losses}-{f.record.draws}
                    {f.record.noContests ? ` (${f.record.noContests} NC)` : ''}
                    {f.record.disqualificationLosses
                      ? ` (${f.record.disqualificationLosses} DQ)`
                      : f.record.disqualifications
                      ? ` (${f.record.disqualifications} DQ)`
                      : ''}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <select
          aria-label={`Select ${cornerLabel} Fighter`}
          disabled={!canSelectFighters}
          value={isSelected ? fighter.id : ''}
          onChange={(e) => onSelectById(e.target.value)}
          className={`w-full bg-[#0f1012] border border-[#e2e8f0]/15 ${inputBorderClasses} disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2.5 text-xs font-mono uppercase tracking-wider text-[#e2e8f0] focus:outline-none`}
        >
          <option value="" disabled>
            {canSelectFighters
              ? `-- OR SELECT ${cornerLabel.toUpperCase()} FROM LIST --`
              : '-- LOCKED: SELECT WEIGHTCLASS OR TYPE NAME ABOVE --'}
          </option>
          {divisionFighters.map((f) => (
            <option key={f.id} value={f.id} disabled={Boolean(otherFighterId && f.id === otherFighterId)}>
              {f.name}
              {formatRankSuffix(f)} ({f.record.wins}-{f.record.losses}-{f.record.draws}
              {f.record.noContests ? ` (${f.record.noContests} NC)` : ''}
              {f.record.disqualificationLosses
                ? ` (${f.record.disqualificationLosses} DQ)`
                : f.record.disqualifications
                ? ` (${f.record.disqualifications} DQ)`
                : ''})
            </option>
          ))}
        </select>

        {!isSelected ? (
          <div className={`bg-[#0f1012] border border-dashed ${emptyBoxBorder} p-8 text-center space-y-2 my-2`}>
            <Lock className={`w-6 h-6 ${lockIconColor} mx-auto`} />
            <div className="text-sm font-display font-bold uppercase text-[#e2e8f0]">
              {canSelectFighters
                ? `Type or Select ${cornerLabel} Fighter`
                : 'Type Fighter Name or Select Weightclass'}
            </div>
            <p className="text-xs font-mono text-[#e2e8f0]/50">
              {canSelectFighters
                ? `Type a fighter name or choose from ${versusWeightClass} above to arm the ${cornerLabel}.`
                : 'Type any active fighter name above or select a weight class in Step 1.'}
            </p>
          </div>
        ) : (
          <>
            <FighterAvatar fighter={fighter} corner={corner} size="hero" />

            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <AutoFitText
                  as="h2"
                  minFontPx={14}
                  fitKey={fighter.name}
                  className="text-3xl font-display font-extrabold text-[#e2e8f0] uppercase leading-none"
                >
                  {fighter.name}
                </AutoFitText>
                {(fighter.belt || fighter.divisionStatus === 'C') && (
                  <span className="px-2 py-0.5 bg-amber-500/20 border border-amber-400/60 text-amber-300 font-mono text-[10px] uppercase tracking-wider font-bold">
                    UFC BELT (C)
                  </span>
                )}
                {fighter.divisionStatus &&
                  fighter.divisionStatus !== 'C' &&
                  fighter.divisionStatus !== 'Unranked' && (
                  <span
                    className={`px-2 py-0.5 border ${badgeClasses} font-mono text-[10px] uppercase tracking-wider font-bold`}
                  >
                    {fighter.divisionStatus}
                  </span>
                )}
                {fighter.p4pRank && (
                  <span className="px-2 py-0.5 bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-mono text-[10px] uppercase tracking-wider font-bold">
                    {fighter.p4pRank}
                  </span>
                )}
              </div>
              {fighter.nickname && fighter.nickname !== 'UFC Athlete' && (
                <div className={`text-xs font-mono ${textAccent}`}>
                  &ldquo;{fighter.nickname}&rdquo;
                </div>
              )}
            </div>

            <p className="label-mono">
              {fighter.record.wins}-{fighter.record.losses}-{fighter.record.draws}
              {fighter.record.noContests ? ` (${fighter.record.noContests} NC)` : ''}
              {fighter.record.disqualificationLosses
                ? ` (${fighter.record.disqualificationLosses} DQ Loss)`
                : fighter.record.disqualifications
                ? ` (${fighter.record.disqualifications} DQ)`
                : ''} ·{' '}
              {fighter.height || `5' 10"`} · {fighter.stance} · {fighter.weightClass}
            </p>

            {/* Latest Fight Disqualification Details */}
            {fighter.latestFightEndedInDq && (
              <div className="bg-amber-500/15 border border-amber-400/50 p-2.5 text-xs font-mono text-amber-300 space-y-1">
                <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px]">
                  <span>⚠️ Latest Fight Ended in DQ</span>
                  <span className="px-1.5 py-0.2 bg-amber-500/30 border border-amber-400/60 text-white text-[9px]">
                    {fighter.latestFightDqDetails?.result || 'DQ'}
                  </span>
                </div>
                <div className="text-[11px] text-[#e2e8f0]/90">
                  {fighter.latestFightDqDetails
                    ? `${fighter.latestFightDqDetails.result} vs ${fighter.latestFightDqDetails.opponent} · ${fighter.latestFightDqDetails.method}${fighter.latestFightDqDetails.round ? ` (Round ${fighter.latestFightDqDetails.round})` : ''}${fighter.latestFightDqDetails.event ? ` at ${fighter.latestFightDqDetails.event}` : ''}`
                    : 'The fighter’s most recent official contest was concluded via Disqualification.'}
                </div>
              </div>
            )}

            {/* Separate Weight Class Records */}
            {(fighter.divisionRecords || fighter.contextual?.divisionRecords) &&
              (fighter.divisionRecords || fighter.contextual?.divisionRecords)!.length > 0 && (
                <div className="bg-[#0f1012] border border-[#e2e8f0]/10 p-2.5 space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#e2e8f0]/50">
                    Record by Weight Class (Separately)
                  </div>
                  <div className="flex flex-wrap gap-1.5 font-mono text-[10px] tabular-nums">
                    {(fighter.divisionRecords || fighter.contextual?.divisionRecords)!.map((dr) => (
                      <span
                        key={dr.weightClass}
                        className={`px-2 py-0.5 border ${
                          dr.weightClass === fighter.weightClass
                            ? `${badgeClasses} font-bold`
                            : 'bg-[#1a1c1e] border-[#e2e8f0]/15 text-[#e2e8f0]/80'
                        }`}
                      >
                        {dr.weightClass.split(' (')[0]}: {dr.wins}-{dr.losses}
                        {dr.draws > 0 ? `-${dr.draws}` : ''}
                        {dr.noContests ? ` (${dr.noContests} NC)` : ''}
                        {dr.disqualificationLosses ? ` (${dr.disqualificationLosses} DQ)` : ''}
                      </span>
                    ))}
                  </div>
                </div>
              )}

            {/* Belts Won */}
            {(fighter.beltsWon || fighter.contextual?.beltsWon) &&
              (fighter.beltsWon || fighter.contextual?.beltsWon)!.length > 0 && (
                <div className="bg-[#0f1012] border border-amber-400/25 p-2.5 space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300/80">
                    Championship Belts Won
                  </div>
                  <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                    {(fighter.beltsWon || fighter.contextual?.beltsWon)!.map((beltTitle) => (
                      <span
                        key={beltTitle}
                        className="px-2 py-0.5 bg-amber-500/15 border border-amber-400/50 text-amber-300 font-bold"
                      >
                        {beltTitle}
                      </span>
                    ))}
                  </div>
                </div>
              )}

            <div className="flex items-center justify-between gap-2">
              <p className="label-mono text-[#e2e8f0] truncate" title={`${fighter.gym || 'Elite MMA Camp'} (${fighter.gymLocation || 'USA'})`}>
                {fighter.gym || 'Elite MMA Camp'}{' '}
                {fighter.gymLocation ? `(${fighter.gymLocation})` : ''}
              </p>
              <a
                href={fighter.gymSourceUrl || 'https://www.ultimatefightingstats.com/ufc/fighters'}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] font-mono text-cyan-400 hover:text-cyan-300 shrink-0 underline"
                title="Verified via ultimatefightingstats.com/ufc/fighters"
              >
                UFS ↗
              </a>
            </div>

            <div className="grid grid-cols-2 gap-px bg-[#e2e8f0]/10 border border-[#e2e8f0]/10 mt-1">
              <div className="bg-[#1a1c1e] p-4">
                <div className="label-mono">Prob.</div>
                <div className={`text-2xl font-display font-extrabold ${textAccent} mt-1`}>
                  {simulationRun ? `${winProb}%` : '—'}
                </div>
              </div>
              <div className="bg-[#1a1c1e] p-4">
                <div className="label-mono">Line</div>
                <div className="text-2xl font-display font-extrabold text-[#e2e8f0] mt-1">
                  {simulationRun ? impliedOdds : '—'}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-[#e2e8f0]/10 space-y-4 select-none">
              <div className="flex items-center justify-between">
                <span className="label-mono">Active Telemetry Overlays</span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#e2e8f0]/40">
                  Locked
                </span>
              </div>

              {telemetryBars.map((bar) => (
                <div key={bar.label}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="label-mono text-[#e2e8f0]">{bar.label}</span>
                    <span className={`label-mono ${textAccent} font-bold`}>{bar.valueText}</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#0f1012] border border-[#e2e8f0]/10 overflow-hidden">
                    <div
                      className={`h-full ${bgAccent}`}
                      style={{ width: `${Math.min(100, Math.max(0, bar.pct))}%` }}
                    />
                  </div>
                </div>
              ))}

            </div>
          </>
        )}
      </div>
    </aside>
  );
};

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>('versus');
  const [roster, setRoster] = useState<FighterProfile[]>(() =>
    FIGHTER_ROSTER.filter((f) => !f.isRetired)
  );
  const [syncTimestampIso, setSyncTimestampIso] = useState<string>('2026-10-10T00:00:00Z');

  // Versus Mode 4-Step Sequential Path State
  const [versusWeightClass, setVersusWeightClass] = useState<WeightClass | null>(null);
  const [redCornerSelected, setRedCornerSelected] = useState<boolean>(false);
  const [blueCornerSelected, setBlueCornerSelected] = useState<boolean>(false);
  const [simulationRun, setSimulationRun] = useState<boolean>(false);

  // Fighter search inputs for Red & Blue Corner sections
  const [redNameInput, setRedNameInput] = useState<string>('');
  const [blueNameInput, setBlueNameInput] = useState<string>('');
  const [redInputFocused, setRedInputFocused] = useState<boolean>(false);
  const [blueInputFocused, setBlueInputFocused] = useState<boolean>(false);

  const [redFighter, setRedFighter] = useState<FighterProfile>(() => {
    const defRed = FIGHTER_ROSTER.find((f) => f.id === 'makhachev-lw') || FIGHTER_ROSTER[0];
    return { ...defRed, stats: { ...defRed.stats } };
  });

  const [blueFighter, setBlueFighter] = useState<FighterProfile>(() => {
    const defBlue = FIGHTER_ROSTER.find((f) => f.id === 'tsarukyan-lw') || FIGHTER_ROSTER[1];
    return { ...defBlue, stats: { ...defBlue.stats } };
  });

  const [scheduledRounds, setScheduledRounds] = useState<3 | 5>(5);
  const [weights, setWeights] = useState<CategoryWeights>({
    striking: 25,
    grappling: 25,
    finishing: 25,
    meta: 25,
  });
  const [simSeed, setSimSeed] = useState<number>(1);
  const [isRecentSidebarOpen, setIsRecentSidebarOpen] = useState<boolean>(false);
  const [restoredMatchupToast, setRestoredMatchupToast] = useState<string | null>(null);

  // Recent Matchups Tab starts at zero (0) and resets after each refresh.
  // Matchups are added when the user runs simulations.
  const [recentMatchups, setRecentMatchups] = useState<RecentMatchup[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('checkhook_recent_matchups');
      } catch (e) {
        // Ignore storage errors
      }
    }
    return [];
  });

  const applySyncedRecords = (incoming: any[]) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return;
    const lookupById = new Map<string, any>();
    const lookupByNameAndDivision = new Map<string, any>();
    const lookupByName = new Map<string, any>();
    for (const item of incoming) {
      if (item.isRetired) continue;
      if (item.id) lookupById.set(item.id, item);
      if (item.name && item.weightClass) {
        lookupByNameAndDivision.set(`${item.name.toLowerCase()}::${item.weightClass}`, item);
      }
      if (item.name && !lookupByName.has(item.name.toLowerCase())) {
        lookupByName.set(item.name.toLowerCase(), item);
      }
    }

    const mergeFighter = (existing: FighterProfile): FighterProfile => {
      const match =
        lookupById.get(existing.id) ||
        lookupByNameAndDivision.get(`${existing.name.toLowerCase()}::${existing.weightClass}`) ||
        lookupByName.get(existing.name.toLowerCase());
      if (!match) return existing;
      return enrichFighterProfile({
        ...existing,
        ...match,
        id: existing.id,
        weightClass: existing.weightClass,
        stats: { ...existing.stats, ...(match.stats || {}) },
      });
    };

    setRoster((prev) => {
      const seenIds = new Set<string>();
      const next: FighterProfile[] = [];
      for (const f of prev) {
        if (f.isRetired) continue;
        const merged = mergeFighter(f);
        if (seenIds.has(merged.id)) continue;
        seenIds.add(merged.id);
        next.push(merged);
      }
      return next;
    });
    setRedFighter(mergeFighter);
    setBlueFighter(mergeFighter);
  };

  useEffect(() => {
    const hoursDelta = Math.max(
      0,
      Math.floor(
        (new Date(syncTimestampIso).getTime() - new Date('2026-10-10T00:00:00Z').getTime()) /
          (1000 * 60 * 60)
      )
    );

    const applyHourlyAdjustments = (f: FighterProfile, idx: number): FighterProfile => {
      const baseMatch = FIGHTER_ROSTER.find((bf) => bf.id === f.id) || f;
      if (hoursDelta === 0) {
        return { ...baseMatch, stats: { ...baseMatch.stats } };
      }
      const bStats = baseMatch.stats;
      const phase = ((hoursDelta + idx * 3) % 7) - 3;

      return {
        ...f,
        stats: {
          ...f.stats,
          sigStrikesPerRound: Number(
            Math.max(5, bStats.sigStrikesPerRound + phase * 0.08).toFixed(1)
          ),
          totalWeightCutLbs: Number(
            Math.max(4, (bStats.totalWeightCutLbs ?? 18) + phase * 0.1).toFixed(1)
          ),
          past3FightsMomentumIndex:
            (bStats.past3FightsMomentumIndex ?? 0) > 0
              ? Math.min(
                  99,
                  Math.max(50, (bStats.past3FightsMomentumIndex ?? 85) + (phase >= 0 ? 1 : -1))
                )
              : 0,
        },
      };
    };

    setRoster((prev) =>
      prev.filter((f) => !f.isRetired).map((fighter, idx) => applyHourlyAdjustments(fighter, idx))
    );
    setRedFighter((prev) => applyHourlyAdjustments(prev, 1));
    setBlueFighter((prev) => applyHourlyAdjustments(prev, 2));

    if (hoursDelta === 0 || hoursDelta % 168 === 0) {
      fetch(`/api/ufc/athletes-weekly-sync?timestamp=${encodeURIComponent(syncTimestampIso)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.syncedAthletes) applySyncedRecords(d.syncedAthletes);
        })
        .catch(() => {});
    }

    fetch(`/api/hourly-sync?timestamp=${encodeURIComponent(syncTimestampIso)}`).catch(() => {});
  }, [syncTimestampIso]);

  useEffect(() => {
    fetch('/api/ultimatefightingstats/fighters')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.fighters) applySyncedRecords(d.fighters);
      })
      .catch(() => {});

    const timer = setInterval(() => {
      setSyncTimestampIso((prev) => addHoursToIso(prev, 1));
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Filter selectable active fighters in Versus mode by the chosen Weight Class, ordered by UFC Ranking
  const divisionFighters = useMemo(() => {
    const activeOnly = roster.filter((f) => !f.isRetired);
    if (!versusWeightClass) return [];
    const filtered = activeOnly.filter((f) => f.weightClass === versusWeightClass);
    const list = filtered.length >= 2 ? filtered : activeOnly;
    return [...list].sort((a, b) => {
      const rankDiff =
        getDivisionRankSortOrder(a.divisionStatus, a.belt) -
        getDivisionRankSortOrder(b.divisionStatus, b.belt);
      return rankDiff !== 0 ? rankDiff : a.name.localeCompare(b.name);
    });
  }, [roster, versusWeightClass]);

  const filterSuggestions = (query: string, excludeId?: string) => {
    const basePool = versusWeightClass ? divisionFighters : roster.filter((f) => !f.isRetired);
    const pool = excludeId ? basePool.filter((f) => f.id !== excludeId) : basePool;
    const q = query.trim().toLowerCase();
    if (!q) return pool.slice(0, 8);
    return pool
      .filter(
        (f) => f.name.toLowerCase().includes(q) || f.nickname.toLowerCase().includes(q)
      )
      .slice(0, 8);
  };

  const redFilteredSuggestions = useMemo(
    () => filterSuggestions(redNameInput, blueCornerSelected ? blueFighter.id : undefined),
    [divisionFighters, roster, versusWeightClass, redNameInput, blueCornerSelected, blueFighter.id]
  );

  const blueFilteredSuggestions = useMemo(
    () => filterSuggestions(blueNameInput, redCornerSelected ? redFighter.id : undefined),
    [divisionFighters, roster, versusWeightClass, blueNameInput, redCornerSelected, redFighter.id]
  );

  const handleSelectVersusWeightClass = (wc: WeightClass) => {
    setVersusWeightClass(wc);
    setRedCornerSelected(false);
    setBlueCornerSelected(false);
    setRedNameInput('');
    setBlueNameInput('');
    setSimulationRun(false);
  };

  const canSelectFighters = versusWeightClass !== null;
  const canRunSimulation =
    canSelectFighters &&
    redCornerSelected &&
    blueCornerSelected &&
    redFighter.id !== blueFighter.id;
  const currentStep = !canSelectFighters
    ? 1
    : !canRunSimulation
    ? 2
    : !simulationRun
    ? 3
    : 4;

  const handleResetVersusFlow = () => {
    setVersusWeightClass(null);
    setRedCornerSelected(false);
    setBlueCornerSelected(false);
    setRedNameInput('');
    setBlueNameInput('');
    setSimulationRun(false);
  };

  const prediction = useMemo(
    () => calculateFightPrediction(redFighter, blueFighter, scheduledRounds, weights),
    [redFighter, blueFighter, scheduledRounds, weights]
  );

  const monteCarlo = useMemo(
    () =>
      runMonteCarloSimulation(
        redFighter,
        blueFighter,
        scheduledRounds,
        prediction,
        simSeed
      ),
    [redFighter, blueFighter, scheduledRounds, prediction, simSeed]
  );

  const handleRunSimulation = () => {
    if (!canRunSimulation) return;
    setSimSeed((s) => s + 1);
    setSimulationRun(true);

    if (versusWeightClass) {
      const isRedFavored = prediction.redWinProb >= prediction.blueWinProb;
      const newEntry: RecentMatchup = {
        id: `${redFighter.id}-vs-${blueFighter.id}-${Date.now()}`,
        timestamp: Date.now(),
        weightClass: versusWeightClass,
        scheduledRounds,
        weights: { ...weights },
        redFighter: { ...redFighter, stats: { ...redFighter.stats } },
        blueFighter: { ...blueFighter, stats: { ...blueFighter.stats } },
        redWinProb: prediction.redWinProb,
        blueWinProb: prediction.blueWinProb,
        impliedOddsRed: prediction.impliedOddsRed,
        impliedOddsBlue: prediction.impliedOddsBlue,
        favoredWinnerName: isRedFavored ? redFighter.name : blueFighter.name,
        favoredCorner: isRedFavored ? 'red' : 'blue',
        expectedRounds: prediction.expectedFightDurationRounds,
        simulatedBoutsCount: 10000,
      };

      setRecentMatchups((prev) => {
        const filtered = prev.filter(
          (m) =>
            !(
              m.redFighter.id === redFighter.id &&
              m.blueFighter.id === blueFighter.id &&
              Date.now() - m.timestamp < 3000
            )
        );
        return [newEntry, ...filtered].slice(0, 5);
      });
    }
  };

  const handleRestoreMatchup = (matchup: RecentMatchup) => {
    setVersusWeightClass(matchup.weightClass);
    setRedFighter({ ...matchup.redFighter, stats: { ...matchup.redFighter.stats } });
    setBlueFighter({ ...matchup.blueFighter, stats: { ...matchup.blueFighter.stats } });
    setRedCornerSelected(true);
    setBlueCornerSelected(true);
    setRedNameInput('');
    setBlueNameInput('');
    setScheduledRounds(matchup.scheduledRounds);
    setWeights({ ...matchup.weights });
    setSimulationRun(true);
    setSimSeed((s) => s + 1);
    setActivePage('versus');
    setIsRecentSidebarOpen(false);

    setRestoredMatchupToast(
      `Restored Configuration: ${matchup.redFighter.name} vs ${matchup.blueFighter.name} (${matchup.scheduledRounds}R · ${matchup.weightClass})`
    );
    setTimeout(() => {
      setRestoredMatchupToast(null);
    }, 4000);

    setTimeout(() => {
      document.getElementById('round-simulator')?.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  };

  const handleDeleteRecentMatchup = (id: string) => {
    setRecentMatchups((prev) => prev.filter((m) => m.id !== id));
  };

  const handleClearAllRecentMatchups = () => {
    setRecentMatchups([]);
  };

  const handleLoadDemoMatchups = () => {
    const demoConfigs: Array<{ rId: string; bId: string; wc: WeightClass; rds: 3 | 5; w: CategoryWeights }> = [
      { rId: 'gaethje-lw', bId: 'topuria-fw', wc: 'Lightweight (155 lbs)', rds: 5, w: { striking: 25, grappling: 25, finishing: 25, meta: 25 } },
      { rId: 'pereira-lhw', bId: 'ankalaev-lhw', wc: 'Light Heavyweight (205 lbs)', rds: 5, w: { striking: 35, grappling: 15, finishing: 35, meta: 15 } },
      { rId: 'gaethje-lw', bId: 'holloway-lw', wc: 'Lightweight (155 lbs)', rds: 5, w: { striking: 30, grappling: 20, finishing: 30, meta: 20 } },
    ];

    const generated: RecentMatchup[] = [];
    demoConfigs.forEach((cfg, idx) => {
      const rf = FIGHTER_ROSTER.find((f) => f.id === cfg.rId);
      const bf = FIGHTER_ROSTER.find((f) => f.id === cfg.bId);
      if (rf && bf) {
        const pred = calculateFightPrediction(rf, bf, cfg.rds, cfg.w);
        const isRed = pred.redWinProb >= pred.blueWinProb;
        generated.push({
          id: `demo-${cfg.rId}-${cfg.bId}-${idx}`,
          timestamp: Date.now() - idx * 180000,
          weightClass: cfg.wc,
          scheduledRounds: cfg.rds,
          weights: cfg.w,
          redFighter: { ...rf, stats: { ...rf.stats } },
          blueFighter: { ...bf, stats: { ...bf.stats } },
          redWinProb: pred.redWinProb,
          blueWinProb: pred.blueWinProb,
          impliedOddsRed: pred.impliedOddsRed,
          impliedOddsBlue: pred.impliedOddsBlue,
          favoredWinnerName: isRed ? rf.name : bf.name,
          favoredCorner: isRed ? 'red' : 'blue',
          expectedRounds: pred.expectedFightDurationRounds,
          simulatedBoutsCount: 10000,
        });
      }
    });

    setRecentMatchups(generated.slice(0, 5));
  };

  const handleSelectRedFromRoster = (fighter: FighterProfile) => {
    if (!versusWeightClass) {
      setVersusWeightClass(fighter.weightClass);
    } else if (versusWeightClass !== fighter.weightClass) {
      setVersusWeightClass(fighter.weightClass);
      setBlueCornerSelected(false);
      setBlueNameInput('');
    }
    setRedFighter({ ...fighter, stats: { ...fighter.stats } });
    setRedNameInput(fighter.name);
    setRedCornerSelected(true);
    setRedInputFocused(false);
    setSimulationRun(false);
  };

  const handleSelectBlueFromRoster = (fighter: FighterProfile) => {
    if (!versusWeightClass) {
      setVersusWeightClass(fighter.weightClass);
    } else if (versusWeightClass !== fighter.weightClass) {
      setVersusWeightClass(fighter.weightClass);
      setRedCornerSelected(false);
      setRedNameInput('');
    }
    setBlueFighter({ ...fighter, stats: { ...fighter.stats } });
    setBlueNameInput(fighter.name);
    setBlueCornerSelected(true);
    setBlueInputFocused(false);
    setSimulationRun(false);
  };

  const handleSwapCorners = () => {
    if (!redCornerSelected && !blueCornerSelected) return;
    setRedFighter(blueFighter);
    setBlueFighter(redFighter);
    setRedCornerSelected(blueCornerSelected);
    setBlueCornerSelected(redCornerSelected);
    setRedNameInput(blueNameInput);
    setBlueNameInput(redNameInput);
    setSimulationRun(false);
  };

  const handleUpdateRedStat = (key: keyof FighterStats16, val: number) => {
    setRedFighter((prev) => ({ ...prev, stats: { ...prev.stats, [key]: val } }));
  };

  const handleUpdateBlueStat = (key: keyof FighterStats16, val: number) => {
    setBlueFighter((prev) => ({ ...prev, stats: { ...prev.stats, [key]: val } }));
  };

  const handleResetToPresetDefaults = () => {
    const origRed = roster.find((f) => f.id === redFighter.id) || roster[0];
    const origBlue = roster.find((f) => f.id === blueFighter.id) || roster[1];
    setRedFighter({ ...origRed, stats: { ...origRed.stats } });
    setBlueFighter({ ...origBlue, stats: { ...origBlue.stats } });
    setWeights({ striking: 25, grappling: 25, finishing: 25, meta: 25 });
  };

  const favoredCorner =
    prediction.redWinProb >= prediction.blueWinProb ? redFighter.name : blueFighter.name;
  const favoredProb = Math.max(prediction.redWinProb, prediction.blueWinProb);
  const activeParamCount = prediction.metricContributions.filter((m) => !m.omitted).length;

  return (
    <div className="min-h-screen bg-[#0f1012] text-[#e2e8f0] flex flex-col overflow-x-clip">
      {/* Top Bar — fixed width with automatic font reduction if content widens */}
      <header className="sticky top-0 z-30 bg-[#0f1012] border-b border-[#e2e8f0]/10 px-4 sm:px-6 lg:px-8 py-3">
        <AutoFitContainer
          baseFontPx={16}
          minFontPx={8}
          fitKey={`${activePage}-${canRunSimulation}-${recentMatchups.length}`}
        >
          <div className="flex items-center justify-between gap-[1.25em] w-full">
            <button
              type="button"
              onClick={() => setActivePage('versus')}
              className="inline-flex items-center gap-[0.6em] whitespace-nowrap shrink-0 focus:outline-none cursor-pointer"
            >
              <CheckhookLogo variant="horizontal" className="text-[1.5em] sm:text-[1.85em]" />
            </button>

            <nav className="hidden md:flex items-center gap-[1.75em]">
              {[
                { id: 'versus' as const, label: 'VERSUS MODE' },
                { id: 'database' as const, label: 'DATABASE' },
                { id: 'merch' as const, label: 'MERCH', hasBadge: true },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePage(item.id)}
                  className={`font-mono text-[0.7em] uppercase tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-[0.4em] ${
                    activePage === item.id
                      ? 'text-[#ff3e3e] font-bold'
                      : 'text-[#e2e8f0]/50 hover:text-[#ff3e3e]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.hasBadge && (
                    <span className="px-[0.45em] py-[0.1em] bg-[#ff3e3e]/20 text-[#ff3e3e] text-[0.82em] font-bold rounded-xs border border-[#ff3e3e]/30">
                      SHOP
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-[0.75em] shrink-0">
              <button
                type="button"
                onClick={() => setIsRecentSidebarOpen(true)}
                className="inline-flex items-center gap-[0.5em] px-[0.85em] py-[0.6em] text-[0.75em] font-mono uppercase tracking-wider text-[#e2e8f0]/80 hover:text-white bg-[#1a1c1e] hover:bg-[#25282c] border border-[#e2e8f0]/15 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                title="Open Recent Matchups Sidebar (Last 5 Simulated Bouts)"
              >
                <History className="w-[1.15em] h-[1.15em] text-[#ff3e3e] shrink-0" />
                <span className="hidden sm:inline font-semibold">Recent Matchups</span>
                <span className="px-[0.45em] py-[0.15em] text-[0.85em] font-bold bg-[#ff3e3e]/20 text-[#ff3e3e] border border-[#ff3e3e]/30 rounded-xs">
                  {recentMatchups.length}
                </span>
              </button>

              <button
                type="button"
                disabled={!canRunSimulation}
                onClick={() => {
                  setActivePage('versus');
                  handleRunSimulation();
                  setTimeout(() => {
                    document.getElementById('round-simulator')?.scrollIntoView({ behavior: 'smooth' });
                  }, 80);
                }}
                className="px-[1.4em] py-[0.75em] text-[0.75em] font-display font-extrabold uppercase tracking-tight text-[#0f1012] bg-[#ff3e3e] hover:bg-[#ff3e3e]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {canRunSimulation ? 'SIMULATE 10,000 BOUTS' : 'SELECT FIGHTERS TO SIMULATE'}
              </button>
            </div>
          </div>
        </AutoFitContainer>
      </header>

      {/* Mobile Navigation Bar — fixed width with automatic font reduction (zero horizontal scroll) */}
      <div className="md:hidden px-4 py-2 bg-[#1a1c1e] border-b border-[#e2e8f0]/10">
        <AutoFitContainer baseFontPx={11} minFontPx={7} fitKey={`${activePage}-${recentMatchups.length}`}>
          <div className="flex items-center justify-between gap-[0.5em] w-full">
            <div className="flex items-center gap-[0.25em]">
              {[
                { id: 'versus' as const, label: 'VERSUS' },
                { id: 'database' as const, label: 'DATABASE' },
                { id: 'merch' as const, label: 'MERCH' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActivePage(t.id)}
                  className={`px-[0.75em] py-[0.4em] text-[1em] font-mono uppercase tracking-wider whitespace-nowrap shrink-0 ${
                    activePage === t.id ? 'bg-[#ff3e3e] text-[#0f1012] font-bold' : 'text-[#e2e8f0]/60'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setIsRecentSidebarOpen(true)}
              className="px-[0.65em] py-[0.4em] text-[0.92em] font-mono uppercase tracking-wider text-[#ff3e3e] bg-[#0f1012] border border-[#ff3e3e]/30 flex items-center gap-[0.35em] whitespace-nowrap shrink-0 cursor-pointer"
              title="Open Recent Matchups Sidebar"
            >
              <History className="w-[1em] h-[1em] shrink-0" />
              <span>Recent ({recentMatchups.length})</span>
            </button>
          </div>
        </AutoFitContainer>
      </div>

      {/* Restored Configuration Toast Notification */}
      {restoredMatchupToast && (
        <div className="bg-emerald-500/15 border-b border-emerald-500/30 px-6 py-2.5 flex items-center justify-between gap-4 text-emerald-300 text-xs font-mono animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-semibold">{restoredMatchupToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setRestoredMatchupToast(null)}
            className="text-emerald-400/60 hover:text-emerald-200 cursor-pointer text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Content Container */}
      <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6 flex-1 min-w-0">
        {activePage === 'database' && (
          <FighterRosterTable
            roster={roster}
            redFighterId={redCornerSelected ? redFighter.id : ''}
            blueFighterId={blueCornerSelected ? blueFighter.id : ''}
            onSelectRed={(f) => {
              handleSelectRedFromRoster(f);
              setActivePage('versus');
            }}
            onSelectBlue={(f) => {
              handleSelectBlueFromRoster(f);
              setActivePage('versus');
            }}
          />
        )}

        {activePage === 'merch' && <CheckhookMerchSection />}

        {activePage === 'versus' && (
          <>
            <section id="matchup-engine" className="space-y-6 min-w-0">
              {/* 4-Step Sequential Path Progress Header */}
              <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-5 space-y-5 min-w-0 overflow-hidden">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
                  <div className="min-w-0">
                    <div className="label-mono text-[#ff3e3e] mb-1">
                      Outcome Engine v.2.4 · Mandatory 4-Step Versus Protocol
                    </div>
                    <h2 className="text-xl font-display font-extrabold text-[#e2e8f0] uppercase">
                      Versus Matchup Studio &amp; Division Selector
                    </h2>
                  </div>

                  <div className="w-full lg:w-auto min-w-0 max-w-full">
                    <AutoFitContainer baseFontPx={11} minFontPx={7.5} fitKey={`${scheduledRounds}-${redCornerSelected}-${blueCornerSelected}`}>
                      <div className="flex flex-wrap items-center lg:justify-end gap-[0.5em]">
                        <div className="flex items-center p-[0.15em] bg-[#0f1012] border border-[#e2e8f0]/15">
                          {([3, 5] as const).map((rds) => (
                            <button
                              key={rds}
                              type="button"
                              onClick={() => {
                                setScheduledRounds(rds);
                                setSimulationRun(false);
                              }}
                              className={`px-[0.8em] py-[0.35em] text-[1em] font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                scheduledRounds === rds
                                  ? 'bg-[#ff3e3e] text-[#0f1012] font-bold'
                                  : 'text-[#e2e8f0]/60 hover:text-white'
                              }`}
                            >
                              {rds} Rounds ({rds * 5}m)
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          disabled={!redCornerSelected && !blueCornerSelected}
                          onClick={handleSwapCorners}
                          className="px-[0.8em] py-[0.45em] text-[1em] font-mono uppercase tracking-wider bg-[#0f1012] border border-[#e2e8f0]/15 hover:border-[#e2e8f0]/40 disabled:opacity-40 text-[#e2e8f0]/80 hover:text-white transition-colors whitespace-nowrap shrink-0 flex items-center gap-[0.4em] cursor-pointer"
                        >
                          <ArrowLeftRight className="w-[1.15em] h-[1.15em] shrink-0" />
                          <span>Swap Corners</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleResetVersusFlow}
                          className="px-[0.8em] py-[0.45em] text-[1em] font-mono uppercase tracking-wider bg-[#0f1012] border border-[#e2e8f0]/15 hover:border-[#ff3e3e]/60 text-[#e2e8f0]/80 hover:text-[#ff3e3e] transition-colors whitespace-nowrap shrink-0 flex items-center gap-[0.4em] cursor-pointer"
                        >
                          <RotateCcw className="w-[1.15em] h-[1.15em] shrink-0" />
                          <span>Reset Path</span>
                        </button>
                      </div>
                    </AutoFitContainer>
                  </div>
                </div>

                {/* 4-Step Pipeline Indicator */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  {[
                    {
                      step: 1,
                      title: '1) Select Weightclass',
                      status: canSelectFighters ? versusWeightClass : 'Required First',
                      done: canSelectFighters,
                      active: currentStep === 1,
                    },
                    {
                      step: 2,
                      title: '2) Select Red & Blue Fighters',
                      status: !canSelectFighters
                        ? 'Locked (Select Weightclass)'
                        : canRunSimulation
                        ? `${redFighter.name} vs ${blueFighter.name}`
                        : `Red: ${redCornerSelected ? 'Ready' : 'Pending'} · Blue: ${blueCornerSelected ? 'Ready' : 'Pending'}`,
                      done: canRunSimulation,
                      active: currentStep === 2,
                    },
                    {
                      step: 3,
                      title: '3) Run Simulation',
                      status: !canRunSimulation
                        ? 'Locked (Select Both Corners)'
                        : simulationRun
                        ? 'Simulation Complete'
                        : 'Ready to Execute',
                      done: simulationRun,
                      active: currentStep === 3,
                    },
                    {
                      step: 4,
                      title: '4) Result',
                      status: simulationRun
                        ? `${favoredCorner} (${favoredProb}%)`
                        : 'Locked (Run Simulation)',
                      done: simulationRun,
                      active: currentStep === 4,
                    },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className={`p-3 border transition-colors ${
                        item.active
                          ? 'bg-[#ff3e3e]/10 border-[#ff3e3e] text-[#e2e8f0]'
                          : item.done
                          ? 'bg-[#0f1012] border-emerald-500/40 text-[#e2e8f0]'
                          : 'bg-[#0f1012]/60 border-[#e2e8f0]/10 text-[#e2e8f0]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono text-[11px] uppercase tracking-wider font-bold">
                          {item.title}
                        </span>
                        {item.done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : !item.active ? (
                          <Lock className="w-3.5 h-3.5 text-[#e2e8f0]/30 shrink-0" />
                        ) : null}
                      </div>
                      <div className="font-mono text-[10px] truncate text-[#e2e8f0]/70">
                        {item.status}
                      </div>
                    </div>
                  ))}
                </div>

                {/* STEP 1: Men's & WMMA Divisions Selector Buttons */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="label-mono text-[#ff3e3e]">
                      Step 1 · Select Weight Class Division (Men&apos;s &amp; WMMA)
                    </span>
                    {versusWeightClass && (
                      <span className="text-[11px] font-mono text-emerald-400">
                        Active Division: {versusWeightClass}
                      </span>
                    )}
                  </div>

                  {[
                    {
                      label: "Men's Weight Classes (8 Divisions)",
                      classes: MENS_WEIGHT_CLASSES,
                      colorClass: 'text-[#e2e8f0]/50',
                    },
                    {
                      label: "WMMA Weight Classes (3 Women's Divisions)",
                      classes: WMMA_WEIGHT_CLASSES,
                      colorClass: 'text-[#ff3e3e]/80',
                    },
                  ].map((group) => (
                    <div key={group.label} className="space-y-1 min-w-0">
                      <div className={`text-[10px] font-mono uppercase tracking-wider ${group.colorClass}`}>
                        {group.label}
                      </div>
                      <div className="p-2 bg-[#0f1012] border border-[#e2e8f0]/10 min-w-0">
                        <AutoFitContainer baseFontPx={11} minFontPx={7.5} fitKey={`${group.label}-${versusWeightClass ?? 'none'}`}>
                          <div className="flex flex-wrap items-center gap-[0.45em]">
                            {group.classes.map((wc) => (
                              <button
                                key={wc}
                                type="button"
                                onClick={() => handleSelectVersusWeightClass(wc)}
                                className={`px-[0.85em] py-[0.55em] text-[1em] font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                  versusWeightClass === wc
                                    ? 'bg-[#ff3e3e] text-[#0f1012] font-bold'
                                    : 'bg-[#1a1c1e] text-[#e2e8f0]/70 hover:text-white border border-[#e2e8f0]/10'
                                }`}
                              >
                                {wc}
                              </button>
                            ))}
                          </div>
                        </AutoFitContainer>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3-Column Stage: Left Red Corner | Center Step 3 & Step 4 Forecast | Right Blue Corner */}
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,290px)_minmax(0,1fr)_minmax(0,290px)] xl:grid-cols-[320px_minmax(0,1fr)_320px] gap-6 items-start">
                <CornerFighterPanel
                  corner="red"
                  stepLabel="Step 2A"
                  fighter={redFighter}
                  isSelected={redCornerSelected}
                  otherFighterId={blueCornerSelected ? blueFighter.id : undefined}
                  canSelectFighters={canSelectFighters}
                  versusWeightClass={versusWeightClass}
                  divisionFighters={divisionFighters}
                  suggestions={redFilteredSuggestions}
                  nameInput={redNameInput}
                  inputFocused={redInputFocused}
                  onNameInputChange={setRedNameInput}
                  onInputFocusChange={setRedInputFocused}
                  onSelectFighter={handleSelectRedFromRoster}
                  onSelectById={(id) => {
                    const found = roster.find((f) => f.id === id);
                    if (found) handleSelectRedFromRoster(found);
                  }}
                  simulationRun={simulationRun}
                  winProb={prediction.redWinProb}
                  impliedOdds={prediction.impliedOddsRed}
                />

                {/* Center Column: Step 3 (Run Simulation Gate) & Step 4 (System-Calibrated Forecast Result) */}
                <div className="flex flex-col gap-6 min-w-0">
                  {!simulationRun ? (
                    <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-6 sm:p-8 text-center space-y-6 min-w-0 overflow-hidden">
                      <div className="label-mono text-[#ff3e3e]">
                        Step 3 · Simulation &amp; Prediction Gate
                      </div>

                      <div className="py-6 border-y border-[#e2e8f0]/10 space-y-4 min-w-0">
                        <AutoFitText
                          as="h1"
                          minFontPx={16}
                          fitKey={`${canSelectFighters}-${canRunSimulation}-${redFighter.name}-${blueFighter.name}`}
                          className="text-3xl sm:text-4xl font-display font-extrabold uppercase text-[#e2e8f0] leading-none"
                        >
                          {!canSelectFighters
                            ? 'Step 1: Select a Weight Class Above'
                            : !canRunSimulation
                            ? 'Step 2: Select Both Red & Blue Corner Fighters'
                            : `${redFighter.name} vs ${blueFighter.name}`}
                        </AutoFitText>
                        <p className="text-xs font-mono text-[#e2e8f0]/60 max-w-lg mx-auto">
                          {!canSelectFighters
                            ? 'Prediction and 10,000-bout Monte Carlo simulation remain locked until you complete Step 1 (Weightclass) and Step 2 (Red & Blue Corner Fighters).'
                            : !canRunSimulation
                            ? 'Select both a Red Corner fighter and a Blue Corner fighter from the dropdown panels on the left and right to unlock Step 3 (Run Simulation).'
                            : `Both corners are locked in (${versusWeightClass} · ${scheduledRounds} Rounds). Click below to execute the 25-parameter prediction engine and 10,000-bout simulation.`}
                        </p>

                        <div className="pt-2">
                          <button
                            type="button"
                            disabled={!canRunSimulation}
                            onClick={handleRunSimulation}
                            className="px-6 sm:px-8 py-4 text-xs sm:text-sm font-display font-extrabold uppercase tracking-wider bg-[#ff3e3e] hover:bg-[#ff3e3e]/90 disabled:bg-[#e2e8f0]/10 disabled:text-[#e2e8f0]/30 text-[#0f1012] transition-colors inline-flex items-center gap-2.5 max-w-full cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Play className="w-4 h-4 fill-current shrink-0" />
                            <span>3) Run Simulation &amp; Generate Result</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-left font-mono text-[11px] min-w-0">
                        <div className={`p-3 border min-w-0 break-words ${canSelectFighters ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-300' : 'border-[#e2e8f0]/10 bg-[#0f1012] text-[#e2e8f0]/40'}`}>
                          1) Weightclass: {versusWeightClass || 'Pending'}
                        </div>
                        <div className={`p-3 border min-w-0 break-words ${redCornerSelected ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-300' : 'border-[#e2e8f0]/10 bg-[#0f1012] text-[#e2e8f0]/40'}`}>
                          2A) Red: {redCornerSelected ? redFighter.name : 'Pending'}
                        </div>
                        <div className={`p-3 border min-w-0 break-words ${blueCornerSelected ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-300' : 'border-[#e2e8f0]/10 bg-[#0f1012] text-[#e2e8f0]/40'}`}>
                          2B) Blue: {blueCornerSelected ? blueFighter.name : 'Pending'}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-6 text-center min-w-0 overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                          <span className="label-mono text-emerald-400">
                            Step 4 · Simulation Result &amp; System-Calibrated Forecast
                          </span>
                          <button
                            type="button"
                            onClick={() => setSimSeed((s) => s + 1)}
                            className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider bg-[#0f1012] border border-[#ff3e3e]/50 text-[#ff3e3e] hover:bg-[#ff3e3e] hover:text-[#0f1012] transition-colors cursor-pointer"
                          >
                            Re-Run 10,000 Bouts
                          </button>
                        </div>
                        <div className="py-10 border-b border-[#e2e8f0]/10 min-w-0">
                          <AutoFitText
                            as="h1"
                            minFontPx={18}
                            fitKey={`${favoredCorner}-${favoredProb}`}
                            className="text-5xl sm:text-6xl xl:text-7xl font-display font-extrabold uppercase text-[#ff3e3e] text-balance leading-none"
                          >
                            {favoredCorner}
                          </AutoFitText>
                          <AutoFitText
                            as="div"
                            minFontPx={14}
                            fitKey={favoredProb}
                            className="text-3xl sm:text-4xl font-display font-extrabold uppercase text-[#e2e8f0]/50 mt-3 leading-none"
                          >
                            Projected {favoredProb}%
                          </AutoFitText>
                        </div>

                        <div className="h-3 w-full bg-white/5 flex my-4">
                          <div
                            className="bg-[#ff3e3e] h-full transition-all duration-300"
                            style={{ width: `${prediction.redWinProb}%` }}
                          />
                          <div
                            className="bg-[#3b82f6] h-full transition-all duration-300"
                            style={{ width: `${100 - prediction.redWinProb}%` }}
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 label-mono">
                          <span className="text-[#ff3e3e] font-bold">
                            {redFighter.name}: {prediction.redWinProb}%
                          </span>
                          <span>
                            Draw: {prediction.drawProb}% · NC: {prediction.noContestProb}% · {prediction.confidenceTier}
                          </span>
                          <span className="text-[#3b82f6] font-bold">
                            {blueFighter.name}: {prediction.blueWinProb}%
                          </span>
                        </div>

                        {prediction.stylisticDynamic && (
                          <div
                            className={`mt-4 p-3 border text-left text-xs font-mono ${
                              prediction.stylisticDynamic.type === 'striker_vs_striker_omitted'
                                ? 'bg-amber-500/10 border-amber-400/40 text-amber-200'
                                : prediction.stylisticDynamic.favoredSide === 'red'
                                ? 'bg-[#ff3e3e]/10 border-[#ff3e3e]/40 text-[#ff3e3e]'
                                : 'bg-[#3b82f6]/10 border-[#3b82f6]/40 text-blue-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                              <span className="font-bold uppercase tracking-wider">
                                {prediction.stylisticDynamic.title}
                              </span>
                              <span className="px-2 py-0.5 text-[10px] font-bold border rounded-xs uppercase bg-[#0f1012]">
                                {prediction.stylisticDynamic.badge}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#e2e8f0]/85">
                              {prediction.stylisticDynamic.summary}
                            </p>
                          </div>
                        )}
                      </div>

                      <MatchupRadarAndBars
                        redFighter={redFighter}
                        blueFighter={blueFighter}
                        prediction={prediction}
                        scheduledRounds={scheduledRounds}
                      />
                    </>
                  )}
                </div>

                <CornerFighterPanel
                  corner="blue"
                  stepLabel="Step 2B"
                  fighter={blueFighter}
                  isSelected={blueCornerSelected}
                  otherFighterId={redCornerSelected ? redFighter.id : undefined}
                  canSelectFighters={canSelectFighters}
                  versusWeightClass={versusWeightClass}
                  divisionFighters={divisionFighters}
                  suggestions={blueFilteredSuggestions}
                  nameInput={blueNameInput}
                  inputFocused={blueInputFocused}
                  onNameInputChange={setBlueNameInput}
                  onInputFocusChange={setBlueInputFocused}
                  onSelectFighter={handleSelectBlueFromRoster}
                  onSelectById={(id) => {
                    const found = roster.find((f) => f.id === id);
                    if (found) handleSelectBlueFromRoster(found);
                  }}
                  simulationRun={simulationRun}
                  winProb={prediction.blueWinProb}
                  impliedOdds={prediction.impliedOddsBlue}
                />
              </div>
            </section>

            {/* Step 4 Results: Plain-English Summary, 24-Parameter Workbench, and 10,000-Bout Monte Carlo */}
            {simulationRun && (
              <>
                <DumbdownBreakdown
                  redFighter={redFighter}
                  blueFighter={blueFighter}
                  scheduledRounds={scheduledRounds}
                  prediction={prediction}
                />

                <SixteenMetricWorkbench
                  redFighter={redFighter}
                  blueFighter={blueFighter}
                  scheduledRounds={scheduledRounds}
                  prediction={prediction}
                  weights={weights}
                  onUpdateRedStat={handleUpdateRedStat}
                  onUpdateBlueStat={handleUpdateBlueStat}
                  onUpdateWeights={setWeights}
                  onResetToPresetDefaults={handleResetToPresetDefaults}
                />

                <RoundSimulatorAndMonteCarlo
                  redFighter={redFighter}
                  blueFighter={blueFighter}
                  scheduledRounds={scheduledRounds}
                  prediction={prediction}
                  monteCarlo={monteCarlo}
                  onResimulateMonteCarlo={() => setSimSeed((s) => s + 1)}
                />

                {/* CHECKHOOK MMA Merch Spotlight Banner */}
                <div className="bg-gradient-to-r from-[#141517] via-[#1a1c1e] to-[#141517] border border-[#e2e8f0]/10 p-6 flex flex-col sm:flex-row items-center justify-between gap-5 min-w-0 overflow-hidden">
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src="https://imgproxy.fourthwall.dev/26DLIfXFQZrG0ASY2wtsxd3ddsDoSO8lcyTotWOJBM4/rs:fill:192:192:0/bg:ff0000/sm:1/enc/7Qy2MP3fgIDhCPnA/DghWHJyROh2XvyPV/68ojRzEBMDJEU_FU/qXYuqPAy4SIhgeSU/QbCRm3LbVwVb4WoR/Wo-F1VWj7q1Ol2qA/5Yij9K0jGOWUNhvS/B_tChmeeAcYnvQ4d/2u37ccVVGsfD38yU/GuUQOe6oK74Ci4xa/9bW23qxNQxRjGczV/wAC-bvNPTzhJKqov.png"
                      alt="CheckHook MMA Logo"
                      className="w-12 h-12 rounded-full border border-[#ff3e3e]/40 shadow-sm shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="label-mono text-[#ff3e3e]">Official Fourthwall Store</div>
                      <h4 className="text-base font-display font-extrabold uppercase text-white">
                        CHECKHOOK MMA Official Collections
                      </h4>
                      <p className="text-xs text-[#e2e8f0]/60 font-mono mt-0.5">
                        Fight Fan Merch · Fighter Fanservice · I Train Merch
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0 max-w-full">
                    <button
                      type="button"
                      onClick={() => {
                        setActivePage('merch');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-4 py-2.5 bg-[#ff3e3e] hover:bg-[#ff3e3e]/90 text-[#0f1012] font-display font-black text-xs uppercase tracking-tight cursor-pointer"
                    >
                      Explore Merch Section
                    </button>
                    <a
                      href="https://checkhookmma-chm-shop.fourthwall.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 bg-[#0f1012] hover:bg-[#1f2226] border border-[#e2e8f0]/20 text-[#e2e8f0] font-mono text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Storefront</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#e2e8f0]/10 py-5 px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 bg-[#0f1012]">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <CheckhookLogo variant="mark" />
            <span className="label-mono">MMA FIGHT PREDICTION STUDIO</span>
          </div>
          <span className="text-[#e2e8f0]/20 hidden md:inline">|</span>
          <button
            type="button"
            onClick={() => setActivePage('merch')}
            className="text-xs font-mono text-[#e2e8f0]/70 hover:text-[#ff3e3e] transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#ff3e3e]" />
            <span>CHECKHOOK Merch</span>
          </button>
          <span className="text-[#e2e8f0]/20 hidden md:inline">|</span>
          <a
            href="https://checkhookmma-chm-shop.fourthwall.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-mono text-[#e2e8f0]/50 hover:text-[#ff3e3e] transition-colors flex items-center gap-1"
          >
            <span>checkhookmma-chm-shop.fourthwall.com ↗</span>
          </a>
        </div>
        <div className="label-mono text-[#ff3e3e] font-bold">
          Active Params: {activeParamCount}/25
        </div>
      </footer>

      {/* Recent Matchups Slide-over Sidebar */}
      <RecentMatchupsSidebar
        isOpen={isRecentSidebarOpen}
        onClose={() => setIsRecentSidebarOpen(false)}
        recentMatchups={recentMatchups}
        onRestoreMatchup={handleRestoreMatchup}
        onDeleteMatchup={handleDeleteRecentMatchup}
        onClearAll={handleClearAllRecentMatchups}
        currentRedFighterId={redCornerSelected ? redFighter.id : undefined}
        currentBlueFighterId={blueCornerSelected ? blueFighter.id : undefined}
        currentWeightClass={versusWeightClass}
        currentScheduledRounds={scheduledRounds}
      />
    </div>
  );
}
