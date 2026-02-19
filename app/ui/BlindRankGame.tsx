"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { UBISOFT_POOL, type Game } from "../data/games";

type Phase = "idle" | "shuffling" | "place" | "locked" | "complete";

function shuffleCopy<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function scoreColor(score: number) {
  if (score >= 9) return "text-emerald-300";
  if (score >= 8) return "text-lime-300";
  if (score >= 7) return "text-yellow-300";
  return "text-orange-300";
}

function safeScore(g: any): number | null {
  return typeof g?.ignScore === "number" ? g.ignScore : null;
}

export default function BlindRankGame() {
  const SLOTS = 10;
  const SHUFFLE_MS = 60;
  const STOP_MIN_MS = 900;
  const STOP_MAX_MS = 1800;

  const [phase, setPhase] = useState<Phase>("idle");
  const prompt = "How much does this game define Ubisoft at its best?";

  const [runSeed, setRunSeed] = useState(0);
  const runList = useMemo(() => shuffleCopy(UBISOFT_POOL).slice(0, SLOTS), [runSeed]);

  const [roundIndex, setRoundIndex] = useState(0);
  const [currentShuffledDisplay, setCurrentShuffledDisplay] = useState<Game | null>(null);
  const [currentGame, setCurrentGame] = useState<Game | null>(null);

  const [lockedGame, setLockedGame] = useState<Game | null>(null);
  const [lockedRank, setLockedRank] = useState<number | null>(null);

  const [placements, setPlacements] = useState<(Game | null)[]>(Array(SLOTS).fill(null));
  const [usedIds, setUsedIds] = useState<Set<string>>(new Set());

  const shuffleIntervalRef = useRef<number | null>(null);
  const stopTimeoutRef = useRef<number | null>(null);
  const nextSpinTimeoutRef = useRef<number | null>(null);

  const canPlace = phase === "place" && currentGame;

  function cleanupTimers() {
    if (shuffleIntervalRef.current) window.clearInterval(shuffleIntervalRef.current);
    if (stopTimeoutRef.current) window.clearTimeout(stopTimeoutRef.current);
    if (nextSpinTimeoutRef.current) window.clearTimeout(nextSpinTimeoutRef.current);
    shuffleIntervalRef.current = null;
    stopTimeoutRef.current = null;
    nextSpinTimeoutRef.current = null;
  }

  function reset() {
    cleanupTimers();
    setPhase("idle");
    setRoundIndex(0);
    setCurrentShuffledDisplay(null);
    setCurrentGame(null);
    setLockedGame(null);
    setLockedRank(null);
    setPlacements(Array(SLOTS).fill(null));
    setUsedIds(new Set());
    setRunSeed((s) => s + 1);
  }

  function startNextSpin(nextRoundIndex: number, nextUsedIds: Set<string>) {
    // completion first
    if (nextRoundIndex >= runList.length) {
      setPhase("complete");
      setCurrentGame(null);
      setCurrentShuffledDisplay(null);
      return;
    }

    setLockedGame(null);
    setLockedRank(null);

    setPhase("shuffling");
    const target = runList[nextRoundIndex];

    const available = UBISOFT_POOL.filter((g) => !nextUsedIds.has(g.id));
    const displayList = available.length ? available : UBISOFT_POOL;

    let cursor = 0;
    setCurrentShuffledDisplay(displayList[0]);

    if (shuffleIntervalRef.current) window.clearInterval(shuffleIntervalRef.current);
    if (stopTimeoutRef.current) window.clearTimeout(stopTimeoutRef.current);
    shuffleIntervalRef.current = null;
    stopTimeoutRef.current = null;

    shuffleIntervalRef.current = window.setInterval(() => {
      cursor = (cursor + 1) % displayList.length;
      setCurrentShuffledDisplay(displayList[cursor]);
    }, SHUFFLE_MS);

    const stopAfter = Math.floor(STOP_MIN_MS + Math.random() * (STOP_MAX_MS - STOP_MIN_MS));

    stopTimeoutRef.current = window.setTimeout(() => {
      if (shuffleIntervalRef.current) window.clearInterval(shuffleIntervalRef.current);
      shuffleIntervalRef.current = null;

      setCurrentGame(target);
      setCurrentShuffledDisplay(null);
      setPhase("place");
    }, stopAfter);
  }

  function onStart() {
    if (phase !== "idle") return;
    startNextSpin(0, usedIds);
  }

  function placeAt(slotIndex: number) {
    if (!canPlace || !currentGame) return;
    if (placements[slotIndex] !== null) return;

    const nextPlacements = [...placements];
    nextPlacements[slotIndex] = currentGame;

    const nextUsed = new Set(usedIds);
    nextUsed.add(currentGame.id);

    const nextRound = roundIndex + 1;

    setPlacements(nextPlacements);
    setUsedIds(nextUsed);
    setRoundIndex(nextRound);

    setLockedGame(currentGame);
    setLockedRank(slotIndex + 1);
    setPhase("locked");

    setCurrentGame(null);
    setCurrentShuffledDisplay(null);

    if (nextSpinTimeoutRef.current) window.clearTimeout(nextSpinTimeoutRef.current);
    nextSpinTimeoutRef.current = window.setTimeout(() => {
      startNextSpin(nextRound, nextUsed);
    }, 450);
  }

  async function onShare() {
    const lines = placements.map((g, i) => {
      if (!g) return `#${i + 1} —`;
      return `#${i + 1} ${g.title}`;
    });
    const text = `IGN Blind Rank — Ubisoft\n${lines.join("\n")}`;
    try {
      await navigator.clipboard.writeText(text);
      alert("Copied results to clipboard!");
    } catch {
      alert(text);
    }
  }

  useEffect(() => {
    return () => cleanupTimers();
  }, []);

  const bgImage =
    currentGame?.image || currentShuffledDisplay?.image || lockedGame?.image || null;

  const shuffleImage = currentShuffledDisplay?.image || null;

  const showRankBar = phase === "shuffling" || phase === "place" || phase === "locked";

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-xl shadow-black/30">
      {/* HEADER */}
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs tracking-widest text-white/60">TODAY’S PROMPT</div>
          <div className="mt-2 text-lg font-extrabold">{prompt}</div>
        </div>
        <div className="text-right">
          <div className="text-xs tracking-widest text-white/60">PROGRESS</div>
          <div className="mt-2 text-lg font-extrabold">
            {Math.min(roundIndex, SLOTS)}/{SLOTS}
          </div>
        </div>
      </div>

      {/* STAGE */}
      <div
        className={[
          "relative mt-4 rounded-2xl border border-white/10 bg-black/30 flex items-center justify-center",
          phase === "complete" ? "overflow-visible h-auto py-10" : "overflow-hidden h-[600px]",
        ].join(" ")}
      >
        {/* blurred background */}
        {bgImage && (
          <div className="absolute inset-0 pointer-events-none">
            <img
              src={bgImage}
              alt=""
              className="h-full w-full object-cover opacity-50 blur-sm scale-110"
            />
            <div className="absolute inset-0 bg-black/55" />
          </div>
        )}

        {/* foreground */}
        <div className="relative z-10 w-full px-6 text-center">
          {phase === "idle" && (
            <>
              <div className="text-2xl font-extrabold">Ready?</div>
              <p className="mt-2 text-white/70">
                Games will flash quickly. When it stops, lock it into a rank.
              </p>
              <button
                onClick={onStart}
                className="mt-4 rounded-xl bg-red-600 px-4 py-2 font-extrabold hover:bg-red-500"
              >
                Start
              </button>
            </>
          )}

          {phase === "shuffling" && (
            <>
              {shuffleImage && (
                <div className="mt-8 flex justify-center">
                  <img
                    src={shuffleImage}
                    alt=""
                    className="h-[300px] w-[300px] rounded-2xl object-cover shadow-2xl shadow-black/50 ring-1 ring-white/20"
                  />
                </div>
              )}
              <div className="mt-6 text-xs tracking-widest text-white/60">SHUFFLING…</div>
              <div className="mt-2 text-2xl font-black">{currentShuffledDisplay?.title}</div>
              <div className="mt-2 text-white/60">Get ready to place it.</div>
            </>
          )}

          {phase === "place" && currentGame && (
            <>
              <div className="mt-6 text-xs tracking-widest text-white/60">PLACE THIS GAME</div>

              <div className="mt-4 flex justify-center">
                <img
                  src={currentGame.image}
                  alt={currentGame.title}
                  className="h-[300px] w-[300px] rounded-2xl object-cover shadow-2xl shadow-black/50 ring-1 ring-white/20"
                />
              </div>

              <div className="mt-5 text-2xl font-black">{currentGame.title}</div>
              <div className="mt-2 text-white/60">Choose an open slot.</div>
            </>
          )}

          {phase === "locked" && lockedGame && (
            <>
              <div className="mt-6 text-xs tracking-widest text-white/60">
                LOCKED AT #{lockedRank}
              </div>

              <div className="mt-4 flex justify-center">
                <img
                  src={lockedGame.image}
                  alt={lockedGame.title}
                  className="h-[300px] w-[300px] rounded-2xl object-cover shadow-2xl shadow-black/50 ring-1 ring-white/20"
                />
              </div>

              <div className="mt-5 text-2xl font-black">{lockedGame.title}</div>
              <div className="mt-2 text-white/60">Nice. Next one coming up…</div>
            </>
          )}

          {/* RANK BAR */}
          {showRankBar && (
            <div className="mt-6 w-full">
              <div className="mx-auto max-w-[980px] rounded-2xl border border-white/10 bg-black/30 p-3">
                <div className="flex items-start justify-between gap-2">
                  {placements.map((g, idx) => {
                    const open = g === null;
                    const clickable = open && canPlace;

                    return (
                      <button
                        key={idx}
                        onClick={() => placeAt(idx)}
                        disabled={!clickable}
                        className={[
                          "group flex w-full flex-col items-center rounded-xl border p-2 transition",
                          open ? "border-white/15 bg-white/5" : "border-white/10 bg-white/3",
                          clickable ? "hover:bg-white/10" : "opacity-70 cursor-not-allowed",
                        ].join(" ")}
                      >
                        {g ? (
                          <img
                            src={g.image}
                            alt={g.title}
                            className="h-[60px] w-[60px] rounded-xl object-cover ring-1 ring-white/15"
                          />
                        ) : (
                          <div className="h-[60px] w-[60px] rounded-xl bg-black/30 ring-1 ring-white/10 flex items-center justify-center">
                            <span className="text-xs font-black text-white/70">#{idx + 1}</span>
                          </div>
                        )}

                        <div className="mt-2 w-[72px] text-[10px] leading-tight text-white/75">
                          {g ? g.title : <span className="text-white/40">Open</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 text-xs text-white/50">
                  Tip: you can only pick a rank when the game stops.
                </div>
              </div>
            </div>
          )}

          {/* COMPLETE */}
          {phase === "complete" && (
            <div className="mx-auto max-w-3xl">
              <div className="mt-2 text-3xl font-extrabold">Results</div>
              <p className="mt-2 text-white/70">Your final list with IGN scores.</p>

              <div className="mt-6 rounded-xl border border-white/10 bg-black/25 text-left">
                {placements.map((g, i) => {
                  const s = safeScore(g);
                  return (
                    <div
                      key={i}
                      className="flex items-center gap-3 border-b border-white/10 px-3 py-3 last:border-b-0"
                    >
                      <div className="w-10 font-bold text-white/60">#{i + 1}</div>
                      {g ? (
                        <>
                          <img
                            src={g.image}
                            alt={g.title}
                            className="h-[44px] w-[44px] rounded-lg object-cover ring-1 ring-white/15"
                          />
                          <div className="flex-1">
                            <div className="font-extrabold leading-tight">{g.title}</div>
                            <div className="text-xs text-white/60">{g.year ?? ""}</div>
                          </div>
                          {s !== null ? (
                            <div className={`text-lg font-black ${scoreColor(s)}`}>{s.toFixed(1)}</div>
                          ) : (
                            <div className="text-lg font-black text-white/30">—</div>
                          )}
                        </>
                      ) : (
                        <div className="text-white/50">—</div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  onClick={reset}
                  className="rounded-xl bg-red-600 px-5 py-2.5 font-extrabold hover:bg-red-500"
                >
                  Play again
                </button>
                <button
                  onClick={onShare}
                  className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 font-extrabold hover:bg-white/10"
                >
                  Share
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
