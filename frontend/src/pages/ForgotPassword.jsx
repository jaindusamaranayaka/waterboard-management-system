import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { Droplet, Mail, Loader2, ArrowLeft } from 'lucide-react'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [success, setSuccess] = useState(false)
  const navigate = useNavigate()

  const handleReset = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: 'http://localhost:5173/reset-password',
      })

      if (error) throw error

      setSuccess(true)
    } catch (error) {
      setErrorMsg(error.message || 'An error occurred while sending the reset link.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-water-50 p-4">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-water-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-pulse"></div>
        <div className="glass relative z-10 w-full max-w-md p-10 rounded-3xl mx-4 text-center">
          <Mail className="w-16 h-16 text-water-500 mx-auto mb-4" />
          <h2 className="text-3xl font-extrabold text-water-900 mb-4">Check Your Inbox</h2>
          <p className="text-water-700 bg-water-100 p-4 rounded-xl border border-water-200">
            If an account exists, a password reset link has been sent to your email.
          </p>
          <button
            onClick={() => navigate('/login')}
            className="w-full mt-6 py-3 px-4 rounded-xl font-semibold text-water-700 bg-white hover:bg-water-50 border border-water-200 transition-all shadow-sm"
          >
            Return to Login
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-water-50">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-water-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-water-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>

      {/* Forgot Password Card */}
      <div className="glass relative z-10 w-full max-w-md p-8 sm:p-10 rounded-3xl mx-4">
        <button 
          onClick={() => navigate('/login')}
          className="absolute top-6 left-6 text-water-400 hover:text-water-600 transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>

        <div className="flex flex-col items-center mb-8 mt-4">
          <div className="bg-water-500 p-3 rounded-2xl shadow-lg shadow-water-500/30 mb-4">
            <Droplet className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-extrabold text-water-900 tracking-tight">Reset Password</h2>
          <p className="text-water-600 mt-2 text-sm text-center">Enter your email to receive a secure reset link</p>
        </div>

        <form onSubmit={handleReset} className="space-y-6">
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

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm shadow-water-500/30 text-sm font-semibold text-white bg-gradient-to-r from-water-500 to-water-600 hover:from-water-600 hover:to-water-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-water-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'Send Reset Link'
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
