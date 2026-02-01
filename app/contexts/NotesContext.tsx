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
import {
  Note,
  NoteInput,
  subscribeToTaskNotes,
  createNote,
  updateNote,
  deleteNote,
} from '../lib/notes'

interface NotesContextType {
  notes: Note[]
  loading: boolean
  error: string | null
  currentTaskId: string | null
  setCurrentTaskId: (taskId: string | null) => void
  addNote: (input: NoteInput) => Promise<string | null>
  editNote: (noteId: string, updates: Partial<NoteInput>) => Promise<void>
  removeNote: (noteId: string) => Promise<void>
}

const NotesContext = createContext<NotesContextType | undefined>(undefined)

export function NotesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentTaskId, setCurrentTaskId] = useState<string | null>(null)

  useEffect(() => {
    if (!currentTaskId) {
      setNotes([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    const unsubscribe = subscribeToTaskNotes(currentTaskId, (fetchedNotes) => {
      setNotes(fetchedNotes)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [currentTaskId])

  const addNote = useCallback(
    async (input: NoteInput): Promise<string | null> => {
      if (!user) {
        setError('Must be logged in to create notes')
        return null
      }

      if (!currentTaskId) {
        setError('No task selected')
        return null
      }

      try {
        setError(null)
        const noteId = await createNote(currentTaskId, user.uid, input)
        return noteId
      } catch (err) {
        console.error('Error creating note:', err)
        setError('Failed to create note')
        return null
      }
    },
    [user, currentTaskId]
  )

  const editNote = useCallback(
    async (noteId: string, updates: Partial<NoteInput>): Promise<void> => {
      if (!user) {
        setError('Must be logged in to edit notes')
        return
      }

      try {
        setError(null)
        await updateNote(noteId, updates)
      } catch (err) {
        console.error('Error updating note:', err)
        setError('Failed to update note')
      }
    },
    [user]
  )

  const removeNote = useCallback(
    async (noteId: string): Promise<void> => {
      if (!user) {
        setError('Must be logged in to delete notes')
        return
      }

      try {
        setError(null)
        await deleteNote(noteId)
      } catch (err) {
        console.error('Error deleting note:', err)
        setError('Failed to delete note')
      }
    },
    [user]
  )

  return (
    <NotesContext.Provider
      value={{
        notes,
        loading,
        error,
        currentTaskId,
        setCurrentTaskId,
        addNote,
        editNote,
        removeNote,
      }}
    >
      {children}
    </NotesContext.Provider>
  )
}

export function useNotes() {
  const context = useContext(NotesContext)
  if (context === undefined) {
    throw new Error('useNotes must be used within a NotesProvider')
  }
  return context
}
