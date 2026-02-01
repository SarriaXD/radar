import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp,
  DocumentData,
  QuerySnapshot,
} from 'firebase/firestore'
import { db } from './firebase'

export interface Note {
  id: string
  taskId: string
  content: string
  userId: string
  createdAt: Date
  updatedAt: Date
}

export interface NoteInput {
  content: string
}

const NOTES_COLLECTION = 'notes'

function noteFromDoc(doc: DocumentData & { id: string }): Note {
  const data = doc
  return {
    id: doc.id,
    taskId: data.taskId,
    content: data.content || '',
    userId: data.userId,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  }
}

export function subscribeToTaskNotes(
  taskId: string,
  callback: (notes: Note[]) => void
): () => void {
  if (!db) {
    callback([])
    return () => {}
  }

  const notesRef = collection(db, NOTES_COLLECTION)
  const q = query(
    notesRef,
    where('taskId', '==', taskId),
    orderBy('createdAt', 'desc')
  )

  const unsubscribe = onSnapshot(
    q,
    (snapshot: QuerySnapshot<DocumentData>) => {
      const notes = snapshot.docs.map((doc) =>
        noteFromDoc({ ...doc.data(), id: doc.id })
      )
      callback(notes)
    },
    (error) => {
      console.error('Error fetching notes:', error)
      callback([])
    }
  )

  return unsubscribe
}

export async function createNote(
  taskId: string,
  userId: string,
  input: NoteInput
): Promise<string> {
  if (!db) throw new Error('Database not initialized')

  const now = Timestamp.now()
  const noteData = {
    taskId,
    content: input.content,
    userId,
    createdAt: now,
    updatedAt: now,
  }

  const docRef = await addDoc(collection(db, NOTES_COLLECTION), noteData)
  return docRef.id
}

export async function updateNote(
  noteId: string,
  updates: Partial<Pick<Note, 'content'>>
): Promise<void> {
  if (!db) throw new Error('Database not initialized')

  const noteRef = doc(db, NOTES_COLLECTION, noteId)
  await updateDoc(noteRef, {
    ...updates,
    updatedAt: Timestamp.now(),
  })
}

export async function deleteNote(noteId: string): Promise<void> {
  if (!db) throw new Error('Database not initialized')

  const noteRef = doc(db, NOTES_COLLECTION, noteId)
  await deleteDoc(noteRef)
}

export async function deleteTaskNotes(taskId: string): Promise<void> {
  if (!db) throw new Error('Database not initialized')

  // Note: This is a simple implementation. For production,
  // consider using batch delete or Cloud Functions
  const notesRef = collection(db, NOTES_COLLECTION)
  const q = query(notesRef, where('taskId', '==', taskId))

  const unsubscribe = onSnapshot(q, async (snapshot) => {
    for (const doc of snapshot.docs) {
      await deleteDoc(doc.ref)
    }
    unsubscribe()
  })
}
