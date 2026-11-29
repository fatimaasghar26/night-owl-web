// chartSetup.js — registers the Chart.js pieces we use, and holds shared chart colours/options.
// Chart.js is "tree-shakeable": we only register what we need, which keeps the site smaller.
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Filler, Tooltip, Legend)

// Text and grid colours from our theme
ChartJS.defaults.font.family = '"Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
ChartJS.defaults.color = '#665F45' // muted text for axes and legends (passes 4.5:1 on beige)

export const CHART_COLORS = {
  olive: '#514A36', // single-series marks (line, bars)
  oliveFill: 'rgba(81, 74, 54, 0.12)',
  grid: 'rgba(184, 178, 138, 0.45)', // khaki, faint — grid lines stay in the background
  // Two-category palette (female / male). Checked with a colour-blindness validator:
  // clearly different for protan/deutan/tritan vision and >= 3:1 contrast on our beige cards.
  female: '#A0612B', // terracotta
  male: '#2C78A8', // blue
  surface: '#EBE3C0', // card background — used as the 2px gap between doughnut slices
}

// Tooltip look shared by all charts
export const TOOLTIP = {
  backgroundColor: '#2F2A1D',
  titleColor: '#F8F2DC',
  bodyColor: '#F8F2DC',
  padding: 10,
  cornerRadius: 10,
  displayColors: true,
}

// Axis style shared by line and bar charts
export const axis = (title) => ({
  grid: { color: CHART_COLORS.grid, drawTicks: false },
  border: { display: false },
  ticks: { padding: 8, precision: 0 },
  title: title ? { display: true, text: title, color: '#665F45', font: { weight: '600' } } : undefined,
})
