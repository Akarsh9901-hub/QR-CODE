import { useMemo, useState } from 'react'
import { format, subDays, isSameDay } from 'date-fns'
import type { Order } from '../../types/ordering'

type Props = {
  orders: Order[]
  onShowAll: () => void
}

export default function TransactionStatsChart({ orders, onShowAll }: Props) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  const buckets = useMemo(() => {
    const today = new Date()
    const days = Array.from({ length: 7 }, (_, i) => subDays(today, 6 - i))

    return days.map(day => {
      const dayOrders = orders.filter(o => isSameDay(new Date(o.createdAt), day))
      const totalCount = dayOrders.length
      const approvedCount = dayOrders.filter(
        o => !['pending_approval', 'rejected', 'cancelled'].includes(o.status)
      ).length
      return {
        label: format(day, 'd MMM'),
        totalCount,
        approvedCount,
      }
    })
  }, [orders])

  const maxVal = useMemo(
    () => Math.max(4, ...buckets.map(b => Math.max(b.totalCount, b.approvedCount))),
    [buckets]
  )

  return (
    <section className="admin-panel stats-panel" aria-label="Transaction stats">
      <div className="panel-header">
        <div>
          <h2>Transaction Stats</h2>
          <span className="panel-note">7-day local order volume (Orders vs Approved)</span>
        </div>
        <button type="button" className="btn-secondary btn-sm" onClick={onShowAll}>
          Show All
        </button>
      </div>

      <div className="chart-legend">
        <span>
          <i className="legend-dot legend-dot--gold" /> Total Orders
        </span>
        <span>
          <i className="legend-dot legend-dot--green" /> Approved / Fulfilled
        </span>
      </div>

      <div className="bar-chart-wrap">
        {buckets.map((bucket, idx) => {
          const totalPct = Math.round((bucket.totalCount / maxVal) * 100)
          const approvedPct = Math.round((bucket.approvedCount / maxVal) * 100)
          const isHovered = hoveredIdx === idx

          return (
            <div
              key={bucket.label}
              className="bar-group"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {isHovered && (
                <div className="chart-tooltip" role="status">
                  <div>
                    <i className="legend-dot legend-dot--gold" /> Orders:{' '}
                    <strong>{bucket.totalCount}</strong>
                  </div>
                  <div>
                    <i className="legend-dot legend-dot--green" /> Approved:{' '}
                    <strong>{bucket.approvedCount}</strong>
                  </div>
                </div>
              )}

              <div className="bars-pair">
                <div
                  className="bar-col bar-col--gold"
                  style={{ height: `${Math.max(4, totalPct)}%` }}
                  title={`${bucket.label}: ${bucket.totalCount} orders`}
                />
                <div
                  className="bar-col bar-col--green"
                  style={{ height: `${Math.max(4, approvedPct)}%` }}
                  title={`${bucket.label}: ${bucket.approvedCount} approved`}
                />
              </div>
              <span className="bar-label">{bucket.label}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
