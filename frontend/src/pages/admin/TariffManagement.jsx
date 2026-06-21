import { useState, useEffect } from 'react'
import { supabase } from '../../supabaseClient'
import { FileText, Edit2, Save, X, Plus, AlertCircle, Trash2 } from 'lucide-react'

export default function TariffManagement() {
  const [tariffs, setTariffs] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  
  // Edit state
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({})
  
  // Add state
  const [isAdding, setIsAdding] = useState(false)
  const [newForm, setNewForm] = useState({
    min_units: '',
    max_units: '',
    unit_rate: '',
    service_charge: ''
  })

  useEffect(() => {
    fetchTariffs()
  }, [])

  const fetchTariffs = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('tariffs')
        .select('*')
        .order('min_units', { ascending: true })

      if (error) throw error
      setTariffs(data || [])
    } catch (error) {
      setErrorMsg('Failed to fetch tariffs: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleEditClick = (tariff) => {
    setEditingId(tariff.id)
    setEditForm({ ...tariff })
    setErrorMsg('')
    setSuccessMsg('')
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditForm({})
  }

  const handleSaveEdit = async () => {
    try {
      setErrorMsg('')
      
      const { error } = await supabase
        .from('tariffs')
        .update({
          min_units: parseInt(editForm.min_units),
          max_units: editForm.max_units ? parseInt(editForm.max_units) : null,
          unit_rate: parseFloat(editForm.unit_rate),
          service_charge: parseFloat(editForm.service_charge)
        })
        .eq('id', editingId)

      if (error) throw error

      setSuccessMsg('Tariff updated successfully.')
      setEditingId(null)
      fetchTariffs()
    } catch (error) {
      setErrorMsg('Failed to update tariff: ' + error.message)
    }
  }

  const handleAddSubmit = async () => {
    try {
      setErrorMsg('')
      
      const { error } = await supabase
        .from('tariffs')
        .insert([{
          min_units: parseInt(newForm.min_units),
          max_units: newForm.max_units ? parseInt(newForm.max_units) : null,
          unit_rate: parseFloat(newForm.unit_rate),
          service_charge: parseFloat(newForm.service_charge)
        }])

      if (error) throw error

      setSuccessMsg('Tariff tier added successfully.')
      setIsAdding(false)
      setNewForm({ min_units: '', max_units: '', unit_rate: '', service_charge: '' })
      fetchTariffs()
    } catch (error) {
      setErrorMsg('Failed to add tariff: ' + error.message)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this tariff tier?')) return
    
    try {
      setErrorMsg('')
      const { error } = await supabase
        .from('tariffs')
        .delete()
        .eq('id', id)
        
      if (error) throw error
      
      setSuccessMsg('Tariff tier deleted.')
      fetchTariffs()
    } catch (error) {
      setErrorMsg('Failed to delete tariff: ' + error.message)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center">
            <FileText className="w-6 h-6 mr-3 text-blue-600 dark:text-blue-500" />
            Tariff Management
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mt-1 text-sm">
            Configure the progressive water billing tiers, rates, and service charges.
          </p>
        </div>
        
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center transition-colors shadow-sm ${isAdding ? 'bg-slate-200 text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-600/20'}`}
        >
          {isAdding ? (
            <><X className="w-4 h-4 mr-2" /> Cancel</>
          ) : (
            <><Plus className="w-4 h-4 mr-2" /> Add New Tier</>
          )}
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-xl flex items-center border border-red-100 dark:border-red-900/50">
          <AlertCircle className="w-5 h-5 mr-3 shrink-0" />
          <p className="text-sm font-medium">{errorMsg}</p>
        </div>
      )}
      
      {successMsg && (
        <div className="p-4 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-xl flex items-center border border-green-100 dark:border-green-900/50">
          <p className="text-sm font-medium">{successMsg}</p>
        </div>
      )}

      {/* Add New Form */}
      {isAdding && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4">Create New Tariff Tier</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Min Units (L)</label>
              <input type="number" value={newForm.min_units} onChange={e => setNewForm({...newForm, min_units: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-4 py-2 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-100" placeholder="e.g. 0" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Max Units (L)</label>
              <input type="number" value={newForm.max_units} onChange={e => setNewForm({...newForm, max_units: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-4 py-2 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-100" placeholder="e.g. 5" />
              <p className="text-[10px] text-slate-400 mt-1">Leave blank for infinity</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Unit Rate (Rs)</label>
              <input type="number" step="0.01" value={newForm.unit_rate} onChange={e => setNewForm({...newForm, unit_rate: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-4 py-2 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-100" placeholder="e.g. 20.00" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Fixed Charge (Rs)</label>
              <input type="number" step="0.01" value={newForm.service_charge} onChange={e => setNewForm({...newForm, service_charge: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-4 py-2 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-100" placeholder="e.g. 300.00" />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button onClick={handleAddSubmit} className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-xl text-sm font-bold flex items-center">
              <Save className="w-4 h-4 mr-2" /> Save New Tier
            </button>
          </div>
        </div>
      )}

      {/* Main Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading tariffs...</div>
        ) : tariffs.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No tariff tiers configured. Click 'Add New Tier' to create one.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Usage Block</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Rate Per Unit (Rs)</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Fixed Service Charge (Rs)</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {tariffs.map(t => {
                  const isEditing = editingId === t.id
                  return (
                    <tr key={t.id} className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors ${isEditing ? 'bg-blue-50/30 dark:bg-blue-900/10' : ''}`}>
                      <td className="px-6 py-4">
                        {isEditing ? (
                          <div className="flex items-center space-x-2">
                            <input type="number" className="w-20 px-2 py-1 text-sm border rounded bg-white dark:bg-slate-950" value={editForm.min_units} onChange={e => setEditForm({...editForm, min_units: e.target.value})} />
                            <span className="text-slate-400">to</span>
                            <input type="number" className="w-20 px-2 py-1 text-sm border rounded bg-white dark:bg-slate-950" value={editForm.max_units || ''} onChange={e => setEditForm({...editForm, max_units: e.target.value})} placeholder="&infin;" />
                          </div>
                        ) : (
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {t.min_units} - {t.max_units ? t.max_units : '∞'} Units
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {isEditing ? (
                          <input type="number" step="0.01" className="w-24 px-2 py-1 text-sm border rounded bg-white dark:bg-slate-950" value={editForm.unit_rate} onChange={e => setEditForm({...editForm, unit_rate: e.target.value})} />
                        ) : (
                          <span className="font-medium text-slate-700 dark:text-slate-300">Rs. {Number(t.unit_rate).toFixed(2)}</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {isEditing ? (
                          <input type="number" step="0.01" className="w-24 px-2 py-1 text-sm border rounded bg-white dark:bg-slate-950" value={editForm.service_charge} onChange={e => setEditForm({...editForm, service_charge: e.target.value})} />
                        ) : (
                          <span className="font-medium text-slate-700 dark:text-slate-300">Rs. {Number(t.service_charge).toFixed(2)}</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {isEditing ? (
                          <div className="flex items-center justify-end space-x-2">
                            <button onClick={handleSaveEdit} className="p-1.5 bg-green-100 text-green-700 hover:bg-green-200 rounded-lg" title="Save">
                              <Save className="w-4 h-4" />
                            </button>
                            <button onClick={handleCancelEdit} className="p-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg" title="Cancel">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end space-x-2">
                            <button onClick={() => handleEditClick(t)} className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors" title="Edit Tier">
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDelete(t.id)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors" title="Delete Tier">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
