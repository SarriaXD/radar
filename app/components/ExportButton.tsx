'use client'

import { useState } from 'react'
import { useTasks } from '../contexts/TasksContext'
import { Task } from '../lib/tasks'

type ExportFormat = 'json' | 'csv'

function stripHtml(html: string): string {
  const div = document.createElement('div')
  div.innerHTML = html
  return div.textContent || div.innerText || ''
}

function formatDate(date: Date | null | undefined): string {
  if (!date) return ''
  return date.toISOString().split('T')[0]
}

function exportToJson(tasks: Task[]): string {
  const exportData = tasks.map((task) => ({
    title: task.title,
    description: task.description || '',
    completed: task.completed,
    priority: task.priority,
    dueDate: formatDate(task.dueDate),
    tags: task.tags,
    notes: task.notes ? stripHtml(task.notes) : '',
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  }))
  return JSON.stringify(exportData, null, 2)
}

function escapeCsvField(field: string): string {
  if (field.includes(',') || field.includes('"') || field.includes('\n')) {
    return `"${field.replace(/"/g, '""')}"`
  }
  return field
}

function exportToCsv(tasks: Task[]): string {
  const headers = [
    'Title',
    'Description',
    'Completed',
    'Priority',
    'Due Date',
    'Tags',
    'Notes',
    'Created At',
    'Updated At',
  ]

  const rows = tasks.map((task) => [
    escapeCsvField(task.title),
    escapeCsvField(task.description || ''),
    task.completed ? 'Yes' : 'No',
    task.priority,
    formatDate(task.dueDate),
    escapeCsvField(task.tags.join(', ')),
    escapeCsvField(task.notes ? stripHtml(task.notes) : ''),
    task.createdAt.toISOString(),
    task.updatedAt.toISOString(),
  ])

  return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n')
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export default function ExportButton() {
  const { tasks } = useTasks()
  const [showMenu, setShowMenu] = useState(false)

  const handleExport = (format: ExportFormat) => {
    const timestamp = new Date().toISOString().split('T')[0]

    if (format === 'json') {
      const content = exportToJson(tasks)
      downloadFile(content, `radar-tasks-${timestamp}.json`, 'application/json')
    } else {
      const content = exportToCsv(tasks)
      downloadFile(content, `radar-tasks-${timestamp}.csv`, 'text/csv')
    }

    setShowMenu(false)
  }

  if (tasks.length === 0) {
    return null
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs text-zinc-700 transition-colors hover:bg-zinc-100 sm:px-3 sm:py-2 sm:text-sm dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
        title="Export tasks"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        <span className="hidden sm:inline">Export</span>
      </button>

      {showMenu && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
          <div className="absolute right-0 top-full z-20 mt-1 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
            <button
              onClick={() => handleExport('json')}
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-700"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export as JSON
            </button>
            <button
              onClick={() => handleExport('csv')}
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-700"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Export as CSV
            </button>
          </div>
        </>
      )}
    </div>
  )
}
