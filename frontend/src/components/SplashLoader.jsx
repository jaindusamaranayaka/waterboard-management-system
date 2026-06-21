import NWSDBLogo from './NWSDBLogo'

export default function SplashLoader({ text = "Loading..." }) {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#070f22] overflow-hidden">
      {/* Premium dark glow background elements */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-blue-900/20 rounded-full filter blur-3xl opacity-60"></div>
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] bg-sky-950/30 rounded-full filter blur-3xl opacity-50"></div>

      {/* Main Animation Container */}
      <div className="relative z-10 flex flex-col items-center">
        {/* Still Water Tank Logo with spinning water rings around it */}
        <div className="relative flex items-center justify-center mb-8 w-32 h-32">
          {/* Inner realistic clear water spinning ring */}
          <div className="absolute w-24 h-24 border-[3px] border-transparent border-t-sky-400 border-b-sky-500 rounded-full animate-spin" style={{ animationDuration: '1.5s' }}></div>
          {/* Outer clear water spinning ring, reverse direction */}
          <div className="absolute w-28 h-28 border-[1.5px] border-transparent border-l-cyan-300 border-r-cyan-400 rounded-full animate-spin" style={{ animationDuration: '2.5s', animationDirection: 'reverse' }}></div>
          {/* Pulsing light aura behind the logo */}
          <div className="absolute w-20 h-20 bg-sky-500/10 rounded-full filter blur-md animate-pulse"></div>
          
          {/* Still NWSDB Logo Container */}
          <div className="relative z-10 bg-slate-900/80 p-4 rounded-full border border-slate-800 shadow-2xl backdrop-blur-sm">
            <NWSDBLogo className="w-12 h-12 text-sky-100" />
          </div>
        </div>

        {/* Text Branding */}
        <h1 className="text-4xl sm:text-5xl font-black text-white tracking-wider mb-3">
          NWSDB
        </h1>
        <p className="text-sky-400 font-semibold tracking-wide animate-pulse">
          {text}
        </p>
      </div>
    </div>
  )
}
