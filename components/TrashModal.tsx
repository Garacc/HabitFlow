import React from 'react';
import { X, RotateCcw, Trash2, AlertTriangle } from 'lucide-react';
import { Habit } from '../types';

interface TrashModalProps {
  archivedHabits: Habit[];
  onRestore: (id: string) => void;
  onDeleteForever: (id: string) => void;
  onClose: () => void;
}

const TrashModal: React.FC<TrashModalProps> = ({ archivedHabits, onRestore, onDeleteForever, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl animate-in fade-in zoom-in duration-200">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Trash2 size={24} className="text-red-500" />
            Recycle Bin
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={24} />
          </button>
        </div>

        {archivedHabits.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <Trash2 size={48} className="mx-auto mb-3 opacity-20" />
            <p>Trash is empty.</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1 no-scrollbar">
            {archivedHabits.map(habit => (
              <div key={habit.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                <div>
                  <h3 className="font-bold text-gray-700">{habit.name}</h3>
                  <p className="text-xs text-gray-400 uppercase flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{backgroundColor: habit.color}}></span>
                    {habit.frequency}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onRestore(habit.id);
                    }}
                    className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors"
                    title="Restore"
                  >
                    <RotateCcw size={16} />
                  </button>
                  <button 
                    onClick={(e) => {
                        e.stopPropagation();
                        // Removed blocking window.confirm for better reliability
                        onDeleteForever(habit.id);
                    }}
                    className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                    title="Delete Permanently"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        
        {archivedHabits.length > 0 && (
             <div className="mt-4 p-3 bg-amber-50 rounded-lg flex items-start gap-2 text-xs text-amber-700 border border-amber-100">
                 <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                 <p>Habits in trash are hidden from your list and analytics. Restore them to see their history again.</p>
             </div>
        )}
      </div>
    </div>
  );
};
export default TrashModal;