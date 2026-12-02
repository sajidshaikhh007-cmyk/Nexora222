import clsx from 'clsx'
import EChartBox from './EChartBox'

const PALETTE = ['#0369A1', '#0E7490', '#0C1926', '#06B6D4', '#38BDF8', '#0284C7']

export default function DeptChart({ data = [], dark, loading }) {
  const textColor = dark ? '#CBD5E1' : '#334155'

  const option = {
    color: PALETTE,
    tooltip: {
      trigger: 'item',
      backgroundColor: dark ? '#0C1926' : '#FFFFFF',
      borderColor: dark ? '#1E3A5F' : '#DCEAF4',
      textStyle: { color: dark ? '#FFFFFF' : '#0C1926', fontFamily: 'Inter' },
      formatter: '{b}: <b>{c}</b> ({d}%)',
    },
    legend: {
      bottom: 0,
      textStyle: { color: textColor, fontFamily: 'Inter', fontSize: 12 },
    },
    series: [
      {
        name: 'Department',
        type: 'pie',
        radius: ['45%', '72%'],
        center: ['50%', '44%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 6,
          borderColor: dark ? '#0C1926' : '#FFFFFF',
          borderWidth: 2,
        },
        label: { show: false },
        emphasis: {
          label: { show: true, fontSize: 14, fontWeight: 'bold', color: textColor },
        },
        data: data.map((d) => ({ name: d.name, value: d.value })),
      },
    ],
  }

  return (
    <div className={clsx('card', dark ? 'card-dark' : 'card-light')}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className={clsx('font-poppins text-lg font-semibold', dark ? 'text-white' : 'text-[#0C1926]')}>
            Department Distribution
          </h3>
          <p className={clsx('text-xs', dark ? 'text-cyan-300/70' : 'text-[#0E7490]')}>
            Workforce breakdown across teams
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
