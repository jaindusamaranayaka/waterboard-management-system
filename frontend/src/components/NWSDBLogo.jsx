import React from 'react'

export default function NWSDBLogo({ className = "w-16 h-16 text-sky-600" }) {
  return (
    <svg 
      className={className} 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* 
        Modern Minimalist Japanese Aesthetic (Zen / Wabi-sabi inspired)
        - Absolute geometric purity
        - Flat design utilizing currentColor for seamless theme integration
        - Essential, clean line work and negative space
        - Subtle nod to traditional Japanese waves
      */}

      {/* Ensō-inspired outer subtle rings */}
      <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.15" />
      <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="1" strokeOpacity="0.1" strokeDasharray="3 6" />

      {/* The Water Tank - Absolute minimal geometry */}
      {/* Dome Top: Perfect semi-circle */}
      <path d="M30 36 A 20 20 0 0 1 70 36" fill="currentColor" fillOpacity="0.85" />
      {/* Main Tank Band */}
      <rect x="30" y="36" width="40" height="8" fill="currentColor" fillOpacity="0.85" />
      
      {/* Tapered base */}
      <polygon points="30,44 70,44 60,52 40,52" fill="currentColor" fillOpacity="0.5" />

      {/* Pillars - Pure, confident straight vertical lines */}
      <line x1="40" y1="52" x2="40" y2="76" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.6" strokeLinecap="round" />
      <line x1="50" y1="52" x2="50" y2="76" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.6" strokeLinecap="round" />
      <line x1="60" y1="52" x2="60" y2="76" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.6" strokeLinecap="round" />

      {/* Minimalist horizontal structural brace */}
      <line x1="38" y1="64" x2="62" y2="64" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.3" strokeLinecap="round" />

      {/* Minimalist stylized water wave (inspired by traditional Seigaiha curves) */}
      <path 
        d="M22 78 Q 36 68 50 78 T 78 78" 
        fill="none" 
        stroke="#38bdf8" 
        strokeWidth="3" 
        strokeLinecap="round" 
      />
      <path 
        d="M32 84 Q 41 78 50 84 T 68 84" 
        fill="none" 
        stroke="#38bdf8" 
        strokeWidth="1.5" 
        strokeOpacity="0.7" 
        strokeLinecap="round" 
      />
    </svg>
  )
}
