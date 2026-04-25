import { useState, useEffect } from 'react'
import { supabase } from '../../supabaseClient'
import { Send, Users, Loader2, CheckCircle, AlertCircle } from 'lucide-react'

export default function BulkNotifications() {
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [clients, setClients] = useState([])
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [message, setMessage] = useState('')
  const [title, setTitle] = useState('')
  const [status, setStatus] = useState({ type: '', msg: '' })

  useEffect(() => {
    fetchClients()
  }, [])

  const fetchClients = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, phone')
        .eq('role', 'client')
        .order('full_name')

      if (error) throw error
      if (data) setClients(data)
    } catch (err) {
      console.error('Error fetching clients for notifications:', err)
      setStatus({ type: 'error', msg: 'Failed to marshal client roster.' })
    } finally {
      setLoading(false)
    }
  }

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(new Set(clients.map(c => c.id)))
    } else {
      setSelectedIds(new Set())
    }
  }

  const handleToggleSelect = (id) => {
    const newSet = new Set(selectedIds)
    if (newSet.has(id)) newSet.delete(id)
    else newSet.add(id)
    setSelectedIds(newSet)
  }

  const handleDispatch = async (e) => {
    e.preventDefault()
    if (selectedIds.size === 0) {
      setStatus({ type: 'error', msg: 'You must select at least one target recipient.' })
      return
    }

    setSending(true)
    setStatus({ type: '', msg: '' })

    try {
      const payloads = Array.from(selectedIds).map(userId => ({
        user_id: userId,
        title: title,
        message: message,
        is_read: false
      }))

      // Batch insert
      const { error } = await supabase
        .from('notifications')
        .insert(payloads)

      if (error) throw error

      setStatus({ type: 'success', msg: `Successfully dispatched alert to ${selectedIds.size} clients.` })
      
      // Reset form
      setMessage('')
      setTitle('')
      setSelectedIds(new Set())
    } catch (err) {
      console.error('Error dispatching notifications:', err)
      setStatus({ type: 'error', msg: 'Dispatch failed. Verify notification server topology.' })
    } finally {
      setSending(false)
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
    <div className="max-w-5xl mx-auto flex flex-col lg:flex-row gap-8">
      
      {/* Left Pane: Audience Selector */}
      <div className="lg:w-1/3 flex flex-col space-y-4">
        <h2 className="text-xl font-bold text-slate-800">Target Audience</h2>
        
        <div className="bg-white border text-sm border-slate-200 rounded-2xl shadow-sm flex-1 flex flex-col max-h-[600px]">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 rounded-t-2xl">
            <label className="flex items-center space-x-3 cursor-pointer group">
              <input 
                type="checkbox" 
                className="form-checkbox h-5 w-5 text-blue-600 border-slate-300 rounded focus:ring-blue-500 transition-colors cursor-pointer"
                checked={selectedIds.size === clients.length && clients.length > 0}
                onChange={handleSelectAll}
              />
              <span className="font-bold text-slate-700 group-hover:text-slate-900 transition-colors">Select All</span>
            </label>
            <span className="bg-blue-100 text-blue-800 py-1 px-2.5 rounded-full font-bold text-xs">
              {selectedIds.size} selected
            </span>
          </div>
          
          <div className="overflow-y-auto flex-1 p-2">
            {clients.length > 0 ? clients.map(client => (
              <label key={client.id} className="flex items-center space-x-3 p-3 hover:bg-slate-50 rounded-xl cursor-pointer transition-colors">
                <input 
                  type="checkbox"
                  className="form-checkbox h-5 w-5 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                  checked={selectedIds.has(client.id)}
                  onChange={() => handleToggleSelect(client.id)}
                />
                <div>
                  <p className="font-bold text-slate-800">{client.full_name || 'Unnamed Client'}</p>
                </div>
              </label>
            )) : (
              <div className="p-8 text-center text-slate-500">
                <Users className="w-8 h-8 opacity-20 mb-2 mx-auto" />
                <p>No endpoints available.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Pane: Composition Engine */}
      <div className="lg:w-2/3 space-y-4">
        <h2 className="text-xl font-bold text-slate-800">Message Composition</h2>

        <form onSubmit={handleDispatch} className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 lg:p-8 space-y-6">
           {status.msg && (
             <div className={`p-4 rounded-xl flex items-center border font-medium ${status.type === 'success' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
               {status.type === 'success' ? <CheckCircle className="w-5 h-5 mr-3" /> : <AlertCircle className="w-5 h-5 mr-3" />}
               {status.msg}
             </div>
           )}

          <div>
             <label className="block text-sm font-bold text-slate-700 uppercase tracking-widest mb-2">Subject Header</label>
             <input
                type="text"
                required
                maxLength={100}
                placeholder="e.g. Area Maintenance Notice"
                className="block w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all font-medium text-slate-800 shadow-sm"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 uppercase tracking-widest mb-2">Message Payload</label>
             <textarea
                required
                rows={8}
                placeholder="Compose your notification here..."
                className="block w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-slate-800 shadow-sm resize-none"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <div className="flex justify-end mt-2">
                 <span className="text-xs font-bold text-slate-400">{message.length} characters</span>
              </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
               type="submit"
               disabled={sending || selectedIds.size === 0}
               className="flex items-center px-8 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed border border-slate-950"
             >
               {sending ? <Loader2 className="w-5 h-5 animate-spin mr-3" /> : <Send className="w-5 h-5 mr-3" />}
               Dispatch {selectedIds.size > 0 ? `to ${selectedIds.size} Clients` : 'Alert'}
             </button>
          </div>
        </form>
      </div>
    </div>
  )
}
