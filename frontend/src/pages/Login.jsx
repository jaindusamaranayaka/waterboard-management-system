import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { Lock, Mail, Loader2 } from 'lucide-react'
import NWSDBLogo from '../components/NWSDBLogo'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')

    try {
      // 1. Sign in with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (authError) throw authError

      // 2. Fetch user role from profiles table
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', authData.user.id)
        .single()

      if (profileError) {
        console.error("Profile Error:", profileError)
        throw new Error("Unable to retrieve user profile.")
      }

      // 3. Route based on role using enum ('client', 'waterboard')
      if (profileData.role === 'waterboard') {
        navigate('/admin')
      } else if (profileData.role === 'client') {
        navigate('/dashboard')
      } else {
        throw new Error("Unknown user role.")
      }
      
    } catch (error) {
      setErrorMsg(error.message || 'Failed to sign in. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-water-50">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-water-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob"></div>
      <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-water-400 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-[-20%] left-[20%] w-[50%] h-[50%] bg-water-200 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-4000"></div>

      {/* Login Card */}
      <div className="glass relative z-10 w-full max-w-md p-8 sm:p-10 rounded-3xl mx-4">
        <div className="flex flex-col items-center mb-8">
          <NWSDBLogo className="w-20 h-20 mb-3 text-water-600" />
          <h1 className="text-3xl font-black text-water-900 tracking-wider">NWSDB</h1>
          <h2 className="text-xl font-bold text-water-800 tracking-tight mt-1">Welcome Back</h2>
          <p className="text-water-650 mt-1.5 text-sm text-center font-medium">Sign in to your account to continue</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          {errorMsg && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center border border-red-100">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-water-800 mb-2" htmlFor="email">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-water-400" />
              </div>
              <input
                id="email"
                type="email"
                required
                className="block w-full pl-10 pr-3 py-3 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/50 backdrop-blur-sm transition-all sm:text-sm shadow-sm"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-water-800 mb-2" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-water-400" />
              </div>
              <input
                id="password"
                type="password"
                required
                className="block w-full pl-10 pr-3 py-3 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/50 backdrop-blur-sm transition-all sm:text-sm shadow-sm"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="flex justify-end mt-1">
              <a onClick={() => navigate('/forgot-password')} className="text-sm font-medium text-water-600 hover:text-water-800 cursor-pointer transition-colors">Forgot Password?</a>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm shadow-water-500/30 text-sm font-semibold text-white bg-gradient-to-r from-water-500 to-water-600 hover:from-water-600 hover:to-water-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-water-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'Sign In'
            )}
          </button>

          <p className="text-center text-sm text-water-600 mt-4">
            Don't have an account? <a className="font-semibold text-water-800 hover:text-water-900 transition-colors cursor-pointer" onClick={() => navigate('/signup')}>Sign up</a>
          </p>
        </form>
      </div>
    </div>
  )
}
