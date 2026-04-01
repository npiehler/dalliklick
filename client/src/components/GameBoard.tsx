import { useEffect, useRef, useState } from 'react';
import type { Sequence, GridSize } from '../types';

const GRID_TARGETS: Record<GridSize, number> = {
  coarse: 25,
  medium: 64,
  fine: 100,
};

function calcGrid(width: number, height: number, gridSize: GridSize) {
  const total = GRID_TARGETS[gridSize];
  const ratio = width / height;
  const cols = Math.max(2, Math.min(20, Math.round(Math.sqrt(total * ratio))));
  const rows = Math.max(2, Math.min(20, Math.round(total / cols)));
  return { cols, rows };
}

function shuffle(arr: number[]): number[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function formatTime(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

interface Props {
  sequence: Sequence;
}

export function GameBoard({ sequence }: Props) {
  const [imageIndex, setImageIndex] = useState(0);
  const [displayedImageIndex, setDisplayedImageIndex] = useState(0);
  const [cells, setCells] = useState<boolean[]>([]);
  const [revealedCount, setRevealedCount] = useState(0);
  const [phase, setPhase] = useState<'playing' | 'done'>('playing');
  const [elapsed, setElapsed] = useState(0);
  const [remaining, setRemaining] = useState(
    sequence.game_mode !== 'unlimited' ? sequence.countdown_s * 1000 : 0
  );
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Refs to avoid stale closures inside intervals
  const revealIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const revealedCountRef = useRef(0);
  const revealOrderRef = useRef<number[]>([]);
  const cellsLengthRef = useRef(0);
  const phaseRef = useRef<'playing' | 'done'>('playing');

  const currentImage = sequence.images[displayedImageIndex];
  const { cols, rows } = calcGrid(currentImage.width, currentImage.height, sequence.grid_size);
  const totalCells = cols * rows;

  // Initialize grid when image changes
  useEffect(() => {
    if (revealIntervalRef.current) {
      clearInterval(revealIntervalRef.current);
      revealIntervalRef.current = null;
    }

    const img = sequence.images[imageIndex];
    const { cols: c, rows: r } = calcGrid(img.width, img.height, sequence.grid_size);
    const count = c * r;
    const order = shuffle(Array.from({ length: count }, (_, i) => i));

    cellsLengthRef.current = count;
    revealOrderRef.current = order;
    revealedCountRef.current = 0;

    // Switch the displayed image and cover it simultaneously — no flash possible
    setDisplayedImageIndex(imageIndex);
    setCells(new Array(count).fill(false));
    setRevealedCount(0);

    // Reset per-image timer
    if (sequence.game_mode === 'per_image') {
      setRemaining(sequence.countdown_s * 1000);
    }

    // Preload next image
    if (imageIndex + 1 < sequence.images.length) {
      const preload = new window.Image();
      preload.src = `/uploads/${sequence.images[imageIndex + 1].filename}`;
    }

    // Start auto-reveal
    if (sequence.reveal_mode === 'auto' && phaseRef.current === 'playing') {
      revealIntervalRef.current = setInterval(() => {
        const cnt = revealedCountRef.current;
        const ord = revealOrderRef.current;
        if (cnt >= ord.length) {
          clearInterval(revealIntervalRef.current!);
          revealIntervalRef.current = null;
          triggerAdvance();
          return;
        }
        setCells(prev => {
          const next = [...prev];
          next[ord[cnt]] = true;
          return next;
        });
        revealedCountRef.current = cnt + 1;
        setRevealedCount(cnt + 1);
      }, sequence.auto_speed_ms);
    }

    return () => {
      if (revealIntervalRef.current) {
        clearInterval(revealIntervalRef.current);
        revealIntervalRef.current = null;
      }
    };
  }, [imageIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  // Timer for unlimited mode (stopwatch) — runs once on mount
  useEffect(() => {
    if (sequence.game_mode !== 'unlimited') return;
    timerIntervalRef.current = setInterval(() => {
      if (phaseRef.current !== 'done') setElapsed(e => e + 100);
    }, 100);
    return () => { if (timerIntervalRef.current) clearInterval(timerIntervalRef.current); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Timer for per-image countdown — resets with each image
  useEffect(() => {
    if (sequence.game_mode !== 'per_image') return;
    if (phaseRef.current === 'done') return;

    timerIntervalRef.current = setInterval(() => {
      setRemaining(r => {
        if (r <= 100) {
          performRevealAll(true);
          return 0;
        }
        return r - 100;
      });
    }, 100);
    return () => { if (timerIntervalRef.current) clearInterval(timerIntervalRef.current); };
  }, [imageIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  // Timer for total countdown — runs once on mount
  useEffect(() => {
    if (sequence.game_mode !== 'total') return;
    timerIntervalRef.current = setInterval(() => {
      if (phaseRef.current === 'done') return;
      setRemaining(r => {
        if (r <= 100) {
          performRevealAll(true);
          return 0;
        }
        return r - 100;
      });
    }, 100);
    return () => { if (timerIntervalRef.current) clearInterval(timerIntervalRef.current); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function triggerAdvance() {
    setTimeout(() => {
      setImageIndex(i => {
        if (i + 1 < sequence.images.length) return i + 1;
        phaseRef.current = 'done';
        setPhase('done');
        return i;
      });
    }, 1500);
  }

  function performRevealAll(fromTimer = false) {
    if (revealIntervalRef.current) {
      clearInterval(revealIntervalRef.current);
      revealIntervalRef.current = null;
    }
    const count = cellsLengthRef.current;
    setCells(new Array(count).fill(true));
    revealedCountRef.current = count;
    setRevealedCount(count);

    setTimeout(triggerAdvance, fromTimer ? 500 : 1500);
  }

  function handleRevealNext() {
    const cnt = revealedCountRef.current;
    const ord = revealOrderRef.current;
    if (cnt >= ord.length) {
      performRevealAll();
      return;
    }
    setCells(prev => {
      const next = [...prev];
      next[ord[cnt]] = true;
      return next;
    });
    revealedCountRef.current = cnt + 1;
    setRevealedCount(cnt + 1);
  }

  function handleRestart() {
    phaseRef.current = 'playing';
    setPhase('playing');
    setImageIndex(0);
    setElapsed(0);
    setIsFullscreen(false);
    if (sequence.game_mode !== 'unlimited') {
      setRemaining(sequence.countdown_s * 1000);
    }
  }

  const isUrgent = sequence.game_mode !== 'unlimited' && remaining < 10000 && remaining > 0;
  const timerText = sequence.game_mode === 'unlimited' ? formatTime(elapsed) : formatTime(remaining);
  const timerClass = `font-mono text-4xl font-bold tabular-nums transition-colors ${isUrgent ? 'text-red-500 animate-pulse' : 'text-white'}`;

  // Shared image + grid block
  const imageAndGrid = (
    <>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(/uploads/${currentImage.filename})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div
        key={displayedImageIndex}
        style={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gridTemplateRows: `repeat(${rows}, 1fr)`,
          gap: '0',
          backgroundColor: 'transparent',
        }}
      >
        {cells.map((revealed, i) => (
          <div
            key={i}
            style={{
              backgroundColor: '#111827',
              transition: 'opacity 0.5s ease',
              opacity: revealed ? 0 : 1,
            }}
          />
        ))}
      </div>
    </>
  );

  // Shared progress dots
  const progressDots = (
    <div className="flex items-center gap-2">
      {sequence.images.map((_, i) => (
        <div
          key={i}
          className={`h-2 rounded-full transition-all duration-300 ${
            i < imageIndex
              ? 'w-8 bg-green-500'
              : i === imageIndex
              ? 'w-8 bg-blue-500'
              : 'w-2 bg-gray-700'
          }`}
        />
      ))}
      <span className="ml-2 text-gray-500 text-sm">
        {imageIndex + 1} / {sequence.images.length}
      </span>
    </div>
  );

  // Shared control buttons
  const controlButtons = (
    <div className="flex flex-wrap gap-3 justify-center">
      {sequence.reveal_mode === 'manual' && (
        <button
          onClick={handleRevealNext}
          disabled={revealedCount >= totalCells}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl font-semibold transition-colors shadow-lg"
        >
          Aufdecken ({Math.max(0, totalCells - revealedCount)} verbleibend)
        </button>
      )}
      <button
        onClick={() => performRevealAll()}
        className="px-6 py-3 bg-orange-500 hover:bg-orange-600 rounded-xl font-semibold transition-colors shadow-lg"
      >
        Auflösen
      </button>
    </div>
  );

  if (phase === 'done') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 p-8">
        <div className="text-5xl">🎉</div>
        <h2 className="text-3xl font-bold text-white">Spiel beendet!</h2>
        {sequence.game_mode === 'unlimited' && (
          <p className="text-gray-400">Gesamtzeit: {timerText}</p>
        )}
        <button
          onClick={handleRestart}
          className="px-8 py-3 bg-blue-600 hover:bg-blue-700 rounded-xl font-semibold transition-colors"
        >
          Nochmal spielen
        </button>
      </div>
    );
  }

  // ── Fullscreen mode ───────────────────────────────────────────────────────
  if (isFullscreen) {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: '#030712', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        {/* Image fills as much space as possible while keeping its aspect ratio */}
        <div
          style={{
            position: 'relative',
            height: '100%',
            aspectRatio: `${currentImage.width} / ${currentImage.height}`,
            maxWidth: '100%',
            overflow: 'hidden',
          }}
        >
          {imageAndGrid}
        </div>

        {/* Timer — top overlay */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.65), transparent)',
          padding: '16px 16px 40px',
          display: 'flex', justifyContent: 'center',
          pointerEvents: 'none',
        }}>
          <div className={timerClass}>{timerText}</div>
        </div>

        {/* Controls + progress — bottom overlay */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
          padding: '40px 16px 20px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px',
        }}>
          {controlButtons}
          {progressDots}
        </div>

        {/* Exit fullscreen button — top right */}
        <button
          onClick={() => setIsFullscreen(false)}
          style={{
            position: 'absolute', top: 12, right: 12,
            background: 'rgba(0,0,0,0.5)',
            border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: '8px',
            padding: '6px 14px',
            color: 'white',
            cursor: 'pointer',
            fontSize: '13px',
            backdropFilter: 'blur(4px)',
          }}
        >
          ✕ Vollbild beenden
        </button>
      </div>
    );
  }

  // ── Normal mode ───────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col items-center gap-4 p-4 w-full max-w-4xl mx-auto">
      {/* Timer */}
      <div className={timerClass}>{timerText}</div>

      {/* Image — portrait images capped at viewport height to avoid scrolling */}
      <div
        className="relative rounded-2xl overflow-hidden shadow-2xl ring-1 ring-gray-700"
        style={{
          width: '100%',
          aspectRatio: `${currentImage.width} / ${currentImage.height}`,
          maxHeight: 'calc(100vh - 15rem)',
          margin: '0 auto',
        }}
      >
        {imageAndGrid}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center items-center">
        {controlButtons}
        <button
          onClick={() => setIsFullscreen(true)}
          className="px-4 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl font-semibold transition-colors shadow-lg text-sm"
          title="Vollbild"
        >
          ⛶ Vollbild
        </button>
      </div>

      {/* Image progress */}
      {progressDots}
    </div>
  );
}
