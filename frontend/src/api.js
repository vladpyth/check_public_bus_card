import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export async function register(email, password) {
  const { data } = await api.post('/auth/register', { email, password })
  return data
}

export async function login(email, password) {
  const form = new URLSearchParams()
  form.append('username', email)
  form.append('password', password)
  const { data } = await api.post('/auth/login', form, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
  return data
}

export async function getMe() {
  const { data } = await api.get('/auth/me')
  return data
}

export async function getCards() {
  const { data } = await api.get('/cards')
  return data
}

export async function addCard(cardNumber, label) {
  const { data } = await api.post('/cards', { card_number: cardNumber, label: label || null })
  return data
}

export async function refreshCard(cardId) {
  const { data } = await api.get(`/cards/${cardId}`, { params: { refresh: true } })
  return data
}

export async function deleteCard(cardId) {
  await api.delete(`/cards/${cardId}`)
}

export function formatCardInput(value) {
  const digits = value.replace(/\D/g, '').slice(0, 16)
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim()
}

export default api
