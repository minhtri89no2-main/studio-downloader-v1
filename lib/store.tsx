'use client';

import React, { createContext, useContext, useState } from 'react';

export type Task = {
  id: string;
  name: string;
  type: string;
  progress: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  detail?: string;
};

export type Result = {
  id: string;
  title: string;
  thumbnail: string;
  views: string;
  likes: string;
  comments: string;
  shares: string;
  originalCaption: string;
  dubbedUrl: string;
  audioUrl?: string;
};

interface AppContextType {
  tasks: Task[];
  addTask: (task: Task) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  results: Result[];
  addResult: (result: Result) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [results, setResults] = useState<Result[]>([]);

  const addTask = (task: Task) => setTasks((prev) => [task, ...prev]);
  const updateTask = (id: string, updates: Partial<Task>) =>
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
  const addResult = (result: Result) => setResults((prev) => [result, ...prev]);

  return (
    <AppContext.Provider value={{ tasks, addTask, updateTask, results, addResult }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppProvider');
  return context;
}
