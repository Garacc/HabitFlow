export type Frequency = 'daily' | 'weekly' | 'monthly';

export interface Habit {
  id: string;
  name: string;
  frequency: Frequency;
  targetCount: number;
  color: string;
  createdAt: number;
  archived?: boolean; // New field for soft delete
}

export interface CompletionLog {
  id: string;
  habitId: string;
  timestamp: number; // Date.now()
}

export interface AppData {
  habits: Habit[];
  logs: CompletionLog[];
}

export type ViewMode = 'today' | 'analytics' | 'settings' | 'habit-detail';