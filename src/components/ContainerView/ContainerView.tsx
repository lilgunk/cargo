import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { RotateCcw, Maximize2, Eye, EyeOff, Ruler, Zap, Layers, X } from 'lucide-react';
import type { CargoStore } from '../../hooks/useCargoStore';
import type { PlacedUnit, Vehicle } from '../../types';
import { MAX_UNITS } from '../../algorithm/packCargo';
import { CargoLegend } from '../CargoLegend/CargoLegend';
import { StepBar } from '../StepBar/StepBar';
import { useSettings } from '../../contexts/SettingsContext';
// three.js is loaded only when the planner is opened (keeps the login page light)
const Van3DView = lazy(() => import('../Van3D/Van3DView').then(m => ({ default: m.Van3DView })));
import type { ViewInsets, ViewName } from '../Van3D/vanScene';

const WOOD = '#c9a067';
const PALLET_BASE = 144; // mm

const HIGHLIGHT = '#0052FF';
const DIMMED = '#cbd5e1'; // everything else while one cargo item is highlighted

// ─── SVG constants ────────────────────────────────────────────────────────────
const HOLD_X1 = 165, HOLD_X2 = 455;
const HOLD_Y1 = 70,  HOLD_Y2 = 240;

const TOP_OX = 80, TOP_OY = 15, TOP_W = 330, TOP_H = 140;
const SV_OX = 80, SV_OY = 10, SV_W = 330, SV_H = 130;
const RV_OX = 100, RV_OY = 10, RV_W = 260, RV_H = 130;

function VanSVG({ placed, vehicle }: { placed: PlacedUnit[]; vehicle: Vehicle }) {
  const holdW = HOLD_X2 - HOLD_X1;
  const holdH = HOLD_Y2 - HOLD_Y1;
  const scaleX = holdW / vehicle.length;
  const scaleZ = holdH / vehicle.height;
  const dx = 9, dy = -7;
  const rearWheelX = HOLD_X1 + vehicle.length * 0.72 * scaleX;

  type BoxRect = { svgX: number; svgY: number; w: number; h: number; color: string; srcY: number };
  const boxes: BoxRect[] = placed
    .map((u) => ({
      svgX: HOLD_X1 + u.x * scaleX,
      svgY: HOLD_Y2 - (u.z + u.height) * scaleZ,
      w: u.length * scaleX,
      h: u.height * scaleZ,
      color: u.color,
      srcY: u.y,
    }))
    .sort((a, b) => b.srcY - a.srcY);

  return (
    <svg viewBox="0 0 520 295" className="w-full h-full" style={{ filter: 'drop-shadow(0 4px 16px rgba(0,0,0,0.08))' }}>
      <defs>
        <clipPath id="cargoClip">
          <rect x={HOLD_X1} y={HOLD_Y1 - 4} width={holdW} height={holdH + 4} />
        </clipPath>
        <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#e8edf2" />
        </linearGradient>
        <linearGradient id="cabGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#dde3ea" />
          <stop offset="100%" stopColor="#c8d0da" />
        </linearGradient>
        <pattern id="archHatch" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#cbd5e1" strokeWidth="1.5" />
        </pattern>
      </defs>

      <ellipse cx="255" cy="285" rx="220" ry="5" fill="rgba(0,0,0,0.06)" />
      <rect x={HOLD_X1} y={HOLD_Y1} width={holdW} height={holdH} fill="url(#bodyGrad)" stroke="#b0bcc8" strokeWidth="1.5" />
      <path d={`M ${rearWheelX - 34},${HOLD_Y2} A 34 28 0 0 1 ${rearWheelX + 34},${HOLD_Y2}`} fill="#c8d0da" stroke="#94a3b8" strokeWidth="1.2" />

      {(vehicle.wheelArches ?? []).map((arch, i) => {
        const ax1 = HOLD_X1 + arch.startX * scaleX;
        const ax2 = HOLD_X1 + arch.endX * scaleX;
        const ah = arch.heightFromFloor * scaleZ;
        return (
          <rect key={i} x={ax1} y={HOLD_Y2 - ah} width={ax2 - ax1} height={ah}
            fill="url(#archHatch)" stroke="#94a3b8" strokeWidth="0.8" opacity="0.6" clipPath="url(#cargoClip)" />
        );
      })}

      <g clipPath="url(#cargoClip)">
        {boxes.map((b, i) => (
          <g key={i}>
            <polygon points={`${b.svgX},${b.svgY} ${b.svgX + b.w},${b.svgY} ${b.svgX + b.w + dx},${b.svgY + dy} ${b.svgX + dx},${b.svgY + dy}`}
              fill={b.color} fillOpacity="0.38" stroke={b.color} strokeOpacity="0.55" strokeWidth="0.5" />
            <polygon points={`${b.svgX + b.w},${b.svgY} ${b.svgX + b.w + dx},${b.svgY + dy} ${b.svgX + b.w + dx},${b.svgY + dy + b.h} ${b.svgX + b.w},${b.svgY + b.h}`}
              fill={b.color} fillOpacity="0.28" stroke={b.color} strokeOpacity="0.55" strokeWidth="0.5" />
            <rect x={b.svgX} y={b.svgY} width={b.w} height={b.h}
              fill={b.color} fillOpacity="0.70" stroke={b.color} strokeOpacity="0.85" strokeWidth="0.8" />
          </g>
        ))}
      </g>

      <line x1={HOLD_X2} y1={HOLD_Y1} x2={HOLD_X2} y2={HOLD_Y2} stroke="#8896a5" strokeWidth="1.5" />
      <line x1={HOLD_X1} y1={HOLD_Y1} x2={HOLD_X2} y2={HOLD_Y1} stroke="#8896a5" strokeWidth="1" />
      <line x1={HOLD_X2 - 1} y1={HOLD_Y1 + 12} x2={HOLD_X2 - 1} y2={HOLD_Y2 - 6} stroke="#8896a5" strokeWidth="2.5" strokeLinecap="round" />
      <line x1={HOLD_X2 - 12} y1={(HOLD_Y1 + HOLD_Y2) / 2} x2={HOLD_X2 - 1} y2={(HOLD_Y1 + HOLD_Y2) / 2} stroke="#b0bcc8" strokeWidth="0.8" />
      <line x1={HOLD_X1} y1={HOLD_Y1 + 22} x2={HOLD_X2 - 1} y2={HOLD_Y1 + 22} stroke="#c8d2dc" strokeWidth="1" />

      <path d={`M 28,${HOLD_Y2} L 28,200 Q 30,175 34,155 Q 38,132 50,114 Q 62,96 80,86 L 152,74 L 163,70 L ${HOLD_X1},70 L ${HOLD_X1},${HOLD_Y2} Z`}
        fill="url(#cabGrad)" stroke="#8896a5" strokeWidth="1.5" />
      <path d="M 82,88 Q 96,82 152,75 L 160,74 L 160,96 Q 128,102 95,116 Q 76,124 68,130 Z"
        fill="#bfdbfe" fillOpacity="0.55" stroke="#93c5fd" strokeOpacity="0.6" strokeWidth="0.8" />
      <line x1="163" y1="70" x2="163" y2="74" stroke="#8896a5" strokeWidth="1.5" />
      <path d="M 66,132 L 86,120 L 86,148 L 68,155 Z" fill="#bfdbfe" fillOpacity="0.35" stroke="#94a3b8" strokeWidth="0.6" />
      <path d="M 36,155 L 40,130 L 62,120 L 64,155 Z" fill="#bfdbfe" fillOpacity="0.3" stroke="#94a3b8" strokeWidth="0.6" />
      <line x1="62" y1="116" x2="62" y2={HOLD_Y2} stroke="#94a3b8" strokeWidth="0.8" strokeDasharray="2,2" />
      <rect x="30" y="148" width="18" height="10" rx="2" fill="#fef9c3" stroke="#d4a017" strokeWidth="0.8" fillOpacity="0.85" />
      <rect x="30" y="144" width="18" height="3" rx="1" fill="#fef9c3" fillOpacity="0.6" />
      <rect x="29" y="160" width="16" height="22" rx="1" fill="#94a3b8" fillOpacity="0.4" stroke="#64748b" strokeWidth="0.7" />
      {[163, 167, 171, 175].map(y => (
        <line key={y} x1="29" y1={y} x2="45" y2={y} stroke="#64748b" strokeWidth="0.5" />
      ))}
      <path d="M 26,195 Q 24,215 25,230 L 28,230 L 28,195 Z" fill="#b0bcc8" stroke="#8896a5" strokeWidth="0.8" />
      <rect x="24" y="200" width="6" height="30" rx="2" fill="#94a3b8" stroke="#64748b" strokeWidth="0.7" />
      <rect x="25" y="130" width="10" height="16" rx="2" fill="#dde3ea" stroke="#94a3b8" strokeWidth="0.8" />
      <path d={`M 55,${HOLD_Y2} A 38 32 0 0 1 130,${HOLD_Y2}`} fill="#b8c4d0" stroke="#8896a5" strokeWidth="1.2" />

      {[{ cx: 92, r: 26 }, { cx: rearWheelX, r: 28 }].map(({ cx, r }, wi) => (
        <g key={wi}>
          <circle cx={cx} cy={HOLD_Y2 + r - 4} r={r} fill="#1e293b" stroke="#334155" strokeWidth="1.5" />
          <circle cx={cx} cy={HOLD_Y2 + r - 4} r={r * 0.56} fill="#2d3a4a" stroke="#475569" strokeWidth="1.2" />
          <circle cx={cx} cy={HOLD_Y2 + r - 4} r={r * 0.18} fill="#64748b" />
          {[0, 51, 102, 153, 204, 255, 306].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const cy2 = HOLD_Y2 + r - 4;
            return (
              <line key={deg}
                x1={cx + r * 0.2 * Math.cos(rad)} y1={cy2 + r * 0.2 * Math.sin(rad)}
                x2={cx + r * 0.52 * Math.cos(rad)} y2={cy2 + r * 0.52 * Math.sin(rad)}
                stroke="#475569" strokeWidth="1.4" />
            );
          })}
        </g>
      ))}
    </svg>
  );
}

function TopViewSVG({ placed, vehicle }: { placed: PlacedUnit[]; vehicle: Vehicle }) {
  const { t } = useSettings();
  const scaleX = TOP_W / vehicle.length;
  const scaleY = TOP_H / vehicle.width;
  const arches = vehicle.wheelArches ?? [];

  return (
    <svg viewBox="0 0 460 170" className="w-full h-full max-h-36">
      <defs>
        <clipPath id="topCargoClip">
          <rect x={TOP_OX} y={TOP_OY} width={TOP_W} height={TOP_H} />
        </clipPath>
        <pattern id="topArchHatch" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#94a3b8" strokeWidth="1.2" />
        </pattern>
      </defs>
      <rect x="10" y={TOP_OY} width={TOP_OX - 10 + TOP_W} height={TOP_H} rx="4" className="fill-field stroke-line" strokeWidth="1.2" />
      <rect x="10" y={TOP_OY} width={TOP_OX - 10} height={TOP_H} rx="4" className="fill-line/50 stroke-line" strokeWidth="1" />
      <text x="45" y="88" textAnchor="middle" fontSize="9" className="fill-muted" transform="rotate(-90,45,88)">{t.view_cab}</text>

      <g clipPath="url(#topCargoClip)">
        {placed.map((u, i) => {
          const x = TOP_OX + u.x * scaleX;
          const y = TOP_OY + u.y * scaleY;
          const w = u.length * scaleX;
          const h = u.width * scaleY;
          return (
            <rect key={i} x={x + 0.5} y={y + 0.5} width={Math.max(1, w - 1)} height={Math.max(1, h - 1)}
              fill={u.color} fillOpacity={u.z === 0 ? 0.72 : 0.42} stroke={u.color} strokeOpacity="0.95" strokeWidth="0.8" />
          );
        })}
      </g>

      <g clipPath="url(#topCargoClip)">
        {arches.map((arch, i) => {
          const ax = TOP_OX + arch.startX * scaleX;
          const ax2 = TOP_OX + arch.endX * scaleX;
          const aw = ax2 - ax;
          const intr = arch.intrusionPerSide * scaleY;
          const yBot = TOP_OY + TOP_H;
          const yTop = TOP_OY;
          const leftPath = [`M ${ax},${yTop}`, `L ${ax2},${yTop}`, `L ${ax2},${yTop + intr * 0.3}`, `C ${ax2},${yTop + intr} ${ax},${yTop + intr} ${ax},${yTop + intr * 0.3}`, 'Z'].join(' ');
          const rightPath = [`M ${ax},${yBot}`, `L ${ax2},${yBot}`, `L ${ax2},${yBot - intr * 0.3}`, `C ${ax2},${yBot - intr} ${ax},${yBot - intr} ${ax},${yBot - intr * 0.3}`, 'Z'].join(' ');
          const midX = (ax + ax2) / 2;
          const midY = TOP_OY + TOP_H / 2;
          return (
            <g key={i}>
              <path d={leftPath} fill="#94a3b8" fillOpacity="0.25" stroke="#64748b" strokeWidth="0.8" />
              <path d={leftPath} fill="url(#topArchHatch)" fillOpacity="0.6" />
              <path d={rightPath} fill="#94a3b8" fillOpacity="0.25" stroke="#64748b" strokeWidth="0.8" />
              <path d={rightPath} fill="url(#topArchHatch)" fillOpacity="0.6" />
              {aw > 35 && (
                <text x={midX} y={midY} textAnchor="middle" fontSize="7.5" className="fill-muted">
                  {(vehicle.width - arch.intrusionPerSide * 2).toLocaleString()} mm
                </text>
              )}
            </g>
          );
        })}
      </g>

      <text x={TOP_OX + TOP_W / 2} y="164" textAnchor="middle" fontSize="9" className="fill-muted">
        ← {vehicle.length.toLocaleString()} mm →
      </text>
      <text x="452" y="88" textAnchor="middle" fontSize="9" className="fill-muted" transform="rotate(90,452,88)">
        {vehicle.width.toLocaleString()} mm
      </text>
    </svg>
  );
}

function SideViewSVG({ placed, vehicle }: { placed: PlacedUnit[]; vehicle: Vehicle }) {
  const scaleX = SV_W / vehicle.length;
  const scaleZ = SV_H / vehicle.height;
  const arches = vehicle.wheelArches ?? [];
  const floorY = SV_OY + SV_H;

  return (
    <svg viewBox="0 0 460 155" className="w-full h-full max-h-36">
      <defs>
        <clipPath id="svCargoClip">
          <rect x={SV_OX} y={SV_OY} width={SV_W} height={SV_H} />
        </clipPath>
      </defs>
      <rect x={SV_OX} y={SV_OY} width={SV_W} height={SV_H} className="fill-field stroke-line" strokeWidth="1.2" rx="2" />
      <g clipPath="url(#svCargoClip)">
        {arches.map((arch, i) => {
          const ax = SV_OX + arch.startX * scaleX;
          const ax2 = SV_OX + arch.endX * scaleX;
          const aw = ax2 - ax;
          const ah = arch.heightFromFloor * scaleZ;
          const midX = ax + aw / 2;
          const peakY = floorY - ah;
          const archPath = [
            `M ${ax},${floorY}`,
            `C ${ax + aw * 0.25},${floorY} ${midX - aw * 0.1},${peakY} ${midX},${peakY}`,
            `C ${midX + aw * 0.1},${peakY} ${ax2 - aw * 0.25},${floorY} ${ax2},${floorY}`,
            'Z',
          ].join(' ');
          return (
            <g key={i}>
              <path d={archPath} fill="#cbd5e1" fillOpacity="0.7" stroke="#94a3b8" strokeWidth="0.9" />
              <text x={midX} y={peakY - 3} textAnchor="middle" fontSize="7" className="fill-muted">
                ~{arch.heightFromFloor} mm
              </text>
            </g>
          );
        })}
      </g>
      <g clipPath="url(#svCargoClip)">
        {placed.map((u, i) => {
          const x = SV_OX + u.x * scaleX;
          const y = SV_OY + SV_H - (u.z + u.height) * scaleZ;
          const w = u.length * scaleX;
          const h = u.height * scaleZ;
          const base = u.kind === 'pallet' ? PALLET_BASE * scaleZ : 0;
          return (
            <g key={i}>
              <rect x={x + 0.5} y={y + 0.5} width={Math.max(1, w - 1)} height={Math.max(1, h - 1 - base)}
                fill={u.color} fillOpacity="0.65" stroke={u.color} strokeOpacity="0.9" strokeWidth="0.8" />
              {base > 0 && <rect x={x + 0.5} y={y + h - base} width={Math.max(1, w - 1)} height={base} fill={WOOD} stroke="#8a6a3c" strokeWidth="0.6" />}
            </g>
          );
        })}
      </g>
      <text x={SV_OX + SV_W / 2} y="148" textAnchor="middle" fontSize="9" className="fill-muted">
        ← {vehicle.length.toLocaleString()} mm →
      </text>
      <text x="72" y={SV_OY + SV_H / 2} textAnchor="middle" fontSize="9" className="fill-muted" transform={`rotate(-90,72,${SV_OY + SV_H / 2})`}>
        {vehicle.height.toLocaleString()} mm
      </text>
    </svg>
  );
}

function RearViewSVG({ placed, vehicle }: { placed: PlacedUnit[]; vehicle: Vehicle }) {
  const scaleY = RV_W / vehicle.width;
  const scaleZ = RV_H / vehicle.height;
  const arches = vehicle.wheelArches ?? [];
  const floorY = RV_OY + RV_H;

  return (
    <svg viewBox="0 0 460 155" className="w-full h-full max-h-36">
      <defs>
        <clipPath id="rvCargoClip">
          <rect x={RV_OX} y={RV_OY} width={RV_W} height={RV_H} />
        </clipPath>
      </defs>
      <rect x={RV_OX} y={RV_OY} width={RV_W} height={RV_H} className="fill-field stroke-line" strokeWidth="1.2" rx="2" />
      <g clipPath="url(#rvCargoClip)">
        {arches.map((arch, i) => {
          const archW = arch.intrusionPerSide * scaleY;
          const archH = arch.heightFromFloor * scaleZ;
          const leftX = RV_OX;
          const rightX = RV_OX + RV_W;
          const peakY = floorY - archH;
          const midX = RV_OX + (vehicle.width / 2) * scaleY;
          const k = 0.552;
          const leftArchPath = [`M ${leftX},${floorY}`, `L ${leftX},${peakY}`, `C ${leftX + archW * k},${peakY}`, `${leftX + archW},${floorY - archH * (1 - k)}`, `${leftX + archW},${floorY}`, 'Z'].join(' ');
          const rightArchPath = [`M ${rightX},${floorY}`, `L ${rightX},${peakY}`, `C ${rightX - archW * k},${peakY}`, `${rightX - archW},${floorY - archH * (1 - k)}`, `${rightX - archW},${floorY}`, 'Z'].join(' ');
          const dimY = peakY - 5;
          const lInner = leftX + archW;
          const rInner = rightX - archW;
          return (
            <g key={i}>
              <path d={leftArchPath} fill="#cbd5e1" fillOpacity="0.85" stroke="#94a3b8" strokeWidth="1" />
              <path d={rightArchPath} fill="#cbd5e1" fillOpacity="0.85" stroke="#94a3b8" strokeWidth="1" />
              <line x1={lInner} y1={dimY} x2={rInner} y2={dimY} stroke="#64748b" strokeWidth="0.8" />
              <line x1={lInner} y1={dimY - 3} x2={lInner} y2={dimY + 3} stroke="#64748b" strokeWidth="0.8" />
              <line x1={rInner} y1={dimY - 3} x2={rInner} y2={dimY + 3} stroke="#64748b" strokeWidth="0.8" />
              <text x={midX} y={dimY - 3} textAnchor="middle" fontSize="8" className="fill-muted" fontWeight="500">
                {(vehicle.width - arch.intrusionPerSide * 2).toLocaleString()} mm
              </text>
            </g>
          );
        })}
      </g>
      <g clipPath="url(#rvCargoClip)">
        {placed.map((u, i) => {
          const x = RV_OX + u.y * scaleY;
          const y = RV_OY + RV_H - (u.z + u.height) * scaleZ;
          const w = u.width * scaleY;
          const h = u.height * scaleZ;
          const base = u.kind === 'pallet' ? PALLET_BASE * scaleZ : 0;
          return (
            <g key={i}>
              <rect x={x + 0.5} y={y + 0.5} width={Math.max(1, w - 1)} height={Math.max(1, h - 1 - base)}
                fill={u.color} fillOpacity="0.65" stroke={u.color} strokeOpacity="0.9" strokeWidth="0.8" />
              {base > 0 && <rect x={x + 0.5} y={y + h - base} width={Math.max(1, w - 1)} height={base} fill={WOOD} stroke="#8a6a3c" strokeWidth="0.6" />}
            </g>
          );
        })}
      </g>
      <text x={RV_OX + RV_W / 2} y="148" textAnchor="middle" fontSize="9" className="fill-muted">
        ← {vehicle.width.toLocaleString()} mm →
      </text>
      <text x="86" y={RV_OY + RV_H / 2} textAnchor="middle" fontSize="9" className="fill-muted" transform={`rotate(-90,86,${RV_OY + RV_H / 2})`}>
        {vehicle.height.toLocaleString()} mm
      </text>
    </svg>
  );
}

function PhotoCargoView({ placed, vehicle }: { placed: PlacedUnit[]; vehicle: Vehicle }) {
  const cv = vehicle.cargoView!;
  const holdW = cv.cargoRight - cv.cargoLeft;
  const holdH = cv.cargoFloor - cv.cargoTop;
  const scaleX = holdW / vehicle.length;
  const scaleZ = holdH / vehicle.height;
  const dx = 13, dy = -10;

  type BoxData = { svgX: number; svgY: number; w: number; h: number; color: string; srcY: number };
  const boxes: BoxData[] = placed
    .map((u) => ({
      svgX: cv.cargoLeft + u.x * scaleX,
      svgY: cv.cargoFloor - (u.z + u.height) * scaleZ,
      w: u.length * scaleX,
      h: u.height * scaleZ,
      color: u.color,
      srcY: u.y,
    }))
    .sort((a, b) => b.srcY - a.srcY);

  const cropY = cv.cropY ?? 0;
  const cropH = cv.cropH ?? cv.imgH;

  return (
    <svg viewBox={`0 ${cropY} ${cv.imgW} ${cropH}`} className="w-full h-full max-w-2xl" preserveAspectRatio="xMidYMid meet">
      <image href={cv.src} x="0" y="0" width={cv.imgW} height={cv.imgH} />
      <defs>
        <clipPath id="photoCargoClip">
          <rect x={cv.cargoLeft} y={cv.cargoTop} width={holdW} height={holdH + 4} />
        </clipPath>
      </defs>
      <g clipPath="url(#photoCargoClip)">
        {boxes.map((b, i) => (
          <g key={i}>
            <polygon points={`${b.svgX},${b.svgY} ${b.svgX + b.w},${b.svgY} ${b.svgX + b.w + dx},${b.svgY + dy} ${b.svgX + dx},${b.svgY + dy}`}
              fill={b.color} fillOpacity="0.55" stroke={b.color} strokeOpacity="0.8" strokeWidth="1.5" />
            <polygon points={`${b.svgX + b.w},${b.svgY} ${b.svgX + b.w + dx},${b.svgY + dy} ${b.svgX + b.w + dx},${b.svgY + dy + b.h} ${b.svgX + b.w},${b.svgY + b.h}`}
              fill={b.color} fillOpacity="0.35" stroke={b.color} strokeOpacity="0.8" strokeWidth="1.5" />
            <rect x={b.svgX} y={b.svgY} width={b.w} height={b.h}
              fill={b.color} fillOpacity="0.72" stroke={b.color} strokeOpacity="0.9" strokeWidth="2" />
          </g>
        ))}
      </g>
    </svg>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
type Tab2D = 'top' | 'side' | 'rear';
type MainView = ViewName | 'photo';

export function ContainerView({ store, floatingDesktop = false, insets }: {
  store: CargoStore;
  floatingDesktop?: boolean;
  insets?: ViewInsets;
}) {
  const { vehicle, cargoItems, step, selectedId, loose, showLoose } = store;
  const allPlaced = store.plan?.placed;
  const { t } = useSettings();
  const [tab2d, setTab2d] = useState<Tab2D>('top');
  const [view, setView] = useState<MainView>('persp');
  const [bodyVisible, setBodyVisible] = useState(true);
  const [dimsVisible, setDimsVisible] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [open2d, setOpen2d] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  const loaded = useMemo(
    () => (allPlaced ?? []).slice(0, step)
      .map(u => ((showLoose ? !loose.has(u.step) : selectedId && u.cargoId !== selectedId) ? { ...u, color: DIMMED } : u)),
    [allPlaced, step, selectedId, loose, showLoose],
  );
  const highlightIndex = step > 0 && step < store.placed.length ? step - 1 : null;
  const placed = loaded.map((u, i) => (i === highlightIndex ? { ...u, color: HIGHLIGHT } : u));

  const hasArches = (vehicle.wheelArches?.length ?? 0) > 0;
  const hasPallets = loaded.some(u => u.kind === 'pallet');
  const hasNoStack = loaded.some(u => u.stackable === false);

  const views: { id: MainView; label: string }[] = [
    { id: 'persp', label: '3D' },
    { id: 'side', label: t.view_side_short },
    { id: 'rear', label: t.view_rear_short },
    { id: 'top', label: t.view_top_short },
    ...(vehicle.cargoView ? [{ id: 'photo' as const, label: t.view_photo }] : []),
  ];
  const projViews: { id: Tab2D; label: string }[] = [
    { id: 'top', label: t.view_top },
    { id: 'side', label: t.view_side },
    { id: 'rear', label: t.view_rear },
  ];

  const iconBtn =
    'w-7 h-7 xl:w-8 xl:h-8 rounded-[9px] flex items-center justify-center text-muted hover:text-ink hover:bg-field transition-colors flex-shrink-0';
  const is3d = view !== 'photo';
  const hasStepBar = store.placed.length > 0;
  const hasLegend = cargoItems.length > 0;

  // Floating safe-zone horizontal alignment between left and right desktop panels
  const safeZonePos = floatingDesktop
    ? 'lg:left-[324px] lg:right-[284px] xl:left-[376px] xl:right-[328px]'
    : 'lg:inset-x-4';

  const viewControls = (
    <div className="bg-panel rounded-control shadow-panel p-1 flex flex-wrap xl:flex-nowrap items-center justify-center gap-1 max-w-full">
      <div className="flex items-center gap-0.5" role="tablist" aria-label={t.view_title}>
        {views.map(v => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={view === v.id}
            onClick={() => setView(v.id)}
            className={`h-8 px-2 xl:px-3 rounded-[9px] text-[13px] font-semibold transition-colors whitespace-nowrap ${
              view === v.id
                ? 'bg-accent text-white'
                : 'text-muted hover:text-ink hover:bg-field'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <span className="hidden xl:block w-px h-5 bg-line mx-0.5 flex-shrink-0" aria-hidden="true" />

      <div className="flex items-center gap-0.5">
        {is3d && (
          <>
            <button type="button" className={iconBtn} onClick={() => setResetKey(k => k + 1)} title={t.view_reset} aria-label={t.view_reset}>
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              className={`${iconBtn} ${!bodyVisible ? 'bg-accent-soft text-accent' : ''}`}
              onClick={() => setBodyVisible(b => !b)}
              title={bodyVisible ? t.view_hide_body : t.view_show_body}
              aria-label={t.view_hide_body}
              aria-pressed={!bodyVisible}
            >
              {bodyVisible ? <Eye size={15} /> : <EyeOff size={15} />}
            </button>
            <button
              type="button"
              className={`${iconBtn} ${dimsVisible ? 'bg-accent-soft text-accent' : ''}`}
              onClick={() => setDimsVisible(d => !d)}
              title={t.view_dims}
              aria-label={t.view_dims}
              aria-pressed={dimsVisible}
            >
              <Ruler size={15} />
            </button>
          </>
        )}

        <button
          type="button"
          className={`${iconBtn} ${open2d ? 'bg-accent-soft text-accent' : ''}`}
          onClick={() => setOpen2d(o => !o)}
          title={open2d ? t.view_2d_hide : t.view_2d_show}
          aria-label={t.view_2d_title}
          aria-expanded={open2d}
        >
          <Layers size={15} />
        </button>

        {document.fullscreenEnabled && (
          <button
            type="button"
            className={iconBtn}
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen();
              else void frame.current?.requestFullscreen();
            }}
            title={t.view_fullscreen}
            aria-label={t.view_fullscreen}
          >
            <Maximize2 size={15} />
          </button>
        )}
      </div>
    </div>
  );

  const projectionsPanel = open2d && (
    <div className="bg-panel rounded-panel shadow-float p-3.5 w-full max-w-[660px]">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[14px] font-bold text-ink mr-1">{t.view_2d_title}</span>
          {projViews.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab2d(id)}
              aria-pressed={tab2d === id}
              className={`px-2.5 py-1 rounded-lg text-[13px] font-semibold transition-colors ${
                tab2d === id ? 'bg-accent-soft text-accent' : 'text-muted hover:text-ink hover:bg-field'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setOpen2d(false)}
          aria-label={t.common_close}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-ink hover:bg-field"
        >
          <X size={15} />
        </button>
      </div>
      <div className="h-36">
        {tab2d === 'top' && <TopViewSVG placed={placed} vehicle={vehicle} />}
        {tab2d === 'side' && <SideViewSVG placed={placed} vehicle={vehicle} />}
        {tab2d === 'rear' && <RearViewSVG placed={placed} vehicle={vehicle} />}
      </div>
    </div>
  );

  const emptyOrReadyCard = !store.plan && (
    <div className="bg-panel rounded-panel shadow-panel px-4 py-3 flex items-center justify-between gap-4 w-full max-w-[520px]">
      <div className="min-w-0">
        <div className="text-[15px] font-bold text-ink leading-snug">
          {cargoItems.length === 0 ? t.view_empty_title : t.view_ready_title.replace('{n}', String(store.totalItems))}
        </div>
        <div className="text-[13px] text-muted mt-0.5 leading-snug">
          {cargoItems.length === 0 ? t.view_empty_sub : t.view_ready_sub}
        </div>
      </div>
      {cargoItems.length > 0 && (
        <button
          type="button"
          onClick={() => void store.optimize()}
          disabled={store.optimizing || store.totalItems > MAX_UNITS}
          className="ns-btn-primary h-10 px-4 text-[14px] flex-shrink-0"
        >
          <Zap size={15} />
          {store.optimizing ? t.right_optimizing : t.right_optimize}
        </button>
      )}
    </div>
  );

  return (
    <div
      className={
        floatingDesktop
          ? 'w-full flex flex-col lg:absolute lg:inset-0 bg-scene lg:overflow-hidden min-w-0'
          : 'relative flex-1 flex flex-col bg-scene overflow-hidden min-w-0'
      }
    >
      {/* Mobile / tablet toolbar sits cleanly above the 3D scene (never overlays van) */}
      <div className="lg:hidden px-3 pt-3 pb-2 bg-scene flex justify-center">
        {viewControls}
      </div>

      {/* Desktop top-center floating view group */}
      <div className={`hidden lg:flex absolute top-4 ${safeZonePos} z-20 justify-center pointer-events-none`}>
        <div className="pointer-events-auto">{viewControls}</div>
      </div>

      {/* Seamless 3D / Photo viewport — matches vanScene.ts background with zero seam */}
      <div
        ref={frame}
        className={
          floatingDesktop
            ? 'relative w-full h-[38vh] min-h-[260px] max-h-[390px] lg:h-full lg:max-h-none lg:flex-1 flex items-center justify-center bg-scene overflow-hidden'
            : 'relative flex-1 min-h-[280px] flex items-center justify-center bg-scene overflow-hidden'
        }
      >
        {is3d ? (
          <Suspense fallback={<div className="w-full h-full bg-scene animate-pulse" />}>
            <Van3DView
              vehicle={vehicle}
              placed={loaded}
              highlightIndex={highlightIndex}
              view={view}
              bodyVisible={bodyVisible}
              dimsVisible={dimsVisible}
              resetKey={resetKey}
              insets={insets}
              fallback={
                vehicle.cargoView
                  ? <PhotoCargoView placed={placed} vehicle={vehicle} />
                  : <VanSVG placed={placed} vehicle={vehicle} />
              }
            />
          </Suspense>
        ) : (
          <div className="w-full h-full flex items-center justify-center px-6 py-16">
            <PhotoCargoView placed={placed} vehicle={vehicle} />
          </div>
        )}
      </div>

      {/* Bottom dock: floating center on desktop, normal flow right below 3D scene on mobile/tablet */}
      <div
        className={`flex flex-col items-center gap-2 px-3 pt-2 pb-1 bg-page lg:bg-transparent lg:px-0 lg:pt-0 lg:pb-0 lg:absolute lg:bottom-4 ${safeZonePos} lg:z-20 lg:pointer-events-none`}
      >
        {projectionsPanel && <div className="w-full flex justify-center lg:pointer-events-auto">{projectionsPanel}</div>}
        {emptyOrReadyCard && <div className="w-full flex justify-center lg:pointer-events-auto">{emptyOrReadyCard}</div>}

        {(hasStepBar || hasLegend) && (
          <div className="w-full max-w-[660px] bg-panel rounded-panel shadow-panel lg:pointer-events-auto">
            {hasStepBar && <StepBar store={store} />}
            {hasLegend && (
              <CargoLegend
                store={store}
                current={highlightIndex !== null}
                pallets={hasPallets}
                noStack={hasNoStack}
                arches={hasArches}
                className={hasStepBar ? 'border-t border-line/60' : ''}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
