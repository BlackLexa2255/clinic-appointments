// Состояния страницы: загрузка, ошибка с текстом сервера, пустой список
export default function Notice({ loading, error, empty }) {
  if (loading) return <p className="notice">Загрузка…</p>
  if (error) return <p className="notice error" role="alert">{error}</p>
  if (empty) return <p className="notice">{empty}</p>
  return null
}
