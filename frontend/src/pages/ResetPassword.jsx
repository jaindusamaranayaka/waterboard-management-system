import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { Droplet, Lock, Loader2 } from 'lucide-react'

export default function ResetPassword() {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const navigate = useNavigate()

  // Password Validation
  const validatePassword = (pwd) => {
    const minLength = 8
    const hasNumber = /\d/
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/
    return pwd.length >= minLength && hasNumber.test(pwd) && hasSpecial.test(pwd)
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    setLoading(true)

    try {
      if (newPassword !== confirmPassword) {
        throw new Error("Passwords do not match.")
      }

      if (!validatePassword(newPassword)) {
        throw new Error("Password must be at least 8 characters long, contain at least one number and one special character.")
      }

      const { error } = await supabase.auth.updateUser({ password: newPassword })

      if (error) throw error

      setSuccessMsg("Password successfully updated. Redirecting to login...")
      
      setTimeout(() => {
        navigate('/login')
      }, 2000)

    } catch (error) {
      setErrorMsg(error.message || 'Failed to update password. Please try again or request a new link.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-water-50">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-water-400 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-water-200 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob animation-delay-4000"></div>

      {/* Reset Card */}
      <div className="glass relative z-10 w-full max-w-md p-8 sm:p-10 rounded-3xl mx-4">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-water-500 p-3 rounded-2xl shadow-lg shadow-water-500/30 mb-4">
            <Droplet className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-extrabold text-water-900 tracking-tight">Create New Password</h2>
          <p className="text-water-600 mt-2 text-sm text-center">Please enter your new secure password</p>
        </div>

        <form onSubmit={handleUpdate} className="space-y-6">
          {errorMsg && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center border border-red-100">
              {errorMsg}
            </div>
          )}
          
          {successMsg && (
            <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm text-center border border-green-200">
              {successMsg}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-water-800 mb-2" htmlFor="newPassword">
              New Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-water-400" />
              </div>
              <input
                id="newPassword"
                type="password"
                required
                className="block w-full pl-10 pr-3 py-3 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/50 backdrop-blur-sm transition-all sm:text-sm shadow-sm"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-water-800 mb-2" htmlFor="confirmPassword">
              Confirm New Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-water-400" />
              </div>
              <input
                id="confirmPassword"
                type="password"
                required
                className="block w-full pl-10 pr-3 py-3 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/50 backdrop-blur-sm transition-all sm:text-sm shadow-sm"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !!successMsg}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm shadow-water-500/30 text-sm font-semibold text-white bg-gradient-to-r from-water-500 to-water-600 hover:from-water-600 hover:to-water-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-water-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'Reset Password'
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
