import { useState, useEffect } from 'react'
import { supabase } from '../../supabaseClient'
import { Loader2, Save, Calculator, AlertTriangle, CheckCircle } from 'lucide-react'

export default function SystemSettings() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [settings, setSettings] = useState({
    unit_price: 0.05,
    alert_threshold_liters: 1000
  })

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('settings')
        .select('*')
        .eq('id', 1)
        .single()

      if (error && error.code !== 'PGRST116') {
         // Silently ignore strictly row not found on init, but throw real errors
         if (error.code !== '42P01') throw error
      }
      
      if (data) {
        setSettings({
          unit_price: data.unit_price || 0.05,
          alert_threshold_liters: data.alert_threshold_liters || 1000
        })
      }
    } catch (err) {
      console.error('Error fetching settings:', err)
      setErrorMsg('System configuration table uninitialized or unreachable.')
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
      // Upsert logic for Settings id 1
      const { error } = await supabase
        .from('settings')
        .upsert({ 
          id: 1, 
          unit_price: Number(settings.unit_price),
          alert_threshold_liters: Number(settings.alert_threshold_liters)
        })

      if (error) throw error

      setSuccessMsg('Core System Configuration updated and propagated successfully.')
    } catch (err) {
      console.error('Error updating settings:', err)
      setErrorMsg('Failed to lock system configuration overrides.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-800">System Configuration</h2>
        <p className="text-slate-500 mt-2">Manage backend computational thresholds and billing multipliers.</p>
      </div>

      {errorMsg && (
        <div className="bg-red-50 text-red-700 p-4 rounded-xl flex items-center border border-red-200 font-medium">
          {errorMsg}
        </div>
      )}
      
      {successMsg && (
        <div className="bg-green-50 text-green-700 p-4 rounded-xl flex items-center border border-green-200 font-medium shadow-sm">
          <CheckCircle className="w-5 h-5 mr-3" />
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 space-y-8">
          
          {/* Unit Price */}
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="p-4 bg-slate-50 rounded-2xl shrink-0">
               <Calculator className="w-8 h-8 text-slate-600" />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-bold text-slate-700 uppercase tracking-widest mb-2">Base Unit Rate (Rs.)</label>
              <p className="text-slate-500 text-sm mb-3">Cost multiplier executed per calculated liter during the Publish Bill transaction loop.</p>
              <div className="relative max-w-sm">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 font-bold">Rs.</span>
                <input
                  type="number"
                  step="0.01"
                  required
                  className="block w-full pl-12 pr-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-bold text-slate-800 shadow-sm"
                  value={settings.unit_price}
                  onChange={(e) => setSettings({ ...settings, unit_price: e.target.value })}
                />
              </div>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Alert Threshold */}
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="p-4 bg-orange-50 rounded-2xl shrink-0 border border-orange-100">
               <AlertTriangle className="w-8 h-8 text-orange-600" />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-bold text-slate-700 uppercase tracking-widest mb-2">Consumption Threshold Warning (L)</label>
              <p className="text-slate-500 text-sm mb-3">System triggers automatic UI red-flags when a client breaches this unbilled capacity.</p>
              <div className="relative max-w-sm">
                <input
                  type="number"
                  required
                  className="block w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-bold text-slate-800 shadow-sm"
                  value={settings.alert_threshold_liters}
                  onChange={(e) => setSettings({ ...settings, alert_threshold_liters: e.target.value })}
                />
                <span className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400 font-bold">Liters</span>
              </div>
            </div>
          </div>

        </div>

        <div className="bg-slate-50 p-6 border-t border-slate-200 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-600/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed border border-blue-700"
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin mr-3" /> : <Save className="w-5 h-5 mr-3" />}
            Compile Settings Core
          </button>
        </div>
      </form>
    </div>
  )
}
