import { useMemo, useState } from 'react';
import type { CropTrendResponse, PriceUnit } from '../shared/types';

interface PriceTrendChartProps {
  trend: CropTrendResponse;
  unit: PriceUnit;
  range: '7d' | '30d';
}

function formatUnitValue(quintalPrice: number, unit: PriceUnit): number {
  return unit === 'kg' ? Number((quintalPrice / 100).toFixed(2)) : Math.round(quintalPrice);
}

export function PriceTrendChart({ trend, unit, range }: PriceTrendChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const points = useMemo(() => {
    const hist = range === '7d' ? trend.history30d.slice(-7) : trend.history30d;
    return [...hist, ...trend.forecast7d];
  }, [trend, range]);

  const width = 760;
  const height = 270;
  const padLeft = 58;
  const padRight = 22;
  const padTop = 24;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { minY, maxY, yTicks } = useMemo(() => {
    const allVals = points.flatMap((p) => [
      formatUnitValue(p.minPrice, unit),
      formatUnitValue(p.maxPrice, unit),
      formatUnitValue(p.modalPrice, unit),
    ]);
    const rawMin = Math.min(...allVals);
    const rawMax = Math.max(...allVals);
    const span = Math.max(rawMax - rawMin, unit === 'kg' ? 2 : 100);
    const lo = Math.max(0, rawMin - span * 0.15);
    const hi = rawMax + span * 0.15;
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => lo + (hi - lo) * t);
    return { minY: lo, maxY: hi, yTicks: ticks };
  }, [points, unit]);

  const getX = (idx: number) =>
    padLeft + (points.length > 1 ? (idx / (points.length - 1)) * plotW : plotW / 2);
  const getY = (val: number) =>
    padTop + plotH - ((val - minY) / Math.max(maxY - minY, 1)) * plotH;

  const historyCount = points.filter((p) => !p.isForecast).length;
  const historyPoints = points.slice(0, historyCount);
  const forecastStartIdx = Math.max(0, historyCount - 1);
  const forecastSegment = points.slice(forecastStartIdx);

  const histPath = historyPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(formatUnitValue(p.modalPrice, unit)).toFixed(1)}`)
    .join(' ');

  const forecastPath = forecastSegment
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'} ${getX(forecastStartIdx + i).toFixed(1)} ${getY(
          formatUnitValue(p.modalPrice, unit)
        ).toFixed(1)}`
    )
    .join(' ');

  const bandPolygon = [
    ...points.map((p, i) => `${getX(i).toFixed(1)},${getY(formatUnitValue(p.maxPrice, unit)).toFixed(1)}`),
    ...points
      .slice()
      .reverse()
      .map(
        (p, revIdx) =>
          `${getX(points.length - 1 - revIdx).toFixed(1)},${getY(
            formatUnitValue(p.minPrice, unit)
          ).toFixed(1)}`
      ),
  ].join(' ');

  const inspected = activeIndex !== null ? points[activeIndex] : points[historyCount - 1];
  const inspectedIdx = activeIndex !== null ? activeIndex : historyCount - 1;

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-200 mb-3">
        <div className="text-sm text-slate-700">
          <span className="font-semibold text-slate-900">{inspected?.label}</span>
          <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
          <span>{inspected?.isForecast ? '7-Day Demand Forecast' : 'Verified Modal Rate'}</span>
        </div>
        {inspected && (
          <div className="flex items-center gap-4 text-sm font-mono-num">
            <span className="text-slate-600">
              Min ₹{formatUnitValue(inspected.minPrice, unit).toLocaleString('en-IN')}
            </span>
            <span className="font-semibold text-emerald-800">
              Modal ₹{formatUnitValue(inspected.modalPrice, unit).toLocaleString('en-IN')}
            </span>
            <span className="text-slate-600">
              Max ₹{formatUnitValue(inspected.maxPrice, unit).toLocaleString('en-IN')}
            </span>
          </div>
        )}
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[540px] select-none"
          role="img"
          aria-label="Crop price history and 7-day forecast chart"
        >
          {/* Horizontal grid lines */}
          {yTicks.map((tick, idx) => {
            const y = getY(tick);
            const label =
              unit === 'kg' ? `₹${tick.toFixed(1)}` : `₹${Math.round(tick).toLocaleString('en-IN')}`;
            return (
              <g key={idx}>
                <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px]"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Forecast divider */}
          {historyCount > 0 && (
            <line
              x1={getX(historyCount - 1)}
              y1={padTop}
              x2={getX(historyCount - 1)}
              y2={height - padBottom}
              stroke="#94A3B8"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
          )}

          {/* Min-Max Range Band */}
          <polygon points={bandPolygon} fill="#DCFCE7" fillOpacity="0.45" />

          {/* Historical line */}
          <path d={histPath} fill="none" stroke="#14532D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

          {/* 7-day Forecast dashed line */}
          <path
            d={forecastPath}
            fill="none"
            stroke="#D97706"
            strokeWidth="2.5"
            strokeDasharray="6 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Interactive vertical marker & nodes */}
          {points.map((pt, idx) => {
            const x = getX(idx);
            const y = getY(formatUnitValue(pt.modalPrice, unit));
            const isSelected = idx === inspectedIdx;
            const showLabel =
              idx === 0 ||
              idx === historyCount - 1 ||
              idx === points.length - 1 ||
              (range === '7d' && idx % 2 === 0) ||
              (range === '30d' && idx % 6 === 0);

            return (
              <g key={pt.date}>
                {isSelected && (
                  <line
                    x1={x}
                    y1={padTop}
                    x2={x}
                    y2={height - padBottom}
                    stroke="#0F172A"
                    strokeWidth="1"
                    strokeOpacity="0.25"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 5.5 : 3}
                  fill={pt.isForecast ? '#D97706' : '#14532D'}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                {/* Invisible wider hit target for mouse/touch */}
                <rect
                  x={x - plotW / (points.length * 2)}
                  y={padTop}
                  width={Math.max(16, plotW / points.length)}
                  height={plotH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                />
                {showLabel && (
                  <text
                    x={x}
                    y={height - 12}
                    textAnchor="middle"
                    className="fill-slate-500 text-[11px]"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-6 mt-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-2">
          <span className="w-4 h-0.5 bg-[#14532D] inline-block" />
          Historical Modal Rate
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-4 h-0.5 border-t-2 border-dashed border-amber-600 inline-block" />
          7-Day Demand Projection
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 bg-emerald-100 border border-emerald-200 inline-block rounded-xs" />
          Daily Min–Max Band
        </span>
      </div>
    </div>
  );
}
