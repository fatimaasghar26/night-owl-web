// ChartCard.jsx — a card with a title, a chart, and a "Show data table" option.
// The table makes the numbers available to screen readers and to anyone who
// can't tell the colours apart — a chart should never be the only way to read data.
//
// Props: title, subtitle, children (the chart), table: { columns: [..], rows: [[..], ..] }
function ChartCard({ title, subtitle, children, table }) {
  return (
    <section className="owl-card chart-card h-100">
      <h2 className="h5 mb-0">{title}</h2>
      {subtitle && <p className="small text-muted-owl mb-2">{subtitle}</p>}
      <div className="chart-box">{children}</div>
      {table && (
        <details className="chart-table mt-2">
          <summary>Show data table</summary>
          <div className="table-responsive mt-2" tabIndex={0} role="region" aria-label={`${title} data`}>
            <table className="table table-sm mb-0">
              <caption className="visually-hidden">{title}</caption>
              <thead>
                <tr>
                  {table.columns.map((c) => (
                    <th key={c} scope="col">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, i) => (i === 0 ? <th key={i} scope="row">{cell}</th> : <td key={i}>{cell}</td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  )
}

export default ChartCard
