import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import api, { errorText } from '../api'
import Notice from '../components/Notice'
import { useFetch } from '../hooks/useFetch'
import { formatDate } from '../utils'

const FIELDS = [
  ['complaints', 'Жалобы'],
  ['diagnosis', 'Диагноз'],
  ['prescriptions', 'Назначения'],
]

// Врач заполняет запись медкарты по приёму (?appointment=ID) – приём становится завершённым,
// или изменяет свою запись (/records/:id/edit)
export default function RecordForm() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const appointmentId = searchParams.get('appointment')
  const navigate = useNavigate()
  const { data, loading, error: loadError } = useFetch(id ? `/records/${id}` : `/appointments/${appointmentId}`)
  const [form, setForm] = useState({ complaints: '', diagnosis: '', prescriptions: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Новая запись начинается с жалобы, которую пациент указал при записи
  useEffect(() => {
    if (!data) return
    if (id) setForm({ complaints: data.complaints, diagnosis: data.diagnosis, prescriptions: data.prescriptions })
    else setForm(f => ({ ...f, complaints: data.complaint || '' }))
  }, [data, id])

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (id) {
        await api.put(`/records/${id}`, form)
        navigate('/records')
      } else {
        await api.post('/records', { ...form, appointmentId })
        navigate('/appointments')
      }
    } catch (err) {
      setError(errorText(err))
      setSaving(false)
    }
  }

  if (!data) return <Notice loading={loading} error={loadError} />
  const appointment = id ? data.appointment : data

  return (
    <form className="page form" onSubmit={handleSubmit}>
      <h1>{id ? 'Изменение записи медкарты' : 'Приём пациента'}</h1>
      <dl className="details">
        <dt>Пациент</dt><dd>{appointment.patient.fullName}, {formatDate(appointment.patient.birthDate)} г. р.</dd>
        <dt>Приём</dt><dd>{formatDate(appointment.date)}, {appointment.time}, талон {appointment.ticketCode}</dd>
      </dl>
      {FIELDS.map(([name, label]) => (
        <label key={name}>
          {label}
          <textarea value={form[name]} required minLength={2} maxLength={name === 'diagnosis' ? 200 : 2000}
            onChange={e => setForm({ ...form, [name]: e.target.value })} />
        </label>
      ))}
      {error && <p className="notice error" role="alert">{error}</p>}
      <button type="submit" disabled={saving}>{saving ? 'Сохранение…' : id ? 'Сохранить' : 'Завершить приём'}</button>
    </form>
  )
}
