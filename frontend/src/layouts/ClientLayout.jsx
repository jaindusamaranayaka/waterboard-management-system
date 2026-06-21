import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { LayoutDashboard, Receipt, User, Bell, LogOut, Droplet, Menu, X, Sun, Moon } from 'lucide-react'
import TopCalendar from '../components/TopCalendar'

export default function ClientLayout() {
  const [session, setSession] = useState(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifications, setNotifications] = useState([])
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light')
  const navigate = useNavigate()
  const location = useLocation()

  // Theme synchronization
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light')
  }

  useEffect(() => {
    let channel;

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) {
        fetchNotifications(session.user.id)
        
        // Listen for live Notification pushes (like automated payment receipts)
        channel = supabase
            .channel(`client-notifs-${session.user.id}`)
            .on(
              'postgres_changes',
              { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${session.user.id}` },
              (payload) => {
                setNotifications(prev => [payload.new, ...prev].slice(0, 10))
                setUnreadCount(prev => prev + 1)
              }
            )
            .subscribe()
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => {
      subscription.unsubscribe()
      if (channel) supabase.removeChannel(channel)
    }
  }, [])

  const fetchNotifications = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(10)
      
      if (!error && data) {
        setNotifications(data)
        setUnreadCount(data.filter(n => !n.is_read).length)
      } else if (error && error.code === '42P01') {
         // Silently ignore if notifications table doesn't exist yet
         console.warn("Notifications table not found.")
      }
    } catch (err) {
      console.error('Error fetching notifications:', err)
    }
  }

  const handleLogout = () => {
    navigate('/logout')
  }

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Billing', path: '/dashboard/billing', icon: Receipt },
    { name: 'Profile', path: '/dashboard/profile', icon: User },
  ]

  // If we don't have a session, we shouldn't render the dashboard context
  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) navigate('/login')
    }
    checkUser()
  }, [navigate, location.pathname])

  return (
    <div className="min-h-screen bg-water-50 dark:bg-slate-950 flex transition-colors text-slate-800 dark:text-slate-200">
      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-water-900/20 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-water-100 dark:border-slate-800 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:block ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-full flex flex-col">
          {/* Logo */}
          <div className="h-16 flex items-center px-6 border-b border-water-100 dark:border-slate-800">
            <div className="bg-water-500 p-2 rounded-xl">
              <Droplet className="w-6 h-6 text-white" />
            </div>
            <span className="ml-3 font-bold text-xl text-water-900 dark:text-slate-100 tracking-tight">AquaSync</span>
            <button 
              className="ml-auto lg:hidden text-water-400 hover:text-water-600"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Nav Links */}
          <nav className="flex-1 px-4 py-6 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.path
              
              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  end={item.path === '/dashboard'}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center px-4 py-3 rounded-xl font-medium transition-all ${
                    isActive 
                      ? 'bg-water-50 dark:bg-slate-800 text-water-700 dark:text-white' 
                      : 'text-water-600 dark:text-slate-400 hover:bg-water-50 dark:hover:bg-slate-800 hover:text-water-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className={`w-5 h-5 mr-3 ${isActive ? 'text-water-600' : 'text-water-400'}`} />
                  {item.name}
                </NavLink>
              )
            })}
          </nav>

          {/* Bottom Area */}
          <div className="p-4 border-t border-water-100 dark:border-slate-800">
            <button
              onClick={handleLogout}
              className="flex items-center w-full px-4 py-3 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors font-medium text-sm"
            >
              <LogOut className="w-5 h-5 mr-3" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border-b border-water-100 dark:border-slate-800 flex items-center justify-between px-4 sm:px-6 z-30 sticky top-0 transition-colors">
          <div className="flex items-center">
            <button
              className="lg:hidden p-2 mr-4 text-water-500 hover:text-water-700 rounded-lg focus:outline-none focus:bg-water-50"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-semibold text-water-900 dark:text-slate-100 capitalize hidden sm:block">
              {location.pathname === '/dashboard' ? 'Overview' : location.pathname.split('/').pop()}
            </h1>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-full border border-water-100 dark:border-slate-800 hover:bg-water-50 dark:hover:bg-slate-800 text-water-500 dark:text-slate-400 transition-colors"
              title="Toggle Light/Dark Theme"
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </button>

            <TopCalendar />

            <div className="relative">
              <button 
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="relative p-2 text-water-500 dark:text-slate-400 hover:text-water-700 hover:bg-water-50 dark:hover:bg-slate-800 rounded-full transition-colors focus:outline-none"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white"></span>
                )}
              </button>

              {/* Notification Profile Dropdown */}
              {isNotificationsOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setIsNotificationsOpen(false)} 
                  />
                  <div className="absolute right-0 mt-2 w-80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl shadow-xl border border-water-100 dark:border-slate-800 overflow-hidden z-50">
                    <div className="p-4 border-b border-water-100 dark:border-slate-800 bg-water-50/50 dark:bg-slate-950/50 flex justify-between items-center">
                      <h3 className="font-bold text-water-900 dark:text-slate-100">Notifications</h3>
                      {unreadCount > 0 && (
                        <span className="bg-water-200 dark:bg-slate-800 text-water-800 dark:text-slate-250 text-xs font-bold px-2 py-1 rounded-full">
                          {unreadCount} New
                        </span>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.length > 0 ? (
                        <div className="divide-y divide-water-50 dark:divide-slate-800">
                          {notifications.map(n => (
                            <div key={n.id} className={`p-4 hover:bg-water-50 dark:hover:bg-slate-850 transition-colors ${!n.is_read ? 'bg-water-50/50 dark:bg-slate-800/20 border-l-4 border-water-500' : ''}`}>
                              <p className="text-sm font-medium text-water-900 dark:text-slate-100 mb-1">{n.title || 'System Alert'}</p>
                              <p className="text-sm text-water-600 dark:text-slate-400 line-clamp-2">{n.message}</p>
                              <span className="text-xs text-water-400 dark:text-slate-500 mt-2 block font-medium">
                                {new Date(n.created_at).toLocaleDateString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center flex flex-col items-center justify-center">
                          <div className="bg-water-100 dark:bg-slate-800 p-3 rounded-full mb-3">
                            <Bell className="w-6 h-6 text-water-400 dark:text-slate-500" />
                          </div>
                          <p className="text-water-600 dark:text-slate-300 font-medium">You're all caught up!</p>
                          <p className="text-sm text-water-400 dark:text-slate-550 mt-1">No new notifications to display.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <NavLink 
              to="/dashboard/profile"
              className="w-8 h-8 rounded-full bg-water-200 border border-water-300 flex items-center justify-center text-water-700 font-bold text-sm hover:bg-water-300 transition-colors cursor-pointer"
            >
              {session?.user?.email?.charAt(0).toUpperCase() || 'U'}
            </NavLink>
          </div>
        </header>

        {/* Scrollable Page Outlet */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8 dark:bg-slate-950 transition-colors">
          <div className="max-w-6xl mx-auto">
            <Outlet context={{ session }} />
          </div>
        </div>
      </main>
    </div>
  )
}
