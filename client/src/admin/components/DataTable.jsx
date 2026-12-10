// The table used by every list page: sorting, pagination, loading, empty and error states,
// and (optionally) check boxes for bulk actions.
//
// columns: [{ key, header, render?(row), sort?(row) -> text or number, align?: "right" }]
import React, { useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import Pagination from "./Pagination";
import EmptyState, { ErrorState } from "./EmptyState";
import { Skeleton } from "./LoadingSpinner";

export default function DataTable({
  columns, rows, loading, error, onRetry, empty,
  rowKey = (row) => row.id,
  selected, onSelect, // selected = array of ids; leave out for no check boxes
  resetKey = "",      // change it (e.g. the search text) to jump back to page 1
}) {
  const [sort, setSort] = useState(null); // { key, direction: 1 | -1 }
  const [pageSize, setPageSize] = useState(10);
  const [pageState, setPageState] = useState({ page: 1, resetKey });

  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (loading) return <div className="adm-pad"><Skeleton rows={6} height={34} /></div>;
  if (rows.length === 0) return empty || <EmptyState title="Nothing here yet" />;

  const column = sort && columns.find((c) => c.key === sort.key);
  const sorted = column
    ? [...rows].sort((a, b) => {
        const x = column.sort(a);
        const y = column.sort(b);
        return sort.direction * (typeof x === "number" ? x - y : String(x).localeCompare(String(y)));
      })
    : rows;

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const page = pageState.resetKey === resetKey ? Math.min(pageState.page, pages) : 1;
  const setPage = (value) => setPageState({ page: value, resetKey });
  const visible = sorted.slice((page - 1) * pageSize, page * pageSize);

  const selectable = Boolean(onSelect);
  const visibleIds = visible.map(rowKey);
  const allChecked = selectable && visibleIds.every((id) => selected.includes(id));

  function toggleAll() {
    onSelect(allChecked ? selected.filter((id) => !visibleIds.includes(id)) : [...new Set([...selected, ...visibleIds])]);
  }
  function toggle(id) {
    onSelect(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  }
  function toggleSort(key) {
    setSort((s) => (s?.key !== key ? { key, direction: 1 } : s.direction === 1 ? { key, direction: -1 } : null));
    setPage(1);
  }

  return (
    <>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              {selectable && (
                <th className="adm-check"><input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label="Select all on this page" /></th>
              )}
              {columns.map((c) => {
                const active = sort?.key === c.key;
                const Icon = !active ? ArrowUpDown : sort.direction === 1 ? ArrowUp : ArrowDown;
                return (
                  <th key={c.key} className={c.align} aria-sort={active ? (sort.direction === 1 ? "ascending" : "descending") : undefined}>
                    {c.sort ? (
                      <button type="button" onClick={() => toggleSort(c.key)}>{c.header} <Icon size={12} aria-hidden="true" /></button>
                    ) : c.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => {
              const id = rowKey(row);
              return (
                <tr key={id} className={selectable && selected.includes(id) ? "selected" : ""}>
                  {selectable && (
                    <td className="adm-check"><input type="checkbox" checked={selected.includes(id)} onChange={() => toggle(id)} aria-label={`Select ${row.name || id}`} /></td>
                  )}
                  {columns.map((c) => <td key={c.key} className={c.align}>{c.render ? c.render(row) : row[c.key]}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageSize={pageSize} total={sorted.length} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1); }} />
    </>
  );
}
