import { useState, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { Receipt, Download, Loader2, AlertCircle } from 'lucide-react'
import { generateNWSDBBill } from '../../utils/generateNWSDBBill'

export default function Billing() {
  const { session } = useOutletContext()
  const [bills, setBills] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [downloadingId, setDownloadingId] = useState(null)

  useEffect(() => {
    if (session?.user?.id) fetchBills(session.user.id)
  }, [session?.user?.id])

  const fetchBills = async (userId) => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('bills')
        .select('*')
        .eq('client_id', userId)
        .order('status', { ascending: false })
        .order('issued_at', { ascending: false })
      
      if (error) throw error
      if (data) setBills(data)
    } catch (err) {
      console.error("Error fetching bills:", err)
      
      // Check if it's a "table does not exist" error (because we haven't built phase 2 yet)
      if (err.code === '42P01') {
        setError("Billing table not initialized yet. Please continue to Phase 2.")
      } else {
        setError(err.message || "Unable to load billing history at this time.")
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadBill = async (bill) => {
    try {
      setDownloadingId(bill.id)
      
      // Fetch the profile dynamically to include in the bill
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single()
        
      if (error) throw error
      
      generateNWSDBBill(bill, profile)
    } catch (err) {
      console.error("Failed to generate bill PDF:", err)
      alert("Failed to generate the bill PDF. Please try again.")
    } finally {
      setDownloadingId(null)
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-water-900">Billing History</h2>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl flex items-center border border-red-100">
          <AlertCircle className="w-5 h-5 mr-3" />
          {error}
        </div>
      )}

      <div className="glass rounded-2xl border border-water-100 shadow-sm overflow-hidden text-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[600px]">
            <thead className="bg-water-50/80 border-b border-water-200 text-water-700 font-semibold">
              <tr>
                <th className="px-6 py-4">Invoice ID</th>
                <th className="px-6 py-4">Date Issued</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-water-100">
              {bills.length > 0 ? bills.map((bill) => (
                <tr key={bill.id} className="hover:bg-water-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-water-800">
                    #{String(bill.id).substring(0,8).toUpperCase()}
                  </td>
                  <td className="px-6 py-4 text-water-600">
                    {new Date(bill.issued_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric'})}
                  </td>
                  <td className="px-6 py-4 font-bold text-water-900">
                    Rs. {Number(bill.amount).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                  </td>
                  <td className="px-6 py-4">
                    <span 
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold shadow-sm tracking-wider
                        ${bill.status?.toLowerCase() === 'paid' 
                          ? 'bg-green-100 text-green-700 border border-green-200' 
                          : 'bg-red-100 text-red-700 border border-red-200'
                        }`}
                    >
                      {bill.status?.toUpperCase() || 'UNPAID'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleDownloadBill(bill)}
                      disabled={downloadingId === bill.id}
                      className="text-water-600 hover:text-water-900 font-bold p-2 rounded-lg hover:bg-water-100 transition-colors inline-flex items-center disabled:opacity-50"
                    >
                      {downloadingId === bill.id ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4 mr-2" />
                      )}
                      Download PDF
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-water-500">
                    <Receipt className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    No billing history found.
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
