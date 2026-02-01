'use client'

import { ReactNode } from 'react'
import { AuthProvider } from '../contexts/AuthContext'
import { TasksProvider } from '../contexts/TasksContext'
import { ThemeProvider } from '../contexts/ThemeContext'
import { TeamProvider } from '../contexts/TeamContext'
import { NotesProvider } from '../contexts/NotesContext'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <TeamProvider>
          <TasksProvider>
            <NotesProvider>
              {children}
            </NotesProvider>
          </TasksProvider>
        </TeamProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
