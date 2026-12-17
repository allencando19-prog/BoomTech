import { useState } from 'react'

export default function usePagination(items, pageSize = 10) {
  const [selectedPage, setPage] = useState(1)
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const page = Math.min(selectedPage, pageCount)
  const visibleItems = items.slice((page - 1) * pageSize, page * pageSize)

  return { visibleItems, pagination: { page, pageCount, setPage } }
}
