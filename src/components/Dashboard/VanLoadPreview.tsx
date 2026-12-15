import { useId } from 'react';
import type { PlacedUnit, Vehicle } from '../../types';

const PALLET_BASE = 144; // mm
const WOOD = '#D09F62';

/**
 * Rich editorial cutaway illustration of the selected van containing ONLY REAL placed cargo
 * from the active plan (exact coordinates, dimensions, and colours — strictly clipped &
 * clamped inside the cargo hold for all 3 catalog vehicles).
 */
export function VanLoadPreview({ vehicle, placed }: { vehicle: Vehicle; placed: PlacedUnit[] }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const holdClipId = `ns-hold-${uid}`;

  const isCompact = vehicle.height < 1550; // Furgon S vs Sprinter L2H2/L3H2
  const floorY = 154;
  const holdH = Math.round(94 + Math.min(34, Math.max(0, ((vehicle.height - 1200) / 750) * 34)));
  const rawHoldW = Math.round(holdH * (vehicle.length / Math.max(1, vehicle.height)) * 1.08);
  const holdW = Math.min(286, Math.max(166, rawHoldW));

  const cabLen = isCompact ? 76 : 90;
  const rearOverhang = isCompact ? 16 : 22;
  const totalW = cabLen + holdW + rearOverhang;
  const noseX = Math.round((460 - totalW) / 2);

  const holdX = noseX + cabLen;
  const holdY = floorY - holdH;
  const bodyRight = holdX + holdW + rearOverhang;
  const roofY = holdY - (isCompact ? 9 : 11);
  const cabRoofY = isCompact ? roofY + 3 : roofY + 11;
  const hoodY = isCompact ? floorY - 40 : floorY - 46;
  const aPillarX = holdX - 6;

  const frontWheelX = noseX + Math.round(cabLen * 0.52);
  const rearWheelX = holdX + Math.round(holdW * (isCompact ? 0.66 : 0.72));
  const wheelY = floorY + 2;
  const wheelR = isCompact ? 18 : 20;

  const sx = holdW / vehicle.length;
  const sz = holdH / vehicle.height;

  // Painter's order: far wall (smaller y) -> floor -> front
  const units = [...placed].sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  const arches = vehicle.wheelArches ?? [];

  return (
    <svg viewBox="0 0 460 194" className="w-full h-full max-h-[178px]" fill="none" role="img" aria-label={vehicle.name}>
      <defs>
        <clipPath id={holdClipId}>
          <rect x={holdX} y={holdY} width={holdW} height={holdH} rx="2" />
        </clipPath>
      </defs>

      {/* Soft ground shadow under chassis & tires */}
      <ellipse
        cx={noseX + totalW / 2}
        cy={wheelY + wheelR + 4}
        rx={Math.round(totalW * 0.53)}
        ry="5.5"
        className="fill-[#000D38]/12 dark:fill-black/50"
      />

      {/* Main outer van shell (crisp white high-roof body with #000D38 outline) */}
      <path
        d={[
          `M ${noseX + 4} ${floorY - 4}`,
          `L ${noseX + 3} ${hoodY + 12}`,
          `Q ${noseX + 4} ${hoodY + 1} ${noseX + 14} ${hoodY - 3}`,
          `L ${noseX + 34} ${hoodY - 12}`,
          `L ${noseX + 58} ${cabRoofY + 3}`,
          `Q ${noseX + 64} ${cabRoofY} ${aPillarX} ${cabRoofY}`,
          `Q ${holdX - 1} ${roofY} ${holdX + 8} ${roofY}`,
          `L ${bodyRight - 8} ${roofY}`,
          `Q ${bodyRight} ${roofY} ${bodyRight} ${roofY + 8}`,
          `L ${bodyRight} ${floorY - 4}`,
          `Z`,
        ].join(' ')}
        className="fill-white dark:fill-[#EAF1FF] stroke-[#000D38]"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Subtle lower-body shading strip along cab & rear quarter */}
      <path
        d={`M ${noseX + 4} ${floorY - 24} L ${bodyRight - 1} ${floorY - 24} L ${bodyRight - 1} ${floorY - 4} L ${noseX + 4} ${floorY - 4} Z`}
        fill="#DCE6FA"
        fillOpacity="0.65"
      />

      {/* Dark lower bumper skirt & rocker panel molding */}
      <path
        d={`M ${noseX + 1} ${floorY - 12} L ${bodyRight + 2} ${floorY - 12} Q ${bodyRight + 4} ${floorY - 12} ${bodyRight + 4} ${floorY - 8} L ${bodyRight + 3} ${floorY + 2} Q ${bodyRight + 3} ${floorY + 5} ${bodyRight - 2} ${floorY + 5} L ${noseX + 3} ${floorY + 5} Q ${noseX - 1} ${floorY + 5} ${noseX - 1} ${floorY} L ${noseX - 1} ${floorY - 8} Q ${noseX - 1} ${floorY - 12} ${noseX + 1} ${floorY - 12} Z`}
        fill="#1E2949"
        stroke="#000D38"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Dark grille slats on nose */}
      <rect
        x={noseX + 3}
        y={hoodY + 13}
        width="10"
        height={Math.max(10, floorY - hoodY - 28)}
        rx="2"
        fill="#273459"
        stroke="#000D38"
        strokeWidth="1.2"
      />

      {/* Front headlight + amber turn indicator */}
      <path
        d={`M ${noseX + 5} ${hoodY + 2} L ${noseX + 20} ${hoodY - 1} L ${noseX + 18} ${hoodY + 10} L ${noseX + 4} ${hoodY + 10} Z`}
        fill="#E8F1FF"
        stroke="#000D38"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <rect x={noseX + 13} y={hoodY + 5} width="4.5" height="4" rx="1" fill="#F2B76F" />

      {/* Cab windshield & driver side door window */}
      <path
        d={`M ${noseX + 36} ${hoodY - 12} L ${noseX + 58} ${cabRoofY + 6} L ${noseX + 64} ${cabRoofY + 6} L ${noseX + 48} ${hoodY - 10} Z`}
        fill="#9BBDF9"
        stroke="#000D38"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d={`M ${noseX + 49} ${hoodY - 10} L ${noseX + 64} ${cabRoofY + 6} L ${aPillarX - 4} ${cabRoofY + 6} L ${aPillarX - 4} ${hoodY - 6} Q ${noseX + 55} ${hoodY - 6} ${noseX + 49} ${hoodY - 10} Z`}
        fill="#CFE0FF"
        stroke="#000D38"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Diagonal glass sheen inside cab window */}
      <path
        d={`M ${noseX + 62} ${cabRoofY + 10} L ${noseX + 70} ${cabRoofY + 10} L ${noseX + 58} ${hoodY - 8} L ${noseX + 52} ${hoodY - 8} Z`}
        fill="#FFFFFF"
        fillOpacity="0.55"
      />

      {/* Cab door vertical shut-line, crease & handle */}
      <path
        d={`M ${aPillarX - 1} ${cabRoofY + 3} L ${aPillarX - 1} ${floorY - 12}`}
        stroke="#000D38"
        strokeWidth="1.5"
      />
      <path
        d={`M ${noseX + 44} ${hoodY - 7} L ${noseX + 44} ${floorY - 16}`}
        stroke="#7D93C4"
        strokeWidth="1.1"
      />
      <rect x={aPillarX - 13} y={hoodY + 6} width="8" height="3" rx="1.5" fill="#1E2949" />

      {/* Side mirror */}
      <rect
        x={noseX + 42}
        y={hoodY - 16}
        width="6.5"
        height="11"
        rx="2"
        fill="#1E2949"
        stroke="#000D38"
        strokeWidth="1.3"
      />

      {/* Horizontal beltline crease across cab */}
      <line
        x1={noseX + 20}
        y1={hoodY + 1}
        x2={holdX - 2}
        y2={hoodY + 1}
        stroke="#A4B7DE"
        strokeWidth="1.2"
      />

      {/* Cutaway cargo bay wall */}
      <rect
        x={holdX}
        y={holdY}
        width={holdW}
        height={holdH}
        rx="2"
        className="fill-[#DFE8FA] dark:fill-[#162247] stroke-[#000D38]"
        strokeWidth="2"
      />

      {/* Subtle inner ceiling & front-bulkhead depth shadow inside the cargo bay */}
      <g clipPath={`url(#${holdClipId})`}>
        <rect x={holdX} y={holdY} width={holdW} height="6" className="fill-[#000D38]/8 dark:fill-black/25" />
        <rect x={holdX} y={holdY} width="7" height={holdH} className="fill-[#000D38]/8 dark:fill-black/25" />
        <rect x={holdX} y={holdY + holdH - 4} width={holdW} height="4" fill="#9FB0D4" fillOpacity="0.45" />

        {/* Wheel arches inside the cargo hold */}
        {arches.map((a, idx) => {
          const sx0 = Math.max(0, Math.min(vehicle.length, a.startX));
          const sx1 = Math.max(sx0, Math.min(vehicle.length, a.endX));
          const ax = holdX + sx0 * sx;
          const aw = (sx1 - sx0) * sx;
          const ah = Math.min(holdH, a.heightFromFloor * sz);
          return (
            <rect
              key={idx}
              x={ax}
              y={holdY + holdH - ah}
              width={aw}
              height={ah}
              rx="5"
              fill="#F2B76F"
              fillOpacity="0.34"
              stroke="#B87A2B"
              strokeWidth="1"
              strokeDasharray="3 2"
            />
          );
        })}

        {/* REAL placed cargo units — strictly clamped within [0..length] x [0..height] */}
        {units.map((u, idx) => {
          const cx = Math.max(0, Math.min(vehicle.length, u.x));
          const cz = Math.max(0, Math.min(vehicle.height, u.z));
          const cw = Math.max(0, Math.min(vehicle.length - cx, u.length));
          const ch = Math.max(0, Math.min(vehicle.height - cz, u.height));
          if (cw <= 0 || ch <= 0) return null;

          const x = holdX + cx * sx + 0.5;
          const w = Math.max(2, cw * sx - 1);
          const h = Math.max(2, ch * sz - 1);
          const y = Math.max(holdY + 0.5, holdY + holdH - (cz + ch) * sz + 0.5);
          const base = u.kind === 'pallet' ? Math.min(h * 0.32, Math.max(4, PALLET_BASE * sz)) : 0;
          const bodyH = Math.max(1.5, h - base);
          const sideShadeW = Math.min(Math.max(1.5, w * 0.14), 4.5);

          return (
            <g key={`${u.cargoId}-${idx}`}>
              {/* Main box face */}
              <rect
                x={x}
                y={y}
                width={w}
                height={bodyH}
                rx="1"
                fill={u.color}
                fillOpacity="0.96"
              />
              {/* Subtle right-side depth shadow (stays strictly inside box bounds) */}
              {w > 5 && (
                <rect
                  x={x + w - sideShadeW}
                  y={y}
                  width={sideShadeW}
                  height={bodyH}
                  fill="#000D38"
                  fillOpacity="0.16"
                />
              )}
              {/* Top rim highlight */}
              {bodyH > 5 && (
                <rect
                  x={x + 0.5}
                  y={y + 0.5}
                  width={Math.max(0, w - 1)}
                  height="1.6"
                  fill="#FFFFFF"
                  fillOpacity="0.28"
                />
              )}
              {/* Packing tape tab on non-pallet cartons */}
              {u.kind !== 'pallet' && w > 10 && bodyH > 9 && (
                <rect
                  x={x + (w - sideShadeW) / 2 - Math.min(3.5, w * 0.12)}
                  y={y + 0.5}
                  width={Math.min(7, w * 0.24)}
                  height={Math.min(4.5, bodyH * 0.28)}
                  fill="#F7DFBE"
                  fillOpacity="0.72"
                />
              )}
              {/* Crisp box contour */}
              <rect
                x={x}
                y={y}
                width={w}
                height={bodyH}
                rx="1"
                stroke="#000D38"
                strokeOpacity="0.6"
                strokeWidth="0.95"
              />
              {/* EUR pallet wooden deck & spacer blocks */}
              {base > 0 && (
                <g>
                  <rect
                    x={x}
                    y={y + bodyH}
                    width={w}
                    height={base}
                    fill={WOOD}
                    stroke="#5C3A12"
                    strokeWidth="0.85"
                  />
                  {w > 14 && base >= 4 && (
                    <>
                      <rect x={x + w * 0.18} y={y + bodyH + base * 0.38} width={w * 0.2} height={base * 0.48} fill="#5C3A12" fillOpacity="0.45" />
                      <rect x={x + w * 0.62} y={y + bodyH + base * 0.38} width={w * 0.2} height={base * 0.48} fill="#5C3A12" fillOpacity="0.45" />
                    </>
                  )}
                </g>
              )}
              {/* Red do-not-stack rim */}
              {u.stackable === false && w > 6 && (
                <line
                  x1={x + 1.5}
                  y1={y + 1.8}
                  x2={x + w - 1.5}
                  y2={y + 1.8}
                  stroke="#E3262E"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}

        {/* Empty cargo hold blueprint grid hint when no plan exists */}
        {units.length === 0 && (
          <g className="stroke-[#9EB2DC] dark:stroke-[#384B85]" strokeWidth="1" strokeDasharray="5 4">
            <line x1={holdX + holdW * 0.33} y1={holdY + 8} x2={holdX + holdW * 0.33} y2={holdY + holdH - 8} />
            <line x1={holdX + holdW * 0.66} y1={holdY + 8} x2={holdX + holdW * 0.66} y2={holdY + holdH - 8} />
            <line x1={holdX + 8} y1={holdY + holdH * 0.5} x2={holdX + holdW - 8} y2={holdY + holdH * 0.5} />
          </g>
        )}
      </g>

      {/* Rear door frame, vertical hinge seam & ruby taillight */}
      <rect
        x={holdX + holdW + 5}
        y={holdY + 2}
        width="10"
        height={holdH - 6}
        rx="2"
        className="fill-[#EEF3FE] dark:fill-[#D2DFF8]"
        stroke="#A4B7DE"
        strokeWidth="1.1"
      />
      <line x1={holdX + holdW + 4} y1={roofY + 4} x2={holdX + holdW + 4} y2={floorY - 12} stroke="#0052FF" strokeWidth="2" />
      <rect x={bodyRight - 4.5} y={floorY - 40} width="5.5" height="22" rx="1.8" fill="#E3262E" stroke="#000D38" strokeWidth="1.1" />
      <rect x={bodyRight - 3} y={floorY - 10} width="5" height="4" rx="1" fill="#E3262E" />

      {/* Dark fender arches & multi-spoke alloy wheels */}
      {[frontWheelX, rearWheelX].map(cx => (
        <g key={cx}>
          <path
            d={`M ${cx - wheelR - 4} ${floorY + 3} A ${wheelR + 4} ${wheelR + 4} 0 0 1 ${cx + wheelR + 4} ${floorY + 3}`}
            fill="#162140"
            stroke="#000D38"
            strokeWidth="1.6"
          />
          <circle cx={cx} cy={wheelY} r={wheelR} fill="#0B132B" stroke="#000D38" strokeWidth="1.6" />
          <circle cx={cx} cy={wheelY} r={wheelR - 4} stroke="#2C3C66" strokeWidth="1.5" />
          <circle cx={cx} cy={wheelY} r={wheelR * 0.54} fill="#E6EEFC" stroke="#000D38" strokeWidth="1.2" />
          {[0, 72, 144, 216, 288].map(deg => {
            const rad = (deg * Math.PI) / 180;
            const rInner = wheelR * 0.16;
            const rOuter = wheelR * 0.5;
            return (
              <line
                key={deg}
                x1={cx + rInner * Math.cos(rad)}
                y1={wheelY + rInner * Math.sin(rad)}
                x2={cx + rOuter * Math.cos(rad)}
                y2={wheelY + rOuter * Math.sin(rad)}
                stroke="#4A5679"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            );
          })}
          <circle cx={cx} cy={wheelY} r={wheelR * 0.17} fill="#1E2949" />
        </g>
      ))}
    </svg>
  );
}
