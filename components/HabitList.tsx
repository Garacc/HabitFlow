import React from 'react';
import { Check, Trash2, Calendar, RotateCcw } from 'lucide-react';
import { Habit, CompletionLog } from '../types';
import { getLogsForPeriod } from '../utils';

interface HabitListProps {
  habits: Habit[];
  logs: CompletionLog[];
  onToggle: (habitId: string) => void;
  onUndo: (habitId: string) => void;
  onDelete: (habitId: string) => void;
}

const HabitList: React.FC<HabitListProps> = ({ habits, logs, onToggle, onUndo, onDelete }) => {
  if (habits.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center p-6 text-gray-500">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <Calendar size={32} className="text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-700">No habits yet</h3>
        <p className="max-w-xs mt-2">Start your journey by adding a new habit using the + button below.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24">
      {habits.map((habit) => {
        const periodLogs = getLogsForPeriod(logs, habit.id, habit.frequency);
        const completedCount = periodLogs.length;
        const isCompleted = completedCount >= habit.targetCount;
        const progress = Math.min((completedCount / habit.targetCount) * 100, 100);

        return (
          <div
            key={habit.id}
            className={`relative bg-white rounded-2xl p-5 shadow-sm border border-gray-100 transition-all duration-300 ${
              isCompleted ? 'bg-gray-50' : 'hover:shadow-md'
            }`}
          >
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className={`font-bold text-lg ${isCompleted ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                  {habit.name}
                </h3>
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mt-0.5">
                  {habit.frequency} • Goal: {habit.targetCount}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation(); // Prevent bubbling issues
                  onDelete(habit.id);
                }}
                className="text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all p-2 rounded-lg -mr-2 -mt-2"
                title="Move to Trash"
              >
                <Trash2 size={18} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 bg-gray-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${progress}%`, backgroundColor: habit.color }}
                />
              </div>
              <div className="text-sm font-semibold text-gray-600 whitespace-nowrap min-w-[3rem] text-right">
                {completedCount} / {habit.targetCount}
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              {!isCompleted ? (
                <button
                  onClick={() => onToggle(habit.id)}
                  className="flex-1 py-2.5 bg-gray-900 text-white rounded-xl font-medium active:scale-95 transition-all flex items-center justify-center gap-2 hover:bg-black"
                  style={{ backgroundColor: habit.color }}
                >
                  <Check size={18} />
                  Check In
                </button>
              ) : (
                <div className="flex-1 flex gap-2">
                  <div className="flex-1 py-2.5 bg-gray-100 text-gray-500 rounded-xl font-medium flex items-center justify-center gap-2 cursor-default">
                    <Check size={18} />
                    Done!
                  </div>
                  {/* Allow undoing the last check-in if completed */}
                  <button 
                    onClick={() => onUndo(habit.id)}
                    className="w-12 py-2.5 bg-gray-100 text-gray-500 rounded-xl hover:bg-gray-200 flex items-center justify-center"
                    title="Undo last check-in"
                  >
                     <RotateCcw size={18} />
                  </button>
                </div>
              )}
              
              {!isCompleted && completedCount > 0 && (
                 <button
                 onClick={() => onUndo(habit.id)}
                 className="px-3 py-2.5 bg-gray-100 text-gray-500 rounded-xl hover:bg-gray-200 transition-colors"
                 title="Undo"
               >
                 <RotateCcw size={18} />
               </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default HabitList;