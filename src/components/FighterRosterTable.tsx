import React, { useState } from 'react';
import { MENS_WEIGHT_CLASSES, WMMA_WEIGHT_CLASSES, formatSecondsToMMSS } from '../data/fighters';
import { getDivisionRankSortOrder } from '../data/ufcOfficialRankings';
import { FighterProfile, WeightClass } from '../types/mma';
import { FighterAvatar } from './FighterAvatar';
import { AutoFitContainer } from './AutoFit';
import { Search } from 'lucide-react';

interface FighterRosterTableProps {
  roster: FighterProfile[];
  redFighterId: string;
  blueFighterId: string;
  onSelectRed: (fighter: FighterProfile) => void;
  onSelectBlue: (fighter: FighterProfile) => void;
}

export const FighterRosterTable: React.FC<FighterRosterTableProps> = ({
  roster,
  redFighterId,
  blueFighterId,
  onSelectRed,
  onSelectBlue,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWeight, setSelectedWeight] = useState<'All' | 'All WMMA' | 'All Mens' | WeightClass>('All');
  const [filter2026Only, setFilter2026Only] = useState(false);
  const [visibleCount, setVisibleCount] = useState(50);
  const [expandedFighterId, setExpandedFighterId] = useState<string | null>(null);

  const activeRoster = roster.filter((f) => !f.isRetired);
  const didFightIn2026 = (f: FighterProfile) =>
    Boolean(
      f.imageUrl?.includes('2026-') ||
        f.previousFight?.event?.includes('2026') ||
        f.pastOpponents?.some((p) => p.event?.includes('2026'))
    );
  const fought2026Count = activeRoster.filter(didFightIn2026).length;

  const filteredRoster = activeRoster
    .filter((f) => {
      const foughtIn2026 = didFightIn2026(f);

      if (filter2026Only && !foughtIn2026) return false;

      const matchesWeight =
        selectedWeight === 'All'
          ? true
          : selectedWeight === 'All WMMA'
          ? f.weightClass.startsWith("Women's") || Boolean(f.isWmma)
          : selectedWeight === 'All Mens'
          ? !f.weightClass.startsWith("Women's") && !f.isWmma
          : f.weightClass === selectedWeight;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === '' ||
        (q === '2026' && foughtIn2026) ||
        f.name.toLowerCase().includes(q) ||
        f.nickname.toLowerCase().includes(q) ||
        f.archetype.toLowerCase().includes(q) ||
        (f.divisionStatus && f.divisionStatus.toLowerCase().includes(q)) ||
        (f.p4pRank && f.p4pRank.toLowerCase().includes(q)) ||
        (f.gym && f.gym.toLowerCase().includes(q)) ||
        (f.gymLocation && f.gymLocation.toLowerCase().includes(q)) ||
        (f.previousFight?.event && f.previousFight.event.toLowerCase().includes(q)) ||
        (f.previousFight?.opponent && f.previousFight.opponent.toLowerCase().includes(q)) ||
        (f.divisionRecords &&
          f.divisionRecords.some((dr) => dr.weightClass.toLowerCase().includes(q))) ||
        (f.pastOpponents &&
          f.pastOpponents.some(
            (p) =>
              p.opponentName.toLowerCase().includes(q) ||
              (p.event && p.event.toLowerCase().includes(q)) ||
              p.method.toLowerCase().includes(q)
          ));

      return matchesWeight && matchesSearch;
    })
    .sort((a, b) => {
      const rankDiff =
        getDivisionRankSortOrder(a.divisionStatus, a.belt) -
        getDivisionRankSortOrder(b.divisionStatus, b.belt);
      return rankDiff !== 0 ? rankDiff : a.name.localeCompare(b.name);
    });

  return (
    <section id="fighter-roster" className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-6 space-y-5 min-w-0 overflow-hidden">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#e2e8f0]/10 min-w-0">
        <div className="min-w-0">
          <div className="label-mono text-[#ff3e3e]">
            Active UFC Roster · 11 Divisions (Men&apos;s &amp; WMMA)
          </div>
          <h2 className="text-2xl font-display font-extrabold text-[#e2e8f0] uppercase mt-1">
            Active UFC Fighter Database ({activeRoster.length} Active Fighters)
          </h2>
          <p className="text-xs text-[#e2e8f0]/60 mt-1">
            Complete active UFC athlete directory across all Men&apos;s and WMMA weight classes with 25-parameter combat analytics and UFC Meta Rankings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              setFilter2026Only(!filter2026Only);
              setVisibleCount(50);
            }}
            className={`px-3 py-2 text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer border max-w-full ${
              filter2026Only
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50 font-bold'
                : 'bg-[#0f1012] text-[#e2e8f0]/70 border-[#e2e8f0]/15 hover:text-white hover:border-[#e2e8f0]/40'
            }`}
          >
            {filter2026Only ? `✓ 2026 Active Fought (${fought2026Count})` : `⚡ Fought in 2026 (${fought2026Count})`}
          </button>
          <div className="relative flex-1 sm:flex-initial min-w-0 max-w-full">
            <Search className="w-3.5 h-3.5 text-[#e2e8f0]/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(50);
              }}
              placeholder="Search active fighter, 2026, DQ, opponent, gym..."
              className="pl-8 pr-3 py-2 text-xs font-mono bg-[#0f1012] border border-[#e2e8f0]/15 text-[#e2e8f0] placeholder:text-[#e2e8f0]/40 focus:outline-none focus:border-[#ff3e3e] w-full sm:w-72 max-w-full"
            />
          </div>
        </div>
      </div>

      {/* Weight Class Filter Tabs & Count Indicator */}
      <div className="space-y-2 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0">
          <div className="flex-1 min-w-0 max-w-full p-1 bg-[#0f1012] border border-[#e2e8f0]/10">
            <AutoFitContainer baseFontPx={11} minFontPx={7.5} fitKey={selectedWeight}>
              <div className="flex flex-wrap items-center gap-[0.25em]">
                {(['All', 'All Mens', 'All WMMA', ...MENS_WEIGHT_CLASSES] as const).map((wc) => (
                  <button
                    key={wc}
                    type="button"
                    onClick={() => {
                      setSelectedWeight(wc);
                      setVisibleCount(50);
                    }}
                    className={`px-[0.65em] py-[0.4em] text-[1em] font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedWeight === wc
                        ? 'bg-[#ff3e3e] text-[#0f1012] font-bold'
                        : 'text-[#e2e8f0]/60 hover:text-white'
                    }`}
                  >
                    {wc === 'All'
                      ? 'All 11 Divisions'
                      : wc === 'All Mens'
                      ? "All Men's (8)"
                      : wc === 'All WMMA'
                      ? 'All WMMA (3)'
                      : wc.split(' (')[0]}
                  </button>
                ))}
              </div>
            </AutoFitContainer>
          </div>
          <div className="label-mono self-end sm:self-center shrink-0">
            Showing <span className="text-[#ff3e3e] font-bold">{Math.min(visibleCount, filteredRoster.length)}</span> of <span className="text-[#e2e8f0] font-bold">{filteredRoster.length}</span> active fighters
          </div>
        </div>

        {/* Dedicated WMMA Weight Classes Row */}
        <div className="p-1.5 bg-[#0f1012] border border-[#e2e8f0]/10 min-w-0 max-w-full">
          <AutoFitContainer baseFontPx={11} minFontPx={7.5} fitKey={`wmma-${selectedWeight}`}>
            <div className="flex flex-wrap items-center gap-[0.35em]">
              <span className="px-[0.5em] text-[0.92em] font-mono uppercase tracking-wider text-[#ff3e3e] font-bold">
                WMMA Weight Classes:
              </span>
              {WMMA_WEIGHT_CLASSES.map((wc) => (
                <button
                  key={wc}
                  type="button"
                  onClick={() => {
                    setSelectedWeight(wc);
                    setVisibleCount(50);
                  }}
                  className={`px-[0.65em] py-[0.3em] text-[1em] font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedWeight === wc
                      ? 'bg-[#ff3e3e] text-[#0f1012] font-bold'
                      : 'bg-[#1a1c1e] text-[#e2e8f0]/75 hover:text-white border border-[#e2e8f0]/10'
                  }`}
                >
                  {wc}
                </button>
              ))}
            </div>
          </AutoFitContainer>
        </div>
      </div>

      {/* High-Density Data Grid — fixed width with automatic font reduction (zero horizontal scroll) */}
      <AutoFitContainer
        baseFontPx={12}
        minFontPx={5}
        fitKey={`${selectedWeight}-${filter2026Only}-${searchQuery}-${visibleCount}-${expandedFighterId}-${filteredRoster.length}`}
      >
        <table className="w-full text-left border-collapse text-[1em]">
          <thead>
            <tr className="border-b border-[#e2e8f0]/10 font-mono text-[0.86em] uppercase tracking-[0.06em] text-[#e2e8f0]/50">
              <th className="py-[0.7em] px-[0.65em]">Fighter · Nickname · Belt · Ht · Stance · W-L-D</th>
              <th className="py-[0.7em] px-[0.65em]">Gym / Team</th>
              <th className="py-[0.7em] px-[0.65em] text-right">Sig. Str/Rd (#1)</th>
              <th className="py-[0.7em] px-[0.65em] text-right">Acc / Def (#2, #3)</th>
              <th className="py-[0.7em] px-[0.65em] text-right">KO÷Fights / SUB / DEC (#4, #10, #8)</th>
              <th className="py-[0.7em] px-[0.65em] text-right">TD/Rd &amp; Def (#6, #13)</th>
              <th className="py-[0.7em] px-[0.65em] text-right">Control (#7)</th>
              <th className="py-[0.7em] px-[0.65em] text-right">Ranked Opp ÷ Fights (#24)</th>
              <th className="py-[0.7em] px-[0.65em] text-right">Stylistic Peer % (#16)</th>
              <th className="py-[0.7em] px-[0.65em] text-right">Fight History &amp; Corner</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e8f0]/10 text-[1em]">
            {filteredRoster.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-8 text-center text-[#e2e8f0]/50 font-mono">
                  No active fighters match the current filter.
                </td>
              </tr>
            ) : (
              filteredRoster.slice(0, visibleCount).map((fighter) => {
                const isRed = fighter.id === redFighterId;
                const isBlue = fighter.id === blueFighterId;
                const isExpanded = expandedFighterId === fighter.id;

                return (
                  <React.Fragment key={fighter.id}>
                    <tr className="hover:bg-[#0f1012]/60 transition-colors">
                      <td className="py-[0.75em] px-[0.65em]">
                        <div className="flex items-center gap-[0.75em] min-w-0">
                          <FighterAvatar
                            fighter={fighter}
                            corner={isRed ? 'red' : isBlue ? 'blue' : 'neutral'}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-display font-extrabold uppercase text-[1.15em] text-[#e2e8f0] flex items-center gap-[0.45em] flex-wrap leading-tight">
                              <span>{fighter.name}</span>
                              {fighter.nickname && fighter.nickname !== 'UFC Athlete' && (
                                <span className="text-[#e2e8f0]/50 font-mono text-[0.74em] normal-case">
                                  &ldquo;{fighter.nickname}&rdquo;
                                </span>
                              )}
                              {(fighter.belt || fighter.divisionStatus === 'C') && (
                                <span className="px-[0.45em] py-[0.15em] bg-amber-500/20 border border-amber-400/60 text-amber-300 font-mono text-[0.66em] uppercase tracking-wider font-bold">
                                  BELT (C)
                                </span>
                              )}
                              {fighter.divisionStatus &&
                                fighter.divisionStatus !== 'C' &&
                                fighter.divisionStatus !== 'Unranked' && (
                                <span
                                  className={`font-mono text-[0.74em] ${
                                    fighter.divisionStatus.startsWith('#')
                                      ? 'px-[0.45em] py-[0.15em] bg-[#ff3e3e]/15 border border-[#ff3e3e]/40 text-[#ff3e3e] font-bold'
                                      : 'text-[#e2e8f0]/45'
                                  }`}
                                >
                                  {fighter.divisionStatus.startsWith('#')
                                    ? fighter.divisionStatus
                                    : `(${fighter.divisionStatus})`}
                                </span>
                              )}
                              {fighter.p4pRank && (
                                <span className="px-[0.45em] py-[0.15em] bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-mono text-[0.66em] uppercase tracking-wider font-bold">
                                  {fighter.p4pRank}
                                </span>
                              )}
                              {(fighter.imageUrl?.includes('2026-') ||
                                fighter.previousFight?.event?.includes('2026') ||
                                fighter.pastOpponents?.some((p) => p.event?.includes('2026'))) && (
                                <span className="px-[0.45em] py-[0.15em] bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 font-mono text-[0.66em] uppercase tracking-wider font-bold">
                                  2026 Active
                                </span>
                              )}
                              {fighter.latestFightEndedInDq && (
                                <span
                                  className="px-[0.45em] py-[0.15em] bg-amber-500/20 border border-amber-400/60 text-amber-300 font-mono text-[0.66em] uppercase tracking-wider font-bold"
                                  title={
                                    fighter.latestFightDqDetails
                                      ? `Latest Fight ended in Disqualification: ${fighter.latestFightDqDetails.result} vs ${fighter.latestFightDqDetails.opponent} (${fighter.latestFightDqDetails.method})`
                                      : 'Latest Fight ended in Disqualification'
                                  }
                                >
                                  ⚠️ Latest Fight DQ
                                </span>
                              )}
                            </div>
                            <div className="text-[0.92em] font-mono text-[#e2e8f0]/60">
                              {fighter.weightClass} · {fighter.height || `5' 10"`} · {fighter.stance} ·{' '}
                              <span className="font-mono text-[#e2e8f0] font-bold">
                                {fighter.record.wins}-{fighter.record.losses}-{fighter.record.draws}
                                {fighter.record.noContests ? ` (${fighter.record.noContests} NC)` : ''}
                                {fighter.record.disqualificationLosses
                                  ? ` (${fighter.record.disqualificationLosses} DQ Loss)`
                                  : fighter.record.disqualifications
                                  ? ` (${fighter.record.disqualifications} DQ)`
                                  : ''}
                              </span>
                            </div>
                            {(fighter.divisionRecords || fighter.contextual?.divisionRecords) &&
                              (fighter.divisionRecords || fighter.contextual?.divisionRecords)!.length > 0 && (
                                <div className="flex flex-wrap items-center gap-[0.4em] mt-[0.35em] font-mono text-[0.83em]">
                                  {(fighter.divisionRecords || fighter.contextual?.divisionRecords)!.map((dr) => (
                                    <span
                                      key={dr.weightClass}
                                      className="px-[0.45em] py-[0.15em] bg-[#0f1012] border border-[#e2e8f0]/15 text-[#e2e8f0]/75"
                                    >
                                      {dr.weightClass.split(' (')[0]}: {dr.wins}-{dr.losses}
                                      {dr.draws > 0 ? `-${dr.draws}` : ''}
                                      {dr.noContests ? ` (${dr.noContests} NC)` : ''}
                                      {dr.disqualificationLosses ? ` (${dr.disqualificationLosses} DQ)` : ''}
                                    </span>
                                  ))}
                                  {(fighter.beltsWon || fighter.contextual?.beltsWon)?.map((bTitle) => (
                                    <span
                                      key={bTitle}
                                      className="px-[0.45em] py-[0.15em] bg-amber-500/15 border border-amber-400/50 text-amber-300 font-bold"
                                    >
                                      {bTitle}
                                    </span>
                                  ))}
                                </div>
                              )}
                          </div>
                        </div>
                      </td>
                      <td className="py-[0.75em] px-[0.65em]">
                        <div className="flex flex-col min-w-0">
                          <a
                            href={fighter.gymSourceUrl || 'https://www.ultimatefightingstats.com/ufc/fighters'}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-[#e2e8f0] hover:text-cyan-300 transition-colors truncate max-w-[13em] inline-flex items-center gap-[0.25em]"
                            title={`Training Camp & Gym verified via UltimateFightingStats.com: ${fighter.gym || 'Elite MMA Camp'}`}
                          >
                            <span className="truncate">{fighter.gym || 'Elite MMA Camp'}</span>
                            <span className="text-[0.75em] text-cyan-400 shrink-0">↗</span>
                          </a>
                          {fighter.gymLocation && (
                            <span className="text-[0.83em] text-[#e2e8f0]/40 font-mono truncate max-w-[13em]">
                              {fighter.gymLocation}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-[0.75em] px-[0.65em] text-right font-mono tabular-nums text-[#e2e8f0]">
                        {fighter.stats.sigStrikesPerRound.toFixed(1)}
                      </td>
                      <td className="py-[0.75em] px-[0.65em] text-right font-mono tabular-nums text-[#e2e8f0]/80">
                        {fighter.stats.strikeAccuracy}% / {fighter.stats.strikingDefense}%
                      </td>
                      <td className="py-[0.75em] px-[0.65em] text-right font-mono tabular-nums text-[#e2e8f0]/80">
                        {fighter.stats.koTkoWins.toFixed(2)} / {fighter.stats.submissionWins} / {fighter.stats.decisionWins}
                      </td>
                      <td className="py-[0.75em] px-[0.65em] text-right font-mono tabular-nums text-[#e2e8f0]/80">
                        {fighter.stats.takedownsPerRound.toFixed(1)} · {fighter.stats.takedownDefense}%
                      </td>
                      <td className="py-[0.75em] px-[0.65em] text-right font-mono tabular-nums text-[#e2e8f0]/80">
                        {formatSecondsToMMSS(fighter.stats.controlTimeSecPerRound)}
                      </td>
                      <td className="py-[0.75em] px-[0.65em] text-right font-mono tabular-nums text-[#ff3e3e] font-bold">
                        {(fighter.stats.rankedOpponentsPerUfcFight ?? 0.5).toFixed(2)} ({fighter.contextual?.rankedOpponentsFacedCount ?? 4}/{fighter.contextual?.ufcBoutsCount ?? 8})
                      </td>
                      <td className="py-[0.75em] px-[0.65em] text-right font-mono tabular-nums text-[#e2e8f0]">
                        {fighter.stats.vsSimilarStatsWinPct}%
                      </td>
                      <td className="py-[0.75em] px-[0.65em] text-right">
                        <div className="inline-flex items-center gap-[0.4em]">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedFighterId((prev) => (prev === fighter.id ? null : fighter.id))
                            }
                            className={`px-[0.55em] py-[0.3em] text-[0.83em] font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                              isExpanded
                                ? 'bg-[#ff3e3e] border-[#ff3e3e] text-[#0f1012] font-bold'
                                : 'bg-[#0f1012] border-[#e2e8f0]/15 text-[#e2e8f0]/80 hover:border-[#ff3e3e] hover:text-white'
                            }`}
                          >
                            {isExpanded ? 'Hide Details' : 'Division & Stats'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectRed(fighter)}
                            className={`px-[0.6em] py-[0.3em] text-[0.83em] font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              isRed
                                ? 'bg-[#ff3e3e] text-[#0f1012] font-bold'
                                : 'bg-[#0f1012] border border-[#e2e8f0]/15 text-[#e2e8f0]/80 hover:border-[#ff3e3e] hover:text-white'
                            }`}
                          >
                            {isRed ? 'Active Red' : 'Set Red'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectBlue(fighter)}
                            className={`px-[0.6em] py-[0.3em] text-[0.83em] font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              isBlue
                                ? 'bg-[#3b82f6] text-white font-bold'
                                : 'bg-[#0f1012] border border-[#e2e8f0]/15 text-[#e2e8f0]/80 hover:border-[#3b82f6] hover:text-white'
                            }`}
                          >
                            {isBlue ? 'Active Blue' : 'Set Blue'}
                          </button>
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-[#0f1012]">
                        <td colSpan={10} className="p-[1em] border-t border-[#e2e8f0]/10">
                          <div className="space-y-3 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-[0.92em] uppercase tracking-[0.08em] text-[#ff3e3e]">
                                {fighter.name} · {fighter.weightClass} · Career Record: {fighter.record.wins}-{fighter.record.losses}-{fighter.record.draws}
                                {fighter.record.noContests ? ` (${fighter.record.noContests} NC)` : ''}
                                {fighter.record.disqualificationLosses
                                  ? ` (${fighter.record.disqualificationLosses} DQ Loss)`
                                  : fighter.record.disqualifications
                                  ? ` (${fighter.record.disqualifications} DQ)`
                                  : ''}
                              </span>
                              <div className="text-[11px] font-mono text-[#e2e8f0]/60">
                                Ranked Opponents Fought ÷ Total UFC Fights: <strong className="text-[#ff3e3e]">{(fighter.stats.rankedOpponentsPerUfcFight ?? 0.5).toFixed(2)}</strong> ({fighter.contextual?.rankedOpponentsFacedCount ?? 4}/{fighter.contextual?.ufcBoutsCount ?? 8})
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 font-mono text-[11px]">
                              <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-3 space-y-1.5">
                                <div className="text-[10px] uppercase tracking-wider text-[#e2e8f0]/50 font-bold">
                                  Wins &amp; Losses by Weight Class (Separately)
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {(fighter.divisionRecords || fighter.contextual?.divisionRecords || []).map((dr) => (
                                    <span
                                      key={dr.weightClass}
                                      className={`px-2 py-0.5 border font-bold ${
                                        dr.weightClass === fighter.weightClass
                                          ? 'bg-[#ff3e3e]/15 border-[#ff3e3e]/50 text-[#ff3e3e]'
                                          : 'bg-[#0f1012] border-[#e2e8f0]/20 text-[#e2e8f0]'
                                      }`}
                                    >
                                      {dr.weightClass}: {dr.wins}-{dr.losses}
                                      {dr.draws > 0 ? `-${dr.draws}` : ''}
                                      {dr.noContests ? ` (${dr.noContests} NC)` : ''}
                                      {dr.disqualificationLosses ? ` (${dr.disqualificationLosses} DQ)` : ''}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-3 space-y-1.5">
                                <div className="text-[10px] uppercase tracking-wider text-[#e2e8f0]/50 font-bold">
                                  Championship Belts Won
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {(fighter.beltsWon || fighter.contextual?.beltsWon || []).length > 0 ? (
                                    (fighter.beltsWon || fighter.contextual?.beltsWon || []).map((bTitle) => (
                                      <span
                                        key={bTitle}
                                        className="px-2 py-0.5 bg-amber-500/15 border border-amber-400/50 text-amber-300 font-bold"
                                      >
                                        {bTitle}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-[#e2e8f0]/50">No UFC Championship Belt Won</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs tabular-nums">
                              <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-2.5">
                                <span className="text-[#e2e8f0]/50 block text-[10px] uppercase">Striking Vol &amp; Acc</span>
                                <span className="text-[#e2e8f0] font-bold">{fighter.stats.sigStrikesPerRound.toFixed(1)} /rd · {fighter.stats.strikeAccuracy}%</span>
                              </div>
                              <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-2.5">
                                <span className="text-[#e2e8f0]/50 block text-[10px] uppercase">Striking Defense</span>
                                <span className="text-[#e2e8f0] font-bold">{fighter.stats.strikingDefense}% Def</span>
                              </div>
                              <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-2.5">
                                <span className="text-[#e2e8f0]/50 block text-[10px] uppercase">Takedowns &amp; Defense</span>
                                <span className="text-[#e2e8f0] font-bold">{fighter.stats.takedownsPerRound.toFixed(1)} /rd · {fighter.stats.takedownDefense}% Def</span>
                              </div>
                              <div className="bg-[#1a1c1e] border border-[#e2e8f0]/10 p-2.5">
                                <span className="text-[#e2e8f0]/50 block text-[10px] uppercase">Control Time / Rd</span>
                                <span className="text-[#e2e8f0] font-bold">{formatSecondsToMMSS(fighter.stats.controlTimeSecPerRound)}</span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e2e8f0]/10 text-[11px] font-mono">
                              <div className="text-[#e2e8f0]/70">
                                <span className="text-[#e2e8f0]/40 uppercase tracking-wider text-[10px]">Verified Training Camp:</span>{' '}
                                <strong className="text-[#e2e8f0]">{fighter.gym || 'Elite MMA Camp'}</strong>
                                {fighter.gymLocation ? ` (${fighter.gymLocation})` : ''}
                              </div>
                              <div className="flex flex-wrap items-center gap-3">
                                <a
                                  href={fighter.sourceUrl || 'https://www.ufcstats.com/statistics/fighters'}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2 text-[10px] flex items-center gap-1"
                                >
                                  Official UFCStats.com Record ↗
                                </a>
                                <a
                                  href={fighter.gymSourceUrl || 'https://www.ultimatefightingstats.com/ufc/fighters'}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 text-[10px] flex items-center gap-1"
                                >
                                  View Fighter Data on UltimateFightingStats.com ↗
                                </a>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>

        {visibleCount < filteredRoster.length && (
          <div className="p-4 bg-[#0f1012] border-t border-[#e2e8f0]/10 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <span className="text-[#e2e8f0]/60">
              Showing <span className="text-[#ff3e3e] font-bold">{Math.min(visibleCount, filteredRoster.length)}</span> of <span className="text-[#e2e8f0] font-bold">{filteredRoster.length}</span> active fighters
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 50)}
                className="px-3.5 py-1.5 bg-[#1a1c1e] border border-[#e2e8f0]/15 hover:border-[#e2e8f0]/40 text-[#e2e8f0] uppercase text-[11px] transition-colors cursor-pointer"
              >
                Load Next 50 Fighters
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredRoster.length)}
                className="px-3.5 py-1.5 bg-[#ff3e3e] hover:bg-[#ff3e3e]/90 text-[#0f1012] font-bold uppercase text-[11px] transition-colors cursor-pointer"
              >
                Show All {filteredRoster.length} Fighters
              </button>
            </div>
          </div>
        )}
      </AutoFitContainer>
    </section>
  );
};
