import { useId } from 'react';
import type { CSSProperties } from 'react';
import { bootBlue, bootNavy, swoosh, text, vanNavy, vanOrange, vanRed, vanWhite } from './paths';
import { COLORS, VIEWBOX } from './brand';
import { BODY_PIVOT, BOOT_PIVOT, BOX_CENTER, HINGE_X, sceneAt, type SceneState } from './timeline';

/** Tyre caps below the body line. They never move, so the tyres stay on the ground while the body shakes. */
const WHEELS = [
  { cx: 131, cy: 530, r: 74, top: 470 },
  { cx: 341, cy: 543, r: 70, top: 516 },
];
const wheelCap = (w: (typeof WHEELS)[number]) => {
  const hw = Math.sqrt(w.r * w.r - (w.top - w.cy) ** 2);
  return `M ${w.cx + hw} ${w.top} A ${w.r} ${w.r} 0 ${w.top < w.cy ? 1 : 0} 1 ${w.cx - hw} ${w.top} Z`;
};
const WHEEL_CAPS = WHEELS.map(wheelCap).join(' ');

const NAVY_STROKE = { stroke: COLORS.navy, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

type Props = { frame: number; showWord?: boolean; className?: string; style?: CSSProperties; title?: string };

/**
 * The whole scene for one frame. Pure: same frame → same picture.
 * Used both by the in-app component and by the video render.
 */
export function NaStykKickScene({ frame, showWord = true, className, style, title = 'NaStyk' }: Props) {
  const st = sceneAt(frame);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const capsId = `nsk-caps-${uid}`;
  const bodyClipId = `nsk-body-${uid}`;

  const vanArt = (
    <>
      <path d={vanNavy} fill={COLORS.navy} />
      <path d={vanWhite} fill={COLORS.white} />
      <path d={vanOrange} fill={COLORS.orange} />
      <path d={vanRed} fill={COLORS.red} />
    </>
  );
  const door = <Door closed={st.door} />;
  const ghostStates = st.ghosts ? [sceneAt(frame - 3), sceneAt(frame - 2), sceneAt(frame - 1)] : [];

  return (
    <svg
      className={className}
      style={style}
      viewBox={`${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.width} ${VIEWBOX.height}`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={st.word > 0.5 ? `${title} — Weszło.` : title}
    >
      <defs>
        <clipPath id={capsId}>
          <path d={WHEEL_CAPS} />
        </clipPath>
        {/* Everything except the tyre caps (even-odd hole). */}
        <clipPath id={bodyClipId}>
          <path d={`M -200 -300 H 2200 V 1100 H -200 Z ${WHEEL_CAPS}`} clipRule="evenodd" />
        </clipPath>
      </defs>

      {/* The whole van: drives off at the end. */}
      <g transform={`translate(${st.vanX} 0)`}>
      {/* Body, cargo and door: rock and shake on the suspension. */}
      <g clipPath={`url(#${bodyClipId})`}>
        <g transform={`translate(${st.bodyX} ${st.bodyY}) rotate(${st.bodyAngle} ${BODY_PIVOT.x} ${BODY_PIVOT.y})`}>
          {vanArt}
          {!st.doorInFront && door}
          <g transform={`translate(${st.boxX} 0) rotate(${st.boxAngle} ${BOX_CENTER.x} ${BOX_CENTER.y})`}>
            <Box dent={st.dent} impact={st.impact} />
          </g>
          {st.doorInFront && (
            <>
              <rect x={440} y={150} width={HINGE_X + 3 - 440} height={350} rx={8} fill={COLORS.navy} />
              {door}
            </>
          )}
        </g>
      </g>

      {/* Tyres stay planted while the body shakes. */}
      <g clipPath={`url(#${capsId})`}>{vanArt}</g>
      <SpeedLines opacity={st.speedLines} />
      </g>

      <Dust progress={st.driveDust} clouds={DRIVE_DUST} />

      <Dust progress={st.dust} clouds={SLAM_DUST} />
      <ShakeMarks opacity={st.shakeMarks} frame={frame} />

      <path d={swoosh} fill={COLORS.navy} opacity={st.swoosh} />

      {ghostStates.map((g, i) => (
        <g key={i} opacity={[0.08, 0.15, 0.27][i]}>
          <Boot st={g} />
        </g>
      ))}
      <Boot st={st} />

      {/* Wordmark on top: the wind-up may swing the leg behind the N, the name stays readable. */}
      <path d={text} fill={COLORS.navy} />

      <Burst cx={612} cy={44} rx={112} ry={84} rotate={-10} fill={COLORS.white} textFill={COLORS.navy}
        label="ŁUP!" fontSize={78} {...st.lup} />
      <Burst cx={300} cy={22} rx={150} ry={74} rotate={5} fill={COLORS.blue} textFill={COLORS.white}
        label="TRZASK!" fontSize={66} {...st.trzask} />

      {showWord && (
        <text
          x={1427}
          y={688}
          textAnchor="middle"
          fontFamily='"Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif'
          fontSize={84}
          fontWeight={500}
          fill={COLORS.navy}
          opacity={st.word}
          transform={`translate(0 ${(1 - st.word) * 14})`}
        >
          Weszło.
        </text>
      )}
    </svg>
  );
}

function Boot({ st }: { st: SceneState }) {
  return (
    <g transform={`translate(${st.bootX} ${st.bootY}) rotate(${st.bootAngle} ${BOOT_PIVOT.x} ${BOOT_PIVOT.y})`}>
      <path d={bootNavy} fill={COLORS.navy} />
      <path d={bootBlue} fill={COLORS.blue} />
    </g>
  );
}

/** The last box, redrawn from the logo so it can move and dent. */
function Box({ dent, impact }: { dent: number; impact: number }) {
  const d = dent * 16; // dent depth at the toe, px
  const front = [
    'M 382 312',
    `L ${524 - 3 * dent} ${334 + 2 * dent}`,
    'L 525.4 362',
    `Q ${527.1 - 2 * d} 420 528.8 478`,
    'L 530 498',
    'L 380 494',
    'Z',
  ].join(' ');
  const lid = `M 382 312 L 400 298 L 464 288 L ${536 - 6 * dent} ${304 + 3 * dent} L ${524 - 3 * dent} ${334 + 2 * dent} Z`;
  return (
    <g>
      <path d={front} fill={COLORS.orange} strokeWidth={13} {...NAVY_STROKE} />
      <path d={lid} fill={COLORS.orange} strokeWidth={13} {...NAVY_STROKE} />
      {impact > 0 && (
        <g opacity={impact} strokeWidth={9} {...NAVY_STROKE} transform={`translate(${-d} 0)`}>
          <line x1={512} y1={402} x2={470} y2={346} />
          <line x1={510} y1={413} x2={428} y2={384} />
          <line x1={510} y1={428} x2={432} y2={454} />
          <line x1={513} y1={438} x2={472} y2={480} />
        </g>
      )}
    </g>
  );
}

/* ---------- rear door ---------- */

type Pt = [number, number];

/**
 * Door as a quad between the hinge edge (x = HINGE_X) and the free edge.
 * closed = 0: open as in the logo (inner side, free edge to the right, nearer → taller);
 * closed = 0.5: edge-on; closed = 1: covers the cargo opening (outer side).
 */
function doorGeometry(closed: number) {
  const phi = closed * Math.PI;
  const c = Math.cos(phi);
  const near = Math.sin(phi); // free edge comes towards the viewer mid-swing
  const F = HINGE_X + (c >= 0 ? 90 : 220) * c;
  const lerp = (a: number, b: number) => a + (b - a) * closed;
  return {
    outer: F < HINGE_X,
    map: ([u, v]: Pt): Pt => {
      const topH = lerp(116, 147);
      const botH = lerp(500, 503);
      const topF = lerp(78, 147) - 34 * near;
      const botF = lerp(510, 503) + 16 * near;
      const top = topH + (topF - topH) * u;
      const bot = botH + (botF - botH) * u;
      return [HINGE_X + (F - HINGE_X) * u, top + (bot - top) * v];
    },
  };
}

const poly = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + ' Z';
const line = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

function Door({ closed }: { closed: number }) {
  const { outer, map } = doorGeometry(closed);
  const rect = (u0: number, v0: number, u1: number, v1: number) =>
    [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => map(p as Pt));
  const shape = rect(0, 0, 1, 1);

  if (!outer) {
    // Inner side, as in the logo: white panel, thick outline, one panel line.
    return (
      <g>
        <path d={poly(shape)} fill={COLORS.white} strokeWidth={16} {...NAVY_STROKE} />
        <path d={line([[0.12, 0.12], [0.58, 0.085], [0.56, 0.46]].map((p) => map(p as Pt)))}
          fill="none" strokeWidth={9} {...NAVY_STROKE} />
      </g>
    );
  }

  // Outer side: window, crease, handle and a Polish plate.
  const plate = rect(0.24, 0.79, 0.76, 0.89);
  // u grows towards the free edge, which is on the viewer's LEFT when the door is shut:
  // take the plate's corners from the left so the text reads correctly.
  const p00 = map([0.76, 0.79]);
  const p10 = map([0.24, 0.79]);
  const p01 = map([0.76, 0.89]);
  // Plate text lives in a 100 × 20 box mapped onto the plate quad (affine is close enough).
  const m = [(p10[0] - p00[0]) / 100, (p10[1] - p00[1]) / 100, (p01[0] - p00[0]) / 20, (p01[1] - p00[1]) / 20, p00[0], p00[1]];
  return (
    <g>
      <path d={poly(shape)} fill={COLORS.white} strokeWidth={16} {...NAVY_STROKE} />
      <path d={poly(rect(0.1, 0.07, 0.9, 0.36))} fill={COLORS.white} strokeWidth={12} {...NAVY_STROKE} />
      <path d={line([map([0.2, 0.3]), map([0.4, 0.13])])} fill="none" strokeWidth={6} {...NAVY_STROKE} opacity={0.35} />
      <path d={line([map([0.06, 0.6]), map([0.94, 0.6])])} fill="none" strokeWidth={7} {...NAVY_STROKE} />
      <path d={poly(rect(0.8, 0.45, 0.92, 0.5))} fill={COLORS.navy} strokeWidth={6} {...NAVY_STROKE} />
      <path d={poly(plate)} fill={COLORS.white} strokeWidth={6} {...NAVY_STROKE} />
      <g transform={`matrix(${m.map((n) => n.toFixed(4)).join(' ')})`}>
        <rect x={0} y={0} width={11} height={20} fill={COLORS.blue} />
        <text x={56} y={15.5} textAnchor="middle" fontSize={15} fontWeight={800} fill={COLORS.navy}
          fontFamily='"Arial Narrow", "Segoe UI", system-ui, sans-serif' letterSpacing={1}>
          NA 5TYK
        </text>
      </g>
    </g>
  );
}

/* ---------- comic extras ---------- */

function starburst(cx: number, cy: number, rx: number, ry: number, spikes = 12) {
  const pts: Pt[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = (Math.PI * i) / spikes;
    const k = i % 2 === 0 ? 1 - ((i * 7) % 5) * 0.035 : 0.68 + ((i * 3) % 4) * 0.03;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return poly(pts);
}

function Burst({ cx, cy, rx, ry, rotate, fill, textFill, label, fontSize, scale, opacity }: {
  cx: number; cy: number; rx: number; ry: number; rotate: number; fill: string; textFill: string;
  label: string; fontSize: number; scale: number; opacity: number;
}) {
  if (opacity <= 0 || scale <= 0) return null;
  return (
    <g opacity={opacity} transform={`translate(${cx} ${cy}) rotate(${rotate}) scale(${scale})`}>
      <path d={starburst(0, 0, rx, ry)} fill={fill} strokeWidth={9} {...NAVY_STROKE} />
      <text x={0} y={fontSize * 0.35} textAnchor="middle" fontSize={fontSize} fontWeight={900} fontStyle="italic"
        fill={textFill} stroke={COLORS.navy} strokeWidth={textFill === COLORS.white ? 6 : 0} paintOrder="stroke"
        fontFamily='"Arial Black", Impact, "Segoe UI Black", system-ui, sans-serif'>
        {label}
      </text>
    </g>
  );
}

type Cloud = { x: number; y: number; dx: number; dy: number; s: number };
/** Dust from under the van when the door slams. */
const SLAM_DUST: Cloud[] = [
  { x: 470, y: 586, dx: 70, dy: -16, s: 1.1 },
  { x: 236, y: 598, dx: 4, dy: -20, s: 0.8 },
  { x: 34, y: 588, dx: -56, dy: -12, s: 1 },
];
/** Dust left behind on the road when the van drives off. */
const DRIVE_DUST: Cloud[] = [
  { x: 520, y: 590, dx: 40, dy: -24, s: 1.3 },
  { x: 380, y: 596, dx: 10, dy: -30, s: 1.1 },
  { x: 220, y: 600, dx: -20, dy: -22, s: 0.9 },
  { x: 600, y: 584, dx: 70, dy: -10, s: 0.8 },
];

/** Little dust clouds that grow, drift and fade as `progress` goes 0 → 1. */
function Dust({ progress, clouds }: { progress: number; clouds: Cloud[] }) {
  if (progress <= 0 || progress >= 1) return null;
  const e = 1 - Math.pow(1 - progress, 2);
  return (
    <g opacity={1 - progress * progress} fill={COLORS.white} strokeWidth={7} {...NAVY_STROKE}>
      {clouds.map((c, i) => {
        const k = c.s * (0.5 + 0.8 * e);
        return (
          <g key={i} transform={`translate(${c.x + c.dx * e} ${c.y + c.dy * e}) scale(${k})`}>
            <circle cx={-22} cy={4} r={16} />
            <circle cx={22} cy={4} r={15} />
            <circle cx={0} cy={-8} r={22} />
          </g>
        );
      })}
    </g>
  );
}

/** Speed lines trailing behind the van (they move with it). */
function SpeedLines({ opacity }: { opacity: number }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity} fill="none" strokeWidth={10} {...NAVY_STROKE}>
      <path d="M 560 190 H 700" />
      <path d="M 590 300 H 780" />
      <path d="M 560 420 H 720" />
      <path d="M 600 520 H 690" />
    </g>
  );
}

/** Comic "vibration" ticks around the van while it shakes. */
function ShakeMarks({ opacity, frame }: { opacity: number; frame: number }) {
  if (opacity <= 0) return null;
  const j = frame % 4 < 2 ? 0 : 4; // jitter
  return (
    <g opacity={opacity} fill="none" strokeWidth={9} {...NAVY_STROKE}>
      <path d={`M ${492 + j} 70 L ${520 + j} 50`} />
      <path d={`M ${500 + j} 104 L ${536 + j} 96`} />
      <path d={`M ${70 - j} 92 L ${50 - j} 70`} />
      <path d={`M ${46 - j} 132 L ${18 - j} 122`} />
    </g>
  );
}
