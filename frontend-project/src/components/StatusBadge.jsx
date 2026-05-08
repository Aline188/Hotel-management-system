const statusStyles = {
  Available: 'bg-emerald-100 text-emerald-700',
  Occupied: 'bg-orange-100 text-orange-700',
  Maintenance: 'bg-slate-200 text-slate-700',
  Pending: 'bg-yellow-100 text-yellow-700',
  Partial: 'bg-blue-100 text-blue-700',
  Paid: 'bg-emerald-100 text-emerald-700',
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        statusStyles[status] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {status}
    </span>
  )
}

export default StatusBadge
