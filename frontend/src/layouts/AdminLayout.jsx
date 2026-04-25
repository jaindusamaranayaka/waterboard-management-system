import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { Users, LayoutDashboard, Settings, Mail, LogOut, ShieldAlert, Menu, X } from 'lucide-react'

export default function AdminLayout() {
  const [session, setSession] = useState(null)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  // Strict Protection inside Admin container
  useEffect(() => {
    const enforceAdminRole = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        navigate('/login')
        return
      }
      
      setSession(session)

      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single()
        
      if (error || data?.role !== 'waterboard') {
        // Force ejection if generic client bypasses router
        await supabase.auth.signOut()
        navigate('/login')
      }
    }
    enforceAdminRole()
  }, [navigate, location.pathname])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/login')
  }

  const navItems = [
    { name: 'Overview', path: '/admin/overview', icon: LayoutDashboard },
    { name: 'Client Management', path: '/admin/roster', icon: Users },
    { name: 'Notification Center', path: '/admin/notifications', icon: Mail },
    { name: 'System Settings', path: '/admin/settings', icon: Settings },
  ]

  // If session is unresolved, don't flash UI
  if (!session) return null

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-800">
      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-900 text-slate-300 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:block ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} shadow-2xl`}>
        <div className="h-full flex flex-col">
          {/* Logo Area */}
          <div className="h-20 flex items-center px-6 bg-slate-950/50 border-b border-slate-800/50">
            <div className="bg-blue-600 p-2.5 rounded-xl shadow-lg shadow-blue-900/50">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <div className="ml-4">
              <span className="block font-bold text-lg text-white tracking-wide">Waterboard OS</span>
              <span className="block text-xs text-blue-400 font-medium tracking-widest uppercase">Admin Server</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-4 py-8 space-y-2 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname.startsWith(item.path)
              
              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center px-4 py-3.5 rounded-xl font-medium transition-all duration-200 ${
                    isActive 
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30' 
                      : 'hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className={`w-5 h-5 mr-3 ${isActive ? 'text-blue-200' : 'text-slate-500'}`} />
                  {item.name}
                </NavLink>
              )
            })}
          </nav>

          {/* User Profile / Logout */}
          <div className="p-4 bg-slate-950/50 border-t border-slate-800/50">
            <div className="flex items-center px-4 py-3 mb-2 rounded-xl bg-slate-800/50 border border-slate-700/50">
               <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-sm mr-3">
                 A
               </div>
               <div className="flex-1 overflow-hidden pointer-events-none">
                 <p className="text-sm font-semibold text-white truncate">{session.user.email}</p>
                 <p className="text-xs text-slate-500 truncate mt-0.5">Superadmin Access</p>
               </div>
            </div>
            
            <button
              onClick={handleLogout}
              className="flex items-center w-full px-4 py-3 text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-xl transition-colors font-medium text-sm"
            >
              <LogOut className="w-5 h-5 mr-3 opacity-70" />
              Terminate Session
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50">
        {/* Top Header */}
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 lg:px-10 z-30 sticky top-0 shadow-sm">
          <div className="flex items-center">
            <button
              className="lg:hidden p-2 mr-4 text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-2xl font-bold text-slate-800 hidden sm:block tracking-tight">
              {navItems.find(item => location.pathname.startsWith(item.path))?.name || 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center space-x-3">
             <span className="px-3 py-1.5 bg-green-100 border border-green-200 text-green-700 text-xs font-bold rounded-full flex items-center uppercase tracking-wide">
               <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-2"></span>
               System Nominal
             </span>
          </div>
        </header>

        {/* Scrollable Page Outlet */}
        <div className="flex-1 overflow-x-hidden p-6 lg:p-10">
          <div className="max-w-7xl mx-auto">
            <Outlet context={{ session }} />
          </div>
        </div>
      </main>
    </div>
  )
}
