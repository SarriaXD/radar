'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useTasks } from '../../contexts/TasksContext'
import { useNotes } from '../../contexts/NotesContext'
import { useAuth } from '../../contexts/AuthContext'
import { Task } from '../../lib/tasks'
import RichTextEditor from '../../components/RichTextEditor'
import LoginButton from '../../components/LoginButton'
import ThemeToggle from '../../components/ThemeToggle'
import TeamPanel from '../../components/TeamPanel'

const priorityColors = {
  low: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
  high: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
}

export default function TaskDetailPage() {
  const params = useParams()
  const router = useRouter()
  const taskId = params.id as string

  const { user, loading: authLoading } = useAuth()
  const { tasks, loading: tasksLoading, toggleComplete, removeTask } = useTasks()
  const { notes, loading: notesLoading, setCurrentTaskId, addNote, editNote, removeNote } = useNotes()

  const [newNoteContent, setNewNoteContent] = useState('')
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null)
  const [editingContent, setEditingContent] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const task = tasks.find((t) => t.id === taskId)

  useEffect(() => {
    if (taskId) {
      setCurrentTaskId(taskId)
    }
    return () => setCurrentTaskId(null)
  }, [taskId, setCurrentTaskId])

  const handleToggle = async () => {
    if (task) {
      await toggleComplete(task.id, !task.completed)
    }
  }

  const handleDelete = async () => {
    if (task && confirm('Are you sure you want to delete this task?')) {
      await removeTask(task.id)
      router.push('/')
    }
  }

  const handleAddNote = async () => {
    if (!newNoteContent.trim()) return

    setIsSubmitting(true)
    try {
      await addNote({ content: newNoteContent })
      setNewNoteContent('')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleStartEdit = (noteId: string, content: string) => {
    setEditingNoteId(noteId)
    setEditingContent(content)
  }

  const handleSaveEdit = async () => {
    if (!editingNoteId || !editingContent.trim()) return

    setIsSubmitting(true)
    try {
      await editNote(editingNoteId, { content: editingContent })
      setEditingNoteId(null)
      setEditingContent('')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelEdit = () => {
    setEditingNoteId(null)
    setEditingContent('')
  }

  const handleDeleteNote = async (noteId: string) => {
    if (confirm('Are you sure you want to delete this note?')) {
      await removeNote(noteId)
    }
  }

  if (authLoading || tasksLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-950">
        <header className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 sm:px-6 sm:py-4 dark:border-zinc-800">
          <Link href="/" className="text-lg font-semibold text-zinc-900 sm:text-xl dark:text-zinc-100 hover:opacity-80">
            Radar
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <LoginButton />
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center">
          <div className="text-zinc-500 dark:text-zinc-400">Loading...</div>
        </main>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-950">
        <header className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 sm:px-6 sm:py-4 dark:border-zinc-800">
          <Link href="/" className="text-lg font-semibold text-zinc-900 sm:text-xl dark:text-zinc-100 hover:opacity-80">
            Radar
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <LoginButton />
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <p className="text-zinc-500 dark:text-zinc-400">Please log in to view task details</p>
            <LoginButton />
          </div>
        </main>
      </div>
    )
  }

  if (!task) {
    return (
      <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-950">
        <header className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 sm:px-6 sm:py-4 dark:border-zinc-800">
          <Link href="/" className="text-lg font-semibold text-zinc-900 sm:text-xl dark:text-zinc-100 hover:opacity-80">
            Radar
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            {user && <TeamPanel />}
            <ThemeToggle />
            <LoginButton />
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <p className="text-zinc-500 dark:text-zinc-400">Task not found</p>
            <Link href="/" className="mt-4 inline-block text-blue-600 hover:text-blue-700 dark:text-blue-400">
              Back to tasks
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-950">
      <header className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 sm:px-6 sm:py-4 dark:border-zinc-800">
        <Link href="/" className="text-lg font-semibold text-zinc-900 sm:text-xl dark:text-zinc-100 hover:opacity-80">
          Radar
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          {user && <TeamPanel />}
          <ThemeToggle />
          <LoginButton />
        </div>
      </header>

      <main className="flex flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto w-full max-w-2xl">
          {/* Back Button */}
          <Link
            href="/"
            className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to tasks
          </Link>

          {/* Task Header */}
          <div className="rounded-lg border border-zinc-300 bg-white p-4 sm:p-6 dark:border-zinc-700 dark:bg-zinc-800">
            <div className="flex items-start gap-3">
              <button
                onClick={handleToggle}
                className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 transition-colors ${
                  task.completed
                    ? 'border-green-500 bg-green-500 text-white'
                    : 'border-zinc-400 hover:border-zinc-500 dark:border-zinc-500'
                }`}
              >
                {task.completed && (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>

              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-2 flex-wrap">
                  <h1
                    className={`text-xl font-semibold sm:text-2xl ${
                      task.completed
                        ? 'text-zinc-500 line-through dark:text-zinc-400'
                        : 'text-zinc-900 dark:text-zinc-100'
                    }`}
                  >
                    {task.title}
                  </h1>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${priorityColors[task.priority]}`}>
                    {task.priority}
                  </span>
                </div>

                {task.description && (
                  <p className="mt-2 text-sm text-zinc-600 sm:text-base dark:text-zinc-400">{task.description}</p>
                )}

                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                  {task.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {task.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-zinc-200 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  {task.dueDate && (
                    <span className="text-zinc-500 dark:text-zinc-400">Due: {task.dueDate.toLocaleDateString()}</span>
                  )}
                  {task.assigneeName && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-xs text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                        />
                      </svg>
                      {task.assigneeName}
                    </span>
                  )}
                </div>
              </div>

              <button
                onClick={handleDelete}
                className="shrink-0 rounded p-2 text-zinc-500 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900 dark:hover:text-red-400"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Notes Section */}
          <div className="mt-6 rounded-lg border border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-800">
            <div className="border-b border-zinc-200 px-4 py-3 sm:px-6 dark:border-zinc-700">
              <h2 className="font-medium text-zinc-900 dark:text-zinc-100">Notes ({notes.length})</h2>
            </div>

            {/* Notes List */}
            <div className="p-4 sm:p-6">
              {notesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-blue-600" />
                </div>
              ) : notes.length === 0 ? (
                <p className="py-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  No notes yet. Add your first note below.
                </p>
              ) : (
                <div className="space-y-3">
                  {notes.map((note) => (
                    <div
                      key={note.id}
                      className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-700 dark:bg-zinc-900"
                    >
                      {editingNoteId === note.id ? (
                        <div className="space-y-2">
                          <RichTextEditor value={editingContent} onChange={setEditingContent} placeholder="Edit note..." />
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={handleCancelEdit}
                              className="rounded px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:bg-zinc-700"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={handleSaveEdit}
                              disabled={isSubmitting}
                              className="rounded bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div
                            className="text-sm text-zinc-700 dark:text-zinc-300 [&_ul]:ml-4 [&_ul]:list-disc [&_ol]:ml-4 [&_ol]:list-decimal [&_a]:text-blue-600 [&_a]:underline dark:[&_a]:text-blue-400"
                            dangerouslySetInnerHTML={{ __html: note.content }}
                          />
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-xs text-zinc-400">{note.createdAt.toLocaleString()}</span>
                            {user?.uid === note.userId && (
                              <div className="flex gap-1">
                                <button
                                  onClick={() => handleStartEdit(note.id, note.content)}
                                  className="rounded p-1 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-300"
                                >
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                    />
                                  </svg>
                                </button>
                                <button
                                  onClick={() => handleDeleteNote(note.id)}
                                  className="rounded p-1 text-zinc-500 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900 dark:hover:text-red-400"
                                >
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                    />
                                  </svg>
                                </button>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add Note Form */}
            <div className="border-t border-zinc-200 p-4 sm:p-6 dark:border-zinc-700">
              <RichTextEditor value={newNoteContent} onChange={setNewNoteContent} placeholder="Add a note..." />
              <div className="mt-2 flex justify-end">
                <button
                  onClick={handleAddNote}
                  disabled={isSubmitting || !newNoteContent.trim()}
                  className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Add Note
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-zinc-200 px-4 py-3 text-center text-xs text-zinc-500 sm:px-6 sm:py-4 sm:text-sm dark:border-zinc-800 dark:text-zinc-400">
        Radar Task Manager
      </footer>
    </div>
  )
}
