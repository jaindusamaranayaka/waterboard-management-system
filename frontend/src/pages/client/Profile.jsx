import { useState, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { User, Phone, CheckCircle, Loader2 } from 'lucide-react'

export default function Profile() {
  const { session } = useOutletContext()
  const [profile, setProfile] = useState({ full_name: '', phone: '', area: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (session?.user?.id) fetchProfile(session.user.id)
  }, [session?.user?.id])

  const fetchProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()
      
      if (error) throw error
      if (data) {
        setProfile({ full_name: data.full_name || '', phone: data.phone || '', area: data.area || '' })
      }
    } catch (err) {
      console.error('Error fetching profile:', err)
      setErrorMsg('Failed to load profile data.')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrorMsg('')
    setSuccessMsg('')

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ 
          full_name: profile.full_name,
          phone: profile.phone,
          area: profile.area
        })
        .eq('id', session.user.id)

      if (error) throw error

      setSuccessMsg('Profile successfully updated!')
    } catch (err) {
      console.error('Error saving profile:', err)
      setErrorMsg('Failed to save profile changes.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-water-500" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-water-900 mb-6">Profile Settings</h2>

      <div className="glass p-8 rounded-3xl border border-water-100 shadow-sm">
        <div className="flex items-center space-x-4 mb-8 pb-8 border-b border-water-100">
          <div className="w-20 h-20 rounded-full bg-water-200 border-4 border-white shadow-md flex items-center justify-center text-3xl font-bold text-water-700">
            {profile.full_name ? profile.full_name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <h3 className="text-xl font-bold text-water-900">{profile.full_name || 'User'}</h3>
            <p className="text-water-600">{session?.user?.email}</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {errorMsg && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-100">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm border border-green-200 flex items-center">
              <CheckCircle className="w-4 h-4 mr-2" />
              {successMsg}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-water-800 mb-2">Full Name</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <User className="h-5 w-5 text-water-400" />
              </div>
              <input
                type="text"
                required
                className="block w-full pl-10 pr-3 py-3 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/50 backdrop-blur-sm transition-all sm:text-sm shadow-sm"
                value={profile.full_name}
                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-water-800 mb-2">Phone Number</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Phone className="h-5 w-5 text-water-400" />
              </div>
              <input
                type="tel"
                required
                className="block w-full pl-10 pr-3 py-3 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/50 backdrop-blur-sm transition-all sm:text-sm shadow-sm"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-water-800 mb-2">Registered Area</label>
            <select
              className="block w-full px-3 py-3 border border-water-200 rounded-xl focus:ring-2 focus:ring-water-500 focus:border-water-500 bg-white/50 backdrop-blur-sm transition-all sm:text-sm shadow-sm text-water-800 font-medium"
              value={profile.area}
              onChange={(e) => setProfile({ ...profile, area: e.target.value })}
            >
              <option value="">No Area Selected</option>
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

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex justify-center py-2.5 px-6 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-water-500 hover:bg-water-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-water-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {saving ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
