import { Droplet } from 'lucide-react'

export default function SplashLoader({ text = "Loading..." }) {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-water-50 overflow-hidden">
      {/* Decorative background blurs to match login page styling */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-water-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob"></div>
      <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-water-400 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-[-20%] left-[20%] w-[50%] h-[50%] bg-water-200 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-4000"></div>

      {/* Main Animation Container */}
      <div className="relative z-10 flex flex-col items-center">
        {/* Droplet Animation Group */}
        <div className="relative flex items-center justify-center mb-8">
          {/* Ripple Effect Behind */}
          <div className="absolute w-20 h-20 bg-water-400 rounded-full animate-drop-ripple"></div>
          <div className="absolute w-20 h-20 bg-water-300 rounded-full animate-drop-ripple" style={{ animationDelay: '0.5s' }}></div>
          
          {/* Bouncing Droplet */}
          <div className="relative z-10 bg-water-500 p-5 rounded-3xl shadow-xl shadow-water-500/40 animate-drop-bounce">
            <Droplet className="w-12 h-12 text-white" />
          </div>
        </div>

        {/* Text Branding */}
        <h1 className="text-4xl sm:text-5xl font-extrabold text-water-900 tracking-tight mb-3">
          Aqua Sync
        </h1>
        <p className="text-water-600 font-medium tracking-wide animate-pulse">
          {text}
        </p>
      </div>
    </div>
  )
}
