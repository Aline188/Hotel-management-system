import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { to: '/', label: 'Dashboard' },
  { to: '/rooms', label: 'Rooms' },
  { to: '/guests', label: 'Guests' },
  { to: '/bookings', label: 'Bookings' },
  { to: '/payments', label: 'Payments' },
  { to: '/reports', label: 'Reports' },
]

function AppLayout() {
  const { auth, logout } = useAuth()
  const location = useLocation()

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <header className="panel mb-6 overflow-hidden p-0">
        <div className="border-b border-[#d6ebe8] bg-gradient-to-r from-[#0f6974] via-[#1f767e] to-[#2d8992] px-5 py-5 text-white">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            HotelPro Room Booking System
          </h1>
          <p className="mt-1 text-sm text-[#d4f4ef]">
            Kigali Hospitality Operations Dashboard
          </p>
        </div>

        <div className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <nav className="flex flex-wrap gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#1f767e] text-white'
                      : 'bg-[#edf8f7] text-[#255f66] hover:bg-[#d8efeb]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-slate-600">
              User: <span className="text-slate-800">{auth?.user?.username || 'Session'}</span>
            </p>
            <button type="button" onClick={logout} className="btn-accent">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main key={location.pathname}>
        <Outlet />
      </main>
    </div>
  )
}

export default AppLayout
