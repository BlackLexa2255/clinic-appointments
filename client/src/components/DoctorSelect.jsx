import { useFetch } from '../hooks/useFetch'

// Выпадающий список врачей (можно ограничить специальностью); emptyLabel – текст пустого варианта
export default function DoctorSelect({ value, onChange, specialtyId, emptyLabel, required }) {
  const { data: doctors } = useFetch('/doctors', specialtyId ? { specialtyId } : {})

  return (
    <select value={value} required={required} onChange={e => onChange(e.target.value)}>
      <option value="">{emptyLabel}</option>
      {doctors?.map(d => <option key={d.id} value={d.id}>{d.user.fullName} – {d.specialty.name}</option>)}
    </select>
  )
}
