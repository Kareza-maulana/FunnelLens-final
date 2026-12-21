import { useMemo } from 'react';
import { barY, defineChart, lineY } from '@tanstack/charts';
import { Chart } from '@tanstack/charts/react';
import { scaleBand } from '@tanstack/charts/scales/band';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scalePoint } from '@tanstack/charts/scales/point';
import { tooltip } from '@tanstack/charts/tooltip';

export interface ChartDatum {
  label: string;
  value: number;
  series?: string;
}

interface TanStackChartProps {
  type: 'bar' | 'line';
  data: ChartDatum[];
  ariaLabel: string;
  height?: number;
  color?: string;
  yLabel?: string;
  emptyText?: string;
}

export default function TanStackChart({
  type,
  data,
  ariaLabel,
  height = 240,
  color = '#255ccb',
  yLabel,
  emptyText = 'Belum ada data grafik untuk periode ini.',
}: TanStackChartProps) {
  const definition = useMemo(() => {
    if (!data.length) return null;
    const domain = data.map((d) => d.label);

    if (type === 'bar') {
      return defineChart({
        marks: [
          barY(data, {
            x: 'label',
            y: 'value',
            fill: color,
            inset: 4,
            radius: 4,
          }),
        ],
        scales: {
          x: {
            scale: () => scaleBand<string>().domain(domain).padding(0.22),
          },
          y: {
            scale: scaleLinear,
            nice: true,
            grid: true,
            axis: yLabel ? { label: yLabel } : undefined,
          },
        },
        tooltip,
      });
    }

    return defineChart({
      marks: [
        lineY(data, {
          x: 'label',
          y: 'value',
          stroke: color,
          strokeWidth: 2.5,
          points: true,
        }),
      ],
      scales: {
        x: {
          scale: () => scalePoint<string>().domain(domain).padding(0.2),
        },
        y: {
          scale: scaleLinear,
          nice: true,
          grid: true,
          axis: yLabel ? { label: yLabel } : undefined,
        },
      },
      tooltip,
    });
  }, [type, data, color, yLabel]);

  if (!definition) {
    return (
      <div className="empty-box" style={{ padding: '24px 16px' }}>
        <p>{emptyText}</p>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', minWidth: 0, overflow: 'hidden' }}>
      <Chart
        definition={definition}
        height={height}
        initialWidth={560}
        ariaLabel={ariaLabel}
      />
    </div>
  );
}
