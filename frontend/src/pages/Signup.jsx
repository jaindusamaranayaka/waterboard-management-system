import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { Droplet, Lock, Mail, Loader2, User, Phone, CheckCircle, Hash } from 'lucide-react'

export default function Signup() {
  const navigate = useNavigate()
  
  // Form State
  const [role, setRole] = useState('client') // 'client' or 'waterboard'
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [area, setArea] = useState('Colombo')
  const [adminCode, setAdminCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  
  // UI State
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [success, setSuccess] = useState(false)

  // Password Validation
  const validatePassword = (pwd) => {
    const minLength = 8
    const hasNumber = /\d/
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/
    return pwd.length >= minLength && hasNumber.test(pwd) && hasSpecial.test(pwd)
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setLoading(true)

    try {
      // 1. Validation
      if (!fullName || !email || !password || !confirmPassword) {
        throw new Error('Please fill in all required fields.')
      }
      if (password !== confirmPassword) {
        throw new Error('Passwords do not match.')
      }
      if (!validatePassword(password)) {
        throw new Error('Password must be at least 8 characters long, contain at least one number and one special character.')
      }
      if (role === 'waterboard' && adminCode !== 'WATER2026') {
        throw new Error('Invalid Admin Verification Code.')
      }

      // Force lowercase to match the Postgres 'user_role' ENUM strictly
      const sanitizedRole = role.toLowerCase(); 

      // 2. Supabase Auth Call (Triggers handle db profile inserts)
      const { data, error } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            full_name: fullName,
            phone: phone,
            role: sanitizedRole,
            area: sanitizedRole === 'client' ? area : null
          }
        }
      })

      if (error) throw error

      // 3. Success UI Update
      setSuccess(true)
      
    } catch (error) {
      setErrorMsg(error.message || 'An error occurred during registration.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-water-50 p-4">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-water-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-pulse"></div>
        <div className="glass relative z-10 w-full max-w-md p-10 rounded-3xl mx-4 text-center">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-3xl font-extrabold text-water-900 mb-4">Account Created!</h2>
          <p className="text-water-700 bg-water-100 p-4 rounded-xl border border-water-200">
            Please check your email for a verification link to activate your account.
          </p>
          <button
            onClick={() => navigate('/login')}
            className="w-full mt-6 py-3 px-4 rounded-xl font-semibold text-white bg-water-500 hover:bg-water-600 transition-all shadow-sm shadow-water-500/30"
          >
            Return to Login
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-water-50 py-10">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-water-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-water-200 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-4000"></div>

      {/* Registration Card */}
      <div className="glass relative z-10 w-full max-w-lg p-8 sm:p-10 rounded-3xl mx-4">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-water-500 p-3 rounded-2xl shadow-lg shadow-water-500/30 mb-4">
            <Droplet className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-extrabold text-water-900 tracking-tight">Create Account</h2>
          <p className="text-water-600 mt-2 text-sm text-center">Join the network today</p>
        </div>

        {/* Role Toggle */}
        <div className="flex bg-water-100 p-1 rounded-xl mb-8 border border-water-200">
          <button
            type="button"
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${role === 'client' ? 'bg-white text-water-800 shadow-sm' : 'text-water-500 hover:text-water-700'}`}
            onClick={() => setRole('client')}
          >
            Client
          </button>
          <button
            type="button"
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${role === 'waterboard' ? 'bg-white text-water-800 shadow-sm' : 'text-water-500 hover:text-water-700'}`}
            onClick={() => setRole('waterboard')}
          >
            Waterboard Admin
          </button>
        </div>

        <form onSubmit={handleSignup} className="space-y-5">
          {errorMsg && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center border border-red-100 font-medium">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5">
            <div>
              <label className="block text-sm font-medium text-water-800 mb-1">Full Name *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-water-400" />
                </div>
                <input
                  type="text"
                  required
                  className="block w-full pl-10 pr-3 py-2.5 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/60 backdrop-blur-sm transition-all sm:text-sm"
                  placeholder="John Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-water-800 mb-1">Email Address *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-water-400" />
                </div>
                <input
                  type="email"
                  required
                  className="block w-full pl-10 pr-3 py-2.5 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/60 backdrop-blur-sm transition-all sm:text-sm"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {role === 'client' && (
              <div>
                <label className="block text-sm font-medium text-water-800 mb-1">Phone Number *</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Phone className="h-5 w-5 text-water-400" />
                  </div>
                  <input
                    type="tel"
                    required
                    className="block w-full pl-10 pr-3 py-2.5 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/60 backdrop-blur-sm transition-all sm:text-sm"
                    placeholder="(555) 000-0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>
            )}

            {role === 'client' && (
              <div>
                <label className="block text-sm font-medium text-water-800 mb-1">Registered Area *</label>
                <select
                  required
                  className="block w-full px-3 py-2.5 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/60 backdrop-blur-sm transition-all sm:text-sm text-water-800 font-medium"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                >
                  <option value="Colombo">Colombo</option>
                  <option value="Gampaha">Gampaha</option>
                  <option value="Kalutara">Kalutara</option>
                  <option value="Kandy">Kandy</option>
                  <option value="Galle">Galle</option>
                  <option value="Matara">Matara</option>
                  <option value="Kurunegala">Kurunegala</option>
                  <option value="Anuradhapura">Anuradhapura</option>
                  <option value="Ratnapura">Ratnapura</option>
                  <option value="Jaffna">Jaffna</option>
                </select>
              </div>
            )}

            {role === 'waterboard' && (
              <div>
                <label className="block text-sm font-medium text-water-800 mb-1">Admin Verification Code *</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Hash className="h-5 w-5 text-water-400" />
                  </div>
                  <input
                    type="password"
                    required
                    className="block w-full pl-10 pr-3 py-2.5 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/60 backdrop-blur-sm transition-all sm:text-sm"
                    placeholder="Enter Secret Code"
                    value={adminCode}
                    onChange={(e) => setAdminCode(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-water-800 mb-1">Password *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-water-400" />
                </div>
                <input
                  type="password"
                  required
                  className="block w-full pl-10 pr-3 py-2.5 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/60 backdrop-blur-sm transition-all sm:text-sm"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-water-800 mb-1">Confirm Password *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-water-400" />
                </div>
                <input
                  type="password"
                  required
                  className="block w-full pl-10 pr-3 py-2.5 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/60 backdrop-blur-sm transition-all sm:text-sm"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-3 px-4 mt-4 border border-transparent rounded-xl shadow-sm shadow-water-500/30 text-sm font-semibold text-white bg-gradient-to-r from-water-500 to-water-600 hover:from-water-600 hover:to-water-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-water-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create Account'}
          </button>
          
          <p className="text-center text-sm text-water-600 mt-4 pt-2">
            Already have an account? <a className="font-semibold text-water-800 hover:text-water-900 transition-colors cursor-pointer" onClick={() => navigate('/login')}>Sign in</a>
          </p>
        </form>
      </div>
    </div>
  )
}
