'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from 'react'
import { useAuth } from './AuthContext'
import { useTeam } from './TeamContext'
import {
  Task,
  TaskInput,
  subscribeToUserTasks,
  createTask,
  updateTask,
  deleteTask,
  toggleTaskComplete,
} from '../lib/tasks'

interface TasksContextType {
  tasks: Task[]
  loading: boolean
  error: string | null
  addTask: (input: TaskInput) => Promise<string | null>
  editTask: (taskId: string, updates: Partial<TaskInput>) => Promise<void>
  removeTask: (taskId: string) => Promise<void>
  toggleComplete: (taskId: string, completed: boolean) => Promise<void>
}

const TasksContext = createContext<TasksContextType | undefined>(undefined)

export function TasksProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { currentTeam } = useTeam()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) {
      setTasks([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    const unsubscribe = subscribeToUserTasks(
      user.uid,
      (fetchedTasks) => {
        setTasks(fetchedTasks)
        setLoading(false)
      },
      currentTeam?.id || null
    )

    return () => unsubscribe()
  }, [user, currentTeam])

  const addTask = useCallback(
    async (input: TaskInput): Promise<string | null> => {
      if (!user) {
        setError('Must be logged in to create tasks')
        return null
      }

      try {
        setError(null)
        const taskId = await createTask(user.uid, {
          ...input,
          teamId: currentTeam?.id || null,
        })
        return taskId
      } catch (err) {
        console.error('Error creating task:', err)
        setError('Failed to create task')
        return null
      }
    },
    [user, currentTeam]
  )

  const editTask = useCallback(
    async (taskId: string, updates: Partial<TaskInput>): Promise<void> => {
      if (!user) {
        setError('Must be logged in to edit tasks')
        return
      }

      try {
        setError(null)
        await updateTask(taskId, updates)
      } catch (err) {
        console.error('Error updating task:', err)
        setError('Failed to update task')
      }
    },
    [user]
  )

  const removeTask = useCallback(
    async (taskId: string): Promise<void> => {
      if (!user) {
        setError('Must be logged in to delete tasks')
        return
      }

      try {
        setError(null)
        await deleteTask(taskId)
      } catch (err) {
        console.error('Error deleting task:', err)
        setError('Failed to delete task')
      }
    },
    [user]
  )

  const toggleComplete = useCallback(
    async (taskId: string, completed: boolean): Promise<void> => {
      if (!user) {
        setError('Must be logged in to update tasks')
        return
      }

      try {
        setError(null)
        await toggleTaskComplete(taskId, completed)
      } catch (err) {
        console.error('Error toggling task:', err)
        setError('Failed to update task')
      }
    },
    [user]
  )

  return (
    <TasksContext.Provider
      value={{
        tasks,
        loading,
        error,
        addTask,
        editTask,
        removeTask,
        toggleComplete,
      }}
    >
      {children}
    </TasksContext.Provider>
  )
}

export function useTasks() {
  const context = useContext(TasksContext)
  if (context === undefined) {
    throw new Error('useTasks must be used within a TasksProvider')
  }
  return context
}
