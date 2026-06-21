import { useState, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Activity, Droplets, CreditCard, Loader2, Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react'

// Progressive NWSDB Sri Lanka Water Board tariff calculation using dynamic database tariffs
const calculateWaterBill = (totalLiters, dbTariffs) => {
  if (!dbTariffs || dbTariffs.length === 0) return 0;
  
  const units = totalLiters / 1000.0;
  let usageCharge = 0;
  
  const tiers = [...dbTariffs].sort((a, b) => a.min_units - b.min_units);
  
  let remainingUnits = units;
  for (const tier of tiers) {
    const max = tier.max_units === null ? Infinity : tier.max_units;
    const tierSize = max - tier.min_units;
    
    if (remainingUnits > 0) {
      const unitsInThisTier = Math.min(remainingUnits, tierSize);
      usageCharge += unitsInThisTier * tier.unit_rate;
      remainingUnits -= unitsInThisTier;
    } else {
      break;
    }
  }
  
  let serviceCharge = 0;
  for (const tier of tiers) {
    const max = tier.max_units === null ? Infinity : tier.max_units;
    if (units >= tier.min_units && units < max) {
      serviceCharge = tier.service_charge;
      break;
    }
  }
  if (serviceCharge === 0 && tiers.length > 0) {
    serviceCharge = tiers[tiers.length - 1].service_charge;
  }
  
  return usageCharge + serviceCharge;
};

const getCurrentTariffRate = (totalLiters, dbTariffs) => {
  if (!dbTariffs || dbTariffs.length === 0) return 0;
  
  const units = totalLiters / 1000.0;
  const tiers = [...dbTariffs].sort((a, b) => a.min_units - b.min_units);
  
  for (const tier of tiers) {
    const max = tier.max_units === null ? Infinity : tier.max_units;
    if (units >= tier.min_units && units < max) return tier.unit_rate;
  }
  return tiers[tiers.length - 1].unit_rate;
};

export default function DashboardHome() {
  const { session } = useOutletContext()
  const [readings, setReadings] = useState([])
  const [loading, setLoading] = useState(true)
  const [totalLiters, setTotalLiters] = useState(0)
  const [bills, setBills] = useState([])
  const [tariffs, setTariffs] = useState([])

  // Calendar State
  const [calendarData, setCalendarData] = useState({})
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDateDetail, setSelectedDateDetail] = useState(null)

  const estimatedBill = calculateWaterBill(totalLiters, tariffs)

  useEffect(() => {
    if (!session?.user?.id) return
    let activeChannel = null;

    const initConnection = async () => {
      try {
        setLoading(true)

        // Fetch Tariffs for all clients regardless of device connection
        const { data: tariffData } = await supabase.from('tariffs').select('*').order('min_units', { ascending: true })
        if (tariffData) setTariffs(tariffData)

        // Fetch Bills for all clients
        const { data: billsData, error: billsError } = await supabase
          .from('bills')
          .select('*')
          .eq('client_id', session.user.id)
          .order('issued_at', { ascending: false })
          
        if (billsData) {
          setBills(billsData)
        } else if (billsError && billsError.code === '42P01') {
          console.warn("Bills table not found.")
        }
        
        // 1. Fetch Device ID
        const { data: devs } = await supabase
          .from('devices')
          .select('id')
          .eq('client_id', session.user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          
        const dev = devs && devs.length > 0 ? devs[0] : null;
          
        if (dev && dev.id) {
          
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
        }
        
        setLoading(false)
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
    const calData = {}
    const windowSize = 3 // 3-point moving average for trendline
    
    const formatted = rawData.map((d, index) => {
      const liters = Number(d.liters_consumed || 0)
      sum += liters
      
      const dateObj = new Date(d.recorded_at)
      const calKey = `${dateObj.getFullYear()}-${dateObj.getMonth()}-${dateObj.getDate()}`
      calData[calKey] = (calData[calKey] || 0) + liters

      // Trend Calculation (Simple Moving Average)
      let trendValue = liters
      if (index >= windowSize - 1) {
        let windowSum = 0
        for (let i = 0; i < windowSize; i++) {
          windowSum += Number(rawData[index - i].liters_consumed || 0)
        }
        trendValue = windowSum / windowSize
      } else if (index > 0) {
        let windowSum = 0
        for (let i = 0; i <= index; i++) {
          windowSum += Number(rawData[index - i].liters_consumed || 0)
        }
        trendValue = windowSum / (index + 1)
      }

      return {
        ...d,
        trend_liters: Number(trendValue.toFixed(1)),
        displayDate: new Date(d.recorded_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
      }
    })
    
    setTotalLiters(sum)
    setReadings(formatted)
    setCalendarData(calData)
  }

  // Billing Calcs
  const unpaidBills = bills.filter(b => b.status === 'unpaid')
  const forwardedAmount = unpaidBills.reduce((sum, b) => sum + Number(b.amount), 0)
  
  const paidBills = bills.filter(b => b.status === 'paid')
  const lastPayment = paidBills.length > 0 ? paidBills[0] : null
  const currentTariffRate = getCurrentTariffRate(totalLiters, tariffs)

  // Calendar Helpers
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDayIndex = new Date(year, month, 1).getDay()
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1))
  }

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1))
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass p-6 rounded-2xl flex items-center justify-between border border-water-100 shadow-sm hover:shadow-md transition-shadow">
          <div>
            <p className="text-sm font-medium text-water-600 mb-1">Total Liters</p>
            <h3 className="text-2xl font-bold text-water-900">{totalLiters.toLocaleString()} L</h3>
          </div>
          <div className="bg-water-100 p-3 rounded-xl border border-water-200">
            <Droplets className="w-5 h-5 text-water-600" />
          </div>
        </div>

        <div className="glass p-6 rounded-2xl flex items-center justify-between border border-water-100 shadow-sm hover:shadow-md transition-shadow">
          <div>
            <p className="text-sm font-medium text-water-600 mb-1">Current Tier Rate</p>
            <h3 className="text-2xl font-bold text-water-900">Rs. {currentTariffRate.toFixed(2)}</h3>
            <p className="text-xs font-medium text-water-500 mt-1">per Unit</p>
          </div>
          <div className="bg-amber-100 p-3 rounded-xl border border-amber-200">
            <Activity className="w-5 h-5 text-amber-600" />
          </div>
        </div>

        <div className="glass p-6 rounded-2xl flex items-center justify-between border border-water-100 shadow-sm hover:shadow-md transition-shadow">
          <div>
            <p className="text-sm font-medium text-water-600 mb-1">Estimated Bill</p>
            <h3 className="text-2xl font-bold text-water-900">Rs. {estimatedBill.toFixed(2)}</h3>
          </div>
          <div className="bg-green-100 p-3 rounded-xl border border-green-200">
            <CreditCard className="w-5 h-5 text-green-600" />
          </div>
        </div>

        <div className="glass p-6 rounded-2xl flex flex-col justify-center border border-water-100 shadow-sm hover:shadow-md transition-shadow">
          <p className="text-sm font-medium text-water-600 mb-1">Forwarded Arrears</p>
          <h3 className="text-2xl font-bold text-red-600">Rs. {forwardedAmount.toFixed(2)}</h3>
          {lastPayment && (
             <p className="text-xs font-medium text-water-500 mt-1 truncate">
               Last Paid: {new Date(lastPayment.issued_at).toLocaleDateString()}
             </p>
          )}
        </div>
      </div>

      <div className="glass p-6 rounded-2xl border border-water-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-water-900">Consumption Overview</h2>
        </div>
        
        <div className="h-[250px] w-full">
          {readings.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={readings} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                {/* Engineering Graph Sheet Style Grid */}
                <CartesianGrid strokeDasharray="3 3" vertical={true} stroke="#cbd5e1" strokeOpacity={0.6} />
                <XAxis 
                  dataKey="displayDate" 
                  axisLine={true} 
                  tickLine={true} 
                  tick={{ fill: '#0369a1', fontSize: 11 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={true} 
                  tickLine={true} 
                  tick={{ fill: '#0369a1', fontSize: 11 }}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.9)', borderRadius: '12px', borderColor: '#bae6fd', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ color: '#0284c7', fontWeight: 'bold' }}
                />
                {/* Real Data (Solid Line with Dots) */}
                <Line 
                  type="monotone" 
                  dataKey="liters_consumed" 
                  name="Actual (L)"
                  stroke="#0ea5e9" 
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2, fill: '#fff', stroke: '#0ea5e9' }}
                  activeDot={{ r: 6, strokeWidth: 0, fill: '#0369a1' }}
                  animationDuration={1500}
                />
                {/* Trend Data (Dashed line, distinct color, no dots) */}
                <Line 
                  type="monotone" 
                  dataKey="trend_liters" 
                  name="Trend (SMA)"
                  stroke="#f59e0b" 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  activeDot={false}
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

      {/* Calendar Component */}
      <div className="glass p-6 rounded-2xl border border-water-100 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <Calendar className="w-6 h-6 text-water-500" />
            <h2 className="text-lg font-bold text-water-900">Your Consumption Calendar</h2>
          </div>
          <div className="flex items-center space-x-2">
            <button 
              onClick={handlePrevMonth}
              className="p-2 border border-water-200 rounded-xl hover:bg-water-50 text-water-600 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-bold text-water-800 text-sm">{monthNames[month]} {year}</span>
            <button 
              onClick={handleNextMonth}
              className="p-2 border border-water-200 rounded-xl hover:bg-water-50 text-water-600 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 text-center mb-2">
          {daysOfWeek.map(d => (
            <span key={d} className="text-xs font-bold text-water-450 uppercase tracking-widest">{d}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {/* Empty cells before month starts */}
          {Array.from({ length: firstDayIndex }).map((_, idx) => (
            <div key={`empty-${idx}`} className="h-16 bg-water-50/20 rounded-xl border border-dashed border-water-100"></div>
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
                     setSelectedDateDetail({
                        date: new Date(year, month, dayNum),
                        liters: liters,
                        estimatedCost: (liters / 1000.0) * currentTariffRate
                     })
                  }
                }}
                className={`h-16 p-1.5 bg-water-50/50 hover:bg-water-100/30 border border-water-100 rounded-xl flex flex-col justify-between items-start transition-all ${liters > 0 ? 'cursor-pointer hover:shadow-md hover:border-water-300' : ''}`}
              >
                <span className="text-xs font-bold text-water-500">{dayNum}</span>
                {liters > 0 && (
                  <span className="self-end px-1.5 py-0.5 bg-sky-100 text-[10px] font-bold text-sky-700 rounded-lg shadow-sm border border-sky-200">
                    {liters.toFixed(0)}L
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Past Bills Section */}
      <div className="glass p-6 rounded-2xl border border-water-100 shadow-sm">
        <h2 className="text-lg font-bold text-water-900 mb-4">Past Bills History</h2>
        {bills.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-water-200 text-water-600">
                  <th className="py-3 font-semibold">Issue Date</th>
                  <th className="py-3 font-semibold">Amount (Rs)</th>
                  <th className="py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-water-100">
                {bills.map(b => (
                  <tr key={b.id} className="hover:bg-water-50/50 transition-colors">
                    <td className="py-4 font-medium text-water-900">{new Date(b.issued_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric'})}</td>
                    <td className="py-4 font-semibold text-water-900">{Number(b.amount).toFixed(2)}</td>
                    <td className="py-4">
                      <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${b.status === 'paid' ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-red-100 text-red-700 border border-red-200'}`}>
                        {b.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-6 text-center text-water-500 font-medium">
            No past bills found.
          </div>
        )}
      </div>

      {/* Tariffs Info Section */}
      <div className="glass p-6 rounded-2xl border border-water-100 shadow-sm">
        <h2 className="text-lg font-bold text-water-900 mb-4">Current Water Tariffs</h2>
        {tariffs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-water-200 text-water-600">
                  <th className="py-3 font-semibold">Usage Block</th>
                  <th className="py-3 font-semibold">Rate Per Unit (Rs)</th>
                  <th className="py-3 font-semibold">Fixed Service Charge (Rs)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-water-100">
                {tariffs.map(t => (
                  <tr key={t.id} className="hover:bg-water-50/50 transition-colors">
                    <td className="py-4 font-medium text-water-900">{t.min_units} - {t.max_units ? t.max_units : '∞'} Units</td>
                    <td className="py-4 font-semibold text-water-900">{Number(t.unit_rate).toFixed(2)}</td>
                    <td className="py-4 font-medium text-water-700">{Number(t.service_charge).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-6 text-center text-water-500 font-medium">
            Tariff data not available.
          </div>
        )}
      </div>

      {/* Date Detail Modal */}
      {selectedDateDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-water-900/20 backdrop-blur-sm" onClick={() => setSelectedDateDetail(null)}></div>
          <div className="glass relative z-10 w-full max-w-sm p-6 rounded-3xl shadow-2xl transform transition-all">
            <button 
              onClick={() => setSelectedDateDetail(null)}
              className="absolute top-4 right-4 p-1.5 text-water-400 hover:text-water-600 hover:bg-water-50 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-3 mb-4">
              <div className="bg-water-100 p-2.5 rounded-xl border border-water-200">
                <Calendar className="w-6 h-6 text-water-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-water-900">Daily Details</h3>
                <p className="text-sm font-medium text-water-500">{selectedDateDetail.date.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
              </div>
            </div>
            
            <div className="bg-water-50 rounded-2xl p-4 border border-water-100 space-y-4">
               <div>
                 <p className="text-sm text-water-500 font-medium mb-1">Water Consumed</p>
                 <div className="flex items-baseline">
                   <span className="text-3xl font-extrabold text-water-700">{selectedDateDetail.liters.toFixed(1)}</span>
                   <span className="ml-1 text-sm font-bold text-water-400">Liters</span>
                 </div>
               </div>
               <div className="pt-3 border-t border-water-100">
                 <p className="text-sm text-water-500 font-medium mb-1">Marginal Cost (Estimated)</p>
                 <div className="flex items-baseline">
                   <span className="text-xl font-bold text-green-600">Rs. {selectedDateDetail.estimatedCost.toFixed(2)}</span>
                 </div>
               </div>
            </div>
            <button 
              onClick={() => setSelectedDateDetail(null)}
              className="w-full mt-6 py-2.5 rounded-xl font-bold text-white bg-water-500 hover:bg-water-600 transition-colors shadow-sm shadow-water-500/20"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
