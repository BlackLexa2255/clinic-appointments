import { useEffect, useState } from 'react'
import api, { errorText } from '../api'

// Загружает данные GET-запросом при открытии страницы и при смене адреса или параметров.
// Без адреса (url = null) ничего не загружает. setData и setError нужны для оптимистичного удаления
export function useFetch(url, params) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(Boolean(url))
  const [error, setError] = useState('')
  // Параметры сравниваются строкой, иначе новый объект на каждом рендере повторял бы запрос
  const query = JSON.stringify(params || {})

  useEffect(() => {
    if (!url) return
    let ignore = false
    setLoading(true)
    setError('')
    api.get(url, { params: JSON.parse(query) })
      .then(res => { if (!ignore) setData(res.data) })
      .catch(err => {
        if (ignore) return
        setData(null)
        setError(errorText(err))
      })
      .finally(() => { if (!ignore) setLoading(false) })
    // Ответ на устаревший запрос не перезапишет более новый
    return () => { ignore = true }
  }, [url, query])

  return { data, setData, loading, error, setError }
}
