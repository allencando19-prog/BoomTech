export default function Pagination({ label, page, pageCount, setPage, total, itemLabel }) {
  if (itemLabel) {
    if (total === 0) return null
    return (
      <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-3 pt-2 text-sm text-slate-400">
        <span>{total.toLocaleString()} {itemLabel} · Page {page} of {pageCount}</span>
        <div className="play-pagination flex items-center gap-2">
          <button className="play-page-button px-3" disabled={page === 1} onClick={() => setPage(page - 1)} type="button">Previous</button>
          <button className="play-page-button px-3" disabled={page === pageCount} onClick={() => setPage(page + 1)} type="button">Next</button>
        </div>
      </nav>
    )
  }
  if (pageCount <= 1) return null

  const pageItems = pageCount <= 7
    ? Array.from({ length: pageCount }, (_, index) => index + 1)
    : page <= 4
      ? [1, 2, 3, 4, 5, pageCount]
      : page >= pageCount - 3
        ? [1, pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1, pageCount]
        : [1, page - 1, page, page + 1, pageCount]

  return (
    <nav aria-label={label} className="play-pagination flex flex-wrap items-center justify-center gap-1 pt-2">
    <button aria-label="First page" className="play-page-button" disabled={page === 1} onClick={() => setPage(1)} type="button">|&lt;</button>
    <button aria-label="Previous page" className="play-page-button" disabled={page === 1} onClick={() => setPage((current) => current - 1)} type="button">&lt;</button>
    {pageItems.map((pageNumber, index) => <span className="contents" key={pageNumber}>
      {index > 0 && pageNumber - pageItems[index - 1] > 1 && <span aria-hidden="true" className="play-page-ellipsis">…</span>}
      <button aria-current={page === pageNumber ? 'page' : undefined} aria-label={`Page ${pageNumber}`} className="play-page-button" onClick={() => setPage(pageNumber)} type="button">{pageNumber}</button>
    </span>)}
    <button aria-label="Next page" className="play-page-button" disabled={page === pageCount} onClick={() => setPage((current) => current + 1)} type="button">&gt;</button>
    <button aria-label="Last page" className="play-page-button" disabled={page === pageCount} onClick={() => setPage(pageCount)} type="button">&gt;|</button>
  </nav>
  )
}
