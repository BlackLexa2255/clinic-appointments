import { useState } from 'react'
import { Link } from 'react-router'
import api, { errorText } from '../api'
import DoctorSelect from '../components/DoctorSelect'
import Notice from '../components/Notice'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { STATUS, formatDate, today } from '../utils'

const TITLES = { patient: 'Мои записи', doctor: 'Расписание', admin: 'Записи на приём' }

// Одна страница для трёх ролей: пациент – свои записи, врач – расписание на дату, администратор – все записи
export default function AppointmentList() {
  const { user } = useAuth()
  const role = user.role
  const [filters, setFilters] = useState({ date: role === 'doctor' ? today() : '', status: '', doctorId: '' })
  // Пустые фильтры на сервер не отправляются
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
  const { data: items, setData, loading, error, setError } = useFetch('/appointments', params)
  const setFilter = (name, value) => setFilters({ ...filters, [name]: value })

  // Пациент отменяет запись: запись остаётся в списке со статусом «Отменена»
  async function handleCancel(a) {
    if (!window.confirm(`Отменить запись ${a.ticketCode}?`)) return
    try {
      const { data } = await api.put(`/appointments/${a.id}`, { status: 'cancelled' })
      setData(items.map(item => (item.id === a.id ? data : item)))
    } catch (err) {
      setError(errorText(err))
    }
  }

  // Оптимистичное удаление: строка исчезает сразу, при ошибке сервера список восстанавливается
  async function handleDelete(a) {
    if (!window.confirm(`Удалить запись ${a.ticketCode}?`)) return
    const previous = items
    setData(items.filter(item => item.id !== a.id))
    try {
      await api.delete(`/appointments/${a.id}`)
    } catch (err) {
      setData(previous)
      setError(errorText(err))
    }
  }

  return (
    <section className="page">
      <div className="page-head">
        <h1>{TITLES[role]}</h1>
        {role === 'patient' && <Link to="/appointments/new" className="button">Записаться</Link>}
      </div>
      {role !== 'patient' && (
        <div className="filters">
          <input type="date" aria-label="Дата" value={filters.date} onChange={e => setFilter('date', e.target.value)} />
          {role === 'admin' && (
            <>
              <select aria-label="Статус" value={filters.status} onChange={e => setFilter('status', e.target.value)}>
                <option value="">Все статусы</option>
                {Object.entries(STATUS).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
              </select>
              <DoctorSelect value={filters.doctorId} emptyLabel="Все врачи" onChange={value => setFilter('doctorId', value)} />
            </>
          )}
        </div>
      )}
      <Notice loading={loading} error={error} empty={items?.length === 0 && 'Записей пока нет'} />
      {!loading && items?.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Талон</th><th>Дата</th><th>Время</th>
              {role !== 'patient' && <th>Пациент</th>}
              {role !== 'doctor' && <th>Врач</th>}
              <th>Жалоба</th><th>Статус</th><th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {items.map(a => (
              <tr key={a.id}>
                <td data-label="Талон">{a.ticketCode}</td>
                <td data-label="Дата">{formatDate(a.date)}</td>
                <td data-label="Время">{a.time}</td>
                {role !== 'patient' && <td data-label="Пациент">{a.patient.fullName}</td>}
                {role !== 'doctor' && (
                  <td data-label="Врач">{a.doctor.user.fullName}<small>{a.doctor.specialty.name}, каб. {a.doctor.cabinet}</small></td>
                )}
                <td data-label="Жалоба">{a.complaint || '–'}</td>
                <td data-label="Статус"><StatusBadge status={a.status} /></td>
                <td><div className="row-actions">
                  {role === 'patient' && a.status === 'scheduled' && a.date >= today() && (
                    <button className="danger" onClick={() => handleCancel(a)}>Отменить</button>
                  )}
                  {role === 'doctor' && (
                    <>
                      {/* Принять можно наступивший неотменённый приём без записи медкарты */}
                      {!a.record && a.status !== 'cancelled' && a.date <= today() && (
                        <Link to={`/records/new?appointment=${a.id}`} className="button">Принять</Link>
                      )}
                      <Link to={`/records?patient=${a.patient.id}`} className="button secondary">Карта пациента</Link>
                    </>
                  )}
                  {role === 'admin' && (
                    <>
                      <Link to={`/appointments/${a.id}/edit`} className="button secondary">Изменить</Link>
                      <button className="danger" onClick={() => handleDelete(a)}>Удалить</button>
                    </>
                  )}
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
