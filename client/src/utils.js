export const STATUS = { scheduled: 'Запланирована', completed: 'Завершена', cancelled: 'Отменена' }
export const ROLES = { patient: 'Пациент', doctor: 'Врач', admin: 'Администратор' }

// «2026-12-01» → «01.12.2026»
export const formatDate = date => date.split('-').reverse().join('.')

// Сегодняшняя дата в формате ГГГГ-ММ-ДД по часам компьютера
export const today = () => new Date().toLocaleDateString('sv-SE')

// Ближайший рабочий день после сегодняшнего (пн–пт) – дата по умолчанию при выборе времени
export function nextWorkday() {
  const d = new Date()
  do d.setDate(d.getDate() + 1)
  while (d.getDay() === 0 || d.getDay() === 6)
  return d.toLocaleDateString('sv-SE')
}
