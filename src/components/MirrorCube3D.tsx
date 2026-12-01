import React, { useEffect, useState, useRef } from 'react';

type Axis = 'x' | 'y' | 'z';
type Mat3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number]
];

interface MoveSpec {
  axis: Axis;
  slice: -1 | 0 | 1;
  dir: 1 | -1; // +1 = +90deg, -1 = -90deg
}

interface CubieState {
  id: string;
  gx: -1 | 0 | 1;
  gy: -1 | 0 | 1;
  gz: -1 | 0 | 1;
  cx: number;
  cy: number;
  cz: number;
  w: number;
  h: number;
  d: number;
  mat: Mat3;
}

const SIZES_X = [34, 52, 70] as const;
const SIZES_Y = [36, 52, 68] as const;
const SIZES_Z = [38, 52, 66] as const;
const CENTERS_X = [-64, -18, 46] as const;
const CENTERS_Y = [-63, -16, 47] as const;
const CENTERS_Z = [-62, -14, 48] as const;

const IDENTITY: Mat3 = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

function rotationMatrix90(axis: Axis, dir: 1 | -1): Mat3 {
  if (axis === 'x') {
    return [
      [1, 0, 0],
      [0, 0, -dir],
      [0, dir, 0],
    ];
  }
  if (axis === 'y') {
    return [
      [0, 0, dir],
      [0, 1, 0],
      [-dir, 0, 0],
    ];
  }
  return [
    [0, -dir, 0],
    [dir, 0, 0],
    [0, 0, 1],
  ];
}

function mulMat3(a: Mat3, b: Mat3): Mat3 {
  const out: Mat3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      out[r][c] = a[r][0] * b[0][c] + a[r][1] * b[1][c] + a[r][2] * b[2][c];
    }
  }
  return out;
}

function rotateGridCoord(
  gx: -1 | 0 | 1,
  gy: -1 | 0 | 1,
  gz: -1 | 0 | 1,
  axis: Axis,
  dir: 1 | -1
): [-1 | 0 | 1, -1 | 0 | 1, -1 | 0 | 1] {
  const r = rotationMatrix90(axis, dir);
  const nx = (r[0][0] * gx + r[0][1] * gy + r[0][2] * gz) as -1 | 0 | 1;
  const ny = (r[1][0] * gx + r[1][1] * gy + r[1][2] * gz) as -1 | 0 | 1;
  const nz = (r[2][0] * gx + r[2][1] * gy + r[2][2] * gz) as -1 | 0 | 1;
  return [nx, ny, nz];
}

function mat3ToCssMatrix3d(m: Mat3): string {
  return `matrix3d(${m[0][0]},${m[1][0]},${m[2][0]},0,${m[0][1]},${m[1][1]},${m[2][1]},0,${m[0][2]},${m[1][2]},${m[2][2]},0,0,0,0,1)`;
}

function applyMoveToCubies(cubies: CubieState[], move: MoveSpec): CubieState[] {
  const rMat = rotationMatrix90(move.axis, move.dir);
  return cubies.map((c) => {
    const coord = move.axis === 'x' ? c.gx : move.axis === 'y' ? c.gy : c.gz;
    if (coord !== move.slice) return c;
    const [nx, ny, nz] = rotateGridCoord(c.gx, c.gy, c.gz, move.axis, move.dir);
    return {
      ...c,
      gx: nx,
      gy: ny,
      gz: nz,
      mat: mulMat3(rMat, c.mat),
    };
  });
}

function createSolvedMirrorCubies(): CubieState[] {
  const list: CubieState[] = [];
  const coords: (-1 | 0 | 1)[] = [-1, 0, 1];
  coords.forEach((gx, ix) => {
    coords.forEach((gy, iy) => {
      coords.forEach((gz, iz) => {
        list.push({
          id: `${ix}-${iy}-${iz}`,
          gx,
          gy,
          gz,
          cx: CENTERS_X[ix],
          cy: CENTERS_Y[iy],
          cz: CENTERS_Z[iz],
          w: SIZES_X[ix],
          h: SIZES_Y[iy],
          d: SIZES_Z[iz],
          mat: IDENTITY,
        });
      });
    });
  });
  return list;
}

// Crisp sequence of scramble moves (reversed smoothly to self-solve)
const SCRAMBLE_MOVES: MoveSpec[] = [
  { axis: 'y', slice: -1, dir: 1 },
  { axis: 'x', slice: 1, dir: 1 },
  { axis: 'z', slice: 1, dir: -1 },
  { axis: 'y', slice: 1, dir: 1 },
];

const SOLVE_MOVES: MoveSpec[] = [...SCRAMBLE_MOVES]
  .reverse()
  .map((m) => ({ ...m, dir: (m.dir === 1 ? -1 : 1) as 1 | -1 }));

function createInitialScrambledCubies(): CubieState[] {
  let state = createSolvedMirrorCubies();
  for (const move of SCRAMBLE_MOVES) {
    state = applyMoveToCubies(state, move);
  }
  return state;
}

export const MirrorCube3D: React.FC = () => {
  const [cubies, setCubies] = useState<CubieState[]>(() => createInitialScrambledCubies());
  const [activeTurn, setActiveTurn] = useState<{ move: MoveSpec; angle: number } | null>(null);
  const [pointerTilt, setPointerTilt] = useState<{ rx: number; ry: number } | null>(null);
  const cubiesRef = useRef(cubies);
  cubiesRef.current = cubies;

  useEffect(() => {
    let cancelled = false;
    const timeouts: number[] = [];

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timeouts.push(id);
      });

    const performTurn = async (move: MoveSpec, durationMs: number) => {
      if (cancelled) return;
      setActiveTurn({ move, angle: 0 });
      await wait(40);
      if (cancelled) return;
      setActiveTurn({ move, angle: move.dir * 90 });
      await wait(durationMs);
      if (cancelled) return;
      setCubies((prev) => applyMoveToCubies(prev, move));
      setActiveTurn(null);
      await wait(160);
    };

    const runCycle = async () => {
      // Begin directly in scrambled state and solve slowly
      await wait(500);
      while (!cancelled) {
        // 1. Solve slowly turn-by-turn
        for (const move of SOLVE_MOVES) {
          if (cancelled) return;
          await performTurn(move, 1300);
        }

        // 2. Pause while cleanly solved
        await wait(2400);
        if (cancelled) return;

        // 3. Slowly scramble again before next self-solve pass
        for (const move of SCRAMBLE_MOVES) {
          if (cancelled) return;
          await performTurn(move, 950);
        }

        await wait(650);
      }
    };

    runCycle();

    return () => {
      cancelled = true;
      timeouts.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setPointerTilt({
      rx: Number((-22 - y * 30).toFixed(1)),
      ry: Number((34 + x * 60).toFixed(1)),
    });
  };

  const renderCubie = (c: CubieState) => {
    const faceStyleBase: React.CSSProperties = {
      position: 'absolute',
      backfaceVisibility: 'hidden',
      border: '1px solid rgba(255, 255, 255, 0.24)',
      borderRadius: '5px',
      boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.22), inset 0 -4px 10px rgba(0,0,0,0.65)',
    };

    return (
      <div
        key={c.id}
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transformStyle: 'preserve-3d',
          transform: `${mat3ToCssMatrix3d(c.mat)} translate3d(${c.cx}px, ${c.cy}px, ${c.cz}px)`,
        }}
      >
        {/* Front (+Z) */}
        <div
          style={{
            ...faceStyleBase,
            width: c.w,
            height: c.h,
            marginLeft: -c.w / 2,
            marginTop: -c.h / 2,
            transform: `translateZ(${c.d / 2}px)`,
            background: 'linear-gradient(135deg, #64748b 0%, #1e293b 48%, #0f172a 100%)',
          }}
        />
        {/* Back (-Z) */}
        <div
          style={{
            ...faceStyleBase,
            width: c.w,
            height: c.h,
            marginLeft: -c.w / 2,
            marginTop: -c.h / 2,
            transform: `rotateY(180deg) translateZ(${c.d / 2}px)`,
            background: 'linear-gradient(135deg, #475569 0%, #1e293b 52%, #090d16 100%)',
          }}
        />
        {/* Right (+X) */}
        <div
          style={{
            ...faceStyleBase,
            width: c.d,
            height: c.h,
            marginLeft: -c.d / 2,
            marginTop: -c.h / 2,
            transform: `rotateY(90deg) translateZ(${c.w / 2}px)`,
            background: 'linear-gradient(145deg, #94a3b8 0%, #334155 46%, #0f172a 100%)',
          }}
        />
        {/* Left (-X) */}
        <div
          style={{
            ...faceStyleBase,
            width: c.d,
            height: c.h,
            marginLeft: -c.d / 2,
            marginTop: -c.h / 2,
            transform: `rotateY(-90deg) translateZ(${c.w / 2}px)`,
            background: 'linear-gradient(145deg, #475569 0%, #1e293b 55%, #020617 100%)',
          }}
        />
        {/* Top (-Y) */}
        <div
          style={{
            ...faceStyleBase,
            width: c.w,
            height: c.d,
            marginLeft: -c.w / 2,
            marginTop: -c.d / 2,
            transform: `rotateX(90deg) translateZ(${c.h / 2}px)`,
            background: 'linear-gradient(135deg, #cbd5e1 0%, #475569 44%, #1e293b 100%)',
          }}
        />
        {/* Bottom (+Y) */}
        <div
          style={{
            ...faceStyleBase,
            width: c.w,
            height: c.d,
            marginLeft: -c.w / 2,
            marginTop: -c.d / 2,
            transform: `rotateX(-90deg) translateZ(${c.h / 2}px)`,
            background: 'linear-gradient(135deg, #334155 0%, #0f172a 60%, #020617 100%)',
          }}
        />
      </div>
    );
  };

  const activeCubies = activeTurn
    ? cubies.filter((c) => {
        const coord = activeTurn.move.axis === 'x' ? c.gx : activeTurn.move.axis === 'y' ? c.gy : c.gz;
        return coord === activeTurn.move.slice;
      })
    : [];

  const staticCubies = activeTurn
    ? cubies.filter((c) => {
        const coord = activeTurn.move.axis === 'x' ? c.gx : activeTurn.move.axis === 'y' ? c.gy : c.gz;
        return coord !== activeTurn.move.slice;
      })
    : cubies;

  const activeLayerTransform = activeTurn
    ? activeTurn.move.axis === 'x'
      ? `rotateX(${activeTurn.angle}deg)`
      : activeTurn.move.axis === 'y'
        ? `rotateY(${activeTurn.angle}deg)`
        : `rotateZ(${activeTurn.angle}deg)`
    : 'none';

  return (
    <div
      className="relative w-full h-[340px] sm:h-[380px] flex flex-col items-center justify-center perspective-stage select-none"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPointerTilt(null)}
    >
      {/* Whole Cube Orbit / Tilt Stage */}
      <div
        className={`relative w-[220px] h-[220px] preserve-3d transition-transform duration-300 ease-out ${
          pointerTilt ? '' : 'animate-mirror-cube'
        }`}
        style={
          pointerTilt
            ? { transform: `rotateX(${pointerTilt.rx}deg) rotateY(${pointerTilt.ry}deg)` }
            : undefined
        }
      >
        {/* Stationary 18 (or all 27) Mirror Blocks */}
        <div className="absolute inset-0 preserve-3d">
          {staticCubies.map(renderCubie)}
        </div>

        {/* Active Rotating 9-Block Layer */}
        {activeTurn && (
          <div
            className="absolute inset-0 preserve-3d"
            style={{
              transform: activeLayerTransform,
              transition: 'transform 1.15s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {activeCubies.map(renderCubie)}
          </div>
        )}
      </div>

      {/* Subtle Ground Contact Shadow */}
      <div className="mt-10 w-44 h-3 rounded-full bg-black/70 blur-[3px] pointer-events-none" />
    </div>
  );
};
