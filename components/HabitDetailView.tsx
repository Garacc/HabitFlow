import React, { useState, useMemo } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, BarChart2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine, ResponsiveContainer, Cell } from 'recharts';
import { Habit, CompletionLog } from '../types';
import { getChartData, getStartOfWeek, getStartOfMonth, getStartOfYear } from '../utils';

interface HabitDetailViewProps {
  habit: Habit;
  logs: CompletionLog[];
  onBack: () => void;
}

type TimeFrame = 'week' | 'month' | 'year';

const HabitDetailView: React.FC<HabitDetailViewProps> = ({ habit, logs, onBack }) => {
  // Default to appropriate view based on frequency
  const [timeframe, setTimeframe] = useState<TimeFrame>(
    habit.frequency === 'daily' ? 'week' : habit.frequency === 'weekly' ? 'month' : 'year'
  );
  const [cursorDate, setCursorDate] = useState(new Date());

  // Navigation Logic
  const handlePrev = () => {
    const newDate = new Date(cursorDate);
    if (timeframe === 'week') newDate.setDate(newDate.getDate() - 7);
    if (timeframe === 'month') newDate.setMonth(newDate.getMonth() - 1);
    if (timeframe === 'year') newDate.setFullYear(newDate.getFullYear() - 1);
    setCursorDate(newDate);
  };

  const handleNext = () => {
    const newDate = new Date(cursorDate);
    if (timeframe === 'week') newDate.setDate(newDate.getDate() + 7);
    if (timeframe === 'month') newDate.setMonth(newDate.getMonth() + 1);
    if (timeframe === 'year') newDate.setFullYear(newDate.getFullYear() + 1);
    setCursorDate(newDate);
  };

  // Generate Chart Data
  const chartData = useMemo(() => {
    return getChartData(habit, logs, timeframe, cursorDate);
  }, [habit, logs, timeframe, cursorDate]);

  // Determine the effective target for the current view (for Reference Line and Y-Axis scaling)
  // We take the target from the first data point, as getChartData calculates the aggregated target per point.
  const viewTarget = useMemo(() => {
      if (chartData.length > 0) return chartData[0].target;
      return habit.targetCount;
  }, [chartData, habit.targetCount]);

  // Dynamic Header Text
  const dateRangeText = useMemo(() => {
    if (timeframe === 'week') {
      const start = new Date(getStartOfWeek(cursorDate));
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      return `${start.toLocaleDateString()} - ${end.toLocaleDateString()}`;
    }
    if (timeframe === 'month') {
      return cursorDate.toLocaleDateString('default', { month: 'long', year: 'numeric' });
    }
    return cursorDate.getFullYear().toString();
  }, [timeframe, cursorDate]);

  // Determine allowed Timeframes
  const allowedTimeframes: TimeFrame[] = [];
  if (habit.frequency === 'daily') allowedTimeframes.push('week', 'month', 'year');
  if (habit.frequency === 'weekly') allowedTimeframes.push('month', 'year');
  if (habit.frequency === 'monthly') allowedTimeframes.push('year');

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className="flex items-center gap-4 p-4 border-b border-gray-100">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition-colors">
          <ArrowLeft size={24} className="text-gray-600" />
        </button>
        <div>
          <h2 className="text-xl font-bold text-gray-800 leading-tight">{habit.name}</h2>
          <p className="text-xs text-gray-500 uppercase tracking-wide">
            Detailed Statistics • <span style={{ color: habit.color }}>{habit.frequency}</span>
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        
        {/* Timeframe Toggles */}
        <div className="flex bg-gray-100 p-1 rounded-xl mb-6">
          {allowedTimeframes.map((tf) => (
            <button
              key={tf}
              onClick={() => {
                setTimeframe(tf);
                setCursorDate(new Date()); // Reset to today when switching view
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg capitalize transition-all ${
                timeframe === tf 
                  ? 'bg-white text-gray-800 shadow-sm' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        {/* Date Navigator */}
        <div className="flex items-center justify-between mb-8 bg-gray-50 p-3 rounded-xl border border-gray-100">
          <button onClick={handlePrev} className="p-1 hover:bg-white hover:shadow-sm rounded-lg transition-all">
            <ChevronLeft size={20} className="text-gray-500" />
          </button>
          <span className="text-sm font-bold text-gray-700">{dateRangeText}</span>
          <button onClick={handleNext} className="p-1 hover:bg-white hover:shadow-sm rounded-lg transition-all">
            <ChevronRight size={20} className="text-gray-500" />
          </button>
        </div>

        {/* Main Chart Card */}
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm h-80 relative">
          <h3 className="text-sm font-bold text-gray-400 uppercase mb-4 flex items-center gap-2">
            <BarChart2 size={16} />
            History
          </h3>
          
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <XAxis 
                dataKey="label" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#9ca3af' }} 
                dy={10}
              />
              {/* YAxis domain is now dynamic based on the VIEW TARGET, not just the atomic habit target */}
              <YAxis 
                hide 
                domain={[0, (dataMax: number) => Math.max(dataMax, viewTarget * 1.1)]} 
              />
              <Tooltip 
                cursor={{ fill: 'rgba(0,0,0,0.03)' }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-black text-white text-xs p-2 rounded shadow-xl">
                        <p className="font-bold mb-1">{data.fullDate}</p>
                        <p>Completed: {data.count}</p>
                        <p className="opacity-70">Target: {data.target}</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              {/* Reference line based on the Aggregated Target (e.g., 30 for daily-year view) */}
              <ReferenceLine y={viewTarget} stroke="#e5e7eb" strokeDasharray="3 3" />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={40}>
                {chartData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={habit.color} 
                    // If target met: Solid. If partial progress: 40% opacity. If 0: Invisible/handled by height.
                    fillOpacity={entry.count >= entry.target ? 1 : 0.4} 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Legend / Summary */}
        <div className="mt-6 flex gap-4 justify-center">
            <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: habit.color }}></div>
                <span className="text-xs text-gray-500">Target Met</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: habit.color, opacity: 0.4 }}></div>
                <span className="text-xs text-gray-500">In Progress</span>
            </div>
        </div>

      </div>
    </div>
  );
};

export default HabitDetailView;