import React, { useState } from 'react';
import { BarChart3, ChevronLeft, ChevronRight } from 'lucide-react';
import { initialInquiries } from '../data/mockInquiries';

export const AnalyticsDashboard: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 8, 1)); // Sept 2026
  const [selectedDateCount, setSelectedDateCount] = useState<number | null>(null);

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const getCountForDate = (day: number) => {
    const dateStr = `${currentDate.getFullYear()}. ${String(currentDate.getMonth() + 1).padStart(2, '0')}. ${String(day).padStart(2, '0')}.`;
    return initialInquiries.filter(i => i.dateStr.startsWith(dateStr)).length;
  };

  const handleDateClick = (day: number) => {
    setSelectedDateCount(getCountForDate(day));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0 mt-0.5">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">통계 분석</h1>
            <p className="text-sm text-slate-500 mt-0.5">월별 견적 문의 접수 추이 및 일별 문의량을 분석합니다.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Monthly Chart */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <h3 className="text-base font-bold text-slate-900">월별 견적 문의 접수 추이 (2026년 하반기)</h3>
          
          <div className="h-64 flex items-end gap-4 pt-8 pb-4 px-4 bg-slate-50 rounded-xl border border-slate-100 justify-between">
            {(() => {
              const chartData = [
                { month: '5월', count: 210 },
                { month: '6월', count: 245 },
                { month: '7월', count: 280 },
                { month: '8월', count: 310 },
                { month: '9월', count: 352 },
                { month: '10월(진행)', count: 290 },
              ];
              const maxCount = Math.max(...chartData.map(d => d.count));
              return chartData.map((bar, i) => {
                const percentage = Math.round((bar.count / maxCount) * 100);
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-[10px] font-bold text-slate-700">{bar.count}건</span>
                    <div 
                      className="w-full max-w-[40px] bg-blue-600 rounded-t-lg transition-all hover:bg-blue-700 shadow-sm"
                      style={{ height: `${percentage}%` }}
                    />
                    <span className="text-[10px] font-medium text-slate-500 mt-1 whitespace-nowrap">{bar.month}</span>
                  </div>
                );
              });
            })()}
          </div>
          <div className="h-12 flex items-center justify-center text-xs text-transparent">
            {/* Spacer to match calendar height */}
            placeholder
          </div>
        </div>

        {/* Daily Calendar */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                일별 문의량 달력 ({currentDate.getFullYear()}년 {currentDate.getMonth() + 1}월)
              </h3>
              <div className="flex gap-1">
                <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))} className="p-1 hover:bg-slate-100 rounded"><ChevronLeft className="w-4 h-4"/></button>
                <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))} className="p-1 hover:bg-slate-100 rounded"><ChevronRight className="w-4 h-4"/></button>
              </div>
            </div>
            
            <div className="grid grid-cols-7 gap-2 text-center text-xs text-slate-400 mb-2">
              {['일','월','화','수','목','금','토'].map(d => <div key={d}>{d}</div>)}
            </div>
            
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} />)}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const count = getCountForDate(day);
                return (
                  <button
                    key={day}
                    onClick={() => handleDateClick(day)}
                    className={`h-10 rounded-lg flex flex-col items-center justify-center border transition-all ${
                      count > 0 ? 'bg-blue-50 border-blue-200' : 'bg-slate-50 border-slate-100'
                    } hover:border-blue-300`}
                  >
                    <span className="text-[10px] font-medium text-slate-600">{day}</span>
                    {count > 0 && <span className="text-[10px] font-bold text-blue-700">{count}건</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="h-12 flex items-center justify-center">
            {selectedDateCount !== null ? (
              <div className="w-full p-2 bg-blue-50 text-blue-800 text-xs font-semibold rounded-lg text-center">
                선택하신 날짜의 문의량: {selectedDateCount}건
              </div>
            ) : (
              <div className="text-xs text-slate-400 text-center">
                달력의 날짜를 클릭하여 문의량을 확인하세요.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
