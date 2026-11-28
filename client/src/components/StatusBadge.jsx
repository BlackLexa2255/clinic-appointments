import { STATUS } from '../utils'

// Статус записи на приём – текстом на цветной плашке (различим и в ч/б)
export default function StatusBadge({ status }) {
  return <span className={`badge ${status}`}>{STATUS[status]}</span>
}
