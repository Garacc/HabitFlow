import React, { useState, useEffect, useRef, useMemo } from 'react';
import { LayoutDashboard, CheckSquare, Plus, Settings, Download, Upload, Trash2, X, FileJson, AlertCircle, Loader2, CheckCircle2, ArrowLeft, AlertTriangle, Copy, Clipboard, FileText } from 'lucide-react';
import { AppData, Habit, CompletionLog, ViewMode } from './types';
import HabitList from './components/HabitList';
import HabitForm from './components/HabitForm';
import Dashboard from './components/Dashboard';
import HabitDetailView from './components/HabitDetailView';
import TrashModal from './components/TrashModal';
import { generateId, getLogsForPeriod, exportDataToJSON } from './utils';

const STORAGE_KEY = 'habitflow_data_v1';

type SettingsViewMode = 'main' | 'export' | 'import' | 'clear-confirm';
type TransitionDirection = 'left' | 'right' | 'none';

const App: React.FC = () => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<CompletionLog[]>([]);
  const [view, setView] = useState<ViewMode>('today');
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  
  // Animation & Gesture State
  const [transitionDirection, setTransitionDirection] = useState<TransitionDirection>('none');
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);

  // Modal States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isTrashOpen, setIsTrashOpen] = useState(false);
  
  // Settings State
  const [settingsView, setSettingsView] = useState<SettingsViewMode>('main');
  const [exportFilename, setExportFilename] = useState('');
  
  // Import/Export Logic State
  const [pendingData, setPendingData] = useState<AppData | null>(null);
  const [importStats, setImportStats] = useState<{habits: number, logs: number, filename: string} | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  
  // New State for Clipboard/Text features
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [isTextImportMode, setIsTextImportMode] = useState(false);
  const [importText, setImportText] = useState('');

  const [isLoaded, setIsLoaded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load Data
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed: AppData = JSON.parse(stored);
        setHabits(parsed.habits || []);
        setLogs(parsed.logs || []);
      } catch (e) {
        console.error("Failed to load data", e);
      }
    }
    setIsLoaded(true);
  }, []);

  // Save Data
  useEffect(() => {
    if (!isLoaded) return;
    const data: AppData = { habits, logs };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [habits, logs, isLoaded]);

  // Initialize settings state when opened
  useEffect(() => {
    if (isSettingsOpen) {
      const dateStr = new Date().toISOString().split('T')[0];
      setExportFilename(`habitflow_export_${dateStr}`);
      // Reset Import/Export State
      setPendingData(null);
      setImportStats(null);
      setImportError(null);
      setIsProcessingFile(false);
      setCopyFeedback(false);
      setIsTextImportMode(false);
      setImportText('');
      setSettingsView('main'); // Always start at main menu
    }
  }, [isSettingsOpen]);

  // Derived State
  const activeHabits = useMemo(() => habits.filter(h => !h.archived), [habits]);
  const archivedHabits = useMemo(() => habits.filter(h => h.archived), [habits]);

  const addHabit = (habit: Habit) => {
    setHabits(prev => [...prev, habit]);
  };

  const softDeleteHabit = (id: string) => {
    setHabits(prev => prev.map(h => h.id === id ? { ...h, archived: true } : h));
  };

  const restoreHabit = (id: string) => {
    setHabits(prev => prev.map(h => h.id === id ? { ...h, archived: false } : h));
  };

  const permanentlyDeleteHabit = (id: string) => {
    setHabits(prev => prev.filter(h => h.id !== id));
    setLogs(prev => prev.filter(l => l.habitId !== id));
  };

  const toggleHabit = (habitId: string) => {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return;

    const periodLogs = getLogsForPeriod(logs, habitId, habit.frequency);
    if (periodLogs.length >= habit.targetCount) {
        return;
    }

    const newLog: CompletionLog = {
      id: generateId(),
      habitId,
      timestamp: Date.now(),
    };
    setLogs(prev => [...prev, newLog]);
  };

  const undoHabit = (habitId: string) => {
      const habitLogs = logs.filter(l => l.habitId === habitId).sort((a,b) => b.timestamp - a.timestamp);
      if (habitLogs.length > 0) {
          const logToRemove = habitLogs[0];
          setLogs(prev => prev.filter(l => l.id !== logToRemove.id));
      }
  };

  const handleViewDetails = (habitId: string) => {
      setSelectedHabitId(habitId);
      setView('habit-detail');
  };

  const handleBackToAnalytics = () => {
      setSelectedHabitId(null);
      setView('analytics');
  };

  // --- Gesture Handlers ---
  const handleTouchStart = (e: React.TouchEvent) => {
      // Disable swipe if modals are open or in detail view
      if (isFormOpen || isSettingsOpen || isTrashOpen || view === 'habit-detail') {
          setTouchStart(null);
          return;
      }
      setTouchStart(e.targetTouches[0].clientX);
      setTouchStartY(e.targetTouches[0].clientY);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
      if (touchStart === null || touchStartY === null) return;
      
      const currentTouch = e.changedTouches[0].clientX;
      const currentTouchY = e.changedTouches[0].clientY;
      const diff = touchStart - currentTouch;
      const diffY = touchStartY - currentTouchY;

      // Threshold of 50px for horizontal swipe
      // Also ensure horizontal movement is greater than vertical movement
      if (Math.abs(diff) > 50 && Math.abs(diff) > Math.abs(diffY)) {
          // Swipe Left (Finger moves Right to Left) -> Next Page
          if (diff > 0) {
              if (view === 'today') {
                  setTransitionDirection('right');
                  setView('analytics');
              }
          } 
          // Swipe Right (Finger moves Left to Right) -> Prev Page
          else {
              if (view === 'analytics') {
                  setTransitionDirection('left');
                  setView('today');
              }
          }
      }
      
      setTouchStart(null);
      setTouchStartY(null);
  };

  const switchView = (newView: ViewMode) => {
      if (newView === view) return;
      
      if (newView === 'today') {
          setTransitionDirection('left');
      } else if (newView === 'analytics') {
          setTransitionDirection('right');
      } else {
          setTransitionDirection('none');
      }
      setView(newView);
  }

  // --- Settings Handlers ---

  const handleExport = async () => {
    if (!exportFilename.trim()) {
      setImportError('Please enter a filename.'); 
      return;
    }
    const filename = exportFilename.endsWith('.json') ? exportFilename : `${exportFilename}.json`;
    await exportDataToJSON({ habits, logs }, filename);
  };

  const handleCopyExport = async () => {
      const data = JSON.stringify({ habits, logs }, null, 2);
      try {
          await navigator.clipboard.writeText(data);
          setCopyFeedback(true);
          setTimeout(() => setCopyFeedback(false), 2000);
      } catch (err) {
          console.error("Clipboard error", err);
          setImportError("Failed to copy to clipboard.");
      }
  };

  const handleSelectFileClick = () => {
    setImportError(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = ''; 
        fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    processImportContent(file);
  };

  const handleTextImportAnalysis = () => {
      if (!importText.trim()) {
          setImportError("Please paste some JSON data.");
          return;
      }
      // Wrap in simple object to reuse logic or pass string directly if logic updated
      // We'll create a dummy file-like object or just modify the processor
      processImportContent(undefined, importText);
  };

  const processImportContent = async (file?: File, textContent?: string) => {
    setIsProcessingFile(true);
    setImportError(null);
    setPendingData(null);
    setImportStats(null);

    try {
        let text = textContent;
        let filename = "Pasted Text Data";

        if (file) {
            text = await file.text();
            filename = file.name;
        }

        if (!text) throw new Error("No content found");

        let json: any;
        try {
            json = JSON.parse(text);
        } catch (e) {
            throw new Error("Content is not valid JSON");
        }

        // Loose validation
        if (!json || typeof json !== 'object' || !Array.isArray(json.habits)) {
            throw new Error("Invalid format: 'habits' list missing");
        }

        const stats = {
            habits: json.habits.length,
            logs: Array.isArray(json.logs) ? json.logs.length : 0,
            filename: filename
        };

        setPendingData({
            habits: json.habits,
            logs: json.logs || []
        });
        setImportStats(stats);

    } catch (err: any) {
        console.error("Processing error:", err);
        setImportError(err.message || "Failed to process data");
    } finally {
        setIsProcessingFile(false);
    }
  };

  const confirmImport = () => {
      if (!pendingData) return;
      
      setHabits(pendingData.habits);
      setLogs(pendingData.logs);
      
      // Close modal immediately
      setIsSettingsOpen(false);
  };

  const handleClearDataRequest = () => {
      setSettingsView('clear-confirm');
  }

  const performClearData = () => {
      // 1. Wipe Storage
      localStorage.removeItem(STORAGE_KEY);
      
      // 2. Clear Data State
      setHabits([]);
      setLogs([]);
      
      // 3. Reset UI State (return to dashboard, close modals)
      setSelectedHabitId(null);
      setView('today');
      setSettingsView('main');
      setIsSettingsOpen(false);
      
      // 4. Reset Import/Export State (cleanup)
      setPendingData(null);
      setImportStats(null);
      setImportError(null);
      setExportFilename('');
  }

  const goBackToMainSettings = () => {
      setSettingsView('main');
      // Clear import state when leaving import view
      setPendingData(null);
      setImportStats(null);
      setImportError(null);
      setCopyFeedback(false);
      setIsTextImportMode(false);
      setImportText('');
  };

  if (!isLoaded) return null;

  if (view === 'habit-detail' && selectedHabitId) {
      const habit = habits.find(h => h.id === selectedHabitId);
      if (habit) {
          return (
              <HabitDetailView 
                  habit={habit} 
                  logs={logs} 
                  onBack={handleBackToAnalytics} 
              />
          );
      }
      setView('analytics');
  }

  return (
    <div 
        className="min-h-screen bg-gray-50 text-gray-900 font-sans selection:bg-blue-100"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
    >
      
      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept=".json" 
        onChange={handleFileChange}
      />

      {/* Header */}
      <header className="fixed top-0 w-full bg-white/80 backdrop-blur-md border-b border-gray-200 z-10 px-6 py-4">
        <div className="max-w-md mx-auto flex justify-between items-center">
            <h1 className="text-xl font-black tracking-tight text-gray-900">
              Habit<span className="text-blue-600">Flow</span>
            </h1>
            <div className="flex items-center gap-2">
                <button 
                    onClick={() => setIsTrashOpen(true)}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-gray-100 rounded-full transition-colors relative"
                >
                    <Trash2 size={20} />
                    {archivedHabits.length > 0 && (
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
                    )}
                </button>
                <button 
                    onClick={() => setIsSettingsOpen(true)}
                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                >
                    <Settings size={20} />
                </button>
            </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-24 px-4 pb-32 max-w-md mx-auto min-h-screen overflow-x-hidden">
        <div 
            key={view} 
            className={`
                ${transitionDirection === 'right' ? 'animate-slide-in-right' : ''}
                ${transitionDirection === 'left' ? 'animate-slide-in-left' : ''}
            `}
        >
            <div className="mb-6">
                <h2 className="text-2xl font-bold mb-1">
                    {view === 'today' ? 'Today\'s Focus' : 'Your Analytics'}
                </h2>
                <p className="text-gray-400 text-sm">
                    {view === 'today' 
                        ? new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
                        : 'Detailed progress for each habit'
                    }
                </p>
            </div>

            {view === 'today' && (
            <HabitList 
                habits={activeHabits} 
                logs={logs} 
                onToggle={toggleHabit} 
                onUndo={undoHabit}
                onDelete={softDeleteHabit}
            />
            )}
            
            {view === 'analytics' && (
            <Dashboard 
                habits={activeHabits} 
                logs={logs} 
                onViewDetails={handleViewDetails}
            />
            )}
        </div>
      </main>

      {/* Floating Action Button */}
      {view === 'today' && (
        <button
          onClick={() => setIsFormOpen(true)}
          className="fixed bottom-24 right-6 bg-blue-600 text-white p-4 rounded-full shadow-lg shadow-blue-600/30 hover:bg-blue-700 active:scale-90 transition-all z-20 md:right-[calc(50%-12rem)] animate-in zoom-in duration-200"
        >
          <Plus size={28} />
        </button>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 w-full bg-white border-t border-gray-200 px-6 py-4 z-10">
        <div className="max-w-md mx-auto flex justify-around items-center">
          <button
            onClick={() => switchView('today')}
            className={`flex flex-col items-center gap-1 transition-colors ${
              view === 'today' ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <CheckSquare size={24} strokeWidth={view === 'today' ? 2.5 : 2} />
            <span className="text-[10px] font-medium">Habits</span>
          </button>
          
          <button
            onClick={() => switchView('analytics')}
            className={`flex flex-col items-center gap-1 transition-colors ${
              view === 'analytics' || view === 'habit-detail' ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <LayoutDashboard size={24} strokeWidth={view === 'analytics' || view === 'habit-detail' ? 2.5 : 2} />
            <span className="text-[10px] font-medium">Analytics</span>
          </button>
        </div>
      </nav>

      {/* Modals */}
      {isFormOpen && (
        <HabitForm onClose={() => setIsFormOpen(false)} onAdd={addHabit} />
      )}

      {isTrashOpen && (
          <TrashModal 
            archivedHabits={archivedHabits}
            onRestore={restoreHabit}
            onDeleteForever={permanentlyDeleteHabit}
            onClose={() => setIsTrashOpen(false)}
          />
      )}

      {isSettingsOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl animate-in fade-in zoom-in duration-200 overflow-hidden relative">
                
                {/* Modal Header */}
                <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-2">
                        {settingsView !== 'main' && (
                            <button 
                                onClick={goBackToMainSettings}
                                className="text-gray-400 hover:text-gray-800 transition-colors -ml-1"
                            >
                                <ArrowLeft size={20} />
                            </button>
                        )}
                        <h2 className="text-xl font-bold text-gray-800">
                            {settingsView === 'main' && 'Settings'}
                            {settingsView === 'export' && 'Export Habits'}
                            {settingsView === 'import' && 'Import Habits'}
                            {settingsView === 'clear-confirm' && 'Clear Data'}
                        </h2>
                    </div>
                    <button onClick={() => setIsSettingsOpen(false)} className="text-gray-400 hover:text-gray-600">
                        <X size={24} />
                    </button>
                </div>

                {/* --- MAIN MENU VIEW --- */}
                {settingsView === 'main' && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <button 
                                onClick={() => setSettingsView('export')}
                                className="flex flex-col items-center justify-center gap-3 p-6 rounded-xl border border-gray-100 bg-gray-50 hover:bg-blue-50 hover:border-blue-200 transition-all group"
                            >
                                <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-blue-600 shadow-sm group-hover:scale-110 transition-transform">
                                    <Download size={24} />
                                </div>
                                <span className="font-semibold text-gray-700 text-sm">Export Habits</span>
                            </button>

                            <button 
                                onClick={() => setSettingsView('import')}
                                className="flex flex-col items-center justify-center gap-3 p-6 rounded-xl border border-gray-100 bg-gray-50 hover:bg-blue-50 hover:border-blue-200 transition-all group"
                            >
                                <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-blue-600 shadow-sm group-hover:scale-110 transition-transform">
                                    <Upload size={24} />
                                </div>
                                <span className="font-semibold text-gray-700 text-sm">Import Habits</span>
                            </button>
                        </div>

                        <div className="pt-4 mt-2 border-t border-gray-100">
                             <button 
                                type="button"
                                onClick={handleClearDataRequest}
                                className="w-full py-3.5 px-4 bg-white border border-red-100 text-red-500 rounded-xl text-sm font-semibold hover:bg-red-50 transition-colors flex items-center justify-center gap-2"
                            >
                                <Trash2 size={18} />
                                Clear All App Data
                            </button>
                        </div>
                    </div>
                )}

                {/* --- CLEAR CONFIRM VIEW --- */}
                {settingsView === 'clear-confirm' && (
                    <div className="space-y-4 animate-in slide-in-from-right duration-200">
                       <div className="bg-red-50 p-5 rounded-xl border border-red-100 text-center">
                          <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-white shadow-sm">
                              <AlertTriangle size={32} />
                          </div>
                          <h3 className="text-lg font-bold text-gray-800 mb-2">Delete Everything?</h3>
                          <p className="text-sm text-gray-600 mb-6 leading-relaxed">
                              This will permanently delete all your habits, tracking history, and settings from this device. 
                              <br/><br/>
                              <span className="font-bold text-red-600">This action cannot be undone.</span>
                          </p>
                          
                          <div className="flex gap-3">
                              <button 
                                  onClick={() => setSettingsView('main')}
                                  className="flex-1 py-3 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-colors"
                              >
                                  Cancel
                              </button>
                              <button 
                                  onClick={performClearData}
                                  className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 shadow-lg shadow-red-500/30 transition-all"
                              >
                                  Yes, Delete
                              </button>
                          </div>
                       </div>
                    </div>
                )}

                {/* --- EXPORT VIEW --- */}
                {settingsView === 'export' && (
                    <div className="space-y-4 animate-in slide-in-from-right duration-200">
                         <div className="bg-blue-50/50 p-5 rounded-xl border border-blue-100">
                            <label className="text-xs text-blue-800 font-bold uppercase tracking-wide block mb-2">Export Filename</label>
                            <input 
                                type="text" 
                                value={exportFilename}
                                onChange={(e) => setExportFilename(e.target.value)}
                                className="w-full px-4 py-3 text-sm bg-white border border-blue-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400/50 mb-4"
                                placeholder="habitflow_export"
                                autoFocus
                            />
                            <button 
                                onClick={handleExport}
                                className="w-full bg-blue-600 text-white py-3 rounded-xl text-sm font-bold hover:bg-blue-700 active:scale-95 transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2"
                            >
                                <Download size={18} />
                                Download JSON File
                            </button>
                         </div>

                         {/* COPY TO CLIPBOARD BUTTON */}
                         <button 
                            onClick={handleCopyExport}
                            className={`w-full py-3 rounded-xl text-sm font-bold border transition-all flex items-center justify-center gap-2 ${
                                copyFeedback 
                                    ? 'bg-green-50 border-green-200 text-green-600' 
                                    : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                            }`}
                         >
                            {copyFeedback ? (
                                <>
                                    <CheckCircle2 size={18} />
                                    Copied!
                                </>
                            ) : (
                                <>
                                    <Copy size={18} />
                                    Copy Data to Clipboard
                                </>
                            )}
                         </button>

                         <p className="text-xs text-gray-400 text-center px-4 leading-relaxed mt-2">
                            Download a .json file or copy the raw text to save your data safely.
                         </p>
                    </div>
                )}

                {/* --- IMPORT VIEW --- */}
                {settingsView === 'import' && (
                    <div className="space-y-4 animate-in slide-in-from-right duration-200">
                        {/* 1. Initial State: Select File OR Paste Text */}
                        {!importStats && !isProcessingFile && (
                            <>
                                {!isTextImportMode ? (
                                    <div className="text-center">
                                        <div className="mb-4 p-6 border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center gap-2 text-gray-400 hover:border-blue-400 hover:bg-blue-50/30 transition-colors cursor-pointer" onClick={handleSelectFileClick}>
                                            <FileJson size={32} className="text-gray-300" />
                                            <span className="text-sm">Click to select file</span>
                                        </div>
                                        
                                        <button 
                                            onClick={handleSelectFileClick}
                                            className="w-full bg-blue-600 text-white py-3 rounded-xl text-sm font-bold hover:bg-blue-700 active:scale-95 transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 mb-3"
                                        >
                                            <Upload size={18} />
                                            Select File
                                        </button>

                                        <div className="relative flex py-2 items-center">
                                            <div className="flex-grow border-t border-gray-100"></div>
                                            <span className="flex-shrink-0 mx-4 text-xs text-gray-400">OR</span>
                                            <div className="flex-grow border-t border-gray-100"></div>
                                        </div>

                                        <button 
                                            onClick={() => setIsTextImportMode(true)}
                                            className="w-full bg-white border border-gray-200 text-gray-700 py-3 rounded-xl text-sm font-bold hover:bg-gray-50 active:scale-95 transition-all flex items-center justify-center gap-2"
                                        >
                                            <Clipboard size={18} />
                                            Paste JSON Text
                                        </button>
                                        
                                        {importError && (
                                            <div className="mt-4 text-xs text-red-500 bg-red-50 p-3 rounded-xl flex items-start gap-2 text-left border border-red-100">
                                                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                                                {importError}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    // TEXT INPUT MODE
                                    <div className="space-y-3 animate-in fade-in duration-200">
                                        <div className="relative">
                                            <textarea
                                                value={importText}
                                                onChange={(e) => setImportText(e.target.value)}
                                                className="w-full h-40 p-4 text-xs font-mono bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                                                placeholder='{"habits": [...], "logs": [...]}'
                                            ></textarea>
                                            <div className="absolute top-2 right-2">
                                                <button 
                                                    onClick={() => navigator.clipboard.readText().then(t => setImportText(t)).catch(() => {})}
                                                    className="p-1.5 bg-white border border-gray-200 rounded-lg text-gray-400 hover:text-blue-600 shadow-sm"
                                                    title="Paste from Clipboard"
                                                >
                                                    <Clipboard size={14} />
                                                </button>
                                            </div>
                                        </div>
                                        
                                        <div className="flex gap-2">
                                            <button 
                                                onClick={() => {
                                                    setIsTextImportMode(false);
                                                    setImportError(null);
                                                }}
                                                className="flex-1 py-3 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50"
                                            >
                                                Cancel
                                            </button>
                                            <button 
                                                onClick={handleTextImportAnalysis}
                                                className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-md shadow-blue-500/20"
                                            >
                                                Analyze Text
                                            </button>
                                        </div>

                                        {importError && (
                                            <div className="mt-2 text-xs text-red-500 bg-red-50 p-3 rounded-xl flex items-start gap-2 text-left border border-red-100">
                                                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                                                {importError}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </>
                        )}

                        {/* 2. Processing State */}
                        {isProcessingFile && (
                            <div className="w-full py-12 flex flex-col items-center justify-center gap-3 text-gray-500">
                                <Loader2 size={32} className="animate-spin text-blue-500" />
                                <span className="text-sm font-medium">Analyzing data...</span>
                            </div>
                        )}

                        {/* 3. Review & Confirm State */}
                        {importStats && (
                            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                                <div className="flex items-start gap-3 mb-5">
                                    <div className="p-2.5 bg-green-100 text-green-600 rounded-xl shrink-0">
                                        <CheckCircle2 size={24} />
                                    </div>
                                    <div className="flex-1 min-w-0 pt-0.5">
                                        <h4 className="font-bold text-gray-800 text-sm">Valid Data Found</h4>
                                        <p className="text-xs text-gray-500 truncate mt-0.5">{importStats.filename}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3 mb-5">
                                    <div className="bg-gray-50 p-3 rounded-xl text-center border border-gray-100">
                                        <span className="block text-gray-400 text-[10px] font-bold uppercase tracking-wider mb-1">Habits</span>
                                        <span className="text-2xl font-black text-gray-800">{importStats.habits}</span>
                                    </div>
                                    <div className="bg-gray-50 p-3 rounded-xl text-center border border-gray-100">
                                        <span className="block text-gray-400 text-[10px] font-bold uppercase tracking-wider mb-1">History</span>
                                        <span className="text-2xl font-black text-gray-800">{importStats.logs}</span>
                                    </div>
                                </div>
                                
                                <div className="flex gap-2">
                                     <button 
                                        onClick={() => {
                                            setImportStats(null);
                                            setPendingData(null);
                                        }}
                                        className="flex-1 py-3 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50"
                                    >
                                        Back
                                    </button>
                                    <button 
                                        onClick={confirmImport}
                                        className="flex-[2] bg-green-600 text-white py-3 rounded-xl text-sm font-bold hover:bg-green-700 active:scale-95 transition-all shadow-md shadow-green-500/20 flex items-center justify-center gap-2"
                                    >
                                        Import Data
                                    </button>
                                </div>
                                
                                <div className="mt-4 pt-4 border-t border-gray-100 flex items-start gap-2 text-[11px] text-amber-600">
                                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                                    <span>Warning: This will immediately replace all current habits and logs on this device.</span>
                                </div>
                            </div>
                        )}
                    </div>
                )}

            </div>
          </div>
      )}
    </div>
  );
};

export default App;