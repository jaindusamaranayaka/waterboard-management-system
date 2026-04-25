import { useState, useEffect } from 'react'
import { supabase } from '../../supabaseClient'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Users, Droplet, BadgeDollarSign, Loader2 } from 'lucide-react'

export default function Overview() {
  const [loading, setLoading] = useState(true)
  const [metrics, setMetrics] = useState({
    totalClients: 0,
    totalLiters: 0,
    totalRevenue: 0
  })
  const [chartData, setChartData] = useState([])

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)

      // 1. Fetch Clients Count
      const { count: clientsCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'client')

      // 2. Fetch Total Consumption Data
      const { data: readings } = await supabase
        .from('readings')
        .select('liters_consumed, recorded_at')
        .order('recorded_at', { ascending: true })

      let sumLiters = 0
      const groupedData = {}

      if (readings) {
        readings.forEach(row => {
          const l = Number(row.liters_consumed || 0)
          sumLiters += l
          
          const date = new Date(row.recorded_at).toLocaleDateString()
          if (!groupedData[date]) {
             groupedData[date] = { displayDate: date, liters_consumed: 0 }
          }
          groupedData[date].liters_consumed += l
        })
      }

      // 3. Fetch Paid Revenue
      const { data: bills } = await supabase
        .from('bills')
        .select('amount')
        .eq('status', 'paid')
        
      let sumRevenue = 0
      if (bills) {
        bills.forEach(bill => {
          sumRevenue += Number(bill.amount || 0)
        })
      }

      setMetrics({
        totalClients: clientsCount || 0,
        totalLiters: sumLiters,
        totalRevenue: sumRevenue
      })
      
      setChartData(Object.values(groupedData))

    } catch (error) {
      console.error('Error fetching admin overview:', error)
    } finally {
      setLoading(false)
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
    <div className="space-y-8">
      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Total Active Clients</p>
              <h3 className="text-4xl font-extrabold text-slate-800">{metrics.totalClients}</h3>
            </div>
            <div className="bg-blue-50 p-4 rounded-xl">
              <Users className="w-7 h-7 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Total Consumed (City)</p>
              <h3 className="text-4xl font-extrabold text-slate-800">{metrics.totalLiters.toLocaleString()} <span className="text-lg text-slate-400">L</span></h3>
            </div>
            <div className="bg-cyan-50 p-4 rounded-xl">
              <Droplet className="w-7 h-7 text-cyan-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Total Revenue Collected</p>
              <h3 className="text-4xl font-extrabold text-slate-800">Rs. {metrics.totalRevenue.toLocaleString(undefined, {minimumFractionDigits: 2})}</h3>
            </div>
            <div className="bg-emerald-50 p-4 rounded-xl">
              <BadgeDollarSign className="w-7 h-7 text-emerald-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Area Chart Component */}
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-lg font-bold text-slate-800 mb-6 border-b border-slate-100 pb-4">30-Day System Consumption Analysis</h2>
        
        <div className="h-[450px] w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorLiters" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis 
                  dataKey="displayDate" 
                  tick={{ fill: '#64748b', fontSize: 13, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  dy={10}
                />
                <YAxis 
                  tick={{ fill: '#64748b', fontSize: 13, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ fontWeight: 'bold', color: '#1e293b' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="liters_consumed" 
                  stroke="#2563eb" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorLiters)" 
                  activeDot={{ r: 8, fill: '#1e40af', stroke: '#fff', strokeWidth: 3 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
             <div className="w-full h-full flex items-center justify-center text-slate-400">
                <p className="font-semibold text-lg drop-shadow-sm">System lacks comparative aggregate data.</p>
             </div>
          )}
        </div>
      </div>
    </div>
  )
}
