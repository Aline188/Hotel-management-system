import { useEffect, useState } from 'react'
import client from '../api/client'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import { formatCurrency, formatDate } from '../utils/format'
import { getInputClass, isRequired, isValidDateInput } from '../utils/validation'

const today = new Date().toISOString().split('T')[0]

function ReportsPage() {
  const [bookings, setBookings] = useState([])
  const [guestBillBookingId, setGuestBillBookingId] = useState('')
  const [dailyDate, setDailyDate] = useState(today)
  const [guestBill, setGuestBill] = useState(null)
  const [dailyReport, setDailyReport] = useState(null)
  const [guestBillErrors, setGuestBillErrors] = useState({})
  const [dailyErrors, setDailyErrors] = useState({})
  const [error, setError] = useState('')
  const [loadingBill, setLoadingBill] = useState(false)
  const [loadingDaily, setLoadingDaily] = useState(false)

  useEffect(() => {
    const loadBookings = async () => {
      try {
        const response = await client.get('/bookings')
        const list = response.data || []
        setBookings(list)
        if (list.length > 0) {
          setGuestBillBookingId(list[0]._id)
        }
      } catch (apiError) {
        setError(apiError?.response?.data?.message || 'Failed to load bookings.')
      }
    }

    loadBookings()
  }, [])

  const fetchGuestBill = async () => {
    if (!isRequired(guestBillBookingId)) {
      setGuestBillErrors({ guestBillBookingId: 'Choose a booking to generate guest bill.' })
      setError('Please fix the highlighted report field.')
      return
    }

    try {
      setLoadingBill(true)
      setError('')
      setGuestBillErrors({})
      const response = await client.get(`/reports/guest-bill/${guestBillBookingId}`)
      setGuestBill(response.data)
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to generate guest bill.')
      setGuestBill(null)
    } finally {
      setLoadingBill(false)
    }
  }

  const fetchDailyReport = async () => {
    if (!isRequired(dailyDate)) {
      setDailyErrors({ dailyDate: 'Report date is required.' })
      setError('Please fix the highlighted report field.')
      return
    }

    if (!isValidDateInput(dailyDate)) {
      setDailyErrors({ dailyDate: 'Report date is invalid.' })
      setError('Please fix the highlighted report field.')
      return
    }

    try {
      setLoadingDaily(true)
      setError('')
      setDailyErrors({})
      const response = await client.get(`/reports/daily-bookings?date=${dailyDate}`)
      setDailyReport(response.data)
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to generate daily report.')
      setDailyReport(null)
    } finally {
      setLoadingDaily(false)
    }
  }

  return (
    <div className="space-y-6">
      {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard title="Guest Bill Report" description="Generate invoice details for a selected booking.">
          <div className="space-y-3">
            <div>
              <label className="field-label">Booking</label>
              <select
                className={getInputClass(Boolean(guestBillErrors.guestBillBookingId))}
                value={guestBillBookingId}
                onChange={(event) => {
                  setGuestBillBookingId(event.target.value)
                  setGuestBillErrors((prev) => ({ ...prev, guestBillBookingId: '' }))
                }}
              >
                <option value="">Select booking</option>
                {bookings.map((booking) => (
                  <option key={booking._id} value={booking._id}>
                    {booking.guest?.fullName || '-'} | Room {booking.room?.roomNumber || '-'}
                  </option>
                ))}
              </select>
              {guestBillErrors.guestBillBookingId ? (
                <p className="field-error">{guestBillErrors.guestBillBookingId}</p>
              ) : null}
            </div>
            <button type="button" className="btn-primary w-full" onClick={fetchGuestBill} disabled={loadingBill}>
              {loadingBill ? 'Generating...' : 'Generate Guest Bill'}
            </button>
          </div>

          {guestBill ? (
            <div className="mt-4 space-y-3 rounded-xl border border-[#d2e8e4] bg-[#f8fefd] p-3 text-sm">
              <div className="grid gap-2 sm:grid-cols-2">
                <p>
                  <span className="font-semibold text-slate-700">Guest:</span> {guestBill.guest.fullName}
                </p>
                <p>
                  <span className="font-semibold text-slate-700">Room:</span>{' '}
                  {guestBill.room.roomNumber} ({guestBill.room.roomType})
                </p>
                <p>
                  <span className="font-semibold text-slate-700">Check-In:</span>{' '}
                  {formatDate(guestBill.stay.checkInDate)}
                </p>
                <p>
                  <span className="font-semibold text-slate-700">Check-Out:</span>{' '}
                  {formatDate(guestBill.stay.checkOutDate)}
                </p>
              </div>

              <div className="grid gap-2 rounded-lg bg-white p-3 sm:grid-cols-3">
                <p>
                  <span className="font-semibold text-slate-700">Total:</span>{' '}
                  {formatCurrency(guestBill.billing.totalAmount)}
                </p>
                <p>
                  <span className="font-semibold text-slate-700">Paid:</span>{' '}
                  {formatCurrency(guestBill.billing.totalPaid)}
                </p>
                <p>
                  <span className="font-semibold text-slate-700">Balance:</span>{' '}
                  {formatCurrency(guestBill.billing.balance)}
                </p>
              </div>

              <StatusBadge status={guestBill.billing.paymentStatus} />
            </div>
          ) : null}
        </SectionCard>

        <SectionCard title="Daily Booking Report" description="Daily occupancy and income summary report.">
          <div className="space-y-3">
            <div>
              <label className="field-label">Report Date</label>
              <input
                type="date"
                className={getInputClass(Boolean(dailyErrors.dailyDate))}
                value={dailyDate}
                onChange={(event) => {
                  setDailyDate(event.target.value)
                  setDailyErrors((prev) => ({ ...prev, dailyDate: '' }))
                }}
              />
              {dailyErrors.dailyDate ? <p className="field-error">{dailyErrors.dailyDate}</p> : null}
            </div>
            <button
              type="button"
              className="btn-primary w-full"
              onClick={fetchDailyReport}
              disabled={loadingDaily}
            >
              {loadingDaily ? 'Generating...' : 'Generate Daily Report'}
            </button>
          </div>

          {dailyReport ? (
            <div className="mt-4 space-y-3 rounded-xl border border-[#d2e8e4] bg-[#f8fefd] p-3 text-sm">
              <div className="grid gap-2 sm:grid-cols-2">
                <p>
                  <span className="font-semibold text-slate-700">Date:</span> {dailyReport.reportDate}
                </p>
                <p>
                  <span className="font-semibold text-slate-700">Total Bookings:</span>{' '}
                  {dailyReport.totalBookings}
                </p>
                <p>
                  <span className="font-semibold text-slate-700">Rooms Occupied:</span>{' '}
                  {dailyReport.roomsOccupied}
                </p>
                <p>
                  <span className="font-semibold text-slate-700">Expected Income:</span>{' '}
                  {formatCurrency(dailyReport.expectedIncome)}
                </p>
                <p>
                  <span className="font-semibold text-slate-700">Received Income:</span>{' '}
                  {formatCurrency(dailyReport.receivedIncome)}
                </p>
              </div>
            </div>
          ) : null}
        </SectionCard>
      </div>

      <SectionCard title="Daily Report Records" description="Detailed booking records for the selected report date.">
        <div className="overflow-x-auto rounded-xl border border-[#d2e8e4]">
          <table className="min-w-full divide-y divide-[#d2e8e4] text-sm">
            <thead className="bg-[#ecf8f6] text-left text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2">Guest</th>
                <th className="px-3 py-2">Room</th>
                <th className="px-3 py-2">Check-In</th>
                <th className="px-3 py-2">Check-Out</th>
                <th className="px-3 py-2">Amount</th>
                <th className="px-3 py-2">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8f3f1] bg-white">
              {!dailyReport || (dailyReport.bookings || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-slate-500">
                    No report records available. Generate a daily report first.
                  </td>
                </tr>
              ) : (
                dailyReport.bookings.map((booking) => (
                  <tr key={booking.bookingId}>
                    <td className="px-3 py-2 font-medium text-slate-700">{booking.guestName}</td>
                    <td className="px-3 py-2">
                      {booking.roomNumber} ({booking.roomType})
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

export default ReportsPage
