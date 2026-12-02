import { useState } from 'react'
import { BarChart3, Check } from 'lucide-react'
import DataExplorer from '../components/Dashboard/DataExplorer'
import EChartBox from '../components/Dashboard/EChartBox'
import clsx from 'clsx'

export default function DashboardPage({ dark }) {
  const [createdDashboard, setCreatedDashboard] = useState(null)
  const [visibleChartIds, setVisibleChartIds] = useState([])

  const handleCreateDashboard = (payload) => {
    setCreatedDashboard(payload)
    setVisibleChartIds(payload.charts.map((c) => c.id))
  }

  const handleResetDashboard = () => {
    setCreatedDashboard(null)
    setVisibleChartIds([])
  }

  const toggleChart = (id) => {
    setVisibleChartIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((c) => c !== id) : prev
      }
      return [...prev, id]
    })
  }

  const availableCharts = createdDashboard?.charts || []
  const activeCharts = availableCharts.filter((c) => visibleChartIds.includes(c.id))

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Clean GPT Graphite Header */}
      <div className="rounded-2xl px-6 py-6 sm:px-8 sm:py-7 header-gradient text-[#E8EEF2] shadow-lg relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="page-title text-[#E8EEF2]">Nexora</h1>
            <p className="body-copy text-[#9AA5B1] mt-1">
              Upload datasets to run analysis and build interactive dashboards.
            </p>
          </div>
          {createdDashboard && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#111315] border border-[#343A40] text-xs font-medium text-[#9AA5B1] self-start sm:self-auto">
              Active Dataset: <span className="text-[#E8EEF2] font-semibold">{createdDashboard.filename}</span>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Data Studio (CSV / Excel Upload + Analysis + Create Dashboard) */}
      <DataExplorer
        dark={dark}
        onCreateDashboard={handleCreateDashboard}
        onResetDashboard={handleResetDashboard}
        hasDashboard={Boolean(createdDashboard)}
      />

      {/* Workforce Analytics — Visible ONLY after dashboard creation */}
      {createdDashboard && availableCharts.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#252A2E] border border-[#343A40] flex items-center justify-center text-[#10A37F] flex-shrink-0">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="section-heading text-[#E8EEF2]">
                  Workforce Analytics
                </h2>
                <p className="text-xs sm:text-sm text-[#9AA5B1]">
                  Showing generated charts for {createdDashboard.filename} ({createdDashboard.rows} rows)
                </p>
              </div>
            </div>

            {/* Multi-Chart Comparison Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {availableCharts.map((chart) => {
                const active = visibleChartIds.includes(chart.id)
                return (
                  <button
                    key={chart.id}
                    onClick={() => toggleChart(chart.id)}
                    className={clsx(
                      'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition',
                      active
                        ? 'bg-[#10A37F] text-white border-[#10A37F]'
                        : 'bg-[#252A2E] text-[#9AA5B1] border-[#343A40] hover:text-[#E8EEF2]'
                    )}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-white" />}
                    {chart.label}
                  </button>
                )
              })}
              <button
                onClick={() => setVisibleChartIds(availableCharts.map((c) => c.id))}
                className="px-3 py-2 rounded-xl text-xs font-semibold border border-[#343A40] bg-[#252A2E] text-[#E8EEF2] hover:bg-[#2D3338] transition"
              >
                Select All
              </button>
            </div>
          </div>

          {/* Responsive Generated Charts Grid */}
          <div
            className={clsx(
              'grid gap-4',
              activeCharts.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'
            )}
          >
            {activeCharts.map((chart) => (
              <div key={chart.id} className="card card-dark">
                <div className="mb-3">
                  <h3 className="card-title text-[#E8EEF2]">
                    {chart.label}
                  </h3>
                  <p className="text-xs mt-0.5 text-[#9AA5B1]">
                    {chart.description}
                  </p>
                </div>
                <EChartBox option={chart.option} height="320px" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
