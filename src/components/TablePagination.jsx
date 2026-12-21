// TablePagination.jsx — "Showing 1–8 of 40" + page buttons under a table.
// The page itself slices the rows; this component only shows the controls.
import { Pagination } from 'react-bootstrap'

function TablePagination({ page, pageSize, totalItems, onChange }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  if (totalItems === 0) return null

  const first = (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, totalItems)

  return (
    <nav
      className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 mt-3"
      aria-label="Table pages"
    >
      <span className="small text-muted-owl">
        Showing {first}–{last} of {totalItems}
      </span>
      <Pagination className="owl-pagination mb-0">
        <Pagination.Prev disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="Previous page" />
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
          <Pagination.Item
            key={n}
            active={n === page}
            onClick={() => onChange(n)}
            aria-label={`Page ${n}`}
            aria-current={n === page ? 'page' : undefined}
          >
            {n}
          </Pagination.Item>
        ))}
        <Pagination.Next disabled={page === totalPages} onClick={() => onChange(page + 1)} aria-label="Next page" />
      </Pagination>
    </nav>
  )
}

export default TablePagination
