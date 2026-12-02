import type { OrderStatus } from '../../types/ordering'

const STATUS_META: Record<OrderStatus, { label: string; className: string }> = {
  pending_approval: { label: 'Pending Approval', className: 'status-badge--pending' },
  approved: { label: 'Approved', className: 'status-badge--approved' },
  preparing: { label: 'Preparing', className: 'status-badge--preparing' },
  ready: { label: 'Ready to Serve', className: 'status-badge--ready' },
  served: { label: 'Served', className: 'status-badge--served' },
  completed: { label: 'Completed', className: 'status-badge--completed' },
  rejected: { label: 'Rejected', className: 'status-badge--rejected' },
  cancelled: { label: 'Cancelled', className: 'status-badge--cancelled' },
}

export default function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = STATUS_META[status]
  return <span className={`status-badge ${meta.className}`}>{meta.label}</span>
}
