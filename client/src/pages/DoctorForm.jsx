import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import api, { errorText } from '../api'
import Notice from '../components/Notice'
import { useFetch } from '../hooks/useFetch'

// Начало и конец приёма – с 07:00 до 21:00 через 30 минут
const TIMES = Array.from({ length: 29 }, (_, i) => `${String(7 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)

// Без id – новый врач вместе с учётной записью (email и пароль), с id – изменение карточки
export default function DoctorForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const specialties = useFetch('/specialties')
  const doctor = useFetch(id ? `/doctors/${id}` : null)
  const [form, setForm] = useState({
    fullName: '', email: '', password: '', specialtyId: '', cabinet: '', workStart: '08:00', workEnd: '14:00',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // При изменении форма заполняется данными врача (email и пароль здесь не меняются)
  useEffect(() => {
    const d = doctor.data
    if (d) setForm({ fullName: d.user.fullName, specialtyId: String(d.specialty.id), cabinet: d.cabinet, workStart: d.workStart, workEnd: d.workEnd })
  }, [doctor.data])

  const field = name => ({ value: form[name], required: true, onChange: e => setForm({ ...form, [name]: e.target.value }) })

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (id) await api.put(`/doctors/${id}`, form)
      else await api.post('/doctors', form)
      navigate('/doctors')
    } catch (err) {
      setError(errorText(err))
      setSaving(false)
    }
  }

  if (id && !doctor.data) return <Notice loading={doctor.loading} error={doctor.error} />

  return (
    <form className="page form" onSubmit={handleSubmit}>
      <h1>{id ? 'Изменение врача' : 'Новый врач'}</h1>
      <label>ФИО<input {...field('fullName')} /></label>
      {!id && (
        <>
          <label>Email для входа<input type="email" autoComplete="off" {...field('email')} /></label>
          <label>Пароль (не короче 8 символов, цифра и спецсимвол)<input type="password" autoComplete="new-password" {...field('password')} /></label>
        </>
      )}
      <label>
        Специальность
        <select {...field('specialtyId')}>
          <option value="">Выберите специальность</option>
          {specialties.data?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label>Кабинет<input maxLength={10} {...field('cabinet')} /></label>
      <div className="row">
        <label>Начало приёма<select {...field('workStart')}>{TIMES.map(t => <option key={t}>{t}</option>)}</select></label>
        <label>Конец приёма<select {...field('workEnd')}>{TIMES.map(t => <option key={t}>{t}</option>)}</select></label>
      </div>
      {error && <p className="notice error" role="alert">{error}</p>}
      <button type="submit" disabled={saving}>{saving ? 'Сохранение…' : 'Сохранить'}</button>
    </form>
  )
}
