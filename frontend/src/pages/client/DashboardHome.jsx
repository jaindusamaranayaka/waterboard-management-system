import { useState, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Activity, Droplets, CreditCard, Loader2 } from 'lucide-react'

export default function DashboardHome() {
  const { session } = useOutletContext()
  const [readings, setReadings] = useState([])
  const [loading, setLoading] = useState(true)
  const [totalLiters, setTotalLiters] = useState(0)
  const [deviceId, setDeviceId] = useState(null)

  const estimatedBill = totalLiters * 0.05

  useEffect(() => {
    if (!session?.user?.id) return
    let activeChannel = null;

    const initConnection = async () => {
      try {
        setLoading(true)
        
        // 1. Fetch Device ID
        const { data: dev } = await supabase
          .from('devices')
          .select('id')
          .eq('client_id', session.user.id)
          .single()
          
        if (dev && dev.id) {
          setDeviceId(dev.id)
          
          // 2. Fetch Initial Readings
          await fetchReadings(dev.id)
          
          // 3. Setup exact Realtime connection to this device
          activeChannel = supabase
            .channel('schema-db-changes')
            .on(
              'postgres_changes',
              {
                event: 'INSERT',
                schema: 'public',
                table: 'readings',
                filter: `device_id=eq.${dev.id}`
              },
              (payload) => {
                handleNewReading(payload.new)
              }
            )
            .subscribe()
        } else {
           setLoading(false)
        }
      } catch (err) {
        console.error("Dashboard Init Error:", err)
        setLoading(false)
      }
    }

    initConnection()

    return () => {
      if (activeChannel) supabase.removeChannel(activeChannel)
    }
  }, [session?.user?.id])

  const fetchReadings = async (devId) => {
    try {
      const { data, error } = await supabase
        .from('readings')
        .select('*')
        .eq('device_id', devId)
        .order('recorded_at', { ascending: true }) 
      
      if (error) throw error
      
      if (data) {
        formatAndSetData(data)
      }
    } catch (err) {
      console.error('Error fetching readings:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleNewReading = (newRow) => {
    setReadings(prev => {
      const updated = [...prev, newRow]
      formatAndSetData(updated)
      return updated
    })
  }

  const formatAndSetData = (rawData) => {
    let sum = 0
    const formatted = rawData.map(d => {
      sum += Number(d.liters_consumed || 0)
      return {
        ...d,
        displayDate: new Date(d.recorded_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
      }
    })
    
    setTotalLiters(sum)
    setReadings(formatted)
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-water-500" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="glass p-6 rounded-2xl flex items-center justify-between border border-water-100 shadow-sm hover:shadow-md transition-shadow">
          <div>
            <p className="text-sm font-medium text-water-600 mb-1">Total Liters This Month</p>
            <h3 className="text-3xl font-bold text-water-900">{totalLiters.toLocaleString()} L</h3>
          </div>
          <div className="bg-water-100 p-3 rounded-xl border border-water-200">
            <Droplets className="w-6 h-6 text-water-600" />
          </div>
        </div>

        <div className="glass p-6 rounded-2xl flex items-center justify-between border border-water-100 shadow-sm hover:shadow-md transition-shadow">
          <div>
            <p className="text-sm font-medium text-water-600 mb-1">Current Estimated Bill</p>
            <h3 className="text-3xl font-bold text-water-900">Rs. {estimatedBill.toFixed(2)}</h3>
          </div>
          <div className="bg-green-100 p-3 rounded-xl border border-green-200">
            <CreditCard className="w-6 h-6 text-green-600" />
          </div>
        </div>

        <div className="glass p-6 rounded-2xl flex items-center justify-between border border-water-100 shadow-sm hover:shadow-md transition-shadow hidden lg:flex">
          <div>
            <p className="text-sm font-medium text-water-600 mb-1">Network Status</p>
            <h3 className="text-xl font-bold text-water-900 flex items-center">
              <span className={`w-2.5 h-2.5 rounded-full mr-2 ${deviceId ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></span>
              {deviceId ? 'Live Sync' : 'Offline'}
            </h3>
          </div>
          <div className="bg-water-100 p-3 rounded-xl border border-water-200">
            <Activity className="w-6 h-6 text-water-600" />
          </div>
        </div>
      </div>

      <div className="glass p-6 rounded-2xl border border-water-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-water-900">Consumption Overview</h2>
        </div>
        
        <div className="h-[400px] w-full">
          {readings.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={readings} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e0f2fe" />
                <XAxis 
                  dataKey="displayDate" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#0369a1', fontSize: 12 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#0369a1', fontSize: 12 }}
                  dx={-10}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.9)', borderRadius: '12px', borderColor: '#bae6fd', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ color: '#0284c7', fontWeight: 'bold' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="liters_consumed" 
                  stroke="#0ea5e9" 
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2, fill: '#fff', stroke: '#0ea5e9' }}
                  activeDot={{ r: 6, strokeWidth: 0, fill: '#0369a1' }}
                  animationDuration={1500}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-water-400">
              <Droplets className="w-12 h-12 mb-2 opacity-50" />
              <p>No consumption readings recorded yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
