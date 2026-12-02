import { useState, useMemo } from 'react'
import * as XLSX from 'xlsx'
import {
  Upload, FileSpreadsheet, BarChart3, LineChart, PieChart,
  ScatterChart, Activity, Table2, Sparkles, X, Check, LayoutGrid
} from 'lucide-react'
import toast from 'react-hot-toast'
import clsx from 'clsx'
import { dashboardApi } from '../../api/client'
import EChartBox from './EChartBox'

const CHART_TYPES = [
  { id: 'bar', label: 'Bar Chart', icon: BarChart3 },
  { id: 'line', label: 'Line Chart', icon: LineChart },
  { id: 'area', label: 'Area Chart', icon: Activity },
  { id: 'pie', label: 'Pie / Donut', icon: PieChart },
  { id: 'scatter', label: 'Scatter Plot', icon: ScatterChart },
  { id: 'radar', label: 'Radar Chart', icon: Sparkles },
]

const ECHART_COLORS = ['#10A37F', '#38BDF8', '#9AA5B1', '#34D399', '#60A5FA', '#A78BFA']

function analyzeLocally(records, filename) {
  if (!records || records.length === 0) {
    throw new Error('Dataset is empty')
  }
  const allColumns = Object.keys(records[0])
  const numericColumns = []
  const categoricalColumns = []
  let missingTotal = 0
  const columnStats = []

  for (const col of allColumns) {
    const values = records.map((r) => r[col])
    const nonNull = values.filter((v) => v !== null && v !== undefined && v !== '')
    const missing = values.length - nonNull.length
    missingTotal += missing
    const unique = new Set(nonNull.map(String)).size
    const nums = nonNull.map(Number).filter((n) => !Number.isNaN(n))

    if (nonNull.length > 0 && nums.length / nonNull.length >= 0.8) {
      numericColumns.push(col)
      const sorted = [...nums].sort((a, b) => a - b)
      const sum = nums.reduce((a, b) => a + b, 0)
      const mean = sum / nums.length
      const mid = Math.floor(sorted.length / 2)
      const median = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
      columnStats.push({
        name: col,
        type: 'numeric',
        missing,
        unique,
        min: Number(sorted[0].toFixed(2)),
        max: Number(sorted[sorted.length - 1].toFixed(2)),
        mean: Number(mean.toFixed(2)),
        median: Number(median.toFixed(2)),
      })
    } else {
      categoricalColumns.push(col)
      const counts = {}
      nonNull.forEach((v) => {
        const k = String(v)
        counts[k] = (counts[k] || 0) + 1
      })
      const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—'
      columnStats.push({
        name: col,
        type: 'categorical',
        missing,
        unique,
        top,
      })
    }
  }

  return {
    filename,
    rows: records.length,
    columns: allColumns.length,
    missing_total: missingTotal,
    numeric_columns: numericColumns,
    categorical_columns: categoricalColumns,
    all_columns: allColumns,
    column_stats: columnStats,
    records: records.slice(0, 500),
  }
}

export default function DataExplorer({ onCreateDashboard, onResetDashboard, hasDashboard }) {
  const [analysis, setAnalysis] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [selectedChartTypes, setSelectedChartTypes] = useState(['bar', 'pie'])
  const [xAxisCol, setXAxisCol] = useState('')
  const [yAxisCol, setYAxisCol] = useState('')
  const [aggregation, setAggregation] = useState('sum')
  const [activeTab, setActiveTab] = useState('charts')

  const toggleChartType = (id) => {
    setSelectedChartTypes((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((t) => t !== id) : prev
      }
      return [...prev, id]
    })
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      let result
      try {
        const res = await dashboardApi.analyzeFile(formData)
        result = res.data
      } catch {
        const buffer = await file.arrayBuffer()
        const wb = XLSX.read(buffer, { type: 'array' })
        const firstSheet = wb.SheetNames[0]
        const records = XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { defval: null })
        result = analyzeLocally(records, file.name)
      }

      setAnalysis(result)
      setXAxisCol(result.categorical_columns[0] || result.all_columns[0] || '')
      setYAxisCol(result.numeric_columns[0] || result.all_columns[1] || result.all_columns[0] || '')
      toast.success(`Analyzed ${result.filename} (${result.rows} rows)`)
    } catch (err) {
      toast.error(err?.response?.data?.detail || err.message || 'Failed to analyze file')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleClear = () => {
    setAnalysis(null)
    if (onResetDashboard) onResetDashboard()
  }

  const chartConfigs = useMemo(() => {
    if (!analysis || !xAxisCol) return []
    const rows = analysis.records || []
    const textColor = '#E8EEF2'
    const mutedColor = '#9AA5B1'
    const gridColor = '#343A40'

    const grouped = {}
    for (const row of rows) {
      const key = String(row[xAxisCol] ?? 'N/A')
      const val = Number(row[yAxisCol])
      if (!grouped[key]) grouped[key] = { sum: 0, count: 0 }
      grouped[key].count += 1
      if (!Number.isNaN(val)) grouped[key].sum += val
    }

    const categories = Object.keys(grouped).slice(0, 25)
    const values = categories.map((k) => {
      if (aggregation === 'count') return grouped[k].count
      if (aggregation === 'avg') return Number((grouped[k].sum / grouped[k].count).toFixed(2))
      return Number(grouped[k].sum.toFixed(2))
    })

    const commonToolbox = {
      feature: { saveAsImage: { title: 'Save PNG', pixelRatio: 2 } },
      iconStyle: { borderColor: '#9AA5B1' },
    }

    const commonTooltip = {
      backgroundColor: '#191C1F',
      borderColor: '#343A40',
      textStyle: { color: '#E8EEF2', fontFamily: 'Inter' },
    }

    const buildOption = (chartType) => {
      if (chartType === 'pie') {
        return {
          color: ECHART_COLORS,
          toolbox: commonToolbox,
          tooltip: { ...commonTooltip, trigger: 'item', formatter: '{b}: <b>{c}</b> ({d}%)' },
          legend: { bottom: 0, type: 'scroll', textStyle: { color: mutedColor, fontFamily: 'Inter', fontSize: 12 } },
          series: [
            {
              name: yAxisCol || xAxisCol,
              type: 'pie',
              radius: ['42%', '70%'],
              center: ['50%', '45%'],
              itemStyle: { borderRadius: 6, borderColor: '#252A2E', borderWidth: 2 },
              label: { color: textColor },
              data: categories.map((name, i) => ({ name, value: values[i] })),
            },
          ],
        }
      }

      if (chartType === 'scatter') {
        const points = rows
          .slice(0, 300)
          .map((r) => [Number(r[xAxisCol]), Number(r[yAxisCol])])
          .filter(([a, b]) => !Number.isNaN(a) && !Number.isNaN(b))

        return {
          color: ['#10A37F'],
          toolbox: commonToolbox,
          tooltip: { ...commonTooltip, trigger: 'item' },
          grid: { left: '5%', right: '5%', bottom: '10%', top: '12%', containLabel: true },
          xAxis: {
            type: 'value',
            name: xAxisCol,
            nameTextStyle: { color: mutedColor },
            axisLabel: { color: mutedColor, fontFamily: 'Inter' },
            splitLine: { lineStyle: { color: gridColor, type: 'dashed' } },
          },
          yAxis: {
            type: 'value',
            name: yAxisCol,
            nameTextStyle: { color: mutedColor },
            axisLabel: { color: mutedColor, fontFamily: 'Inter' },
            splitLine: { lineStyle: { color: gridColor, type: 'dashed' } },
          },
          series: [
            {
              type: 'scatter',
              symbolSize: 10,
              data: points.length ? points : values.map((v, i) => [i + 1, v]),
              itemStyle: { color: '#10A37F', opacity: 0.88 },
            },
          ],
        }
      }

      if (chartType === 'radar') {
        const maxVal = Math.max(...values, 1) * 1.15
        const radarCats = categories.slice(0, 8)
        const radarVals = values.slice(0, 8)
        return {
          toolbox: commonToolbox,
          tooltip: commonTooltip,
          radar: {
            indicator: radarCats.map((name) => ({ name, max: Math.ceil(maxVal) })),
            axisName: { color: textColor, fontFamily: 'Inter' },
            splitLine: { lineStyle: { color: gridColor } },
            splitArea: { areaStyle: { color: ['rgba(37, 42, 46, 0.4)', 'rgba(17, 19, 21, 0.4)'] } },
          },
          series: [
            {
              type: 'radar',
              data: [
                {
                  value: radarVals,
                  name: `${aggregation.toUpperCase()} of ${yAxisCol || xAxisCol}`,
                  areaStyle: { color: 'rgba(16, 163, 127, 0.25)' },
                  lineStyle: { color: '#10A37F', width: 2 },
                  itemStyle: { color: '#34D399' },
                },
              ],
            },
          ],
        }
      }

      const isLine = chartType === 'line' || chartType === 'area'
      return {
        color: ['#10A37F', '#38BDF8'],
        toolbox: commonToolbox,
        tooltip: { ...commonTooltip, trigger: 'axis' },
        grid: { left: '4%', right: '4%', bottom: '10%', top: '12%', containLabel: true },
        xAxis: {
          type: 'category',
          data: categories,
          axisLabel: { color: mutedColor, fontFamily: 'Inter', rotate: categories.length > 8 ? 25 : 0 },
          axisLine: { lineStyle: { color: gridColor } },
        },
        yAxis: {
          type: 'value',
          axisLabel: { color: mutedColor, fontFamily: 'Inter' },
          splitLine: { lineStyle: { color: gridColor, type: 'dashed' } },
        },
        series: [
          {
            name: yAxisCol || 'Count',
            type: isLine ? 'line' : 'bar',
            smooth: isLine,
            barMaxWidth: 44,
            data: values,
            itemStyle: isLine
              ? { color: '#10A37F' }
              : {
                  borderRadius: [6, 6, 0, 0],
                  color: {
                    type: 'linear',
                    x: 0, y: 0, x2: 0, y2: 1,
                    colorStops: [
                      { offset: 0, color: '#10A37F' },
                      { offset: 1, color: '#0C7A5F' },
                    ],
                  },
                },
            areaStyle:
              chartType === 'area'
                ? {
                    color: {
                      type: 'linear',
                      x: 0, y: 0, x2: 0, y2: 1,
                      colorStops: [
                        { offset: 0, color: 'rgba(16, 163, 127, 0.35)' },
                        { offset: 1, color: 'rgba(16, 163, 127, 0.02)' },
                      ],
                    },
                  }
                : undefined,
          },
        ],
      }
    }

    const aggLabel = aggregation === 'count' ? 'Count' : aggregation === 'avg' ? 'Average' : 'Total'
    return selectedChartTypes.map((id) => {
      const label = CHART_TYPES.find((t) => t.id === id)?.label || id
      return {
        id,
        label,
        description: `${aggLabel} of ${yAxisCol || xAxisCol} grouped by ${xAxisCol}`,
        option: buildOption(id),
      }
    })
  }, [analysis, selectedChartTypes, xAxisCol, yAxisCol, aggregation])

  const handleCreateDashboard = () => {
    if (!analysis || chartConfigs.length === 0) return
    onCreateDashboard({
      filename: analysis.filename,
      rows: analysis.rows,
      charts: chartConfigs,
    })
    toast.success('Analytics dashboard created')
  }

  return (
    <div className="card card-dark">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#343A40]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#10A37F] mb-1">
            <FileSpreadsheet className="w-3.5 h-3.5" /> Interactive Data Studio
          </span>
          <h2 className="section-heading text-[#E8EEF2]">
            Upload &amp; Analyze Datasets
          </h2>
          <p className="body-copy text-[#9AA5B1] mt-0.5">
            Upload CSV or Excel (.xlsx, .xls) files to profile columns and generate your analytics dashboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {analysis && (
            <>
              <button
                onClick={handleClear}
                className="px-3.5 py-2.5 rounded-xl text-sm font-medium border border-[#343A40] bg-[#191C1F] text-[#9AA5B1] hover:text-[#E8EEF2] hover:bg-[#2D3338] flex items-center gap-1.5 transition"
              >
                <X className="w-4 h-4" /> Clear
              </button>
              <button
                onClick={handleCreateDashboard}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#E8EEF2] bg-[#111315] border border-[#343A40] hover:bg-[#191C1F] transition"
              >
                <LayoutGrid className="w-4 h-4 text-[#10A37F]" />
                {hasDashboard ? 'Update Dashboard' : 'Create Dashboard'}
              </button>
            </>
          )}
          <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#10A37F] hover:bg-[#0E8F6F] transition">
            <Upload className="w-4 h-4" />
            {uploading ? 'Analyzing...' : 'Upload CSV / Excel'}
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {!analysis ? (
        <div className="mt-5 rounded-2xl border border-dashed border-[#343A40] bg-[#191C1F] p-8 sm:p-10 text-center">
          <FileSpreadsheet className="w-10 h-10 mx-auto text-[#10A37F] mb-3" />
          <p className="card-title text-[#E8EEF2]">
            No dataset uploaded yet
          </p>
          <p className="body-copy text-[#9AA5B1] mt-1 max-w-lg mx-auto">
            Upload a CSV or Excel file to inspect summary statistics, select chart types, and generate your Workforce Analytics dashboard.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {/* Dataset summary metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'File', value: analysis.filename },
              { label: 'Total Rows', value: analysis.rows },
              { label: 'Columns', value: analysis.columns },
              { label: 'Numeric Cols', value: analysis.numeric_columns.length },
              { label: 'Missing Cells', value: analysis.missing_total },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl px-4 py-3 border bg-[#191C1F] border-[#343A40] min-w-0"
              >
                <p className="text-[11px] uppercase tracking-wider font-semibold text-[#9AA5B1]">
                  {item.label}
                </p>
                <p className="text-base font-bold truncate mt-0.5 text-[#E8EEF2]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {/* Sub-tabs */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'charts', label: 'Chart Builder', icon: BarChart3 },
              { id: 'stats', label: 'Data Analysis', icon: Sparkles },
              { id: 'preview', label: 'Data Preview', icon: Table2 },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={clsx(
                  'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition border',
                  activeTab === id
                    ? 'bg-[#10A37F] text-white border-[#10A37F]'
                    : 'bg-[#191C1F] text-[#9AA5B1] border-[#343A40] hover:text-[#E8EEF2]'
                )}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          {activeTab === 'charts' && (
            <div className="space-y-4">
              {/* Multi-Chart Type Selector */}
              <div className="flex flex-wrap items-center gap-2">
                {CHART_TYPES.map(({ id, label, icon: Icon }) => {
                  const active = selectedChartTypes.includes(id)
                  return (
                    <button
                      key={id}
                      onClick={() => toggleChartType(id)}
                      className={clsx(
                        'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition',
                        active
                          ? 'bg-[#10A37F] text-white border-[#10A37F]'
                          : 'bg-[#191C1F] text-[#9AA5B1] border-[#343A40] hover:text-[#E8EEF2]'
                      )}
                    >
                      {active ? <Check className="w-3.5 h-3.5 text-white" /> : <Icon className="w-3.5 h-3.5" />}
                      {label}
                    </button>
                  )
                })}
                <button
                  onClick={() => setSelectedChartTypes(CHART_TYPES.map((t) => t.id))}
                  className="px-3 py-2 rounded-xl text-xs font-semibold border border-[#343A40] bg-[#191C1F] text-[#E8EEF2] hover:bg-[#2D3338] transition"
                >
                  Select All
                </button>
              </div>

              {/* Axis & Aggregation Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#9AA5B1] mb-1">
                    X-Axis / Category
                  </label>
                  <select
                    value={xAxisCol}
                    onChange={(e) => setXAxisCol(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm bg-[#191C1F] border-[#343A40] text-[#E8EEF2]"
                  >
                    {analysis.all_columns.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#9AA5B1] mb-1">
                    Y-Axis / Metric
                  </label>
                  <select
                    value={yAxisCol}
                    onChange={(e) => setYAxisCol(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm bg-[#191C1F] border-[#343A40] text-[#E8EEF2]"
                  >
                    {analysis.all_columns.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#9AA5B1] mb-1">
                    Aggregation
                  </label>
                  <select
                    value={aggregation}
                    onChange={(e) => setAggregation(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm bg-[#191C1F] border-[#343A40] text-[#E8EEF2]"
                  >
                    <option value="sum">Sum</option>
                    <option value="avg">Average</option>
                    <option value="count">Count</option>
                  </select>
                </div>
              </div>

              {/* Responsive Multi-Graph Apache ECharts Preview */}
              {chartConfigs.length > 0 && (
                <div className={clsx(
                  'grid gap-4',
                  chartConfigs.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'
                )}>
                  {chartConfigs.map(({ id, label, description, option }) => (
                    <div
                      key={id}
                      className="rounded-2xl border p-4 min-w-0 bg-[#191C1F] border-[#343A40]"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <p className="card-title text-[#E8EEF2]">{label}</p>
                          <p className="text-xs text-[#9AA5B1]">{description}</p>
                        </div>
                      </div>
                      <EChartBox option={option} height="310px" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="overflow-x-auto rounded-xl border border-[#343A40]">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#191C1F] text-[#E8EEF2] border-b border-[#343A40]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Column</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold">Missing</th>
                    <th className="px-4 py-3 font-semibold">Unique</th>
                    <th className="px-4 py-3 font-semibold">Min</th>
                    <th className="px-4 py-3 font-semibold">Max</th>
                    <th className="px-4 py-3 font-semibold">Mean</th>
                    <th className="px-4 py-3 font-semibold">Median / Top</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#343A40] bg-[#252A2E]">
                  {analysis.column_stats.map((col) => (
                    <tr key={col.name} className="hover:bg-[#2D3338]">
                      <td className="px-4 py-2.5 font-semibold text-[#E8EEF2]">{col.name}</td>
                      <td className="px-4 py-2.5">
                        <span className={clsx(
                          'px-2 py-0.5 rounded-full text-xs font-medium',
                          col.type === 'numeric'
                            ? 'bg-[#10A37F]/20 text-[#34D399]'
                            : 'bg-[#343A40] text-[#E8EEF2]'
                        )}>
                          {col.type}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-[#E8EEF2]">{col.missing}</td>
                      <td className="px-4 py-2.5 text-[#E8EEF2]">{col.unique}</td>
                      <td className="px-4 py-2.5 text-[#E8EEF2]">{col.min ?? '—'}</td>
                      <td className="px-4 py-2.5 text-[#E8EEF2]">{col.max ?? '—'}</td>
                      <td className="px-4 py-2.5 text-[#E8EEF2]">{col.mean ?? '—'}</td>
                      <td className="px-4 py-2.5 text-[#E8EEF2]">{col.median ?? col.top ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'preview' && (
            <div className="overflow-x-auto rounded-xl border border-[#343A40]">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#191C1F] text-[#E8EEF2] border-b border-[#343A40]">
                  <tr>
                    {analysis.all_columns.map((c) => (
                      <th key={c} className="px-4 py-3 font-semibold whitespace-nowrap">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#343A40] bg-[#252A2E]">
                  {analysis.records.slice(0, 10).map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#2D3338]">
                      {analysis.all_columns.map((c) => (
                        <td key={c} className="px-4 py-2.5 whitespace-nowrap text-[#E8EEF2]">
                          {row[c] !== null && row[c] !== undefined ? String(row[c]) : '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
