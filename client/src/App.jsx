import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import Layout from './components/Layout'

// Каждая страница – отдельный JS-файл, он загружается только при первом переходе на неё
const Home = lazy(() => import('./pages/Home'))
const Login = lazy(() => import('./pages/Login'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
