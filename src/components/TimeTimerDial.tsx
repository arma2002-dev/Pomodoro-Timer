import React, { useCallback, useRef, useState } from 'react';

interface TimeTimerDialProps {
  remainingMs: number;
  totalMs: number;
  isRunning: boolean;
  onSelectMinutes: (minutes: number) => void;
  onDragStep?: (minutes: number) => void;
}

const DIAL_CX = 200;
const DIAL_CY = 200;
const R_SECTOR = 130;
const R_TICK_INNER_MINOR = 140;
const R_TICK_INNER_MAJOR = 134;
const R_TICK_OUTER = 148;
const R_NUMBERS = 172;

const FIVE_MINUTE_MARKS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

export const TimeTimerDial: React.FC<TimeTimerDialProps> = ({
  remainingMs,
  onSelectMinutes,
  onDragStep,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragMinutes, setDragMinutes] = useState<number | null>(null);
  const lastMinuteRef = useRef<number | null>(null);

  const clampedRemainingMinutes = Math.max(0, Math.min(60, remainingMs / 60000));

  const getMinutesFromPointer = useCallback(
    (clientX: number, clientY: number, prevMinute: number | null): number => {
      const svg = svgRef.current;
      if (!svg) return 25;
      const rect = svg.getBoundingClientRect();
      const scaleX = 400 / rect.width;
      const scaleY = 400 / rect.height;
      const x = (clientX - rect.left) * scaleX;
      const y = (clientY - rect.top) * scaleY;

      const dx = x - DIAL_CX;
      const dy = y - DIAL_CY;

      // Clockwise angle from 12 o'clock in [0, 360)
      const cwDeg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
      // Time Timer runs counter-clockwise from 0 (12 o'clock)
      const ccwDeg = (360 - cwDeg) % 360;
      let minutes = Math.round(ccwDeg / 6);

      // Handle 12 o'clock boundary (0 vs 60) naturally
      if (minutes === 0) {
        if (prevMinute !== null && prevMinute >= 45) {
          minutes = 60;
        } else if (prevMinute !== null && prevMinute <= 15) {
          minutes = 1;
        } else {
          // Single click right at 12 o'clock: choose 60 if slightly right of 12, else 1 or 60
          minutes = ccwDeg > 180 || ccwDeg === 0 ? 60 : 1;
        }
      }

      // Prevent wrap-around jump between 60 and 1 during continuous drag
      if (prevMinute !== null) {
        if (prevMinute >= 52 && minutes <= 8) {
          minutes = 60;
        } else if (prevMinute <= 8 && minutes >= 52) {
          minutes = 1;
        }
      }

      return Math.max(1, Math.min(60, minutes));
    },
    []
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const initialPrev = Math.round(clampedRemainingMinutes);
    const nextMin = getMinutesFromPointer(e.clientX, e.clientY, initialPrev);
    lastMinuteRef.current = nextMin;
    setIsDragging(true);
    setDragMinutes(nextMin);
    onDragStep?.(nextMin);
    onSelectMinutes(nextMin);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging) return;
    const nextMin = getMinutesFromPointer(e.clientX, e.clientY, lastMinuteRef.current);
    if (nextMin !== lastMinuteRef.current) {
      lastMinuteRef.current = nextMin;
      setDragMinutes(nextMin);
      onDragStep?.(nextMin);
      onSelectMinutes(nextMin);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    setDragMinutes(null);
    lastMinuteRef.current = null;
  };

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const currentMin = Math.max(1, Math.round(clampedRemainingMinutes));
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = Math.min(60, currentMin + 1);
      onDragStep?.(next);
      onSelectMinutes(next);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = Math.max(1, currentMin - 1);
      onDragStep?.(next);
      onSelectMinutes(next);
    }
  };

  // Compute red wedge SVG path
  const renderRedSector = () => {
    if (clampedRemainingMinutes <= 0.005) {
      return null;
    }

    if (clampedRemainingMinutes >= 59.995) {
      return (
        <circle
          cx={DIAL_CX}
          cy={DIAL_CY}
          r={R_SECTOR}
          fill="url(#timeTimerRedGradient)"
        />
      );
    }

    const theta = (clampedRemainingMinutes / 60) * 2 * Math.PI;
    const startX = DIAL_CX;
    const startY = DIAL_CY - R_SECTOR;
    const endX = DIAL_CX - R_SECTOR * Math.sin(theta);
    const endY = DIAL_CY - R_SECTOR * Math.cos(theta);
    const largeArcFlag = clampedRemainingMinutes > 30 ? 1 : 0;

    const d = [
      `M ${DIAL_CX} ${DIAL_CY}`,
      `L ${startX} ${startY}`,
      `A ${R_SECTOR} ${R_SECTOR} 0 ${largeArcFlag} 0 ${endX.toFixed(3)} ${endY.toFixed(3)}`,
      'Z',
    ].join(' ');

    return (
      <g>
        <path d={d} fill="url(#timeTimerRedGradient)" />
        {/* Crisp edge highlight along the moving radial boundary */}
        <line
          x1={DIAL_CX}
          y1={DIAL_CY}
          x2={endX}
          y2={endY}
          stroke="#991B1B"
          strokeWidth="1.25"
          strokeOpacity="0.45"
        />
      </g>
    );
  };

  // Pointer angle in SVG rotation degrees (counter-clockwise is negative)
  const pointerAngleDeg = -(clampedRemainingMinutes / 60) * 360;

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Matte-black rounded-square physical Time Timer housing */}
      <div
        className="relative w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[430px] aspect-square rounded-[36px] sm:rounded-[44px] bg-[#17171A] p-3.5 sm:p-5 shadow-[0_24px_48px_-14px_rgba(0,0,0,0.28),0_4px_12px_rgba(0,0,0,0.14),inset_0_1px_1px_rgba(255,255,255,0.16)] ring-1 ring-black/80"
      >
        {/* Subtle inner bezel chamfer */}
        <div className="w-full h-full rounded-[24px] sm:rounded-[28px] bg-[#FAFAFA] p-1 sm:p-1.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.12)] ring-1 ring-black/10 relative overflow-hidden">
          {/* Dragging minute tooltip indicator */}
          {isDragging && dragMinutes !== null && (
            <div
              className="pointer-events-none absolute top-2.5 right-3 z-20 rounded-md bg-zinc-900/90 px-2.5 py-1 text-xs font-semibold text-white tabular-nums shadow-sm"
              aria-live="polite"
            >
              {dragMinutes}분 설정
            </div>
          )}

          <svg
            ref={svgRef}
            viewBox="0 0 400 400"
            role="slider"
            tabIndex={0}
            aria-label="타임 타이머 다이얼 (클릭 또는 드래그하여 1~60분 설정)"
            aria-valuemin={0}
            aria-valuemax={60}
            aria-valuenow={Math.round(clampedRemainingMinutes)}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onKeyDown={handleKeyDown}
            className={`w-full h-full touch-none outline-none focus-visible:ring-2 focus-visible:ring-red-600 rounded-[20px] ${
              isDragging ? 'cursor-grabbing' : 'cursor-pointer'
            }`}
          >
            <defs>
              <radialGradient id="timeTimerRedGradient" cx="46%" cy="44%" r="58%">
                <stop offset="0%" stopColor="#EF4444" />
                <stop offset="68%" stopColor="#DC2626" />
                <stop offset="100%" stopColor="#B91C1C" />
              </radialGradient>

              <radialGradient id="centerCapGradient" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#3F3F46" />
                <stop offset="55%" stopColor="#18181B" />
                <stop offset="100%" stopColor="#09090B" />
              </radialGradient>

              <filter id="knobShadow" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.32" />
              </filter>
            </defs>

            {/* Subtle dial plate circular guide */}
            <circle
              cx={DIAL_CX}
              cy={DIAL_CY}
              r={R_SECTOR}
              fill="#F4F4F5"
              stroke="#E4E4E7"
              strokeWidth="1"
            />

            {/* 60 1-minute precision ticks */}
            <g aria-hidden="true">
              {Array.from({ length: 60 }, (_, idx) => {
                const isMajor = idx % 5 === 0;
                const theta = (idx / 60) * 2 * Math.PI;
                const rInner = isMajor ? R_TICK_INNER_MAJOR : R_TICK_INNER_MINOR;
                const x1 = DIAL_CX - rInner * Math.sin(theta);
                const y1 = DIAL_CY - rInner * Math.cos(theta);
                const x2 = DIAL_CX - R_TICK_OUTER * Math.sin(theta);
                const y2 = DIAL_CY - R_TICK_OUTER * Math.cos(theta);

                return (
                  <line
                    key={idx}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isMajor ? '#18181B' : '#71717A'}
                    strokeWidth={isMajor ? 2.6 : 1.25}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>

            {/* 0 to 55 numbers in 5-minute increments (counter-clockwise from 12 o'clock) */}
            <g aria-hidden="true">
              {FIVE_MINUTE_MARKS.map((minute) => {
                const theta = (minute / 60) * 2 * Math.PI;
                const nx = DIAL_CX - R_NUMBERS * Math.sin(theta);
                const ny = DIAL_CY - R_NUMBERS * Math.cos(theta);

                return (
                  <text
                    key={minute}
                    x={nx}
                    y={ny}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#18181B"
                    className="font-dial font-semibold"
                    fontSize="21"
                    letterSpacing="-0.02em"
                  >
                    {minute}
                  </text>
                );
              })}
            </g>

            {/* Red remaining-time sector wedge */}
            {renderRedSector()}

            {/* Zero-position subtle top hairline */}
            <line
              x1={DIAL_CX}
              y1={DIAL_CY - R_SECTOR}
              x2={DIAL_CX}
              y2={DIAL_CY}
              stroke="#18181B"
              strokeWidth="0.9"
              strokeOpacity="0.14"
              pointerEvents="none"
            />

            {/* Central rotating cap & small pointer detail */}
            <g
              transform={`rotate(${pointerAngleDeg} ${DIAL_CX} ${DIAL_CY})`}
              filter="url(#knobShadow)"
              pointerEvents="none"
            >
              {/* Protruding directional pointer tip toward active minute edge */}
              <path
                d={`M ${DIAL_CX - 5.5} ${DIAL_CY - 16} L ${DIAL_CX} ${DIAL_CY - 34} L ${DIAL_CX + 5.5} ${DIAL_CY - 16} Z`}
                fill="#18181B"
              />
              {/* Main circular center cap */}
              <circle
                cx={DIAL_CX}
                cy={DIAL_CY}
                r={21}
                fill="url(#centerCapGradient)"
                stroke="#27272A"
                strokeWidth="1.5"
              />
              {/* Machined inner ring */}
              <circle
                cx={DIAL_CX}
                cy={DIAL_CY}
                r={15.5}
                fill="none"
                stroke="#52525B"
                strokeWidth="0.75"
                strokeOpacity="0.55"
              />
              {/* Crisp red/white pointer index bar on the cap */}
              <rect
                x={DIAL_CX - 1.6}
                y={DIAL_CY - 28}
                width="3.2"
                height="16"
                rx="1.6"
                fill="#FAFAFA"
              />
              {/* Center pivot pin */}
              <circle cx={DIAL_CX} cy={DIAL_CY} r={3.5} fill="#71717A" />
            </g>
          </svg>
        </div>
      </div>

      {/* Tactile dial interaction hint */}
      <p className="mt-3 text-xs text-zinc-500 text-center">
        다이얼을 클릭하거나 드래그하여 1~60분 사이로 바로 조절할 수 있습니다
      </p>
    </div>
  );
};
