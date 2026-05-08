import { useEffect, useState } from 'react'
import client from '../api/client'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import { formatCurrency, formatDate, toDateInput } from '../utils/format'
import { getInputClass, isAfterDate, isRequired, isValidDateInput } from '../utils/validation'

const initialCreateForm = {
  guestId: '',
  roomId: '',
  checkInDate: '',
  checkOutDate: '',
}

const initialEditForm = {
  guestId: '',
  roomId: '',
  checkInDate: '',
  checkOutDate: '',
  paymentStatus: 'Pending',
}

function BookingsPage() {
  const [rooms, setRooms] = useState([])
  const [guests, setGuests] = useState([])
  const [bookings, setBookings] = useState([])
  const [createForm, setCreateForm] = useState(initialCreateForm)
  const [editForm, setEditForm] = useState(initialEditForm)
  const [createErrors, setCreateErrors] = useState({})
  const [editErrors, setEditErrors] = useState({})
  const [editingId, setEditingId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')
      const [roomsRes, guestsRes, bookingsRes] = await Promise.all([
        client.get('/rooms'),
        client.get('/guests'),
        client.get('/bookings'),
      ])

      setRooms(roomsRes.data || [])
      setGuests(guestsRes.data || [])
      setBookings(bookingsRes.data || [])
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to load booking data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const getDateErrors = (checkInDate, checkOutDate) => {
    const errors = {}

    if (!isRequired(checkInDate)) {
      errors.checkInDate = 'Check-in date is required.'
    } else if (!isValidDateInput(checkInDate)) {
      errors.checkInDate = 'Check-in date is invalid.'
    }

    if (!isRequired(checkOutDate)) {
      errors.checkOutDate = 'Check-out date is required.'
    } else if (!isValidDateInput(checkOutDate)) {
      errors.checkOutDate = 'Check-out date is invalid.'
    }

    if (
      isRequired(checkInDate) &&
      isRequired(checkOutDate) &&
      isValidDateInput(checkInDate) &&
      isValidDateInput(checkOutDate) &&
      !isAfterDate(checkInDate, checkOutDate)
    ) {
      errors.checkOutDate = 'Check-out date must be after check-in date.'
    }

    return errors
  }

  const validateCreateForm = () => {
    const errors = {}

    if (!isRequired(createForm.guestId)) {
      errors.guestId = 'Guest is required.'
    }

    if (!isRequired(createForm.roomId)) {
      errors.roomId = 'Room is required.'
    }

    return { ...errors, ...getDateErrors(createForm.checkInDate, createForm.checkOutDate) }
  }

  const validateEditForm = () => {
    const errors = {}

    if (!editingId) {
      errors.general = 'Select a booking from the table before updating.'
      return errors
    }

    if (!isRequired(editForm.guestId)) {
      errors.guestId = 'Guest is required.'
    }

    if (!isRequired(editForm.roomId)) {
      errors.roomId = 'Room is required.'
    }

    return { ...errors, ...getDateErrors(editForm.checkInDate, editForm.checkOutDate) }
  }

  const createBooking = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    const validationErrors = validateCreateForm()
    if (Object.keys(validationErrors).length > 0) {
      setCreateErrors(validationErrors)
      setError('Please fix the highlighted booking form fields.')
      return
    }

    try {
      setSaving(true)
      await client.post('/bookings', createForm)
      setCreateForm(initialCreateForm)
      setCreateErrors({})
      setSuccess('Booking created successfully.')
      await loadData()
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to create booking.')
    } finally {
      setSaving(false)
    }
  }

  const startEdit = (booking) => {
    setEditingId(booking._id)
    setEditForm({
      guestId: booking.guest?._id || '',
      roomId: booking.room?._id || '',
      checkInDate: toDateInput(booking.checkInDate),
      checkOutDate: toDateInput(booking.checkOutDate),
      paymentStatus: booking.paymentStatus || 'Pending',
    })
    setEditErrors({})
    setError('')
    setSuccess('')
  }

  const updateBooking = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const validationErrors = validateEditForm()
    if (Object.keys(validationErrors).length > 0) {
      setEditErrors(validationErrors)
      setError(validationErrors.general || 'Please fix the highlighted update form fields.')
      return
    }

    try {
      setSaving(true)
      await client.put(`/bookings/${editingId}`, editForm)
      setSuccess('Booking updated successfully.')
      setEditingId('')
      setEditForm(initialEditForm)
      setEditErrors({})
      await loadData()
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to update booking.')
    } finally {
      setSaving(false)
    }
  }

  const deleteBooking = async (bookingId) => {
    const confirmed = window.confirm('Delete this booking and its payments?')
    if (!confirmed) return

    try {
      setError('')
      setSuccess('')
      await client.delete(`/bookings/${bookingId}`)
      setSuccess('Booking deleted successfully.')
      if (editingId === bookingId) {
        setEditingId('')
        setEditForm(initialEditForm)
        setEditErrors({})
      }
      await loadData()
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to delete booking.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard title="Create Booking" description="Assign room and stay dates to a selected guest.">
          <form onSubmit={createBooking} className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="field-label">Guest</label>
              <select
                className={getInputClass(Boolean(createErrors.guestId))}
                value={createForm.guestId}
                onChange={(event) => {
                  setCreateForm((prev) => ({ ...prev, guestId: event.target.value }))
                  setCreateErrors((prev) => ({ ...prev, guestId: '' }))
                }}
              >
                <option value="">Select guest</option>
                {guests.map((guest) => (
                  <option key={guest._id} value={guest._id}>
                    {guest.fullName}
                  </option>
                ))}
              </select>
              {createErrors.guestId ? <p className="field-error">{createErrors.guestId}</p> : null}
            </div>
            <div className="sm:col-span-2">
              <label className="field-label">Room</label>
              <select
                className={getInputClass(Boolean(createErrors.roomId))}
                value={createForm.roomId}
                onChange={(event) => {
                  setCreateForm((prev) => ({ ...prev, roomId: event.target.value }))
                  setCreateErrors((prev) => ({ ...prev, roomId: '' }))
                }}
              >
                <option value="">Select room</option>
                {rooms.map((room) => (
                  <option key={room._id} value={room._id}>
                    {room.roomNumber} - {room.roomType}
                  </option>
                ))}
              </select>
              {createErrors.roomId ? <p className="field-error">{createErrors.roomId}</p> : null}
            </div>
            <div>
              <label className="field-label">Check-In Date</label>
              <input
                type="date"
                className={getInputClass(Boolean(createErrors.checkInDate))}
                value={createForm.checkInDate}
                onChange={(event) => {
                  setCreateForm((prev) => ({ ...prev, checkInDate: event.target.value }))
                  setCreateErrors((prev) => ({ ...prev, checkInDate: '' }))
                }}
              />
              {createErrors.checkInDate ? (
                <p className="field-error">{createErrors.checkInDate}</p>
              ) : null}
            </div>
            <div>
              <label className="field-label">Check-Out Date</label>
              <input
                type="date"
                className={getInputClass(Boolean(createErrors.checkOutDate))}
                value={createForm.checkOutDate}
                onChange={(event) => {
                  setCreateForm((prev) => ({ ...prev, checkOutDate: event.target.value }))
                  setCreateErrors((prev) => ({ ...prev, checkOutDate: '' }))
                }}
              />
              {createErrors.checkOutDate ? (
                <p className="field-error">{createErrors.checkOutDate}</p>
              ) : null}
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="btn-primary w-full" disabled={saving}>
                {saving ? 'Saving...' : 'Create Booking'}
              </button>
            </div>
          </form>
        </SectionCard>

        <SectionCard title="Update Booking" description="Edit or change transaction records for a selected booking.">
          <form onSubmit={updateBooking} className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="field-label">Guest</label>
              <select
                className={getInputClass(Boolean(editErrors.guestId))}
                value={editForm.guestId}
                onChange={(event) => {
                  setEditForm((prev) => ({ ...prev, guestId: event.target.value }))
                  setEditErrors((prev) => ({ ...prev, guestId: '' }))
                }}
                disabled={!editingId}
              >
                <option value="">Select guest</option>
                {guests.map((guest) => (
                  <option key={guest._id} value={guest._id}>
                    {guest.fullName}
                  </option>
                ))}
              </select>
              {editErrors.guestId ? <p className="field-error">{editErrors.guestId}</p> : null}
            </div>
            <div className="sm:col-span-2">
              <label className="field-label">Room</label>
              <select
                className={getInputClass(Boolean(editErrors.roomId))}
                value={editForm.roomId}
                onChange={(event) => {
                  setEditForm((prev) => ({ ...prev, roomId: event.target.value }))
                  setEditErrors((prev) => ({ ...prev, roomId: '' }))
                }}
                disabled={!editingId}
              >
                <option value="">Select room</option>
                {rooms.map((room) => (
                  <option key={room._id} value={room._id}>
                    {room.roomNumber} - {room.roomType}
                  </option>
                ))}
              </select>
              {editErrors.roomId ? <p className="field-error">{editErrors.roomId}</p> : null}
            </div>
            <div>
              <label className="field-label">Check-In Date</label>
              <input
                type="date"
                className={getInputClass(Boolean(editErrors.checkInDate))}
                value={editForm.checkInDate}
                onChange={(event) => {
                  setEditForm((prev) => ({ ...prev, checkInDate: event.target.value }))
                  setEditErrors((prev) => ({ ...prev, checkInDate: '' }))
                }}
                disabled={!editingId}
              />
              {editErrors.checkInDate ? <p className="field-error">{editErrors.checkInDate}</p> : null}
            </div>
            <div>
              <label className="field-label">Check-Out Date</label>
              <input
                type="date"
                className={getInputClass(Boolean(editErrors.checkOutDate))}
                value={editForm.checkOutDate}
                onChange={(event) => {
                  setEditForm((prev) => ({ ...prev, checkOutDate: event.target.value }))
                  setEditErrors((prev) => ({ ...prev, checkOutDate: '' }))
                }}
                disabled={!editingId}
              />
              {editErrors.checkOutDate ? <p className="field-error">{editErrors.checkOutDate}</p> : null}
            </div>
            <div className="sm:col-span-2">
              <label className="field-label">Payment Status</label>
              <select
                className="field-input"
                value={editForm.paymentStatus}
                onChange={(event) =>
                  setEditForm((prev) => ({ ...prev, paymentStatus: event.target.value }))
                }
                disabled={!editingId}
              >
                <option>Pending</option>
                <option>Partial</option>
                <option>Paid</option>
              </select>
            </div>
            <div className="sm:col-span-2 flex gap-2">
              <button type="submit" className="btn-primary w-full" disabled={!editingId || saving}>
                {saving ? 'Updating...' : 'Update Booking'}
              </button>
              <button
                type="button"
                className="btn-ghost w-full"
                onClick={() => {
                  setEditingId('')
                  setEditForm(initialEditForm)
                  setEditErrors({})
                }}
              >
                Clear
              </button>
            </div>
          </form>
        </SectionCard>
      </div>

      <SectionCard
        title="Booking Transactions"
        description="Retrieve and manage booking transaction records."
        action={
          <button type="button" className="btn-ghost" onClick={loadData}>
            Refresh
          </button>
        }
      >
        {error ? <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
        {success ? (
          <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>
        ) : null}
        <div className="overflow-x-auto rounded-xl border border-[#d2e8e4]">
          <table className="min-w-full divide-y divide-[#d2e8e4] text-sm">
            <thead className="bg-[#ecf8f6] text-left text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2">Guest</th>
                <th className="px-3 py-2">Room</th>
                <th className="px-3 py-2">Stay</th>
                <th className="px-3 py-2">Nights</th>
                <th className="px-3 py-2">Total</th>
                <th className="px-3 py-2">Payment</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8f3f1] bg-white">
              {bookings.length === 0 && !loading ? (
                <tr>
                  <td colSpan={7} className="px-3 py-4 text-slate-500">
                    No bookings found.
                  </td>
                </tr>
              ) : (
                bookings.map((booking) => (
                  <tr key={booking._id}>
                    <td className="px-3 py-2 font-medium text-slate-700">
                      {booking.guest?.fullName || '-'}
                    </td>
                    <td className="px-3 py-2">
                      {booking.room?.roomNumber || '-'} ({booking.room?.roomType || '-'})
                    </td>
                    <td className="px-3 py-2">
                      {formatDate(booking.checkInDate)} - {formatDate(booking.checkOutDate)}
                    </td>
                    <td className="px-3 py-2">{booking.numberOfNights}</td>
                    <td className="px-3 py-2 font-semibold">{formatCurrency(booking.totalAmount)}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={booking.paymentStatus} />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => startEdit(booking)} className="btn-ghost px-3 py-1.5">
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBooking(booking._id)}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                        >
                          Delete
                        </button>
                      </div>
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

export default BookingsPage
