import { Frequency, CompletionLog, Habit } from './types';

// --- Date Helpers ---

export const getStartOfDay = (date: Date): number => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const getStartOfWeek = (date: Date): number => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is sunday
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const getStartOfMonth = (date: Date): number => {
  const d = new Date(date);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const getStartOfYear = (date: Date): number => {
  const d = new Date(date);
  d.setMonth(0, 1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const isSameDay = (d1: number, d2: number): boolean => {
  return getStartOfDay(new Date(d1)) === getStartOfDay(new Date(d2));
};

export const getLogsForPeriod = (
  logs: CompletionLog[],
  habitId: string,
  frequency: Frequency,
  referenceDate: Date = new Date()
): CompletionLog[] => {
  return logs.filter(log => {
    if (log.habitId !== habitId) return false;
    const logDate = new Date(log.timestamp);
    switch (frequency) {
      case 'daily':
        return getStartOfDay(logDate) === getStartOfDay(referenceDate);
      case 'weekly':
        return getStartOfWeek(logDate) === getStartOfWeek(referenceDate);
      case 'monthly':
        return getStartOfMonth(logDate) === getStartOfMonth(referenceDate);
      default:
        return false;
    }
  });
};

export const generateId = (): string => {
  return Math.random().toString(36).substring(2, 9);
};

export const HABIT_COLORS = [
  '#ef4444', // red
  '#f97316', // orange
  '#eab308', // yellow
  '#22c55e', // green
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#8b5cf6', // violet
  '#d946ef', // fuchsia
];

export const getRandomColor = () => HABIT_COLORS[Math.floor(Math.random() * HABIT_COLORS.length)];

// --- Import / Export Helpers ---

export const exportDataToJSON = async (data: any, filename: string) => {
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });

  // 1. Mobile Native Share Strategy
  // This works best in PWAs and WebViews where direct downloads are blocked.
  if (navigator.share && navigator.canShare) {
    try {
      const file = new File([blob], filename, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'HabitFlow Backup',
          text: 'Here is my HabitFlow data backup.'
        });
        return; // Stop here if share was initiated (even if user cancels dialog later)
      }
    } catch (err) {
      console.warn("Web Share API failed, falling back to legacy download.", err);
      // Fall through to legacy method below
    }
  }

  // 2. Desktop / Legacy Strategy
  // Standard Blob download for desktop browsers
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// --- Calendar Logic for Dashboard ---

export interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  logs: number;
  metTarget: boolean;
}

export const getMonthCalendar = (year: number, month: number, habit: Habit, logs: CompletionLog[]): CalendarDay[] => {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  
  const days: CalendarDay[] = [];
  
  // Padding for start of week (Monday start)
  let startPadding = firstDay.getDay() - 1;
  if (startPadding === -1) startPadding = 6; // Sunday
  
  for (let i = 0; i < startPadding; i++) {
    const d = new Date(year, month, -startPadding + i + 1);
    days.push({ 
      date: d, 
      isCurrentMonth: false, 
      isToday: false, 
      logs: 0, 
      metTarget: false 
    });
  }

  // Actual days
  for (let i = 1; i <= lastDay.getDate(); i++) {
    const d = new Date(year, month, i);
    const dayLogs = logs.filter(l => l.habitId === habit.id && isSameDay(l.timestamp, d.getTime()));
    
    days.push({
      date: d,
      isCurrentMonth: true,
      isToday: isSameDay(d.getTime(), Date.now()),
      logs: dayLogs.length,
      metTarget: dayLogs.length >= (habit.frequency === 'daily' ? habit.targetCount : 1)
    });
  }

  return days;
};

// --- Analytics Calculation Helper ---

export const calculateCompletionStats = (habit: Habit, logs: CompletionLog[]) => {
  const now = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(now.getDate() - 30);
  
  const rawStartDate = new Date(habit.createdAt);
  const startDate = rawStartDate > thirtyDaysAgo ? rawStartDate : thirtyDaysAgo;
  
  startDate.setHours(0,0,0,0);
  now.setHours(0,0,0,0);

  const timeDiff = now.getTime() - startDate.getTime();
  const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1; 

  let expected = 0;
  
  if (habit.frequency === 'daily') {
    expected = daysDiff * habit.targetCount;
  } else if (habit.frequency === 'weekly') {
    const weeks = Math.max(1, daysDiff / 7);
    expected = Math.ceil(weeks * habit.targetCount);
  } else if (habit.frequency === 'monthly') {
     const months = Math.max(1, daysDiff / 30);
     expected = Math.ceil(months * habit.targetCount);
  }

  const relevantLogs = logs.filter(l => 
    l.habitId === habit.id && 
    l.timestamp >= startDate.getTime()
  );

  const completed = relevantLogs.length;
  const effectiveCompleted = Math.min(completed, expected);
  const missed = Math.max(0, expected - effectiveCompleted);

  return {
    completed: effectiveCompleted,
    missed,
    totalLogs: completed 
  };
};

// --- Detailed Chart Data Generators ---

export interface ChartDataPoint {
  label: string;
  count: number;
  target: number;
  fullDate?: string;
  isMet: boolean;
}

export const getChartData = (
  habit: Habit, 
  logs: CompletionLog[], 
  timeframe: 'week' | 'month' | 'year',
  cursorDate: Date
): ChartDataPoint[] => {
  const data: ChartDataPoint[] = [];
  const habitLogs = logs.filter(l => l.habitId === habit.id);

  if (timeframe === 'week') {
    // Show 7 days of the selected week
    const start = new Date(getStartOfWeek(cursorDate));
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      const dayLogs = habitLogs.filter(l => isSameDay(l.timestamp, d.getTime()));
      
      data.push({
        label: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()],
        count: dayLogs.length,
        target: habit.targetCount,
        fullDate: d.toLocaleDateString(),
        isMet: dayLogs.length >= habit.targetCount
      });
    }
  } else if (timeframe === 'month') {
    if (habit.frequency === 'daily') {
      // Daily Habit in Month View: Show all days in month
      const start = new Date(getStartOfMonth(cursorDate));
      const month = start.getMonth();
      while (start.getMonth() === month) {
         const dayLogs = habitLogs.filter(l => isSameDay(l.timestamp, start.getTime()));
         data.push({
           label: start.getDate().toString(),
           count: dayLogs.length,
           target: habit.targetCount,
           fullDate: start.toLocaleDateString(),
           isMet: dayLogs.length >= habit.targetCount
         });
         start.setDate(start.getDate() + 1);
      }
    } else {
      // Weekly Habit in Month View: Show Weeks
      const start = new Date(getStartOfMonth(cursorDate));
      // Align to start of first week
      const firstWeekStart = new Date(getStartOfWeek(start)); 
      
      // Generate 5 weeks to cover most months
      for(let i=0; i<5; i++) {
        const weekStart = new Date(firstWeekStart);
        weekStart.setDate(weekStart.getDate() + (i * 7));
        
        // Count logs in this week
        const weekLogs = habitLogs.filter(l => {
          const t = new Date(l.timestamp).getTime();
          return t >= weekStart.getTime() && t < weekStart.getTime() + (7*24*3600*1000);
        });

        // Simple check to stop if we drift far into next month, 
        // but typically 5 weeks is standard for month calendar views
        if (weekStart.getMonth() > start.getMonth() && i > 3) break; 
        
        // Format label
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);

        data.push({
          label: `W${i+1}`,
          count: weekLogs.length,
          target: habit.targetCount, // Weekly target
          fullDate: `${weekStart.getDate()}/${weekStart.getMonth()+1} - ${weekEnd.getDate()}/${weekEnd.getMonth()+1}`,
          isMet: weekLogs.length >= habit.targetCount
        });
      }
    }
  } else if (timeframe === 'year') {
    // Show 12 months
    const start = new Date(getStartOfYear(cursorDate));
    for (let i = 0; i < 12; i++) {
      const monthStart = new Date(start.getFullYear(), i, 1);
      const nextMonthStart = new Date(start.getFullYear(), i + 1, 1);
      
      const monthLogs = habitLogs.filter(l => 
        l.timestamp >= monthStart.getTime() && l.timestamp < nextMonthStart.getTime()
      );

      let target = 0;
      if (habit.frequency === 'monthly') {
        target = habit.targetCount;
      } else if (habit.frequency === 'weekly') {
        target = habit.targetCount * 4; // Approx
      } else {
        target = habit.targetCount * 30; // Approx
      }
      
      data.push({
        label: monthStart.toLocaleDateString('default', { month: 'short' }),
        count: monthLogs.length,
        target: target,
        fullDate: monthStart.toLocaleDateString('default', { month: 'long', year: 'numeric' }),
        isMet: monthLogs.length >= target
      });
    }
  }

  return data;
}