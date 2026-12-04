import { Routes, Route, Link } from 'react-router-dom'
import { useAuth } from './lib/auth-context'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Workers from './pages/Workers'
import WorkerProfile from './pages/WorkerProfile'
import RequestForm from './pages/RequestForm'
import MyRequests from './pages/MyRequests'
import RequestDetail from './pages/RequestDetail'
import WorkerSetup from './pages/WorkerSetup'


function Home() {
  const { user, loading } = useAuth()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-emerald-50 p-6">
      <h1 className="text-3xl font-bold text-emerald-700">Gawa Bicol</h1>
      <Link to="/workers" className="rounded-lg bg-emerald-600 px-4 py-2 text-white">
        Kailangan ko ng tao
      </Link>
      {!loading &&
        (user ? (
          <div className="flex flex-col items-center gap-2">
            <p className="text-sm text-emerald-800">Naka-log in: {user.email}</p>
            <Link to="/worker-setup" className="text-emerald-700 underline">
              Worker profile ko
            </Link>
            <Link to="/requests" className="text-emerald-700 underline">
              Mga request
            </Link>
            <button
              onClick={() => supabase.auth.signOut()}
              className="text-emerald-700 underline"
            >
              Log out
            </button>
          </div>
        ) : (
          <Link to="/login" className="text-emerald-700 underline">
            Mag-log in o mag-sign up
          </Link>
        ))}
    </div>
  )
}


export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/workers" element={<Workers />} />
      <Route path="/workers/:id" element={<WorkerProfile />} />
      <Route path="/workers/:id/request" element={<RequestForm />} />
      <Route path="/requests" element={<MyRequests />} />
      <Route path="/requests/:id" element={<RequestDetail />} />
      <Route path="/worker-setup" element={<WorkerSetup />} />
      <Route path="/login" element={<Login />} />
    </Routes>
  )
}