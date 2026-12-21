// PageHeader.jsx — the beige banner with a title at the top of inner pages.
// Reusable: <PageHeader title="About Us" subtitle="Why we built Night Owl" />
function PageHeader({ title, subtitle }) {
  return (
    <header className="page-header">
      <div className="container">
        <h1 className="mb-2">{title}</h1>
        {subtitle && <p className="lead">{subtitle}</p>}
      </div>
    </header>
  )
}

export default PageHeader
