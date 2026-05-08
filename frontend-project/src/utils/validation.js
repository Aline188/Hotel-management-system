export const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/
export const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i
export const PHONE_RULE = /^(078|079|073|072)\d{7}$/

export const trimValue = (value) => String(value ?? '').trim()

export const isRequired = (value) => trimValue(value).length > 0

export const isPositiveNumber = (value) => {
  const numeric = Number(value)
  return Number.isFinite(numeric) && numeric > 0
}

export const isValidDateInput = (value) => {
  if (!value) return false
  const date = new Date(`${value}T00:00:00`)
  return !Number.isNaN(date.getTime())
}

export const isAfterDate = (startDate, endDate) => {
  if (!isValidDateInput(startDate) || !isValidDateInput(endDate)) return false
  return new Date(`${endDate}T00:00:00`) > new Date(`${startDate}T00:00:00`)
}

export const getInputClass = (hasError) =>
  hasError
    ? 'field-input border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200'
    : 'field-input'
