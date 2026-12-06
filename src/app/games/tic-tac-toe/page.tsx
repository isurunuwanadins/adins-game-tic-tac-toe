'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Grid3X3,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  RotateCcw,
  Bot,
  Users,
  Trophy,
  SlidersHorizontal,
} from 'lucide-react';

type Player = 'X' | 'O' | null;
type GameMode = 'ai-hard' | 'ai-medium' | 'pvp';

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function getWinResult(squares: Player[]): { winner: Player; line: number[] | null } {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { winner: squares[a], line };
    }
  }
  return { winner: null, line: null };
}

function minimax(squares: Player[], depth: number, isMax: boolean, aiMark: 'X' | 'O', humanMark: 'X' | 'O'): number {
  const { winner } = getWinResult(squares);
  if (winner === aiMark) return 10 - depth;
  if (winner === humanMark) return depth - 10;
  if (!squares.includes(null)) return 0;

  if (isMax) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (!squares[i]) {
        squares[i] = aiMark;
        best = Math.max(best, minimax(squares, depth + 1, false, aiMark, humanMark));
        squares[i] = null;
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (!squares[i]) {
        squares[i] = humanMark;
        best = Math.min(best, minimax(squares, depth + 1, true, aiMark, humanMark));
        squares[i] = null;
      }
    }
    return best;
  }
}

export default function TicTacToePage() {
  const [board, setBoard] = useState<Player[]>(Array(9).fill(null));
  const [xIsNext, setXIsNext] = useState(true);
  const [mode, setMode] = useState<GameMode>('ai-hard');
  const [scores, setScores] = useState({ X: 0, O: 0, draws: 0 });
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {}
  };

  const { winner, line: winLine } = getWinResult(board);
  const isDraw = !winner && !board.includes(null);
  const isFinished = Boolean(winner || isDraw);

  const applyMove = useCallback(
    (idx: number, currentBoard: Player[], turnX: boolean) => {
      if (currentBoard[idx] || getWinResult(currentBoard).winner) return;
      const next = [...currentBoard];
      const mark: 'X' | 'O' = turnX ? 'X' : 'O';
      next[idx] = mark;
      setBoard(next);

      const res = getWinResult(next);
      if (res.winner === 'X') {
        setScores((s) => ({ ...s, X: s.X + 1 }));
      } else if (res.winner === 'O') {
        setScores((s) => ({ ...s, O: s.O + 1 }));
      } else if (!next.includes(null)) {
        setScores((s) => ({ ...s, draws: s.draws + 1 }));
      } else {
        setXIsNext(!turnX);
      }
    },
    []
  );

  // AI Turn (O)
  useEffect(() => {
    if (mode === 'pvp' || xIsNext || isFinished) return;
    const timer = setTimeout(() => {
      const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
      if (empty.length === 0) return;

      let chosen = empty[0];
      if (mode === 'ai-medium' && Math.random() < 0.4) {
        chosen = empty[Math.floor(Math.random() * empty.length)];
      } else {
        let bestScore = -Infinity;
        for (const i of empty) {
          const copy = [...board];
          copy[i] = 'O';
          const score = minimax(copy, 0, false, 'O', 'X');
          if (score > bestScore) {
            bestScore = score;
            chosen = i;
          }
        }
      }
      applyMove(chosen, board, false);
    }, 260);
    return () => clearTimeout(timer);
  }, [board, xIsNext, mode, isFinished, applyMove]);

  const resetBoard = () => {
    setBoard(Array(9).fill(null));
    setXIsNext(true);
  };

  return (
    <div className="fixed inset-0 z-[90] w-full h-[100dvh] overflow-hidden flex flex-col bg-[#F3F5F8] dark:bg-[#0B0F17] text-[#0F172A] dark:text-slate-100 transition-colors">
      <header className="h-[52px] shrink-0 bg-white dark:bg-[#111827] border-b border-[#E5E7EB] dark:border-slate-800 px-3 sm:px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/games"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 hover:bg-[#EFF6FF] dark:hover:bg-slate-700 text-[12px] font-semibold shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Arcade</span>
            <span className="sm:hidden">Arcade</span>
          </Link>
          <div className="min-w-0">
            <div className="text-[14px] font-bold truncate flex items-center gap-1.5">
              <Grid3X3 className="w-4 h-4 text-[#2563EB] shrink-0" />
              Tic-Tac-Toe Arena
            </div>
            <div className="text-[11px] text-[#94A3B8] truncate">
              {mode === 'pvp' ? 'Local 2-Player' : mode === 'ai-hard' ? 'Unbeatable Minimax AI' : 'Medium AI'} • 100% Offline
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 text-xs font-mono font-bold">
            <span className="text-[#2563EB]">X: {scores.X}</span>
            <span className="text-slate-400">•</span>
            <span className="text-amber-500">D: {scores.draws}</span>
            <span className="text-slate-400">•</span>
            <span className="text-emerald-500">O: {scores.O}</span>
          </div>
          <button
            type="button"
            onClick={resetBoard}
            className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Round</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className={`hidden md:flex flex-col shrink-0 bg-white dark:bg-[#111827] border-r border-[#E5E7EB] dark:border-slate-800 transition-all duration-200 ${railCollapsed ? 'w-[52px]' : 'w-[252px]'}`}>
          <div className="p-2.5 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between">
            {!railCollapsed && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1.5 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#2563EB]" /> Game Mode
              </span>
            )}
            <button type="button" onClick={() => setRailCollapsed((v) => !v)} className="p-1.5 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-slate-500 ml-auto cursor-pointer">
              {railCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
          {!railCollapsed && (
            <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Opponent</div>
                {[
                  { id: 'ai-hard' as GameMode, label: 'Unbeatable AI', icon: Bot },
                  { id: 'ai-medium' as GameMode, label: 'Casual AI', icon: Bot },
                  { id: 'pvp' as GameMode, label: '2 Players (Local)', icon: Users },
                ].map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMode(m.id);
                        resetBoard();
                      }}
                      className={`w-full px-3 py-2 rounded-lg font-bold flex items-center gap-2 cursor-pointer ${mode === m.id ? 'bg-[#EFF6FF] dark:bg-blue-600/20 text-[#2563EB] dark:text-blue-400' : 'bg-[#F8FAFC] dark:bg-slate-800/60 text-slate-600 dark:text-slate-300'}`}
                    >
                      <Icon className="w-4 h-4" /> {m.label}
                    </button>
                  );
                })}
              </div>

              <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" /> Session Score
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center font-mono">
                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900">
                    <div className="text-[10px] text-slate-400">X Wins</div>
                    <div className="text-base font-black text-[#2563EB]">{scores.X}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900">
                    <div className="text-[10px] text-slate-400">Draws</div>
                    <div className="text-base font-black text-amber-500">{scores.draws}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900">
                    <div className="text-[10px] text-slate-400">O Wins</div>
                    <div className="text-base font-black text-emerald-500">{scores.O}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setScores({ X: 0, O: 0, draws: 0 })}
                  className="w-full py-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 text-[11px] font-semibold text-slate-500 hover:text-rose-500 cursor-pointer"
                >
                  Reset Scoreboard
                </button>
              </div>
            </div>
          )}
        </aside>

        <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="flex md:hidden gap-1.5 mb-4">
            {(['ai-hard', 'ai-medium', 'pvp'] as GameMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  resetBoard();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${mode === m ? 'bg-[#2563EB] text-white' : 'bg-white dark:bg-slate-800 border'}`}
              >
                {m === 'ai-hard' ? 'Hard AI' : m === 'ai-medium' ? 'Casual AI' : '2P Local'}
              </button>
            ))}
          </div>

          <div className="mb-5 px-5 py-2.5 rounded-2xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 shadow-sm text-base font-bold">
            {winner ? (
              <span className={winner === 'X' ? 'text-[#2563EB]' : 'text-emerald-500'}>
                🏆 Winner: Player {winner}!
              </span>
            ) : isDraw ? (
              <span className="text-amber-500">🤝 It&apos;s a Draw!</span>
            ) : (
              <span>
                Turn: <strong className={xIsNext ? 'text-[#2563EB]' : 'text-emerald-500'}>{xIsNext ? 'Player X' : mode === 'pvp' ? 'Player O' : 'AI (O)...'}</strong>
              </span>
            )}
          </div>

          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 shadow-xl">
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {board.map((cell, i) => {
                const isWinCell = winLine?.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      if (mode !== 'pvp' && !xIsNext) return;
                      applyMove(i, board, xIsNext);
                    }}
                    disabled={Boolean(cell) || isFinished}
                    className={`w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-2xl border-2 text-4xl sm:text-5xl font-black flex items-center justify-center transition-all cursor-pointer ${
                      isWinCell
                        ? 'bg-emerald-500/15 border-emerald-500 scale-105'
                        : 'bg-[#F8FAFC] dark:bg-slate-800/70 border-[#E5E7EB] dark:border-slate-700 hover:border-[#2563EB]'
                    } ${cell === 'X' ? 'text-[#2563EB]' : 'text-emerald-500'}`}
                  >
                    {cell}
                  </button>
                );
              })}
            </div>
          </div>

          {isFinished && (
            <button
              type="button"
              onClick={resetBoard}
              className="mt-6 px-6 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-bold text-sm shadow-lg cursor-pointer"
            >
              Play Again
            </button>
          )}
        </main>
      </div>
    </div>
  );
}

// Copyright (c) 2026 Isuru Sameera (https://adins.lk)
