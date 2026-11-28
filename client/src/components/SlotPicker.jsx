import { useFetch } from '../hooks/useFetch'
import { today } from '../utils'
import Notice from './Notice'

// Выбор даты и свободного 30-минутного интервала у врача.
// onChange(date, time) вызывается при смене даты (время сбрасывается) и при выборе интервала.
// Выбранное время (time) доступно, даже если оно занято этой же записью – при её изменении
export default function SlotPicker({ doctorId, date, time, onChange, readOnly }) {
  const { data: slots, loading, error } = useFetch(`/doctors/${doctorId}/slots`, { date })

  return (
    <div className="slot-picker">
      <label>
        Дата приёма
        <input type="date" value={date} min={today()} required onChange={e => onChange(e.target.value, '')} />
      </label>
      <Notice loading={loading} error={error} empty={slots?.length === 0 && 'В этот день приёма нет (выходной или прошедшая дата)'} />
      {!loading && slots?.length > 0 && (
        <div className="slots">
          {slots.map(s => (
            <button
              type="button"
              key={s.time}
              className={s.time === time ? 'slot selected' : 'slot'}
              disabled={readOnly || (!s.free && s.time !== time)}
              title={s.free ? 'Свободно' : 'Занято'}
              onClick={() => onChange(date, s.time)}
            >
              {s.time}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
