import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext'

// Пропускает к вложенным маршрутам только вошедшего пользователя с одной из ролей roles
export default function ProtectedRoute({ roles }) {
  const { user } = useAuth()
  const location = useLocation()

  // После входа пользователь вернётся на страницу, которую открывал
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (!roles.includes(user.role)) {
    return <p className="notice error">Недостаточно прав. <Link to="/">На главную</Link></p>
  }
  return <Outlet />
}
