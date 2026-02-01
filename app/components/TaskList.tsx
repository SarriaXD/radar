'use client'

import { useState, useMemo, useCallback } from 'react'
import { useTasks } from '../contexts/TasksContext'
import { Task } from '../lib/tasks'
import TaskItem from './TaskItem'
import TaskForm from './TaskForm'
import ExportButton from './ExportButton'
import NotificationManager from './NotificationManager'

type SortOption = 'priority' | 'date' | 'created' | 'manual'

const priorityOrder = { high: 0, medium: 1, low: 2 }

function sortTasks(tasks: Task[], sortBy: SortOption, manualOrder: string[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1
    }

    switch (sortBy) {
      case 'manual':
        const aIndex = manualOrder.indexOf(a.id)
        const bIndex = manualOrder.indexOf(b.id)
        if (aIndex === -1 && bIndex === -1) return 0
        if (aIndex === -1) return 1
        if (bIndex === -1) return -1
        return aIndex - bIndex
      case 'priority':
        return priorityOrder[a.priority] - priorityOrder[b.priority]
      case 'date':
        if (!a.dueDate && !b.dueDate) return 0
        if (!a.dueDate) return 1
        if (!b.dueDate) return -1
        return a.dueDate.getTime() - b.dueDate.getTime()
      case 'created':
      default:
        return b.createdAt.getTime() - a.createdAt.getTime()
    }
  })
}

function getAllTags(tasks: Task[]): string[] {
  const tagSet = new Set<string>()
  tasks.forEach((task) => task.tags.forEach((tag) => tagSet.add(tag)))
  return Array.from(tagSet).sort()
}

function searchTasks(tasks: Task[], query: string): Task[] {
  if (!query.trim()) return tasks
  const lowerQuery = query.toLowerCase()
  return tasks.filter((task) => {
    return (
      task.title.toLowerCase().includes(lowerQuery) ||
      task.description?.toLowerCase().includes(lowerQuery) ||
      task.tags.some((tag) => tag.toLowerCase().includes(lowerQuery)) ||
      task.notes?.toLowerCase().includes(lowerQuery)
    )
  })
}

export default function TaskList() {
  const { tasks, loading, error } = useTasks()
  const [showForm, setShowForm] = useState(false)
  const [sortBy, setSortBy] = useState<SortOption>('priority')
  const [filterTag, setFilterTag] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [manualOrder, setManualOrder] = useState<string[]>([])
  const [draggedId, setDraggedId] = useState<string | null>(null)

  const allTags = useMemo(() => getAllTags(tasks), [tasks])

  // Initialize manual order when tasks change
  useMemo(() => {
    const taskIds = tasks.map(t => t.id)
    const newIds = taskIds.filter(id => !manualOrder.includes(id))
    if (newIds.length > 0) {
      setManualOrder(prev => [...prev.filter(id => taskIds.includes(id)), ...newIds])
    }
  }, [tasks, manualOrder])

  const filteredAndSortedTasks = useMemo(() => {
    let filtered = searchTasks(tasks, searchQuery)
    if (filterTag) {
      filtered = filtered.filter((task) => task.tags.includes(filterTag))
    }
    return sortTasks(filtered, sortBy, manualOrder)
  }, [tasks, sortBy, filterTag, searchQuery, manualOrder])

  const handleDragStart = useCallback((taskId: string) => {
    setDraggedId(taskId)
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent, targetId: string) => {
    e.preventDefault()
    if (!draggedId || draggedId === targetId) return

    setManualOrder(prev => {
      const newOrder = prev.filter(id => id !== draggedId)
      const targetIndex = newOrder.indexOf(targetId)
      newOrder.splice(targetIndex, 0, draggedId)
      return newOrder
    })
  }, [draggedId])

  const handleDragEnd = useCallback(() => {
    setDraggedId(null)
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-zinc-500 dark:text-zinc-400">Loading tasks...</div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-100 px-4 py-3 text-red-700 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </div>
      )}

      <NotificationManager />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
        <h2 className="text-base font-semibold text-zinc-900 sm:text-lg dark:text-zinc-100">
          Your Tasks ({filteredAndSortedTasks.length !== tasks.length ? `${filteredAndSortedTasks.length}/${tasks.length}` : tasks.length})
        </h2>
        <div className="flex items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="flex-1 rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs text-zinc-700 focus:border-blue-500 focus:outline-none sm:flex-none sm:px-3 sm:py-2 sm:text-sm dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
          >
            <option value="priority">Sort by Priority</option>
            <option value="date">Sort by Due Date</option>
            <option value="created">Sort by Created</option>
            <option value="manual">Manual Order</option>
          </select>
          <ExportButton />
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 sm:px-4 sm:py-2 sm:text-sm"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="hidden sm:inline">New Task</span>
            <span className="sm:hidden">New</span>
          </button>
        </div>
      </div>

      <div className="relative">
        <svg
          className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search tasks..."
          className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-10 pr-4 text-sm text-zinc-900 placeholder-zinc-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder-zinc-400"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {allTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">Filter:</span>
          <button
            onClick={() => setFilterTag(null)}
            className={`rounded-full px-2 py-0.5 text-xs transition-colors sm:px-3 sm:py-1 sm:text-sm ${
              filterTag === null
                ? 'bg-blue-600 text-white'
                : 'bg-zinc-200 text-zinc-700 hover:bg-zinc-300 dark:bg-zinc-700 dark:text-zinc-300'
            }`}
          >
            All
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              onClick={() => setFilterTag(tag)}
              className={`rounded-full px-2 py-0.5 text-xs transition-colors sm:px-3 sm:py-1 sm:text-sm ${
                filterTag === tag
                  ? 'bg-blue-600 text-white'
                  : 'bg-zinc-200 text-zinc-700 hover:bg-zinc-300 dark:bg-zinc-700 dark:text-zinc-300'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {showForm && (
        <div className="rounded-lg border border-zinc-300 bg-white p-3 sm:p-4 dark:border-zinc-700 dark:bg-zinc-800">
          <TaskForm onClose={() => setShowForm(false)} />
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-zinc-500 dark:text-zinc-400">No tasks yet. Create your first task!</p>
        </div>
      ) : filteredAndSortedTasks.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-zinc-500 dark:text-zinc-400">
            {searchQuery
              ? `No tasks matching "${searchQuery}"`
              : `No tasks with tag "${filterTag}"`}
          </p>
          {(searchQuery || filterTag) && (
            <button
              onClick={() => {
                setSearchQuery('')
                setFilterTag(null)
              }}
              className="mt-2 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredAndSortedTasks.map((task) => (
            <div
              key={task.id}
              draggable={sortBy === 'manual'}
              onDragStart={() => handleDragStart(task.id)}
              onDragOver={(e) => handleDragOver(e, task.id)}
              onDragEnd={handleDragEnd}
              className={`${sortBy === 'manual' ? 'cursor-grab active:cursor-grabbing' : ''} ${draggedId === task.id ? 'opacity-50' : ''}`}
            >
              <TaskItem task={task} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
