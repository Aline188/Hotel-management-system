import { useEffect, useState } from 'react'
import client from '../api/client'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import { formatCurrency, formatDate } from '../utils/format'

function DashboardPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState({
    totalRooms: 0,
    availableRooms: 0,
    occupiedRooms: 0,
    totalGuests: 0,
    totalBookings: 0,
    todayExpectedIncome: 0,
  })
  const [latestBookings, setLatestBookings] = useState([])

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true)
        setError('')
        const today = new Date().toISOString().split('T')[0]

        const [roomsRes, guestsRes, bookingsRes, reportRes] = await Promise.all([
          client.get('/rooms'),
          client.get('/guests'),
          client.get('/bookings'),
          client.get(`/reports/daily-bookings?date=${today}`),
        ])

        const rooms = roomsRes.data || []
        const guests = guestsRes.data || []
        const bookings = bookingsRes.data || []

        setStats({
          totalRooms: rooms.length,
          availableRooms: rooms.filter((room) => room.status === 'Available').length,
          occupiedRooms: rooms.filter((room) => room.status === 'Occupied').length,
          totalGuests: guests.length,
          totalBookings: bookings.length,
          todayExpectedIncome: reportRes.data?.expectedIncome || 0,
        })
        setLatestBookings(bookings.slice(0, 5))
      } catch (apiError) {
        setError(apiError?.response?.data?.message || 'Failed to load dashboard data.')
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [])

  const cards = [
    { label: 'Total Rooms', value: stats.totalRooms },
    { label: 'Available Rooms', value: stats.availableRooms },
    { label: 'Occupied Rooms', value: stats.occupiedRooms },
    { label: 'Registered Guests', value: stats.totalGuests },
    { label: 'Total Bookings', value: stats.totalBookings },
    { label: 'Today Expected Income', value: formatCurrency(stats.todayExpectedIncome) },
  ]

  return (
    <div className="space-y-6">
      <SectionCard
        title="Operations Snapshot"
        description="Live summary of room booking activity and occupancy."
      >
        {error ? (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            {error}
          </p>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <article key={card.label} className="rounded-xl border border-[#d5ece8] bg-[#f8fefd] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {card.label}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#0a2f38]">
                {loading ? '...' : card.value}
              </p>
            </article>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Latest Bookings" description="Most recent room reservations entered in the system.">
        <div className="overflow-x-auto rounded-xl border border-[#d2e8e4]">
          <table className="min-w-full divide-y divide-[#d2e8e4] text-sm">
            <thead className="bg-[#ecf8f6] text-left text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2">Guest</th>
                <th className="px-3 py-2">Room</th>
                <th className="px-3 py-2">Check-In</th>
                <th className="px-3 py-2">Check-Out</th>
                <th className="px-3 py-2">Total</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8f3f1] bg-white">
              {latestBookings.length === 0 && !loading ? (
                <tr>
                  <td className="px-3 py-4 text-slate-500" colSpan={6}>
                    No bookings available yet.
                  </td>
                </tr>
              ) : (
                latestBookings.map((booking) => (
                  <tr key={booking._id}>
                    <td className="px-3 py-2 font-medium text-slate-700">
                      {booking.guest?.fullName || '-'}
                    </td>
                    <td className="px-3 py-2 text-slate-600">
                      {booking.room?.roomNumber || '-'} ({booking.room?.roomType || '-'})
                    </td>
                    <td className="px-3 py-2">{formatDate(booking.checkInDate)}</td>
                    <td className="px-3 py-2">{formatDate(booking.checkOutDate)}</td>
                    <td className="px-3 py-2 font-semibold">{formatCurrency(booking.totalAmount)}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={booking.paymentStatus} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  )
}

export default DashboardPage
