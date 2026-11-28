import { Link } from 'react-router'
import { useAuth } from '../context/AuthContext'

export default function Home() {
  const { user } = useAuth()

  return (
    <section className="page">
      <div className="hero">
        <h1>Запись на приём к врачу</h1>
        <p>
          Выберите врача и свободное время, получите номер талона и приходите к назначенному часу.
          После приёма заключение врача сохраняется в вашей электронной медицинской карте.
        </p>
        <div className="actions">
          <Link to="/doctors" className="button">Выбрать врача</Link>
          <Link to={user ? '/appointments/new' : '/register'} className="button secondary">Записаться</Link>
        </div>
      </div>
      <ol className="steps">
        <li><b>Выберите врача</b>Поиск по фамилии и фильтр по специальности.</li>
        <li><b>Выберите время</b>Свободные интервалы по 30 минут в часы приёма врача.</li>
        <li><b>Получите талон</b>Запись видна в разделе «Мои записи», её можно отменить.</li>
      </ol>
    </section>
  )
}
