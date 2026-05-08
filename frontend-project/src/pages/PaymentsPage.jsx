import { useEffect, useState } from 'react'
import client from '../api/client'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import { formatCurrency, formatDate, toDateInput } from '../utils/format'
import {
  getInputClass,
  isPositiveNumber,
  isRequired,
  isValidDateInput,
  trimValue,
} from '../utils/validation'

const today = new Date().toISOString().split('T')[0]

const initialCreateForm = {
  bookingId: '',
  paymentDate: today,
  amountPaid: '',
  receivedBy: '',
}

const initialEditForm = {
  paymentDate: '',
  amountPaid: '',
  receivedBy: '',
}

function PaymentsPage() {
  const [bookings, setBookings] = useState([])
  const [selectedBookingId, setSelectedBookingId] = useState('')
  const [payments, setPayments] = useState([])
  const [createForm, setCreateForm] = useState(initialCreateForm)
  const [editingPaymentId, setEditingPaymentId] = useState('')
  const [editForm, setEditForm] = useState(initialEditForm)
  const [createErrors, setCreateErrors] = useState({})
  const [editErrors, setEditErrors] = useState({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const loadBookings = async () => {
    const response = await client.get('/bookings')
    const list = response.data || []
    setBookings(list)

    if (!selectedBookingId && list.length > 0) {
      setSelectedBookingId(list[0]._id)
      setCreateForm((prev) => ({ ...prev, bookingId: list[0]._id }))
    }
  }

  const loadPayments = async (bookingId) => {
    if (!bookingId) {
      setPayments([])
      return
    }
    const response = await client.get(`/payments/booking/${bookingId}`)
    setPayments(response.data || [])
  }

  const reloadAll = async (bookingId = selectedBookingId) => {
    try {
      setLoading(true)
      setError('')
      await loadBookings()
      await loadPayments(bookingId)
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to load payment data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    reloadAll('')
  }, [])

  useEffect(() => {
    if (selectedBookingId) {
      setCreateForm((prev) => ({ ...prev, bookingId: selectedBookingId }))
      loadPayments(selectedBookingId).catch(() => {})
    }
  }, [selectedBookingId])

  const validateCreateForm = () => {
    const errors = {}

    if (!isRequired(createForm.bookingId)) {
      errors.bookingId = 'Booking is required.'
    }

    if (!isRequired(createForm.paymentDate)) {
      errors.paymentDate = 'Payment date is required.'
    } else if (!isValidDateInput(createForm.paymentDate)) {
      errors.paymentDate = 'Payment date is invalid.'
    }

    if (!isRequired(createForm.amountPaid)) {
      errors.amountPaid = 'Amount paid is required.'
    } else if (!isPositiveNumber(createForm.amountPaid)) {
      errors.amountPaid = 'Amount paid must be greater than 0.'
    }

    if (!isRequired(createForm.receivedBy)) {
      errors.receivedBy = 'Received by is required.'
    } else if (trimValue(createForm.receivedBy).length < 2) {
      errors.receivedBy = 'Received by must be at least 2 characters.'
    }

    return errors
  }

  const validateEditForm = () => {
    const errors = {}

    if (!editingPaymentId) {
      errors.general = 'Select a payment from the table before updating.'
      return errors
    }

    if (!isRequired(editForm.paymentDate)) {
      errors.paymentDate = 'Payment date is required.'
    } else if (!isValidDateInput(editForm.paymentDate)) {
      errors.paymentDate = 'Payment date is invalid.'
    }

    if (!isRequired(editForm.amountPaid)) {
      errors.amountPaid = 'Amount paid is required.'
    } else if (!isPositiveNumber(editForm.amountPaid)) {
      errors.amountPaid = 'Amount paid must be greater than 0.'
    }

    if (!isRequired(editForm.receivedBy)) {
      errors.receivedBy = 'Received by is required.'
    } else if (trimValue(editForm.receivedBy).length < 2) {
      errors.receivedBy = 'Received by must be at least 2 characters.'
    }

    return errors
  }

  const submitPayment = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    const validationErrors = validateCreateForm()
    if (Object.keys(validationErrors).length > 0) {
      setCreateErrors(validationErrors)
      setError('Please fix the highlighted payment form fields.')
      return
    }

    try {
      setSaving(true)
      await client.post('/payments', {
        bookingId: createForm.bookingId,
        paymentDate: createForm.paymentDate,
        amountPaid: Number(createForm.amountPaid),
        receivedBy: trimValue(createForm.receivedBy),
      })
      setCreateForm((prev) => ({ ...prev, amountPaid: '', receivedBy: '' }))
      setCreateErrors({})
      setSuccess('Payment recorded successfully.')
      await reloadAll(createForm.bookingId)
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to create payment.')
    } finally {
      setSaving(false)
    }
  }

  const startEditPayment = (payment) => {
    setEditingPaymentId(payment._id)
    setEditForm({
      paymentDate: toDateInput(payment.paymentDate),
      amountPaid: payment.amountPaid,
      receivedBy: payment.receivedBy,
    })
    setEditErrors({})
  }

  const updatePayment = async (event) => {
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
      await client.put(`/payments/${editingPaymentId}`, {
        paymentDate: editForm.paymentDate,
        amountPaid: Number(editForm.amountPaid),
        receivedBy: trimValue(editForm.receivedBy),
      })
      setSuccess('Payment updated successfully.')
      setEditingPaymentId('')
      setEditForm(initialEditForm)
      setEditErrors({})
      await reloadAll(selectedBookingId)
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to update payment.')
    } finally {
      setSaving(false)
    }
  }

  const deletePayment = async (paymentId) => {
    const confirmed = window.confirm('Delete this payment record?')
    if (!confirmed) return

    try {
      setError('')
      setSuccess('')
      await client.delete(`/payments/${paymentId}`)
      setSuccess('Payment deleted successfully.')
      if (editingPaymentId === paymentId) {
        setEditingPaymentId('')
        setEditForm(initialEditForm)
        setEditErrors({})
      }
      await reloadAll(selectedBookingId)
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to delete payment.')
    }
  }

  const selectedBooking =
    bookings.find((booking) => booking._id === selectedBookingId) || null

  return (
    <div className="space-y-6">
      <SectionCard title="Booking Selector" description="Choose a booking to manage payment transactions.">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <div>
            <label className="field-label">Booking</label>
            <select
              className="field-input"
              value={selectedBookingId}
              onChange={(event) => {
                setSelectedBookingId(event.target.value)
                setCreateErrors((prev) => ({ ...prev, bookingId: '' }))
              }}
            >
              <option value="">Select booking</option>
              {bookings.map((booking) => (
                <option key={booking._id} value={booking._id}>
                  {booking.guest?.fullName || '-'} | Room {booking.room?.roomNumber || '-'} |{' '}
                  {formatDate(booking.checkInDate)}
                </option>
              ))}
            </select>
          </div>
          <button type="button" onClick={() => reloadAll(selectedBookingId)} className="btn-ghost h-fit self-end">
            Refresh
          </button>
        </div>

        {selectedBooking ? (
          <div className="mt-4 grid gap-3 rounded-xl border border-[#d2e8e4] bg-[#f8fefd] p-3 sm:grid-cols-4">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Guest</p>
              <p className="text-sm font-semibold text-slate-700">{selectedBooking.guest?.fullName}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Room</p>
              <p className="text-sm font-semibold text-slate-700">{selectedBooking.room?.roomNumber}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Total Amount</p>
              <p className="text-sm font-semibold text-slate-700">
                {formatCurrency(selectedBooking.totalAmount)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Payment Status</p>
              <StatusBadge status={selectedBooking.paymentStatus} />
            </div>
          </div>
        ) : null}
      </SectionCard>

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard title="Record Payment" description="Insert payment transaction records.">
          <form onSubmit={submitPayment} className="space-y-3">
            <div>
              <label className="field-label">Booking</label>
              <select
                className={getInputClass(Boolean(createErrors.bookingId))}
                value={createForm.bookingId}
                onChange={(event) => {
                  setCreateForm((prev) => ({ ...prev, bookingId: event.target.value }))
                  setCreateErrors((prev) => ({ ...prev, bookingId: '' }))
                }}
              >
                <option value="">Select booking</option>
                {bookings.map((booking) => (
                  <option key={booking._id} value={booking._id}>
                    {booking.guest?.fullName || '-'} | Room {booking.room?.roomNumber || '-'}
                  </option>
                ))}
              </select>
              {createErrors.bookingId ? <p className="field-error">{createErrors.bookingId}</p> : null}
            </div>
            <div>
              <label className="field-label">Payment Date</label>
              <input
                type="date"
                className={getInputClass(Boolean(createErrors.paymentDate))}
                value={createForm.paymentDate}
                onChange={(event) => {
                  setCreateForm((prev) => ({ ...prev, paymentDate: event.target.value }))
                  setCreateErrors((prev) => ({ ...prev, paymentDate: '' }))
                }}
              />
              {createErrors.paymentDate ? <p className="field-error">{createErrors.paymentDate}</p> : null}
            </div>
            <div>
              <label className="field-label">Amount Paid</label>
              <input
                type="number"
                min="1"
                className={getInputClass(Boolean(createErrors.amountPaid))}
                value={createForm.amountPaid}
                onChange={(event) => {
                  setCreateForm((prev) => ({ ...prev, amountPaid: event.target.value }))
                  setCreateErrors((prev) => ({ ...prev, amountPaid: '' }))
                }}
                placeholder="e.g. 30000"
              />
              {createErrors.amountPaid ? <p className="field-error">{createErrors.amountPaid}</p> : null}
            </div>
            <div>
              <label className="field-label">Received By</label>
              <input
                className={getInputClass(Boolean(createErrors.receivedBy))}
                value={createForm.receivedBy}
                onChange={(event) => {
                  setCreateForm((prev) => ({ ...prev, receivedBy: event.target.value }))
                  setCreateErrors((prev) => ({ ...prev, receivedBy: '' }))
                }}
                placeholder="Staff name"
              />
              {createErrors.receivedBy ? <p className="field-error">{createErrors.receivedBy}</p> : null}
            </div>
            <button type="submit" className="btn-primary w-full" disabled={saving}>
              {saving ? 'Saving...' : 'Save Payment'}
            </button>
          </form>
        </SectionCard>

        <SectionCard title="Update Payment" description="Edit existing payment transaction records.">
          <form onSubmit={updatePayment} className="space-y-3">
            <div>
              <label className="field-label">Payment Date</label>
              <input
                type="date"
                className={getInputClass(Boolean(editErrors.paymentDate))}
                value={editForm.paymentDate}
                onChange={(event) => {
                  setEditForm((prev) => ({ ...prev, paymentDate: event.target.value }))
                  setEditErrors((prev) => ({ ...prev, paymentDate: '' }))
                }}
                disabled={!editingPaymentId}
              />
              {editErrors.paymentDate ? <p className="field-error">{editErrors.paymentDate}</p> : null}
            </div>
            <div>
              <label className="field-label">Amount Paid</label>
              <input
                type="number"
                min="1"
                className={getInputClass(Boolean(editErrors.amountPaid))}
                value={editForm.amountPaid}
                onChange={(event) => {
                  setEditForm((prev) => ({ ...prev, amountPaid: event.target.value }))
                  setEditErrors((prev) => ({ ...prev, amountPaid: '' }))
                }}
                disabled={!editingPaymentId}
              />
              {editErrors.amountPaid ? <p className="field-error">{editErrors.amountPaid}</p> : null}
            </div>
            <div>
              <label className="field-label">Received By</label>
              <input
                className={getInputClass(Boolean(editErrors.receivedBy))}
                value={editForm.receivedBy}
                onChange={(event) => {
                  setEditForm((prev) => ({ ...prev, receivedBy: event.target.value }))
                  setEditErrors((prev) => ({ ...prev, receivedBy: '' }))
                }}
                disabled={!editingPaymentId}
              />
              {editErrors.receivedBy ? <p className="field-error">{editErrors.receivedBy}</p> : null}
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary w-full" disabled={!editingPaymentId || saving}>
                {saving ? 'Updating...' : 'Update Payment'}
              </button>
              <button
                type="button"
                className="btn-ghost w-full"
                onClick={() => {
                  setEditingPaymentId('')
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

      <SectionCard title="Payment Transactions" description="Retrieve and manage payments for the selected booking.">
        {error ? <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
        {success ? (
          <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>
        ) : null}
        <div className="overflow-x-auto rounded-xl border border-[#d2e8e4]">
          <table className="min-w-full divide-y divide-[#d2e8e4] text-sm">
            <thead className="bg-[#ecf8f6] text-left text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Amount</th>
                <th className="px-3 py-2">Received By</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8f3f1] bg-white">
              {payments.length === 0 && !loading ? (
                <tr>
                  <td colSpan={4} className="px-3 py-4 text-slate-500">
                    No payments found for this booking.
                  </td>
                </tr>
              ) : (
                payments.map((payment) => (
                  <tr key={payment._id}>
                    <td className="px-3 py-2">{formatDate(payment.paymentDate)}</td>
                    <td className="px-3 py-2 font-semibold">{formatCurrency(payment.amountPaid)}</td>
                    <td className="px-3 py-2">{payment.receivedBy}</td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="btn-ghost px-3 py-1.5"
                          onClick={() => startEditPayment(payment)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                          onClick={() => deletePayment(payment._id)}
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

export default PaymentsPage
