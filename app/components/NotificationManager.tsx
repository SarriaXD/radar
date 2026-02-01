'use client'

import { useEffect, useState, useCallback } from 'react'
import { useTasks } from '../contexts/TasksContext'
import { Task } from '../lib/tasks'

function isToday(date: Date): boolean {
  const today = new Date()
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  )
}

function isOverdue(date: Date): boolean {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const dueDate = new Date(date)
  dueDate.setHours(0, 0, 0, 0)
  return dueDate < today
}

function isTomorrow(date: Date): boolean {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return (
    date.getDate() === tomorrow.getDate() &&
    date.getMonth() === tomorrow.getMonth() &&
    date.getFullYear() === tomorrow.getFullYear()
  )
}

export default function NotificationManager() {
  const { tasks } = useTasks()
  const [permission, setPermission] = useState<NotificationPermission>('default')
  const [notifiedTasks, setNotifiedTasks] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermission(Notification.permission)
    }
  }, [])

  const requestPermission = useCallback(async () => {
    if ('Notification' in window) {
      const result = await Notification.requestPermission()
      setPermission(result)
    }
  }, [])

  const sendNotification = useCallback((task: Task, message: string) => {
    if (permission !== 'granted') return
    if (notifiedTasks.has(task.id)) return

    new Notification('Radar - Task Reminder', {
      body: `${task.title}: ${message}`,
      icon: '/favicon.ico',
      tag: task.id,
    })

    setNotifiedTasks(prev => new Set(prev).add(task.id))
  }, [permission, notifiedTasks])

  useEffect(() => {
    if (permission !== 'granted') return

    tasks.forEach(task => {
      if (task.completed || !task.dueDate) return

      if (isOverdue(task.dueDate)) {
        sendNotification(task, 'This task is overdue!')
      } else if (isToday(task.dueDate)) {
        sendNotification(task, 'This task is due today!')
      } else if (isTomorrow(task.dueDate)) {
        sendNotification(task, 'This task is due tomorrow!')
      }
    })
  }, [tasks, permission, sendNotification])

  // Reset notifications daily
  useEffect(() => {
    const now = new Date()
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const msUntilMidnight = tomorrow.getTime() - now.getTime()

    const timeout = setTimeout(() => {
      setNotifiedTasks(new Set())
    }, msUntilMidnight)

    return () => clearTimeout(timeout)
  }, [])

  const dueTasks = tasks.filter(task => {
    if (task.completed || !task.dueDate) return false
    return isOverdue(task.dueDate) || isToday(task.dueDate) || isTomorrow(task.dueDate)
  })

  if (dueTasks.length === 0) return null

  const overdueTasks = dueTasks.filter(t => t.dueDate && isOverdue(t.dueDate))
  const todayTasks = dueTasks.filter(t => t.dueDate && isToday(t.dueDate))
  const tomorrowTasks = dueTasks.filter(t => t.dueDate && isTomorrow(t.dueDate))

  return (
    <div className="mb-4 space-y-2">
      {permission === 'default' && (
        <div className="flex items-center justify-between rounded-lg bg-blue-50 px-4 py-3 dark:bg-blue-900/20">
          <span className="text-sm text-blue-700 dark:text-blue-300">
            Enable notifications to get reminders for due tasks
          </span>
          <button
            onClick={requestPermission}
            className="rounded-lg bg-blue-600 px-3 py-1 text-sm font-medium text-white hover:bg-blue-700"
          >
            Enable
          </button>
        </div>
      )}

      {overdueTasks.length > 0 && (
        <div className="rounded-lg bg-red-50 px-4 py-3 dark:bg-red-900/20">
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span className="text-sm font-medium text-red-700 dark:text-red-300">
              {overdueTasks.length} overdue task{overdueTasks.length > 1 ? 's' : ''}
            </span>
          </div>
        </div>
      )}

      {todayTasks.length > 0 && (
        <div className="rounded-lg bg-yellow-50 px-4 py-3 dark:bg-yellow-900/20">
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 text-yellow-600 dark:text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm font-medium text-yellow-700 dark:text-yellow-300">
              {todayTasks.length} task{todayTasks.length > 1 ? 's' : ''} due today
            </span>
          </div>
        </div>
      )}

      {tomorrowTasks.length > 0 && (
        <div className="rounded-lg bg-blue-50 px-4 py-3 dark:bg-blue-900/20">
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
              {tomorrowTasks.length} task{tomorrowTasks.length > 1 ? 's' : ''} due tomorrow
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
