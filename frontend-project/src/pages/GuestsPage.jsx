import { useEffect, useState } from 'react'
import client from '../api/client'
import SectionCard from '../components/SectionCard'
import { EMAIL_RULE, PHONE_RULE, getInputClass, isRequired, trimValue } from '../utils/validation'

const initialForm = {
  fullName: '',
  phone: '',
  email: '',
}

function GuestsPage() {
  const [guests, setGuests] = useState([])
  const [form, setForm] = useState(initialForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const loadGuests = async () => {
    try {
      setLoading(true)
      setError('')
      const response = await client.get('/guests')
      setGuests(response.data || [])
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to fetch guests.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadGuests()
  }, [])

  const validate = () => {
    const errors = {}
    const fullName = trimValue(form.fullName)
    const phone = trimValue(form.phone)
    const email = trimValue(form.email)

    if (!isRequired(fullName)) {
      errors.fullName = 'Full name is required.'
    } else if (fullName.length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.'
    }

    if (!isRequired(phone)) {
      errors.phone = 'Phone is required.'
    } else if (!PHONE_RULE.test(phone)) {
      errors.phone = 'Phone must be 10 digits.'
    }

    if (!isRequired(email)) {
      errors.email = 'Email is required.'
    } else if (!EMAIL_RULE.test(email)) {
      errors.email = 'Enter a valid email address.'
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
      await client.post('/guests', {
        fullName: trimValue(form.fullName),
        phone: trimValue(form.phone),
        email: trimValue(form.email),
      })
      setForm(initialForm)
      setFieldErrors({})
      setSuccess('Guest created successfully.')
      await loadGuests()
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to create guest.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <SectionCard title="Add Guest" description="Capture guest profile details at reception.">
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label htmlFor="fullName" className="field-label">
              Full Name
            </label>
            <input
              id="fullName"
              className={getInputClass(Boolean(fieldErrors.fullName))}
              value={form.fullName}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, fullName: event.target.value }))
                setFieldErrors((prev) => ({ ...prev, fullName: '' }))
              }}
              placeholder="e.g. Jane Doe"
            />
            {fieldErrors.fullName ? <p className="field-error">{fieldErrors.fullName}</p> : null}
          </div>
          <div>
            <label htmlFor="phone" className="field-label">
              Phone
            </label>
            <input
              id="phone"
              type="number"
              maxLength={10}
              className={getInputClass(Boolean(fieldErrors.phone))}
              value={form.phone}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, phone: event.target.value }))
                setFieldErrors((prev) => ({ ...prev, phone: '' }))
              }}
              placeholder="e.g. 0781234567"
            />
            {fieldErrors.phone ? <p className="field-error">{fieldErrors.phone}</p> : null}
          </div>
          <div>
            <label htmlFor="email" className="field-label">
              Email
            </label>
            <input
              id="email"
              type="email"
              className={getInputClass(Boolean(fieldErrors.email))}
              value={form.email}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, email: event.target.value }))
                setFieldErrors((prev) => ({ ...prev, email: '' }))
              }}
              placeholder="guest@email.com"
            />
            {fieldErrors.email ? <p className="field-error">{fieldErrors.email}</p> : null}
          </div>
          {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
          {success ? (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>
          ) : null}
          <button type="submit" className="btn-primary w-full" disabled={saving}>
            {saving ? 'Saving...' : 'Save Guest'}
          </button>
        </form>
      </SectionCard>

      <SectionCard
        title="Guest List"
        description="All guests registered in the system."
        action={
          <button type="button" className="btn-ghost" onClick={loadGuests}>
            Refresh
          </button>
        }
      >
        <div className="overflow-x-auto rounded-xl border border-[#d2e8e4]">
          <table className="min-w-full divide-y divide-[#d2e8e4] text-sm">
            <thead className="bg-[#ecf8f6] text-left text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2">Full Name</th>
                <th className="px-3 py-2">Phone</th>
                <th className="px-3 py-2">Email</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8f3f1] bg-white">
              {guests.length === 0 && !loading ? (
                <tr>
                  <td colSpan={3} className="px-3 py-4 text-slate-500">
                    No guests found.
                  </td>
                </tr>
              ) : (
                guests.map((guest) => (
                  <tr key={guest._id}>
                    <td className="px-3 py-2 font-medium text-slate-700">{guest.fullName}</td>
                    <td className="px-3 py-2">{guest.phone}</td>
                    <td className="px-3 py-2">{guest.email}</td>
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

export default GuestsPage
