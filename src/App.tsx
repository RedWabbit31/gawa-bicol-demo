import { Routes, Route, Link } from 'react-router-dom'
import { useAuth } from './lib/auth-context'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Workers from './pages/Workers'
import WorkerProfile from './pages/WorkerProfile'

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
      <Route path="/login" element={<Login />} />
    </Routes>
  )
}