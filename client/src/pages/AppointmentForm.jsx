import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import api, { errorText } from '../api'
import DoctorSelect from '../components/DoctorSelect'
import Notice from '../components/Notice'
import SlotPicker from '../components/SlotPicker'
import { useFetch } from '../hooks/useFetch'
import { STATUS, formatDate, nextWorkday } from '../utils'

// Без id – запись пациента на приём (врача, дату и время можно передать в адресе из карточки врача),
// с id – изменение записи администратором
export default function AppointmentForm() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    specialtyId: '',
    doctorId: searchParams.get('doctor') || '',
    date: searchParams.get('date') || nextWorkday(),
    time: searchParams.get('time') || '',
    complaint: '',
    status: 'scheduled',
  })
  const [ticket, setTicket] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const specialties = useFetch('/specialties')
  const appointment = useFetch(id ? `/appointments/${id}` : null)

  // Когда запись загрузилась, её данные переносятся в форму
  useEffect(() => {
    const a = appointment.data
    if (a) setForm({ specialtyId: '', doctorId: String(a.doctor.id), date: a.date, time: a.time, complaint: a.complaint || '', status: a.status })
  }, [appointment.data])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.time) return setError('Выберите время приёма')
    setSaving(true)
    setError('')
    const { doctorId, date, time, complaint, status } = form
    try {
      if (id) {
        await api.put(`/appointments/${id}`, { doctorId, date, time, complaint, status })
        navigate('/appointments')
      } else {
        const { data } = await api.post('/appointments', { doctorId, date, time, complaint })
        setTicket(data)
      }
    } catch (err) {
      setError(errorText(err)) // например, 409 – время уже занято другим пациентом
      setSaving(false)
    }
  }

  // После записи пациент видит талон
  if (ticket) {
    return (
      <section className="page narrow">
        <h1>Вы записаны на приём</h1>
        <div className="ticket">
          <p className="ticket-code">Талон {ticket.ticketCode}</p>
          <dl className="details">
            <dt>Врач</dt><dd>{ticket.doctor.user.fullName}, {ticket.doctor.specialty.name}</dd>
            <dt>Кабинет</dt><dd>{ticket.doctor.cabinet}</dd>
            <dt>Дата и время</dt><dd>{formatDate(ticket.date)}, {ticket.time}</dd>
          </dl>
        </div>
        <Link to="/appointments" className="button">Мои записи</Link>
      </section>
    )
  }
  if (id && !appointment.data) return <Notice loading={appointment.loading} error={appointment.error} />

  return (
    <form className="page form" onSubmit={handleSubmit}>
      <h1>{id ? <>Изменение записи <span className="nowrap">{appointment.data.ticketCode}</span></> : 'Запись на приём'}</h1>
      {id ? (
        <p className="muted">Пациент: {appointment.data.patient.fullName}</p>
      ) : (
        <label>
          Специальность
          <select value={form.specialtyId} onChange={e => setForm({ ...form, specialtyId: e.target.value, doctorId: '', time: '' })}>
            <option value="">Все специальности</option>
            {specialties.data?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
      )}
      <label>
        Врач
        <DoctorSelect value={form.doctorId} specialtyId={form.specialtyId} emptyLabel="Выберите врача" required
          onChange={doctorId => setForm({ ...form, doctorId, time: '' })} />
      </label>
      {form.doctorId && (
        <SlotPicker doctorId={form.doctorId} date={form.date} time={form.time}
          onChange={(date, time) => setForm({ ...form, date, time })} />
      )}
      {form.time && <p>Выбрано: <b>{formatDate(form.date)}, {form.time}</b></p>}
      {id && (
        <label>
          Статус
          <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
            {Object.entries(STATUS).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
          </select>
        </label>
      )}
      <label>
        Жалоба (необязательно)
        <textarea value={form.complaint} maxLength={500} onChange={e => setForm({ ...form, complaint: e.target.value })} />
      </label>
      {error && <p className="notice error" role="alert">{error}</p>}
      <button type="submit" disabled={saving}>{saving ? 'Сохранение…' : id ? 'Сохранить' : 'Записаться'}</button>
    </form>
  )
}
