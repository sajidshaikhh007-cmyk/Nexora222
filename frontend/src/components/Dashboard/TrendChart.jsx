import clsx from 'clsx'
import EChartBox from './EChartBox'

const DEFAULT_TREND = [
  { day: 'Mon', hours: 180, employees: 22 },
  { day: 'Tue', hours: 192, employees: 24 },
  { day: 'Wed', hours: 176, employees: 21 },
  { day: 'Thu', hours: 204, employees: 25 },
  { day: 'Fri', hours: 196, employees: 24 },
  { day: 'Sat', hours: 120, employees: 15 },
  { day: 'Sun', hours: 88, employees: 11 },
]

export default function TrendChart({ data = [], dark, loading }) {
  const chartData = data && data.length > 0 ? data : DEFAULT_TREND
  const textColor = dark ? '#CBD5E1' : '#334155'
  const gridColor = dark ? '#1E3A5F' : '#E2EEF6'

  const option = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: dark ? '#0C1926' : '#FFFFFF',
      borderColor: dark ? '#1E3A5F' : '#DCEAF4',
      textStyle: { color: dark ? '#FFFFFF' : '#0C1926', fontFamily: 'Inter' },
    },
    legend: {
      top: 0,
      right: 0,
      textStyle: { color: textColor, fontFamily: 'Inter' },
    },
    grid: { left: '3%', right: '3%', bottom: '5%', top: '14%', containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: chartData.map((d) => d.day),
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
        name: 'Scheduled Hours',
        type: 'line',
        smooth: true,
        data: chartData.map((d) => d.hours),
        lineStyle: { width: 3, color: '#0369A1' },
        itemStyle: { color: '#0369A1' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(3, 105, 161, 0.28)' },
              { offset: 1, color: 'rgba(3, 105, 161, 0.02)' },
            ],
          },
        },
      },
      {
        name: 'Active Staff',
        type: 'line',
        smooth: true,
        data: chartData.map((d) => d.employees),
        lineStyle: { width: 3, color: '#0E7490' },
        itemStyle: { color: '#22D3EE' },
      },
    ],
  }

  return (
    <div className={clsx('card', dark ? 'card-dark' : 'card-light')}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className={clsx('font-poppins text-lg font-semibold', dark ? 'text-white' : 'text-[#0C1926]')}>
            Weekly Workforce Trend
          </h3>
          <p className={clsx('text-xs', dark ? 'text-cyan-300/70' : 'text-[#0E7490]')}>
            Scheduled hours vs active staff across the week
          </p>
        </div>
        <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#E0F2FE] text-[#0369A1] dark:bg-[#0E7490]/30 dark:text-[#67E8F9]">
          Apache ECharts
        </span>
      </div>
      {loading ? (
        <div className="h-[280px] flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-[#0369A1] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <EChartBox option={option} height="280px" />
      )}
    </div>
  )
}
