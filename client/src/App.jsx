import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'

// Каждая страница – отдельный JS-файл, он загружается только при первом переходе на неё
const Home = lazy(() => import('./pages/Home'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const DoctorList = lazy(() => import('./pages/DoctorList'))
const DoctorDetails = lazy(() => import('./pages/DoctorDetails'))
const DoctorForm = lazy(() => import('./pages/DoctorForm'))
const AppointmentList = lazy(() => import('./pages/AppointmentList'))
const AppointmentForm = lazy(() => import('./pages/AppointmentForm'))
const RecordList = lazy(() => import('./pages/RecordList'))
const RecordForm = lazy(() => import('./pages/RecordForm'))
const NotFound = lazy(() => import('./pages/NotFound'))

const ALL = ['patient', 'doctor', 'admin']

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/doctors" element={<DoctorList />} />
        <Route path="/doctors/:id" element={<DoctorDetails />} />

        <Route element={<ProtectedRoute roles={ALL} />}>
          <Route path="/appointments" element={<AppointmentList />} />
          <Route path="/records" element={<RecordList />} />
        </Route>
        <Route element={<ProtectedRoute roles={['patient']} />}>
          <Route path="/appointments/new" element={<AppointmentForm key="new" />} />
        </Route>
        <Route element={<ProtectedRoute roles={['doctor']} />}>
          <Route path="/records/new" element={<RecordForm key="new" />} />
          <Route path="/records/:id/edit" element={<RecordForm key="edit" />} />
        </Route>
        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/doctors/new" element={<DoctorForm key="new" />} />
          <Route path="/doctors/:id/edit" element={<DoctorForm key="edit" />} />
          <Route path="/appointments/:id/edit" element={<AppointmentForm key="edit" />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
