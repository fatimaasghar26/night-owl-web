// Icon.jsx — small line icons drawn with inline SVG (no extra icon library needed).
// Usage: <Icon name="shield" size={28} />
// Icons are decorative (aria-hidden), so always put a text label next to them.

// Each icon is just one or more SVG path "d" strings on a 24x24 grid
const ICONS = {
  shield: ['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z', 'M9 12l2 2 4-4'],
  users: ['M9 11a4 4 0 100-8 4 4 0 000 8z', 'M2 21v-1a6 6 0 0112 0v1', 'M16 3.5a4 4 0 010 7.5', 'M18 14a6 6 0 014 6v1'],
  mapPin: ['M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12z', 'M12 11.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z'],
  alert: ['M12 3l10 18H2L12 3z', 'M12 10v5', 'M12 18h.01'],
  clock: ['M12 21a9 9 0 100-18 9 9 0 000 18z', 'M12 7v5l3 2'],
  heart: ['M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z'],
  check: ['M12 21a9 9 0 100-18 9 9 0 000 18z', 'M8 12l3 3 5-6'],
  phone: ['M5 3h4l2 5-3 2a11 11 0 006 6l2-3 5 2v4a2 2 0 01-2 2A17 17 0 013 5a2 2 0 012-2z'],
  idCard: ['M3 5h18v14H3z', 'M8 12a2 2 0 100-4 2 2 0 000 4z', 'M5 16a3 3 0 016 0', 'M14 9h4', 'M14 13h4'],
  route: ['M6 19a2 2 0 100-4 2 2 0 000 4z', 'M18 9a2 2 0 100-4 2 2 0 000 4z', 'M8 17h7a3 3 0 000-6H9a3 3 0 010-6h7'],
  chat: ['M4 5h16v11H9l-5 4V5z', 'M8 9h8', 'M8 12h5'],
  walk: ['M13 4.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z', 'M10 22l2-7 3 3v4', 'M8 11l3-4 3 2 2 3', 'M11 7l-1 6'],
  moon: ['M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z'],
  lightbulb: ['M9 18h6', 'M10 21h4', 'M12 3a6 6 0 00-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0012 3z'],
  mail: ['M3 5h18v14H3z', 'M3 6l9 7 9-7'],
  star: ['M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9L12 3z'],
  chart: ['M3 21h18', 'M6 17v-6', 'M11 17V5', 'M16 17v-9', 'M21 17v-3'],
  flag: ['M5 21V4', 'M5 4h11l-2 4 2 4H5'],
  graduation: ['M2 9l10-5 10 5-10 5L2 9z', 'M6 11v5c3 2 9 2 12 0v-5', 'M22 9v6'],
}

function Icon({ name, size = 24, className = '', strokeWidth = 1.8 }) {
  const paths = ICONS[name]
  if (!paths) return null // unknown name → draw nothing instead of crashing

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor" /* takes the colour of the surrounding text */
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

export default Icon
