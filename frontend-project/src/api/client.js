import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
const AUTH_STORAGE_KEY = 'hotelpro_auth'

const getToken = () => {
  try {
    const auth = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || '{}')
    return auth?.token || null
  } catch {
    return null
  }
}

const client = axios.create({
  baseURL: API_BASE_URL,
})

client.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error?.response?.status === 401 &&
      !window.location.pathname.includes('/login')
    ) {
      localStorage.removeItem(AUTH_STORAGE_KEY)
      window.location.href = '/login'
    }
    return Promise.reject(error)
  },
)

export default client
