import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { ArrowLeft, Send, Receipt, Loader2, Target, CheckCircle, Smartphone, SmartphoneNfc } from 'lucide-react'

export default function ClientDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  
  const [loading, setLoading] = useState(true)
  const [client, setClient] = useState(null)
  const [device, setDevice] = useState(null)
  const [readings, setReadings] = useState([])
  const [bills, setBills] = useState([])
  
  const [unbilledTotal, setUnbilledTotal] = useState(0)
  const [publishing, setPublishing] = useState(false)
  const [publishSuccess, setPublishSuccess] = useState('')
  
  const [msgOpen, setMsgOpen] = useState(false)
  const [msgBody, setMsgBody] = useState('')
  const [msgSending, setMsgSending] = useState(false)
  const [msgSuccess, setMsgSuccess] = useState(false)

  useEffect(() => {
    let channel;
    
    const init = async () => {
      await fetchClientData(id).then(devId => {
        if (devId) {
           channel = supabase
            .channel(`client-db-changes-${devId}`)
            .on(
              'postgres_changes',
              { event: 'INSERT', schema: 'public', table: 'readings', filter: `device_id=eq.${devId}` },
              (payload) => {
                handleNewReading(payload.new)
              }
            )
            .subscribe()
        }
      })
    }

    init()

    return () => {
      if (channel) supabase.removeChannel(channel)
    }
  }, [id])

  const fetchClientData = async (clientId) => {
    try {
      setLoading(true)
      
      // Fetch Profile
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', clientId).single()
      setClient(profile)

      // Fetch Device
      const { data: devData } = await supabase.from('devices').select('*').eq('client_id', clientId).single()
      setDevice(devData)

      // Fetch Bills
      const { data: billsData } = await supabase.from('bills').select('*').eq('client_id', clientId).order('issued_at', { ascending: false })
      setBills(billsData || [])

      if (devData && devData.id) {
        // Fetch Readings via device_id
        const { data: readingsData } = await supabase.from('readings').select('*').eq('device_id', devData.id).order('recorded_at', { ascending: true })
        if (readingsData) {
          formatAndSetReadings(readingsData)
        }
        return devData.id
      }
      return null
      
    } catch (err) {
      console.error("Error loading client data:", err)
      return null
    } finally {
      setLoading(false)
    }
  }

  const formatAndSetReadings = (rawData) => {
    let unbilledSum = 0
    const windowSize = 3 // 3-point moving average for trend
    
    const formatted = rawData.map((d, index) => {
      if (!d.is_billed) unbilledSum += Number(d.liters_consumed || 0)

      let trendValue = Number(d.liters_consumed || 0)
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
        displayDate: new Date(d.recorded_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      }
    })
    
    setUnbilledTotal(unbilledSum)
    setReadings(formatted)
  }

  const handleNewReading = (newRow) => {
    setReadings(prev => {
      const updated = [...prev, newRow]
      formatAndSetReadings(updated)
      return updated
    })
  }

// Progressive NWSDB Sri Lanka Water Board tariff calculation (August 2024 revised rates)
const calculateWaterBill = (totalLiters) => {
  const units = totalLiters / 1000.0;
  let usageCharge = 0;
  
  const tiers = [
    { min: 0, max: 5, rate: 50.00 },
    { min: 5, max: 10, rate: 70.00 },
    { min: 10, max: 15, rate: 90.00 },
    { min: 15, max: 20, rate: 100.00 },
    { min: 20, max: 25, rate: 120.00 },
    { min: 25, max: 30, rate: 150.00 },
    { min: 30, max: 40, rate: 170.00 },
    { min: 40, max: 50, rate: 195.00 },
    { min: 50, max: 75, rate: 225.00 },
    { min: 75, max: 100, rate: 250.00 },
    { min: 100, max: Infinity, rate: 280.00 }
  ];
  
  let remainingUnits = units;
  for (const tier of tiers) {
    const tierSize = tier.max - tier.min;
    if (remainingUnits > 0) {
      const unitsInThisTier = Math.min(remainingUnits, tierSize);
      usageCharge += unitsInThisTier * tier.rate;
      remainingUnits -= unitsInThisTier;
    } else {
      break;
    }
  }
  
  let serviceCharge = 300.00;
  if (units <= 5) serviceCharge = 300.00;
  else if (units <= 10) serviceCharge = 300.00;
  else if (units <= 15) serviceCharge = 300.00;
  else if (units <= 20) serviceCharge = 400.00;
  else if (units <= 25) serviceCharge = 500.00;
  else if (units <= 30) serviceCharge = 600.00;
  else if (units <= 40) serviceCharge = 1500.00;
  else if (units <= 50) serviceCharge = 3000.00;
  else if (units <= 75) serviceCharge = 3500.00;
  else if (units <= 100) serviceCharge = 4000.00;
  else serviceCharge = 4500.00;
  
  const totalAmount = usageCharge + serviceCharge;
  return {
    units,
    usageCharge,
    serviceCharge,
    totalAmount
  };
};

  const handlePublishBill = async () => {
    if (unbilledTotal <= 0 || !device?.id) return
    setPublishing(true)
    setPublishSuccess('')

    try {
      // 1. Fetch specific unbilled rows mapping to the specific device
      const { data: unbilledRows } = await supabase.from('readings').select('id, liters_consumed').eq('device_id', device.id).eq('is_billed', false)
      if (!unbilledRows || unbilledRows.length === 0) {
        setPublishing(false)
        return
      }

      const finalSum = unbilledRows.reduce((a, b) => a + Number(b.liters_consumed || 0), 0)
      
      // Calculate using new progressive rate structure
      const billDetails = calculateWaterBill(finalSum)
      const cost = billDetails.totalAmount

      // 2. Generate Bill
      const { error: billError } = await supabase.from('bills').insert({
        client_id: id,
        amount: cost,
        status: 'unpaid'
      })
      if (billError) throw billError

      // 3. Update those exact rows to block double-billing
      const idsToMark = unbilledRows.map(r => r.id)
      
      const { error: updateError } = await supabase
        .from('readings')
        .update({ is_billed: true })
        .in('id', idsToMark)

      if (updateError) throw updateError

      setPublishSuccess(`Successfully billed ${finalSum.toFixed(1)}L (${billDetails.units.toFixed(2)} units) for Rs. ${cost.toLocaleString(undefined, {minimumFractionDigits:2})} (Usage: Rs. ${billDetails.usageCharge.toFixed(2)}, Service Charge: Rs. ${billDetails.serviceCharge.toFixed(2)})`)
      
      // Refresh context entirely
      fetchClientData(id)
    } catch (err) {
       console.error("Critical error during bill publish transaction loop:", err)
    } finally {
       setPublishing(false)
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    setMsgSending(true)
    try {
      const { error } = await supabase.from('notifications').insert({
        user_id: id,
        title: 'Direct Message from Administrator',
        message: msgBody,
        is_read: false
      })

      if (error) throw error
      setMsgSuccess(true)
      setTimeout(() => {
        setMsgOpen(false)
        setMsgSuccess(false)
        setMsgBody('')
      }, 2000)
    } catch (err) {
      console.error("Failed to push DM:", err)
    } finally {
      setMsgSending(false)
    }
  }

  const handleMarkPaid = async (billId, amount) => {
    try {
      // 1. Update bill status
      const { error: updateError } = await supabase
        .from('bills')
        .update({ status: 'paid' })
        .eq('id', billId)

      if (updateError) throw updateError

      // 2. Automated Notification
      const { error: notifError } = await supabase
        .from('notifications')
        .insert({
          user_id: id,
          title: 'Payment Processed',
          message: `Thank you! Your payment of Rs. ${amount} has been successfully received and processed.`,
          is_read: false
        })

      if (notifError) console.error("Receipt notification push failed:", notifError)

      // 3. State Refresh
      fetchClientData(id)
    } catch (err) {
      console.error("Failed to mark bill as paid:", err)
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
    <div className="space-y-6">
      
      {/* Navigation Header */}
      <button 
        onClick={() => navigate('/admin/roster')} 
        className="flex items-center text-slate-500 hover:text-slate-800 font-bold text-sm uppercase tracking-widest transition-colors mb-2"
      >
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Roster
      </button>

      {/* Profile Bar */}
      <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between md:items-center gap-6">
        <div className="flex items-center">
          <div className="w-16 h-16 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-2xl text-slate-600 mr-5">
            {client?.full_name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">{client?.full_name || 'Anonymous Client'}</h1>
            <p className="text-slate-500 mt-1">{client?.phone || 'No phone registered'}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button 
            onClick={() => setMsgOpen(true)}
            className="flex items-center px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors border border-slate-300"
          >
            <Send className="w-4 h-4 mr-2" /> Message
          </button>
          
          <button 
            onClick={handlePublishBill}
            disabled={unbilledTotal <= 0 || publishing || !device?.id}
            className="flex items-center px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed border border-blue-700"
          >
            {publishing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Receipt className="w-4 h-4 mr-2" />}
            Publish Bill
          </button>
        </div>
      </div>

      {msgOpen && (
        <div className="bg-white p-6 rounded-2xl border border-slate-300 shadow-xl relative animate-in slide-in-from-top-4 fade-in duration-200">
           {msgSuccess ? (
             <div className="flex flex-col items-center justify-center py-6">
               <CheckCircle className="w-12 h-12 text-green-500 mb-3" />
               <p className="text-slate-800 font-bold text-lg">Message Dispatched Successfully</p>
             </div>
           ) : (
             <form onSubmit={handleSendMessage}>
              <label className="block text-sm font-bold text-slate-700 uppercase tracking-widest mb-2">Direct Message</label>
              <textarea
                required
                autoFocus
                rows={4}
                className="block w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all font-medium text-slate-800 shadow-sm resize-none mb-4"
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
              />
              <div className="flex justify-end gap-3 flex-wrap">
                 <button type="button" onClick={() => setMsgOpen(false)} className="px-4 py-2 font-bold text-slate-500 hover:text-slate-800">Cancel</button>
                 <button type="submit" disabled={msgSending} className="flex items-center px-6 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl transition-colors shadow-md">
                   {msgSending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Message'}
                 </button>
              </div>
             </form>
           )}
        </div>
      )}

      {publishSuccess && (
        <div className="bg-green-50 text-green-700 p-4 rounded-xl flex items-center border border-green-200 font-bold shadow-sm">
          <CheckCircle className="w-6 h-6 mr-3" />
          {publishSuccess}
        </div>
      )}

      {/* Layout Split: Analytics & Historic Logic */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Real-Time Graph */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex justify-between items-start mb-8">
              <div>
                <h2 className="text-lg font-bold text-slate-800 tracking-tight">Active Telemetry Line</h2>
                <p className="text-slate-500 text-sm mt-1">Real-time binding connected to remote IoT endpoint.</p>
              </div>
              <div className={`flex items-center px-3 py-1.5 rounded-full text-xs font-bold border ${device?.is_connected ? 'bg-green-50 text-green-700 border-green-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                 {device?.is_connected ? <Smartphone className="w-4 h-4 mr-1.5" /> : <SmartphoneNfc className="w-4 h-4 mr-1.5" />}
                 {device?.is_connected ? 'Network Link Stable' : 'Unit Offline'}
              </div>
            </div>

            <div className="h-[350px] w-full">
              {readings.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={readings} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                    {/* Engineering Graph Sheet Style Grid */}
                    <CartesianGrid strokeDasharray="3 3" vertical={true} stroke="#cbd5e1" strokeOpacity={0.6} />
                    <XAxis 
                      dataKey="displayDate" 
                      tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
                      axisLine={true}
                      tickLine={true}
                      minTickGap={30}
                    />
                    <YAxis 
                      tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }}
                      axisLine={true}
                      tickLine={true}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                      itemStyle={{ fontWeight: '800', color: '#1e293b' }}
                      labelStyle={{ color: '#64748b', marginBottom: '4px', fontWeight: 'bold' }}
                    />
                    {/* Real Data */}
                    <Line 
                      type="stepAfter" 
                      dataKey="liters_consumed" 
                      name="Actual (L)"
                      stroke="#0ea5e9" 
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 6, fill: '#0284c7', stroke: '#fff', strokeWidth: 3 }}
                      animationDuration={1000}
                    />
                    {/* Trend Data */}
                    <Line 
                      type="monotone" 
                      dataKey="trend_liters" 
                      name="Trend (SMA)"
                      stroke="#f59e0b" 
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={false}
                      activeDot={false}
                      animationDuration={1000}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400">
                  No data points recorded for this device.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Unbilled Status & Bills Table */}
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg relative overflow-hidden">
             <div className="absolute top-0 right-0 -mr-6 -mt-6">
               <Target className="w-32 h-32 text-slate-800 opacity-50" />
             </div>
             <div className="relative">
                <p className="text-slate-400 font-bold uppercase tracking-widest text-xs mb-2">Total Unbilled Ledger</p>
                <h3 className="text-4xl font-extrabold text-white">{unbilledTotal.toLocaleString()} <span className="text-slate-500 font-medium text-2xl">L</span></h3>
             </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col max-h-[500px]">
            <div className="p-4 bg-slate-50 border-b border-slate-100 font-bold text-slate-800">
              Billing Ledger History
            </div>
            <div className="overflow-y-auto flex-1 p-2">
              {bills.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {bills.map(bill => (
                    <div key={bill.id} className="p-4 hover:bg-slate-50 transition-colors">
                      <div className="flex justify-between items-center mb-1">
                        <div>
                          <span className="font-bold text-slate-900 block">Rs. {Number(bill.amount).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                          <span className="text-xs font-semibold text-slate-500">
                            {new Date(bill.issued_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})}
                          </span>
                        </div>
                        <div>
                          {bill.status?.toLowerCase() === 'paid' ? (
                            <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-green-100 text-green-700 flex items-center shadow-sm">
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Completed
                            </span>
                          ) : (
                            <button 
                              onClick={() => handleMarkPaid(bill.id, bill.amount)}
                              className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-100/50 text-blue-700 hover:bg-blue-600 hover:text-white transition-all shadow-sm border border-blue-200 hover:border-blue-600"
                            >
                              Mark as Paid
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-sm">
                  <Receipt className="w-8 h-8 opacity-40 mx-auto mb-2" />
                  No bills formulated yet.
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
