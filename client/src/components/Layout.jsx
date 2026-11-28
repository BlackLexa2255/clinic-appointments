import { Suspense } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { ROLES } from '../utils'
import Notice from './Notice'

// Пункты меню для каждой роли
const MENU = {
  guest: [['/', 'Главная'], ['/doctors', 'Врачи'], ['/login', 'Вход'], ['/register', 'Регистрация']],
  patient: [['/doctors', 'Врачи'], ['/appointments/new', 'Записаться'], ['/appointments', 'Мои записи'], ['/records', 'Моя медкарта']],
  doctor: [['/appointments', 'Расписание'], ['/records', 'Медкарта'], ['/doctors', 'Врачи']],
  admin: [['/doctors', 'Врачи'], ['/appointments', 'Записи на приём'], ['/records', 'Медкарта']],
}

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <Link to="/" className="logo">Запись к врачу</Link>
          <nav className="menu">
            {MENU[user?.role || 'guest'].map(([to, title]) => <NavLink key={to} to={to} end>{title}</NavLink>)}
          </nav>
          {user && (
            <div className="user">
              <span>{user.fullName}<small>{ROLES[user.role]}</small></span>
              <button className="secondary" onClick={handleLogout}>Выйти</button>
            </div>
          )}
        </div>
      </header>
      <main className="container">
        {/* Пока загружается файл страницы (React.lazy), показывается «Загрузка…» */}
        <Suspense fallback={<Notice loading />}>
          <Outlet />
        </Suspense>
      </main>
    </>
  )
}
