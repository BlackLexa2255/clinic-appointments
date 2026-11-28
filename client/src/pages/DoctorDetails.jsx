import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Notice from '../components/Notice'
import SlotPicker from '../components/SlotPicker'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { nextWorkday } from '../utils'

export default function DoctorDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [date, setDate] = useState(nextWorkday)
  const { data: doctor, loading, error } = useFetch(`/doctors/${id}`)

  // Выбранное время передаётся в форму записи; гостя ProtectedRoute сначала отправит на вход
  function handleChange(newDate, time) {
    setDate(newDate)
    if (time) navigate(`/appointments/new?doctor=${id}&date=${newDate}&time=${time}`)
  }

  if (!doctor) return <Notice loading={loading} error={error} />

  return (
    <section className="page">
      <Link to="/doctors">← Все врачи</Link>
      <h1>{doctor.user.fullName}</h1>
      <dl className="details">
        <dt>Специальность</dt><dd>{doctor.specialty.name}</dd>
        <dt>Кабинет</dt><dd>{doctor.cabinet}</dd>
        <dt>Часы приёма</dt><dd>пн–пт, {doctor.workStart}–{doctor.workEnd}</dd>
      </dl>
      <h2>Свободное время</h2>
      {!user && <p className="muted">Войдите, чтобы записаться: после входа откроется запись на выбранное время.</p>}
      <SlotPicker doctorId={doctor.id} date={date} onChange={handleChange} readOnly={user && user.role !== 'patient'} />
    </section>
  )
}
