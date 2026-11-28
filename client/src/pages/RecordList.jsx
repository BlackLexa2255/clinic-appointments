import { Link, useSearchParams } from 'react-router'
import api, { errorText } from '../api'
import Notice from '../components/Notice'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { formatDate } from '../utils'

// Пациент – своя медкарта; врач – свои записи; администратор – все записи.
// С ?patient=ID – карта одного пациента (для врача и администратора)
export default function RecordList() {
  const { user } = useAuth()
  const role = user.role
  const [searchParams] = useSearchParams()
  const patientId = searchParams.get('patient')
  const { data: records, setData, loading, error, setError } = useFetch('/records', patientId ? { patientId } : {})

  let title = { patient: 'Моя медицинская карта', doctor: 'Мои записи медкарты', admin: 'Электронная медицинская карта' }[role]
  if (patientId) title = `Карта пациента ${records?.[0]?.appointment.patient.fullName || ''}`

  // Оптимистичное удаление: запись исчезает сразу, при ошибке сервера список восстанавливается
  async function handleDelete(record) {
    if (!window.confirm('Удалить запись медкарты?')) return
    const previous = records
    setData(records.filter(r => r.id !== record.id))
    try {
      await api.delete(`/records/${record.id}`)
    } catch (err) {
      setData(previous)
      setError(errorText(err))
    }
  }

  return (
    <section className="page">
      <h1>{title}</h1>
      {patientId && <p><Link to="/records">← Все записи</Link></p>}
      <Notice loading={loading} error={error} empty={records?.length === 0 && 'Записей пока нет'} />
      {!loading && records?.map(r => {
        const a = r.appointment
        return (
          <article className="card record" key={r.id}>
            <p className="record-head">
              <b>{formatDate(a.date)}, {a.time}</b> · {a.doctor.user.fullName}, {a.doctor.specialty.name} · талон {a.ticketCode}
            </p>
            {role !== 'patient' && (
              <p>Пациент: <Link to={`/records?patient=${a.patient.id}`}>{a.patient.fullName}</Link>, {formatDate(a.patient.birthDate)} г. р.</p>
            )}
            <dl className="details">
              <dt>Жалобы</dt><dd>{r.complaints}</dd>
              <dt>Диагноз</dt><dd>{r.diagnosis}</dd>
              <dt>Назначения</dt><dd>{r.prescriptions}</dd>
            </dl>
            {/* Врач изменяет записи по своим приёмам – они в его списке без фильтра пациента */}
            {role === 'doctor' && !patientId && <Link to={`/records/${r.id}/edit`} className="button secondary">Изменить</Link>}
            {role === 'admin' && <button className="danger" onClick={() => handleDelete(r)}>Удалить</button>}
          </article>
        )
      })}
    </section>
  )
}
