import { useState } from 'react'
import { Link } from 'react-router'
import api, { errorText } from '../api'
import Notice from '../components/Notice'
import { useAuth } from '../context/AuthContext'
import { useDebounce } from '../hooks/useDebounce'
import { useFetch } from '../hooks/useFetch'

export default function DoctorList() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const [q, setQ] = useState('')
  const [specialtyId, setSpecialtyId] = useState('')
  // Поиск уходит на сервер, только когда пользователь перестал печатать на 400 мс
  const search = useDebounce(q.trim(), 400)
  const specialties = useFetch('/specialties')
  const params = {}
  if (search) params.q = search
  if (specialtyId) params.specialtyId = specialtyId
  const { data: doctors, setData, loading, error, setError } = useFetch('/doctors', params)

  // Оптимистичное удаление: карточка исчезает сразу, при ошибке сервера список восстанавливается
  async function handleDelete(doctor) {
    if (!window.confirm(`Удалить врача ${doctor.user.fullName} и его учётную запись?`)) return
    const previous = doctors
    setData(doctors.filter(d => d.id !== doctor.id))
    try {
      await api.delete(`/doctors/${doctor.id}`)
    } catch (err) {
      setData(previous)
      setError(errorText(err))
    }
  }

  return (
    <section className="page">
      <div className="page-head">
        <h1>Врачи</h1>
        {isAdmin && <Link to="/doctors/new" className="button">Добавить врача</Link>}
      </div>
      <div className="filters">
        <input type="search" placeholder="Поиск по ФИО" aria-label="Поиск по ФИО" value={q}
          onChange={e => setQ(e.target.value)} />
        <select aria-label="Специальность" value={specialtyId} onChange={e => setSpecialtyId(e.target.value)}>
          <option value="">Все специальности</option>
          {specialties.data?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <Notice loading={loading} error={error} empty={doctors?.length === 0 && 'Ничего не найдено'} />
      {!loading && doctors?.length > 0 && (
        <div className="cards">
          {doctors.map(d => (
            <article className="card" key={d.id}>
              <h2><Link to={`/doctors/${d.id}`}>{d.user.fullName}</Link></h2>
              <p>{d.specialty.name}</p>
              <p className="muted">Кабинет {d.cabinet}, приём {d.workStart}–{d.workEnd}</p>
              <div className="actions">
                {isAdmin ? (
                  <>
                    <Link to={`/doctors/${d.id}/edit`} className="button secondary">Изменить</Link>
                    <button className="danger" onClick={() => handleDelete(d)}>Удалить</button>
                  </>
                ) : (
                  <Link to={`/doctors/${d.id}`} className="button secondary">Свободное время</Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
