import { useEffect, useState } from 'react'
import client from '../api/client'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import { formatCurrency } from '../utils/format'
import { getInputClass, isPositiveNumber, isRequired, trimValue } from '../utils/validation'

const initialForm = {
  roomType: '',
  pricePerNight: '',
  status: 'Available',
}

function RoomsPage() {
  const [rooms, setRooms] = useState([])
  const [form, setForm] = useState(initialForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const loadRooms = async () => {
    try {
      setLoading(true)
      setError('')
      const response = await client.get('/rooms')
      setRooms(response.data || [])
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to fetch rooms.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRooms()
  }, [])

  const validate = () => {
    const errors = {}
    const roomType = trimValue(form.roomType)

    if (!isRequired(roomType)) {
      errors.roomType = 'Room type is required.'
    } else if (roomType.length < 2) {
      errors.roomType = 'Room type must be at least 2 characters.'
    }

    if (!isRequired(form.pricePerNight)) {
      errors.pricePerNight = 'Price per night is required.'
    } else if (!isPositiveNumber(form.pricePerNight)) {
      errors.pricePerNight = 'Price per night must be greater than 0.'
    }

    return errors
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      setError('Please fix the highlighted fields.')
      return
    }

    try {
      setSaving(true)
      await client.post('/rooms', {
        roomType: trimValue(form.roomType),
        pricePerNight: Number(form.pricePerNight),
        status: form.status,
      })
      setForm(initialForm)
      setFieldErrors({})
      setSuccess('Room created successfully.')
      await loadRooms()
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to create room.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <SectionCard title="Add Room" description="Create room records for accommodation inventory.">
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label htmlFor="roomType" className="field-label">
              Room Type
            </label>
            <input
              id="roomType"
              className={getInputClass(Boolean(fieldErrors.roomType))}
              value={form.roomType}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, roomType: event.target.value }))
                setFieldErrors((prev) => ({ ...prev, roomType: '' }))
              }}
              placeholder="e.g. Deluxe"
            />
            {fieldErrors.roomType ? <p className="field-error">{fieldErrors.roomType}</p> : null}
          </div>
          <div>
            <label htmlFor="pricePerNight" className="field-label">
              Price Per Night
            </label>
            <input
              id="pricePerNight"
              type="number"
              min="1"
              className={getInputClass(Boolean(fieldErrors.pricePerNight))}
              value={form.pricePerNight}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, pricePerNight: event.target.value }))
                setFieldErrors((prev) => ({ ...prev, pricePerNight: '' }))
              }}
              placeholder="e.g. 60000"
            />
            {fieldErrors.pricePerNight ? (
              <p className="field-error">{fieldErrors.pricePerNight}</p>
            ) : null}
          </div>
          <div>
            <label htmlFor="status" className="field-label">
              Status
            </label>
            <select
              id="status"
              className="field-input"
              value={form.status}
              onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))}
            >
              <option>Available</option>
              <option>Occupied</option>
              <option>Maintenance</option>
            </select>
          </div>
          {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
          {success ? (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>
          ) : null}
          <button type="submit" className="btn-primary w-full" disabled={saving}>
            {saving ? 'Saving...' : 'Save Room'}
          </button>
        </form>
      </SectionCard>

      <SectionCard
        title="Room List"
        description="Current inventory of all registered rooms."
        action={
          <button type="button" className="btn-ghost" onClick={loadRooms}>
            Refresh
          </button>
        }
      >
        <div className="overflow-x-auto rounded-xl border border-[#d2e8e4]">
          <table className="min-w-full divide-y divide-[#d2e8e4] text-sm">
            <thead className="bg-[#ecf8f6] text-left text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2">Room #</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Price</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8f3f1] bg-white">
              {rooms.length === 0 && !loading ? (
                <tr>
                  <td colSpan={4} className="px-3 py-4 text-slate-500">
                    No rooms found.
                  </td>
                </tr>
              ) : (
                rooms.map((room) => (
                  <tr key={room._id}>
                    <td className="px-3 py-2 font-semibold text-slate-700">{room.roomNumber}</td>
                    <td className="px-3 py-2">{room.roomType}</td>
                    <td className="px-3 py-2">{formatCurrency(room.pricePerNight)}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={room.status} />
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

export default RoomsPage
