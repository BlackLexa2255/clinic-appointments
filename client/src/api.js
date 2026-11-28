import axios from 'axios'

// В продакшене адрес сервера задаётся при сборке (VITE_API_URL), в разработке и в Docker – относительный /api
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 70000, // бесплатный Render просыпается до минуты
})

// Токен из localStorage добавляется к каждому запросу
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Токен истёк или не подходит – удаляем его и открываем страницу входа
api.interceptors.response.use(null, err => {
  if (err.response?.status === 401 && localStorage.getItem('token')) {
    localStorage.removeItem('token')
    window.location.assign(`${import.meta.env.BASE_URL}login`)
  }
  return Promise.reject(err)
})

// Текст ошибки для пользователя: сообщение сервера или общий текст, если сервер не ответил
export function errorText(err) {
  return err.response?.data?.error || 'Сервер недоступен, попробуйте позже'
}

export default api
