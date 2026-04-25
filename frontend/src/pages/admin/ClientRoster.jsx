import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { Search, Loader2, ChevronRight, Activity, Wifi, WifiOff } from 'lucide-react'

export default function ClientRoster() {
  const [loading, setLoading] = useState(true)
  const [roster, setRoster] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    fetchRoster()
  }, [])

  const fetchRoster = async () => {
    try {
      setLoading(true)

      // 1. Fetch all client profiles
      const { data: clients, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'client')
        .order('created_at', { ascending: false })

      if (error) throw error

      if (clients) {
        // 2. Fetch device status and consumption per client
        const enrichedRoster = await Promise.all(clients.map(async (client) => {
          
          // Fetch Device
          const { data: deviceData } = await supabase
            .from('devices')
            .select('id, is_connected')
            .eq('client_id', client.id)
            .single()

          let unbilledLiters = 0;
          if (deviceData?.id) {
             // Fetch Unbilled Consumption via related device_id
             const { data: unbilledReadings } = await supabase
               .from('readings')
               .select('liters_consumed')
               .eq('device_id', deviceData.id)
               .eq('is_billed', false)

             unbilledLiters = unbilledReadings 
               ? unbilledReadings.reduce((sum, r) => sum + Number(r.liters_consumed || 0), 0)
               : 0
          }

          return {
            ...client,
            is_connected: deviceData?.is_connected || false,
            unbilled_liters: unbilledLiters
          }
        }))

        setRoster(enrichedRoster)
      }
    } catch (err) {
      console.error('Error fetching client roster:', err)
    } finally {
      setLoading(false)
    }
  }

  const filteredRoster = roster.filter(c => 
    c.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.phone?.includes(searchTerm)
  )

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Client Hub</h2>
          <p className="text-slate-500">Monitor hardware telemetry and consumption data.</p>
        </div>
        
        <div className="relative max-w-sm w-full md:w-auto">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Search by name or phone..."
            className="block w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[800px]">
             {/* Note: In enterprise tables, font-medium and slate-600 provides high readability */}
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold uppercase text-xs tracking-wider">
              <tr>
                <th className="px-6 py-4">Client Name</th>
                <th className="px-6 py-4">Contact</th>
                <th className="px-6 py-4">Current Consumption</th>
                <th className="px-6 py-4">Device Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRoster.length > 0 ? filteredRoster.map((client) => (
                <tr 
                  key={client.id} 
                  onClick={() => navigate(`/admin/client/${client.id}`)}
                  className="hover:bg-blue-50/50 transition-colors cursor-pointer group"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-600 mr-3">
                        {client.full_name?.charAt(0).toUpperCase() || 'U'}
                      </div>
                      <span className="font-bold text-slate-800">{client.full_name || 'Unnamed Client'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600 font-medium">
                    {client.phone || '-'}
                  </td>
                  <td className="px-6 py-4">
                     <span className="font-bold text-slate-900 bg-slate-100 px-3 py-1 rounded-lg">
                       {client.unbilled_liters.toLocaleString()} L
                     </span>
                  </td>
                  <td className="px-6 py-4">
                     <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${
                       client.is_connected 
                         ? 'bg-green-50 text-green-700 border-green-200' 
                         : 'bg-red-50 text-red-700 border-red-200'
                     }`}>
                       {client.is_connected ? <Wifi className="w-3 h-3 mr-1.5" /> : <WifiOff className="w-3 h-3 mr-1.5" />}
                       {client.is_connected ? 'Online' : 'Offline'}
                     </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity font-medium inline-flex items-center">
                      View Profile <ChevronRight className="w-4 h-4 ml-1" />
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="5" className="px-6 py-16 text-center text-slate-500">
                    <Activity className="w-12 h-12 mx-auto mb-4 opacity-50 text-slate-400" />
                    <p className="text-lg font-medium text-slate-600 mb-1">No clients found</p>
                    <p className="text-sm">We couldn't query any client records matching your search.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
