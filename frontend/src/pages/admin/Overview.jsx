import { useState, useEffect } from 'react'
import { supabase } from '../../supabaseClient'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { Users, Droplet, BadgeDollarSign, Loader2, ChevronLeft, ChevronRight, Calendar, X } from 'lucide-react'

export default function Overview() {
  const [loading, setLoading] = useState(true)
  const [metrics, setMetrics] = useState({
    totalClients: 0,
    totalLiters: 0,
    totalRevenue: 0
  })
  const [chartData, setChartData] = useState([])
  
  // Heatmap State
  const [intensityMatrix, setIntensityMatrix] = useState({})
  const [maxIntensity, setMaxIntensity] = useState(1)

  // Calendar State
  const [calendarData, setCalendarData] = useState({})
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedAdminDateDetail, setSelectedAdminDateDetail] = useState(null)
  const [dailyAreaMap, setDailyAreaMap] = useState({})

  const areas = ['Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Galle', 'Matara', 'Kurunegala', 'Anuradhapura', 'Ratnapura', 'Jaffna']
  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

  useEffect(() => {
    fetchDashboardData()

    // Subscribe to realtime database updates
    const activeChannel = supabase
      .channel('admin-overview-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'readings' },
        () => {
          fetchDashboardData()
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bills' },
        () => {
          fetchDashboardData()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(activeChannel)
    }
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)

      // 1. Fetch profiles for user data & client mapping
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, role, area')

      const clients = profilesData?.filter(p => p.role === 'client') || []
      const clientAreaMap = {}
      profilesData?.forEach(p => {
        clientAreaMap[p.id] = p.area || 'Colombo'
      })

      // 2. Fetch devices
      const { data: devicesData } = await supabase
        .from('devices')
        .select('id, client_id')

      const deviceClientMap = {}
      devicesData?.forEach(d => {
        deviceClientMap[d.id] = d.client_id
      })

      // 3. Fetch readings
      const { data: readings } = await supabase
        .from('readings')
        .select('liters_consumed, recorded_at, device_id')
        .order('recorded_at', { ascending: true })

      // Initialize Matrix
      const matrix = {}
      const uniqueDatesMatrix = {}
      areas.forEach(area => {
        matrix[area] = {}
        uniqueDatesMatrix[area] = {}
        daysOfWeek.forEach(day => {
          matrix[area][day] = 0
          uniqueDatesMatrix[area][day] = new Set()
        })
      })

      const calDataMap = {}
      const newDailyAreaMap = {}
      let sumLiters = 0
      const groupedData = {}

      if (readings) {
        readings.forEach(row => {
          const liters = Number(row.liters_consumed || 0)
          sumLiters += liters
          
          const dateObj = new Date(row.recorded_at)
          const dateStr = dateObj.toLocaleDateString()
          
          // Chart aggregation
          if (!groupedData[dateStr]) {
            groupedData[dateStr] = { displayDate: dateStr, liters_consumed: 0 }
          }
          groupedData[dateStr].liters_consumed += liters

          // Intensity Matrix calculation (Area vs Day of Week)
          const clientId = deviceClientMap[row.device_id]
          const area = clientAreaMap[clientId] || 'Colombo'
          const dayName = daysOfWeek[dateObj.getDay()]
          
          if (matrix[area] && typeof matrix[area][dayName] !== 'undefined') {
            matrix[area][dayName] += liters
            uniqueDatesMatrix[area][dayName].add(dateStr)
          }

          // Calendar aggregation: group by "YYYY-M-D"
          const calKey = `${dateObj.getFullYear()}-${dateObj.getMonth()}-${dateObj.getDate()}`
          calDataMap[calKey] = (calDataMap[calKey] || 0) + liters

          // Daily Area mapping for BarChart modal
          if (!newDailyAreaMap[calKey]) {
            newDailyAreaMap[calKey] = areas.reduce((acc, a) => ({ ...acc, [a]: 0 }), {})
          }
          newDailyAreaMap[calKey][area] += liters
        })
      }

      // Calculate averages for the matrix
      areas.forEach(area => {
        daysOfWeek.forEach(day => {
          const count = uniqueDatesMatrix[area][day].size
          if (count > 0) {
            matrix[area][day] = matrix[area][day] / count
          }
        })
      })

      // Calculate max intensity for color scaling
      let currentMax = 1
      areas.forEach(area => {
        daysOfWeek.forEach(day => {
          if (matrix[area][day] > currentMax) {
            currentMax = matrix[area][day]
          }
        })
      })

      // 4. Fetch Paid Revenue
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
        totalClients: clients.length,
        totalLiters: sumLiters,
        totalRevenue: sumRevenue
      })
      
      const rawChartData = Object.values(groupedData)
      const windowSize = 3
      const finalizedChartData = rawChartData.map((d, index) => {
        let trendValue = d.liters_consumed
        if (index >= windowSize - 1) {
          let windowSum = 0
          for (let i = 0; i < windowSize; i++) {
            windowSum += rawChartData[index - i].liters_consumed
          }
          trendValue = windowSum / windowSize
        } else if (index > 0) {
          let windowSum = 0
          for (let i = 0; i <= index; i++) {
            windowSum += rawChartData[index - i].liters_consumed
          }
          trendValue = windowSum / (index + 1)
        }
        return {
          ...d,
          trend_liters: Number(trendValue.toFixed(1))
        }
      })

      setChartData(finalizedChartData)
      setIntensityMatrix(matrix)
      setMaxIntensity(currentMax)
      setCalendarData(calDataMap)
      setDailyAreaMap(newDailyAreaMap)

    } catch (error) {
      console.error('Error fetching admin overview:', error)
    } finally {
      setLoading(false)
    }
  }

  // Calendar Helpers
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDayIndex = new Date(year, month, 1).getDay()
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1))
  }

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1))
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
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Total Active Clients</p>
              <h3 className="text-4xl font-extrabold text-slate-800 dark:text-slate-100">{metrics.totalClients}</h3>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-xl">
              <Users className="w-7 h-7 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Total Consumed (Network)</p>
              <h3 className="text-4xl font-extrabold text-slate-800 dark:text-slate-100">{metrics.totalLiters.toLocaleString()} <span className="text-lg text-slate-400">L</span></h3>
            </div>
            <div className="bg-cyan-50 dark:bg-cyan-900/30 p-4 rounded-xl">
              <Droplet className="w-7 h-7 text-cyan-600 dark:text-cyan-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Total Revenue Collected</p>
              <h3 className="text-4xl font-extrabold text-slate-800 dark:text-slate-100">Rs. {metrics.totalRevenue.toLocaleString(undefined, {minimumFractionDigits: 2})}</h3>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-900/30 p-4 rounded-xl">
              <BadgeDollarSign className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
        </div>
      </div>

      {/* 30-Day System Consumption Analysis */}
      <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">30-Day System Consumption Analysis</h2>
        
        <div className="h-[300px] w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorLiters" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                {/* Engineering Graph Sheet Style Grid */}
                <CartesianGrid strokeDasharray="3 3" vertical={true} stroke="#cbd5e1" strokeOpacity={0.6} />
                <XAxis 
                  dataKey="displayDate" 
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
                  axisLine={true}
                  tickLine={true}
                />
                <YAxis 
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
                  axisLine={true}
                  tickLine={true}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ fontWeight: 'bold', color: '#1e293b' }}
                />
                {/* Real Data Area */}
                <Area 
                  type="monotone" 
                  dataKey="liters_consumed" 
                  name="Actual (L)"
                  stroke="#2563eb" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorLiters)" 
                  activeDot={{ r: 8, fill: '#1e40af', stroke: '#fff', strokeWidth: 3 }}
                />
                {/* Trend Line (Dashed, distinct color, no fill) */}
                <Area 
                  type="monotone" 
                  dataKey="trend_liters" 
                  name="Trend (SMA)"
                  stroke="#f59e0b" 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  fillOpacity={0}
                  activeDot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
             <div className="w-full h-full flex items-center justify-center text-slate-400">
                <p className="font-semibold text-lg">System lacks comparative aggregate data.</p>
             </div>
          )}
        </div>
      </div>

      {/* Water Usage Intensity Map */}
      <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2">Water Usage Intensity</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Average daily water consumption (Liters) based on user registration area and days of the week.</p>
        
        <div className="overflow-x-auto">
          <table className="w-full border-collapse min-w-[700px]">
            <thead>
              <tr>
                <th className="p-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800">Area / Day</th>
                {daysOfWeek.map(day => (
                  <th key={day} className="p-3 text-center text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800">{day.substring(0, 3)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {areas.map(area => (
                <tr key={area}>
                  <td className="p-3 text-sm font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800">{area}</td>
                  {daysOfWeek.map(day => {
                    const value = intensityMatrix[area]?.[day] || 0
                    const ratio = value / maxIntensity
                    const bgStyle = value > 0 ? {
                      backgroundColor: `hsl(210, 90%, ${90 - ratio * 50}%)`,
                      color: ratio > 0.45 ? '#ffffff' : '#0f172a'
                    } : {}
                    
                    return (
                      <td 
                        key={day} 
                        style={bgStyle}
                        className={`p-3 text-center border border-slate-200 dark:border-slate-800 text-xs font-semibold transition-all ${value === 0 ? 'bg-slate-50 dark:bg-slate-950 text-slate-400' : ''}`}
                      >
                        {value > 0 ? `${value.toFixed(0)}L` : '0L'}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* City-wide consumption Calendar View */}
      <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Network Consumption Calendar</h2>
          </div>
          <div className="flex items-center space-x-3">
            <button 
              onClick={handlePrevMonth}
              className="p-2 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="font-bold text-slate-700 dark:text-slate-300 text-sm md:text-base">{monthNames[month]} {year}</span>
            <button 
              onClick={handleNextMonth}
              className="p-2 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 text-center mb-2">
          {daysOfWeek.map(d => (
            <span key={d} className="text-xs font-bold text-slate-400 uppercase tracking-widest">{d.substring(0, 3)}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {/* Empty cells before month starts */}
          {Array.from({ length: firstDayIndex }).map((_, idx) => (
            <div key={`empty-${idx}`} className="h-20 md:h-24 bg-slate-50/50 dark:bg-slate-950/20 rounded-xl border border-dashed border-slate-150 dark:border-slate-800"></div>
          ))}

          {/* Actual days of the month */}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1
            const calKey = `${year}-${month}-${dayNum}`
            const liters = calendarData[calKey] || 0

            return (
              <div 
                key={`day-${dayNum}`}
                onClick={() => {
                  if (liters > 0) {
                     // Convert the object into an array for Recharts
                     const cityBreakdownObj = dailyAreaMap[calKey] || {}
                     const cityDataArray = areas.map(a => ({
                        name: a,
                        liters: cityBreakdownObj[a] || 0
                     })).filter(item => item.liters > 0).sort((a,b) => b.liters - a.liters)

                     setSelectedAdminDateDetail({
                        date: new Date(year, month, dayNum),
                        totalLiters: liters,
                        cityData: cityDataArray
                     })
                  }
                }}
                className={`h-20 md:h-24 p-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col justify-between items-start transition-all ${liters > 0 ? 'cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-md' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
              >
                <span className="text-xs md:text-sm font-bold text-slate-400 dark:text-slate-600">{dayNum}</span>
                {liters > 0 && (
                  <span className="self-end px-2 py-1 bg-blue-100 dark:bg-blue-900/50 text-[10px] md:text-xs font-bold text-blue-700 dark:text-blue-300 rounded-lg shadow-sm border border-blue-200 dark:border-blue-800">
                    {liters.toFixed(0)}L
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Admin City Breakdown Modal */}
      {selectedAdminDateDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSelectedAdminDateDetail(null)}></div>
          <div className="bg-white dark:bg-slate-900 relative z-10 w-full max-w-2xl p-6 md:p-8 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 transform transition-all">
            <button 
              onClick={() => setSelectedAdminDateDetail(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-4 mb-6">
              <div className="bg-blue-100 dark:bg-blue-900/50 p-3 rounded-2xl border border-blue-200 dark:border-blue-800">
                <Calendar className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">Network Consumption Breakdown</h3>
                <p className="text-sm font-medium text-slate-500">{selectedAdminDateDetail.date.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
              </div>
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-950 rounded-2xl p-6 border border-slate-100 dark:border-slate-800 mb-6">
                 <p className="text-sm text-slate-500 font-bold uppercase tracking-wider mb-2">Total Network Consumption</p>
                 <div className="flex items-baseline">
                   <span className="text-4xl font-extrabold text-blue-600 dark:text-blue-400">{selectedAdminDateDetail.totalLiters.toFixed(1)}</span>
                   <span className="ml-2 text-base font-bold text-slate-400">Liters</span>
                 </div>
            </div>

            <div className="h-[300px] w-full">
              {selectedAdminDateDetail.cityData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={selectedAdminDateDetail.cityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e2e8f0" dark={{ stroke: "#334155" }} />
                    <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis dataKey="name" type="category" tick={{ fill: '#475569', fontSize: 11, fontWeight: 'bold' }} axisLine={false} tickLine={false} width={80} />
                    <Tooltip 
                      cursor={{fill: 'rgba(148, 163, 184, 0.1)'}}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ fontWeight: 'bold', color: '#1e293b' }}
                    />
                    <Bar dataKey="liters" fill="#3b82f6" radius={[0, 6, 6, 0]} barSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 font-medium">No area data available for this day.</div>
              )}
            </div>

            <div className="mt-8 flex justify-end">
              <button 
                onClick={() => setSelectedAdminDateDetail(null)}
                className="px-6 py-2.5 rounded-xl font-bold text-white bg-slate-800 hover:bg-slate-700 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
