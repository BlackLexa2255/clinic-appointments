import { Link } from 'react-router'

export default function NotFound() {
  return (
    <section className="page narrow">
      <h1>Страница не найдена</h1>
      <p>Адрес набран с ошибкой или страница была удалена.</p>
      <Link to="/" className="button">На главную</Link>
    </section>
  )
}
