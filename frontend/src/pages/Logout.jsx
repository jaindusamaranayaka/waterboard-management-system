import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import SplashLoader from '../components/SplashLoader'

export default function Logout() {
  const navigate = useNavigate()

  useEffect(() => {
    let timeoutId;
    const performLogout = async () => {
      // Execute the logout
      await supabase.auth.signOut()
      
      // Keep the splash screen visible for at least 1.5 seconds for visual effect
      timeoutId = setTimeout(() => {
        navigate('/login', { replace: true })
      }, 1500)
    }

    performLogout()

    return () => {
      if (timeoutId) clearTimeout(timeoutId)
    }
  }, [navigate])

  return <SplashLoader text="Signing out..." />
}
