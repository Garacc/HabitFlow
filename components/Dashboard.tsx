import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { ChevronRight } from 'lucide-react';
import { Habit, CompletionLog } from '../types';
import { calculateCompletionStats, getMonthCalendar, CalendarDay } from '../utils';

interface DashboardProps {
  habits: Habit[];
  logs: CompletionLog[];
  onViewDetails: (habitId: string) => void;
}

const PIE_COLORS = ['#22c55e', '#e5e7eb'];

const CalendarGrid: React.FC<{ habit: Habit, logs: CompletionLog[] }> = ({ habit, logs }) => {
  const today = new Date();
  const calendarDays = useMemo(() => getMonthCalendar(today.getFullYear(), today.getMonth(), habit, logs), [habit, logs, today.getMonth()]);
  const weekDays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const monthName = today.toLocaleString('default', { month: 'long' });

  return (
    <div className="mt-4">
      <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">{monthName} Activity</h4>
      
      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {weekDays.map((d, i) => (
          <div key={i} className="text-[10px] text-center text-gray-400 font-medium">{d}</div>
        ))}
      </div>

      {/* Days */}
      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map((day, idx) => {
           let bgClass = "bg-gray-50 text-gray-300";
           if (day.isCurrentMonth) {
               if (day.logs > 0) {
                   // Green based on intensity or just solid for simplicity
                   bgClass = "bg-green-500 text-white font-bold";
               } else {
                   bgClass = "bg-white text-gray-500 border border-gray-100";
               }
           }
           
           if (day.isToday) {
               bgClass += " ring-2 ring-blue-500 ring-offset-1";
           }

           return (
            <div 
                key={idx} 
                className={`aspect-square rounded-md flex items-center justify-center text-xs relative group ${bgClass}`}
            >
                {day.isCurrentMonth ? day.date.getDate() : ''}
                {day.logs > 0 && (
                    <div className="absolute -top-8 bg-black text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none whitespace-nowrap">
                        {day.date.toLocaleDateString()}: {day.logs} times
                    </div>
                )}
            </div>
           );
        })}
      </div>
    </div>
  );
};

const SingleHabitAnalytics: React.FC<{ habit: Habit, logs: CompletionLog[], onViewDetails: (id: string) => void }> = ({ habit, logs, onViewDetails }) => {
    const stats = useMemo(() => calculateCompletionStats(habit, logs), [habit, logs]);
    const data = [
        { name: 'Done', value: stats.completed },
        { name: 'Missed', value: stats.missed }
    ];
    
    // Prevent empty chart
    if (stats.completed === 0 && stats.missed === 0) {
        data[1].value = 1; // Show gray circle if newly created
    }

    const percentage = Math.round((stats.completed / (stats.completed + stats.missed)) * 100) || 0;

    return (
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 mb-6">
            <div className="flex items-center justify-between mb-4 border-b border-gray-50 pb-3">
                <div>
                    <h3 className="font-bold text-gray-800 text-lg">{habit.name}</h3>
                    <p className="text-xs text-gray-400 font-medium uppercase">
                        Since {new Date(habit.createdAt).toLocaleDateString()}
                    </p>
                </div>
                <div 
                    className="px-3 py-1 rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: habit.color }}
                >
                    {habit.frequency}
                </div>
            </div>

            <div className="flex gap-6 items-start">
                {/* Stats Column */}
                <div className="w-1/3 flex flex-col items-center justify-center">
                    <div className="h-24 w-24 relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={30}
                                    outerRadius={40}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {data.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={index === 0 ? habit.color : '#f3f4f6'} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-sm font-bold text-gray-700">{percentage}%</span>
                        </div>
                    </div>
                    <p className="text-[10px] text-gray-400 text-center mt-2 leading-tight">
                        30-Day Rate<br/>(Time Adjusted)
                    </p>
                </div>

                {/* Calendar Column */}
                <div className="w-2/3">
                    <CalendarGrid habit={habit} logs={logs} />
                    
                    {/* NEW BUTTON ADDED HERE */}
                    <button 
                        onClick={() => onViewDetails(habit.id)}
                        className="w-full mt-4 py-2 bg-gray-50 hover:bg-gray-100 text-gray-600 text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition-colors"
                    >
                        View Detailed History <ChevronRight size={14} />
                    </button>

                </div>
            </div>
            
            <div className="mt-4 pt-3 border-t border-gray-50 flex justify-between text-xs text-gray-500">
               <span>Total Completions: <strong className="text-gray-900">{stats.totalLogs}</strong></span>
               <span>Target: <strong className="text-gray-900">{habit.targetCount} / {habit.frequency}</strong></span>
            </div>
        </div>
    );
};

const Dashboard: React.FC<DashboardProps> = ({ habits, logs, onViewDetails }) => {
  if (habits.length === 0) return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
          <p>No habits tracked yet.</p>
      </div>
  );

  return (
    <div className="pb-24">
      {habits.map(habit => (
          <SingleHabitAnalytics key={habit.id} habit={habit} logs={logs} onViewDetails={onViewDetails} />
      ))}
    </div>
  );
};

export default Dashboard;