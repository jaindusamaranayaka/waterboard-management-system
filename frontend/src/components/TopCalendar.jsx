import { useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';

export default function TopCalendar() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());

  const today = new Date();
  
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const daysOfWeek = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const handlePrevMonth = (e) => {
    e.stopPropagation();
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = (e) => {
    e.stopPropagation();
    setCurrentDate(new Date(year, month + 1, 1));
  };

  return (
    <div 
      className="relative"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <button className="flex items-center space-x-2 p-2 rounded-xl hover:bg-water-50 dark:hover:bg-slate-800 text-water-600 dark:text-slate-300 transition-colors font-medium">
        <CalendarIcon className="w-5 h-5" />
        <span className="hidden sm:inline-block">
          {today.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
        </span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1 w-64 bg-white dark:bg-slate-900 border border-water-100 dark:border-slate-800 shadow-xl rounded-2xl p-4 z-50">
          <div className="flex justify-between items-center mb-4">
            <button 
              onClick={handlePrevMonth}
              className="p-1 hover:bg-water-50 dark:hover:bg-slate-800 rounded-lg text-water-500"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-bold text-water-900 dark:text-slate-100 text-sm">
              {monthNames[month]} {year}
            </span>
            <button 
              onClick={handleNextMonth}
              className="p-1 hover:bg-water-50 dark:hover:bg-slate-800 rounded-lg text-water-500"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {daysOfWeek.map(d => (
              <span key={d} className="text-[10px] font-bold text-water-400">{d}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-sm">
            {Array.from({ length: firstDayIndex }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-8"></div>
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const isToday = 
                dayNum === today.getDate() && 
                month === today.getMonth() && 
                year === today.getFullYear();

              return (
                <div 
                  key={`day-${dayNum}`}
                  className={`h-8 flex items-center justify-center rounded-lg ${
                    isToday 
                      ? 'bg-water-500 text-white font-bold' 
                      : 'text-water-700 dark:text-slate-300 hover:bg-water-50 dark:hover:bg-slate-800 cursor-pointer'
                  }`}
                >
                  {dayNum}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
