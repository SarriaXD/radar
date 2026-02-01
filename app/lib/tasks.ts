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

export interface Task {
  id: string
  title: string
  description?: string
  completed: boolean
  priority: 'low' | 'medium' | 'high'
  dueDate?: Date | null
  tags: string[]
  notes?: string
  userId: string
  teamId?: string | null
  assigneeId?: string | null
  assigneeName?: string | null
  createdAt: Date
  updatedAt: Date
}

export interface TaskInput {
  title: string
  description?: string
  priority?: 'low' | 'medium' | 'high'
  dueDate?: Date | null
  tags?: string[]
  notes?: string
  teamId?: string | null
  assigneeId?: string | null
  assigneeName?: string | null
}

const TASKS_COLLECTION = 'tasks'

function taskFromDoc(doc: DocumentData & { id: string }): Task {
  const data = doc
  return {
    id: doc.id,
    title: data.title,
    description: data.description || '',
    completed: data.completed || false,
    priority: data.priority || 'medium',
    dueDate: data.dueDate?.toDate() || null,
    tags: data.tags || [],
    notes: data.notes || '',
    userId: data.userId,
    teamId: data.teamId || null,
    assigneeId: data.assigneeId || null,
    assigneeName: data.assigneeName || null,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  }
}

export function subscribeToUserTasks(
  userId: string,
  callback: (tasks: Task[]) => void,
  teamId?: string | null
): () => void {
  if (!db) {
    callback([])
    return () => {}
  }

  const tasksRef = collection(db, TASKS_COLLECTION)
  let q

  if (teamId) {
    // Subscribe to team tasks
    q = query(
      tasksRef,
      where('teamId', '==', teamId),
      orderBy('createdAt', 'desc')
    )
  } else {
    // Subscribe to personal tasks (no teamId or teamId is null)
    q = query(
      tasksRef,
      where('userId', '==', userId),
      where('teamId', '==', null),
      orderBy('createdAt', 'desc')
    )
  }

  const unsubscribe = onSnapshot(
    q,
    (snapshot: QuerySnapshot<DocumentData>) => {
      const tasks = snapshot.docs.map((doc) =>
        taskFromDoc({ ...doc.data(), id: doc.id })
      )
      callback(tasks)
    },
    (error) => {
      console.error('Error fetching tasks:', error)
      callback([])
    }
  )

  return unsubscribe
}

export async function createTask(userId: string, input: TaskInput): Promise<string> {
  if (!db) throw new Error('Database not initialized')

  const now = Timestamp.now()
  const taskData = {
    title: input.title,
    description: input.description || '',
    completed: false,
    priority: input.priority || 'medium',
    dueDate: input.dueDate ? Timestamp.fromDate(input.dueDate) : null,
    tags: input.tags || [],
    notes: input.notes || '',
    userId,
    teamId: input.teamId || null,
    assigneeId: input.assigneeId || null,
    assigneeName: input.assigneeName || null,
    createdAt: now,
    updatedAt: now,
  }

  const docRef = await addDoc(collection(db, TASKS_COLLECTION), taskData)
  return docRef.id
}

export async function updateTask(
  taskId: string,
  updates: Partial<Omit<Task, 'id' | 'userId' | 'createdAt'>>
): Promise<void> {
  if (!db) throw new Error('Database not initialized')

  const taskRef = doc(db, TASKS_COLLECTION, taskId)
  const updateData: Record<string, unknown> = {
    ...updates,
    updatedAt: Timestamp.now(),
  }

  if (updates.dueDate !== undefined) {
    updateData.dueDate = updates.dueDate
      ? Timestamp.fromDate(updates.dueDate)
      : null
  }

  await updateDoc(taskRef, updateData)
}

export async function deleteTask(taskId: string): Promise<void> {
  if (!db) throw new Error('Database not initialized')

  const taskRef = doc(db, TASKS_COLLECTION, taskId)
  await deleteDoc(taskRef)
}

export async function toggleTaskComplete(
  taskId: string,
  completed: boolean
): Promise<void> {
  await updateTask(taskId, { completed })
}
