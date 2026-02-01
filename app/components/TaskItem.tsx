'use client'

import Link from 'next/link'
import { Task } from '../lib/tasks'
import { useTasks } from '../contexts/TasksContext'

interface TaskItemProps {
  task: Task
}

export default function TaskItem({ task }: TaskItemProps) {
  const { toggleComplete, removeTask } = useTasks()

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    await toggleComplete(task.id, !task.completed)
  }

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (confirm('Are you sure you want to delete this task?')) {
      await removeTask(task.id)
    }
  }

  return (
    <Link
      href={`/tasks/${task.id}`}
      className={`flex items-center gap-2 rounded-lg border p-3 transition-colors hover:border-blue-400 sm:gap-3 sm:p-4 ${
        task.completed
          ? 'border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900'
          : 'border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-800'
      }`}
    >
      <button
        onClick={handleToggle}
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-colors ${
          task.completed
            ? 'border-green-500 bg-green-500 text-white'
            : 'border-zinc-400 hover:border-zinc-500 dark:border-zinc-500'
        }`}
      >
        {task.completed && (
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>

      <h3
        className={`flex-1 text-sm font-medium sm:text-base ${
          task.completed
            ? 'text-zinc-500 line-through dark:text-zinc-400'
            : 'text-zinc-900 dark:text-zinc-100'
        }`}
      >
        {task.title}
      </h3>

      <button
        onClick={handleDelete}
        className="shrink-0 rounded p-1.5 text-zinc-500 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900 dark:hover:text-red-400"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </Link>
  )
}
