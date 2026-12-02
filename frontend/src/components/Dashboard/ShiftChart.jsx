import clsx from 'clsx'
import EChartBox from './EChartBox'

export default function ShiftChart({ data = [], dark, loading }) {
  const textColor = dark ? '#CBD5E1' : '#334155'
  const gridColor = dark ? '#1E3A5F' : '#E2EEF6'

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: dark ? '#0C1926' : '#FFFFFF',
      borderColor: dark ? '#1E3A5F' : '#DCEAF4',
      textStyle: { color: dark ? '#FFFFFF' : '#0C1926', fontFamily: 'Inter' },
    },
    grid: { left: '3%', right: '4%', bottom: '6%', top: '10%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.map((d) => d.name),
      axisLine: { lineStyle: { color: gridColor } },
      axisLabel: { color: textColor, fontFamily: 'Inter' },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: gridColor, type: 'dashed' } },
      axisLabel: { color: textColor, fontFamily: 'Inter' },
    },
    series: [
      {
        name: 'Employees',
        type: 'bar',
        barWidth: '46%',
        data: data.map((d) => d.count ?? d.value ?? 0),
        itemStyle: {
          borderRadius: [8, 8, 0, 0],
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#0E7490' },
              { offset: 1, color: '#0369A1' },
            ],
          },
        },
      },
    ],
  }

  return (
    <div className={clsx('card', dark ? 'card-dark' : 'card-light')}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className={clsx('font-poppins text-lg font-semibold', dark ? 'text-white' : 'text-[#0C1926]')}>
            Shift Coverage
          </h3>
          <p className={clsx('text-xs', dark ? 'text-cyan-300/70' : 'text-[#0E7490]')}>
            Employees assigned per shift window
          </p>
        </div>
        <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#E0F2FE] text-[#0369A1] dark:bg-[#0E7490]/30 dark:text-[#67E8F9]">
          Apache ECharts
        </span>
      </div>
      {loading ? (
        <div className="h-[280px] flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-[#0E7490] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <EChartBox option={option} height="280px" />
      )}
    </div>
  )
}
