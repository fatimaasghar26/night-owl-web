// AdminDashboard.jsx — KPI cards + 3 charts:
//   1. Walks per day (line)       — last 14 days
//   2. Users by gender (doughnut) — walkers only
//   3. Busiest areas (bar)        — most common destinations in walk requests
import { useState } from 'react'
import { Line, Doughnut, Bar } from 'react-chartjs-2'
import { Alert } from 'react-bootstrap'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getAdminStats, resetDemoData, clearAllData } from '../../services/dataService'
import ConfirmModal from '../../components/ConfirmModal'
import { CHART_COLORS, TOOLTIP, axis } from '../../utils/chartSetup'
import StatCard from '../../components/StatCard'
import ChartCard from '../../components/ChartCard'
import Loading from '../../components/Loading'

const DAYS = 14

// All the numbers come ready-made from GET /api/admin/stats, where MongoDB
// counts and groups them (aggregation pipelines). The browser only draws them:
//   { kpis, perDay: [{ label, count }], gender: { female, male }, areas: [[name, count]] }
function AdminDashboard() {
  const { data, loading, error } = useAsyncData(getAdminStats)
  const [resetting, setResetting] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearText, setClearText] = useState('') // must type CLEAR to confirm

  if (loading) return <Loading message="Crunching the numbers…" />
  if (error) return <Alert variant="danger">{error}</Alert>

  const { kpis, perDay, gender, areas } = data
  const totalWalks = perDay.reduce((sum, d) => sum + d.count, 0)
  const busiestDay = perDay.reduce((best, d) => (d.count > best.count ? d : best), perDay[0])

  async function handleReset() {
    if (!window.confirm('Reset all demo data? Changes you made (users, reports, alerts) will be lost.')) return
    setResetting(true)
    try {
      await resetDemoData()
      window.location.reload()
    } catch (err) {
      window.alert(err.message)
      setResetting(false)
    }
  }

  // Delete everything except the admin accounts, then reload the empty dashboard
  async function handleClear() {
    setResetting(true)
    try {
      await clearAllData()
      window.location.reload()
    } catch (err) {
      window.alert(err.message)
      setResetting(false)
      setConfirmClear(false)
    }
  }

  // ---------- Chart 1: walks per day (line) ----------
  const lineData = {
    labels: perDay.map((d) => d.label),
    datasets: [
      {
        label: 'Walks',
        data: perDay.map((d) => d.count),
        borderColor: CHART_COLORS.olive,
        backgroundColor: CHART_COLORS.oliveFill,
        borderWidth: 2,
        pointRadius: 4, // 8px markers
        pointHoverRadius: 6,
        pointBackgroundColor: CHART_COLORS.olive,
        pointBorderColor: CHART_COLORS.surface,
        pointBorderWidth: 2,
        fill: true,
        tension: 0, // straight lines: walks are counted per day, nothing happens "between" days
      },
    ],
  }
  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false }, // hover anywhere above a day
    plugins: { legend: { display: false }, tooltip: TOOLTIP }, // one series → the title names it
    scales: { x: { ...axis(), grid: { display: false } }, y: { ...axis('Walks'), beginAtZero: true } },
  }

  // ---------- Chart 2: users by gender (doughnut) ----------
  const doughnutData = {
    labels: ['Female', 'Male'],
    datasets: [
      {
        data: [gender.female, gender.male],
        backgroundColor: [CHART_COLORS.female, CHART_COLORS.male],
        borderColor: CHART_COLORS.surface, // 2px gap between slices
        borderWidth: 2,
        hoverOffset: 6,
      },
    ],
  }
  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '62%',
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true, padding: 16, color: '#2F2A1D' } },
      tooltip: {
        ...TOOLTIP,
        callbacks: {
          label: (ctx) => ` ${ctx.label}: ${ctx.parsed} (${Math.round((ctx.parsed / kpis.totalUsers) * 100)}%)`,
        },
      },
    },
  }

  // ---------- Chart 3: busiest areas (horizontal bar — long place names fit better) ----------
  const barData = {
    labels: areas.map(([name]) => name.replace(', Wah Cantt', '')),
    datasets: [
      {
        label: 'Walk requests',
        data: areas.map(([, count]) => count),
        backgroundColor: CHART_COLORS.olive,
        borderRadius: 4,
        borderSkipped: 'start', // rounded only at the bar's end, flat at the baseline
        barThickness: 18,
      },
    ],
  }
  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y',
    plugins: { legend: { display: false }, tooltip: TOOLTIP },
    scales: { x: { ...axis('Walk requests'), beginAtZero: true }, y: { ...axis(), grid: { display: false } } },
  }

  return (
    <>
      {/* ---------- KPI cards ---------- */}
      <h2 className="visually-hidden">Key numbers</h2>
      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3">
          <StatCard icon="users" label="Total users" value={kpis.totalUsers} hint={`${kpis.blocked} blocked`} />
        </div>
        <div className="col-6 col-xl-3">
          <StatCard
            icon="shield"
            label="Verified users"
            value={kpis.verified}
            tone="safe"
            hint={`${Math.round((kpis.verified / kpis.totalUsers) * 100)}% of all users`}
          />
        </div>
        <div className="col-6 col-xl-3">
          <StatCard icon="walk" label="Walks today" value={kpis.walksToday} hint={`${totalWalks} in the last ${DAYS} days`} />
        </div>
        <div className="col-6 col-xl-3">
          <StatCard
            icon="alert"
            label="Active SOS"
            value={kpis.activeSos}
            tone={kpis.activeSos ? 'danger' : 'olive'}
            hint={`${kpis.openReports} open reports`}
          />
        </div>
      </div>

      {/* ---------- Charts ---------- */}
      <div className="row g-4">
        <div className="col-12 col-xl-8">
          <ChartCard
            title="Walks per day"
            subtitle={`Last ${DAYS} days · busiest: ${busiestDay.label} (${busiestDay.count} walks)`}
            table={{ columns: ['Day', 'Walks'], rows: perDay.map((d) => [d.label, d.count]) }}
          >
            <Line data={lineData} options={lineOptions} aria-label={`Line chart of walks per day for the last ${DAYS} days`} role="img" />
          </ChartCard>
        </div>
        <div className="col-12 col-md-6 col-xl-4">
          <ChartCard
            title="Users by gender"
            subtitle="Walkers only — matching is always same-gender"
            table={{
              columns: ['Gender', 'Users', 'Share'],
              rows: [
                ['Female', gender.female, `${Math.round((gender.female / kpis.totalUsers) * 100)}%`],
                ['Male', gender.male, `${Math.round((gender.male / kpis.totalUsers) * 100)}%`],
              ],
            }}
          >
            <div className="doughnut-wrap">
              <Doughnut
                data={doughnutData}
                options={doughnutOptions}
                aria-label={`Doughnut chart: ${gender.female} female and ${gender.male} male users`}
                role="img"
              />
              <div className="doughnut-center" aria-hidden="true">
                <strong>{kpis.totalUsers}</strong>
                <span>users</span>
              </div>
            </div>
          </ChartCard>
        </div>
        <div className="col-12 col-md-6 col-xl-12">
          <ChartCard
            title="Busiest areas"
            subtitle="Most common destinations in walk requests"
            table={{ columns: ['Area', 'Walk requests'], rows: areas }}
          >
            <Bar data={barData} options={barOptions} aria-label="Bar chart of the busiest destination areas" role="img" />
          </ChartCard>
        </div>
      </div>

      <div className="d-flex justify-content-end flex-wrap gap-2 mt-4">
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={handleReset} disabled={resetting}>
          Reset demo data
        </button>
        <button
          type="button"
          className="btn btn-sm btn-outline-danger"
          onClick={() => {
            setClearText('')
            setConfirmClear(true)
          }}
          disabled={resetting}
        >
          Clear all data
        </button>
      </div>

      <ConfirmModal
        show={confirmClear}
        title="Clear all data?"
        confirmText="Clear everything"
        variant="danger"
        busy={resetting}
        confirmDisabled={clearText !== 'CLEAR'}
        onConfirm={handleClear}
        onCancel={() => setConfirmClear(false)}
      >
        <p>
          This deletes <strong>every</strong> walker and guardian account, walk, alert, report and feedback message.
          Only admin accounts are kept. <strong>It can't be undone</strong> — but <em>Reset demo data</em> can
          bring the demo data back.
        </p>
        <label htmlFor="clear-confirm" className="form-label">Type CLEAR to confirm</label>
        <input
          id="clear-confirm"
          className="form-control"
          value={clearText}
          onChange={(e) => setClearText(e.target.value)}
          autoComplete="off"
        />
      </ConfirmModal>
    </>
  )
}

export default AdminDashboard
