/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { RecentMatchup } from '../types/mma';
import { FighterAvatar } from './FighterAvatar';
import { Check, Clock, History, RotateCcw, Trash2, X, Zap, Sparkles } from 'lucide-react';

interface RecentMatchupsSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  recentMatchups: RecentMatchup[];
  onRestoreMatchup: (matchup: RecentMatchup) => void;
  onDeleteMatchup: (id: string) => void;
  onClearAll: () => void;
  onLoadExamples?: () => void;
  currentRedFighterId?: string;
  currentBlueFighterId?: string;
  currentWeightClass?: string | null;
  currentScheduledRounds?: number;
}

function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diffSec = Math.floor((now - timestamp) / 1000);
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export const RecentMatchupsSidebar: React.FC<RecentMatchupsSidebarProps> = ({
  isOpen,
  onClose,
  recentMatchups,
  onRestoreMatchup,
  onDeleteMatchup,
  onClearAll,
  onLoadExamples,
  currentRedFighterId,
  currentBlueFighterId,
  currentWeightClass,
  currentScheduledRounds,
}) => {
  // Listen for Escape key to close drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Lock background scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        className="relative z-10 w-full max-w-md sm:max-w-lg bg-[#0f1012] border-l border-[#e2e8f0]/15 shadow-2xl flex flex-col h-full overflow-hidden text-[#e2e8f0]"
        role="dialog"
        aria-modal="true"
        aria-label="Recent Matchups Sidebar"
      >
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-[#e2e8f0]/10 bg-[#141517] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xs bg-[#ff3e3e]/15 border border-[#ff3e3e]/30 flex items-center justify-center text-[#ff3e3e] shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-display font-extrabold uppercase tracking-tight text-[#e2e8f0]">
                  Recent Matchups
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#ff3e3e] text-[#0f1012] uppercase rounded-xs">
                  {recentMatchups.length} / 5
                </span>
              </div>
              <p className="text-[11px] font-mono text-[#e2e8f0]/50 tracking-wide mt-0.5">
                Last 5 Simulated Bouts · 1-Click Restore
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {recentMatchups.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#e2e8f0]/50 hover:text-[#ff3e3e] border border-transparent hover:border-[#ff3e3e]/30 transition-colors cursor-pointer flex items-center gap-1.5"
                title="Clear all recent simulated matchups"
              >
                <Trash2 className="w-3 h-3" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[#e2e8f0]/60 hover:text-white bg-[#1a1c1e] hover:bg-[#25282c] border border-[#e2e8f0]/10 transition-colors cursor-pointer"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Informative Sub-banner */}
        <div className="px-6 py-2.5 bg-[#1a1c1e] border-b border-[#e2e8f0]/10 flex items-center justify-between text-[11px] font-mono text-[#e2e8f0]/60 shrink-0">
          <div className="flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-[#ff3e3e]" />
            <span>Restores fighters, weightclass &amp; calibration</span>
          </div>
          <span className="text-[10px] text-[#e2e8f0]/40">FIFO Buffer (Max 5)</span>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-5 space-y-4 min-w-0">
          {recentMatchups.length === 0 ? (
            <div className="py-14 px-4 text-center border border-dashed border-[#e2e8f0]/10 bg-[#141517] space-y-4">
              <div className="w-12 h-12 mx-auto rounded-xs bg-[#1a1c1e] border border-[#e2e8f0]/10 flex items-center justify-center text-[#e2e8f0]/40">
                <Clock className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-display font-extrabold uppercase text-[#e2e8f0]">
                  No Simulated Fights Yet
                </h3>
                <p className="text-xs font-mono text-[#e2e8f0]/50 max-w-xs mx-auto">
                  Run a simulation in Versus Mode to automatically log and save fight matchup configurations here.
                </p>
              </div>

              {onLoadExamples && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={onLoadExamples}
                    className="px-4 py-2.5 bg-[#ff3e3e]/15 hover:bg-[#ff3e3e]/25 border border-[#ff3e3e]/40 text-[#ff3e3e] text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer inline-flex items-center gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Load Demo Title Fights
                  </button>
                </div>
              )}
            </div>
          ) : (
            recentMatchups.map((matchup, idx) => {
              const isCurrentlyActive =
                currentRedFighterId === matchup.redFighter.id &&
                currentBlueFighterId === matchup.blueFighter.id &&
                currentWeightClass === matchup.weightClass &&
                currentScheduledRounds === matchup.scheduledRounds;

              const isRedFavored = matchup.redWinProb >= matchup.blueWinProb;

              return (
                <div
                  key={matchup.id}
                  className={`bg-[#141517] border transition-all ${
                    isCurrentlyActive
                      ? 'border-emerald-500/60 ring-1 ring-emerald-500/30'
                      : 'border-[#e2e8f0]/10 hover:border-[#e2e8f0]/25'
                  }`}
                >
                  {/* Card Header Meta */}
                  <div className="px-4 py-2.5 bg-[#1a1c1e] border-b border-[#e2e8f0]/10 flex items-center justify-between gap-2 text-[10px] font-mono">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-[#ff3e3e] uppercase">
                        #{idx + 1}
                      </span>
                      <span className="text-[#e2e8f0]/40">·</span>
                      <span className="text-[#e2e8f0]/80 uppercase font-semibold">
                        {matchup.weightClass}
                      </span>
                      <span className="text-[#e2e8f0]/40">·</span>
                      <span className="text-[#e2e8f0]/60">
                        {matchup.scheduledRounds} Rds
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[#e2e8f0]/40">
                        {formatRelativeTime(matchup.timestamp)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteMatchup(matchup.id);
                        }}
                        className="text-[#e2e8f0]/40 hover:text-[#ff3e3e] transition-colors p-1 cursor-pointer"
                        title="Delete from recent matchups"
                        aria-label={`Delete matchup between ${matchup.redFighter.name} and ${matchup.blueFighter.name}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Combatants Dual Row */}
                  <div className="p-4 space-y-3.5">
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                      {/* Red Corner */}
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FighterAvatar
                          fighter={matchup.redFighter}
                          corner="red"
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono font-bold text-[#ff3e3e] uppercase flex items-center gap-1.5">
                            RED CORNER
                            {isRedFavored && (
                              <span className="px-1 py-0.2 bg-[#ff3e3e]/20 text-[#ff3e3e] text-[9px] rounded-xs font-bold">
                                FAVORED
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-display font-extrabold uppercase text-[#e2e8f0] truncate">
                            {matchup.redFighter.name}
                          </div>
                          <div className="text-[10px] font-mono text-[#e2e8f0]/45">
                            {matchup.redFighter.record.wins}-{matchup.redFighter.record.losses}-{matchup.redFighter.record.draws}
                            {matchup.redFighter.record.noContests ? ` (${matchup.redFighter.record.noContests} NC)` : ''}
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-[#e2e8f0]/70 flex items-center gap-1.5">
                            <span className="text-[#ff3e3e] font-bold">
                              {matchup.redWinProb.toFixed(1)}%
                            </span>
                            <span className="text-[#e2e8f0]/40">·</span>
                            <span className="text-[#e2e8f0]/50">
                              {matchup.impliedOddsRed}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* VS Divider */}
                      <div className="px-2 py-1 bg-[#0f1012] border border-[#e2e8f0]/10 text-[10px] font-mono font-extrabold text-[#e2e8f0]/40 text-center shrink-0">
                        VS
                      </div>

                      {/* Blue Corner */}
                      <div className="flex items-center justify-end gap-2.5 min-w-0 text-right">
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono font-bold text-[#3b82f6] uppercase flex items-center justify-end gap-1.5">
                            {!isRedFavored && (
                              <span className="px-1 py-0.2 bg-[#3b82f6]/20 text-[#3b82f6] text-[9px] rounded-xs font-bold">
                                FAVORED
                              </span>
                            )}
                            BLUE CORNER
                          </div>
                          <div className="text-xs font-display font-extrabold uppercase text-[#e2e8f0] truncate">
                            {matchup.blueFighter.name}
                          </div>
                          <div className="text-[10px] font-mono text-[#e2e8f0]/45">
                            {matchup.blueFighter.record.wins}-{matchup.blueFighter.record.losses}-{matchup.blueFighter.record.draws}
                            {matchup.blueFighter.record.noContests ? ` (${matchup.blueFighter.record.noContests} NC)` : ''}
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-[#e2e8f0]/70 flex items-center justify-end gap-1.5">
                            <span className="text-[#e2e8f0]/50">
                              {matchup.impliedOddsBlue}
                            </span>
                            <span className="text-[#e2e8f0]/40">·</span>
                            <span className="text-[#3b82f6] font-bold">
                              {matchup.blueWinProb.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <FighterAvatar
                          fighter={matchup.blueFighter}
                          corner="blue"
                          size="sm"
                        />
                      </div>
                    </div>

                    {/* Probability Bar */}
                    <div className="space-y-1">
                      <div className="h-1.5 w-full bg-[#0f1012] flex overflow-hidden border border-[#e2e8f0]/10">
                        <div
                          className="bg-[#ff3e3e] h-full transition-all duration-300"
                          style={{ width: `${Math.max(5, Math.min(95, matchup.redWinProb))}%` }}
                        />
                        <div
                          className="bg-[#3b82f6] h-full transition-all duration-300"
                          style={{ width: `${Math.max(5, Math.min(95, matchup.blueWinProb))}%` }}
                        />
                      </div>
                    </div>

                    {/* Calibration Weights Summary */}
                    <div className="px-2.5 py-1.5 bg-[#0f1012] border border-[#e2e8f0]/10 flex items-center justify-between text-[10px] font-mono text-[#e2e8f0]/60">
                      <span className="text-[#e2e8f0]/40">Weights:</span>
                      <div className="flex items-center gap-2">
                        <span>STK: <strong className="text-[#e2e8f0]">{matchup.weights?.striking ?? 25}%</strong></span>
                        <span>GRP: <strong className="text-[#e2e8f0]">{matchup.weights?.grappling ?? 25}%</strong></span>
                        <span>FIN: <strong className="text-[#e2e8f0]">{matchup.weights?.finishing ?? 25}%</strong></span>
                        <span>META: <strong className="text-[#e2e8f0]">{matchup.weights?.meta ?? 25}%</strong></span>
                      </div>
                    </div>

                    {/* Restore Action Button */}
                    <button
                      type="button"
                      onClick={() => onRestoreMatchup(matchup)}
                      className={`w-full py-2 px-3 text-xs font-mono uppercase tracking-wider font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        isCurrentlyActive
                          ? 'bg-emerald-500/15 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/25'
                          : 'bg-[#ff3e3e] hover:bg-[#ff3e3e]/90 text-[#0f1012]'
                      }`}
                    >
                      {isCurrentlyActive ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Currently Active In Workbench</span>
                        </>
                      ) : (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Restore This Configuration</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-3.5 border-t border-[#e2e8f0]/10 bg-[#141517] flex items-center justify-between text-[11px] font-mono text-[#e2e8f0]/50 shrink-0">
          <span>CHECKHOOK Simulation Cache</span>
          <button
            type="button"
            onClick={onClose}
            className="text-[#e2e8f0]/70 hover:text-white transition-colors cursor-pointer"
          >
            Close (Esc)
          </button>
        </div>
      </aside>
    </div>
  );
};
