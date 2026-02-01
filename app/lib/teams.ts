import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  Timestamp,
  DocumentData,
  QuerySnapshot,
  getDoc,
  getDocs,
  writeBatch,
} from 'firebase/firestore'
import { db } from './firebase'

export type TeamRole = 'owner' | 'admin' | 'member'

export interface Team {
  id: string
  name: string
  description?: string
  ownerId: string
  createdAt: Date
  updatedAt: Date
}

export interface TeamMember {
  id: string
  teamId: string
  userId: string
  userEmail: string
  userName: string
  userPhoto?: string
  role: TeamRole
  joinedAt: Date
}

export interface TeamInvite {
  id: string
  teamId: string
  teamName: string
  invitedEmail: string
  invitedBy: string
  invitedByName: string
  role: TeamRole
  status: 'pending' | 'accepted' | 'declined'
  createdAt: Date
  expiresAt: Date
}

export interface TeamInput {
  name: string
  description?: string
}

export interface InviteInput {
  email: string
  role?: TeamRole
}

const TEAMS_COLLECTION = 'teams'
const TEAM_MEMBERS_COLLECTION = 'teamMembers'
const TEAM_INVITES_COLLECTION = 'teamInvites'

function teamFromDoc(doc: DocumentData & { id: string }): Team {
  const data = doc
  return {
    id: doc.id,
    name: data.name,
    description: data.description || '',
    ownerId: data.ownerId,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  }
}

function teamMemberFromDoc(doc: DocumentData & { id: string }): TeamMember {
  const data = doc
  return {
    id: doc.id,
    teamId: data.teamId,
    userId: data.userId,
    userEmail: data.userEmail,
    userName: data.userName,
    userPhoto: data.userPhoto || undefined,
    role: data.role || 'member',
    joinedAt: data.joinedAt?.toDate() || new Date(),
  }
}

function teamInviteFromDoc(doc: DocumentData & { id: string }): TeamInvite {
  const data = doc
  return {
    id: doc.id,
    teamId: data.teamId,
    teamName: data.teamName,
    invitedEmail: data.invitedEmail,
    invitedBy: data.invitedBy,
    invitedByName: data.invitedByName,
    role: data.role || 'member',
    status: data.status || 'pending',
    createdAt: data.createdAt?.toDate() || new Date(),
    expiresAt: data.expiresAt?.toDate() || new Date(),
  }
}

// Subscribe to teams the user is a member of
export function subscribeToUserTeams(
  userId: string,
  callback: (teams: Team[]) => void
): () => void {
  if (!db) {
    callback([])
    return () => {}
  }

  // First, get all team memberships for this user
  const membersRef = collection(db, TEAM_MEMBERS_COLLECTION)
  const memberQuery = query(membersRef, where('userId', '==', userId))

  const unsubscribe = onSnapshot(
    memberQuery,
    async (snapshot: QuerySnapshot<DocumentData>) => {
      const teamIds = snapshot.docs.map((doc) => doc.data().teamId)

      if (teamIds.length === 0) {
        callback([])
        return
      }

      // Get all teams for these memberships
      const teams: Team[] = []
      for (const teamId of teamIds) {
        const teamDoc = await getDoc(doc(db!, TEAMS_COLLECTION, teamId))
        if (teamDoc.exists()) {
          teams.push(teamFromDoc({ ...teamDoc.data(), id: teamDoc.id }))
        }
      }

      callback(teams)
    },
    (error) => {
      console.error('Error fetching teams:', error)
      callback([])
    }
  )

  return unsubscribe
}

// Subscribe to team members
export function subscribeToTeamMembers(
  teamId: string,
  callback: (members: TeamMember[]) => void
): () => void {
  if (!db) {
    callback([])
    return () => {}
  }

  const membersRef = collection(db, TEAM_MEMBERS_COLLECTION)
  const q = query(membersRef, where('teamId', '==', teamId))

  const unsubscribe = onSnapshot(
    q,
    (snapshot: QuerySnapshot<DocumentData>) => {
      const members = snapshot.docs.map((doc) =>
        teamMemberFromDoc({ ...doc.data(), id: doc.id })
      )
      callback(members)
    },
    (error) => {
      console.error('Error fetching team members:', error)
      callback([])
    }
  )

  return unsubscribe
}

// Subscribe to pending invites for a user
export function subscribeToUserInvites(
  userEmail: string,
  callback: (invites: TeamInvite[]) => void
): () => void {
  if (!db) {
    callback([])
    return () => {}
  }

  const invitesRef = collection(db, TEAM_INVITES_COLLECTION)
  const q = query(
    invitesRef,
    where('invitedEmail', '==', userEmail),
    where('status', '==', 'pending')
  )

  const unsubscribe = onSnapshot(
    q,
    (snapshot: QuerySnapshot<DocumentData>) => {
      const invites = snapshot.docs.map((doc) =>
        teamInviteFromDoc({ ...doc.data(), id: doc.id })
      )
      // Filter out expired invites
      const validInvites = invites.filter(invite => invite.expiresAt > new Date())
      callback(validInvites)
    },
    (error) => {
      console.error('Error fetching invites:', error)
      callback([])
    }
  )

  return unsubscribe
}

// Create a new team
export async function createTeam(
  userId: string,
  userEmail: string,
  userName: string,
  userPhoto: string | undefined,
  input: TeamInput
): Promise<string> {
  if (!db) throw new Error('Database not initialized')

  const now = Timestamp.now()

  // Create the team
  const teamData = {
    name: input.name,
    description: input.description || '',
    ownerId: userId,
    createdAt: now,
    updatedAt: now,
  }

  const teamRef = await addDoc(collection(db, TEAMS_COLLECTION), teamData)

  // Add the creator as owner member
  const memberData = {
    teamId: teamRef.id,
    userId,
    userEmail,
    userName,
    userPhoto: userPhoto || null,
    role: 'owner' as TeamRole,
    joinedAt: now,
  }

  await addDoc(collection(db, TEAM_MEMBERS_COLLECTION), memberData)

  return teamRef.id
}

// Update a team
export async function updateTeam(
  teamId: string,
  updates: Partial<TeamInput>
): Promise<void> {
  if (!db) throw new Error('Database not initialized')

  const teamRef = doc(db, TEAMS_COLLECTION, teamId)
  await updateDoc(teamRef, {
    ...updates,
    updatedAt: Timestamp.now(),
  })
}

// Delete a team and all its members
export async function deleteTeam(teamId: string): Promise<void> {
  if (!db) throw new Error('Database not initialized')

  const batch = writeBatch(db)

  // Delete all team members
  const membersRef = collection(db, TEAM_MEMBERS_COLLECTION)
  const membersQuery = query(membersRef, where('teamId', '==', teamId))
  const membersSnapshot = await getDocs(membersQuery)
  membersSnapshot.docs.forEach((memberDoc) => {
    batch.delete(memberDoc.ref)
  })

  // Delete all pending invites
  const invitesRef = collection(db, TEAM_INVITES_COLLECTION)
  const invitesQuery = query(invitesRef, where('teamId', '==', teamId))
  const invitesSnapshot = await getDocs(invitesQuery)
  invitesSnapshot.docs.forEach((inviteDoc) => {
    batch.delete(inviteDoc.ref)
  })

  // Delete the team
  const teamRef = doc(db, TEAMS_COLLECTION, teamId)
  batch.delete(teamRef)

  await batch.commit()
}

// Invite a user to a team
export async function inviteToTeam(
  teamId: string,
  teamName: string,
  inviterId: string,
  inviterName: string,
  input: InviteInput
): Promise<string> {
  if (!db) throw new Error('Database not initialized')

  // Check if already a member
  const membersRef = collection(db, TEAM_MEMBERS_COLLECTION)
  const existingMemberQuery = query(
    membersRef,
    where('teamId', '==', teamId),
    where('userEmail', '==', input.email)
  )
  const existingMembers = await getDocs(existingMemberQuery)
  if (!existingMembers.empty) {
    throw new Error('User is already a member of this team')
  }

  // Check if already invited
  const invitesRef = collection(db, TEAM_INVITES_COLLECTION)
  const existingInviteQuery = query(
    invitesRef,
    where('teamId', '==', teamId),
    where('invitedEmail', '==', input.email),
    where('status', '==', 'pending')
  )
  const existingInvites = await getDocs(existingInviteQuery)
  if (!existingInvites.empty) {
    throw new Error('User already has a pending invite')
  }

  const now = Timestamp.now()
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + 7) // Invite expires in 7 days

  const inviteData = {
    teamId,
    teamName,
    invitedEmail: input.email.toLowerCase(),
    invitedBy: inviterId,
    invitedByName: inviterName,
    role: input.role || 'member',
    status: 'pending',
    createdAt: now,
    expiresAt: Timestamp.fromDate(expiresAt),
  }

  const inviteRef = await addDoc(invitesRef, inviteData)
  return inviteRef.id
}

// Accept an invite
export async function acceptInvite(
  inviteId: string,
  userId: string,
  userEmail: string,
  userName: string,
  userPhoto: string | undefined
): Promise<void> {
  if (!db) throw new Error('Database not initialized')

  const inviteRef = doc(db, TEAM_INVITES_COLLECTION, inviteId)
  const inviteDoc = await getDoc(inviteRef)

  if (!inviteDoc.exists()) {
    throw new Error('Invite not found')
  }

  const invite = teamInviteFromDoc({ ...inviteDoc.data(), id: inviteDoc.id })

  if (invite.status !== 'pending') {
    throw new Error('Invite is no longer valid')
  }

  if (invite.expiresAt < new Date()) {
    throw new Error('Invite has expired')
  }

  const batch = writeBatch(db)

  // Update invite status
  batch.update(inviteRef, { status: 'accepted' })

  // Add user as team member
  const memberData = {
    teamId: invite.teamId,
    userId,
    userEmail,
    userName,
    userPhoto: userPhoto || null,
    role: invite.role,
    joinedAt: Timestamp.now(),
  }

  const memberRef = doc(collection(db, TEAM_MEMBERS_COLLECTION))
  batch.set(memberRef, memberData)

  await batch.commit()
}

// Decline an invite
export async function declineInvite(inviteId: string): Promise<void> {
  if (!db) throw new Error('Database not initialized')

  const inviteRef = doc(db, TEAM_INVITES_COLLECTION, inviteId)
  await updateDoc(inviteRef, { status: 'declined' })
}

// Remove a member from a team
export async function removeMember(memberId: string): Promise<void> {
  if (!db) throw new Error('Database not initialized')

  const memberRef = doc(db, TEAM_MEMBERS_COLLECTION, memberId)
  await deleteDoc(memberRef)
}

// Update member role
export async function updateMemberRole(
  memberId: string,
  role: TeamRole
): Promise<void> {
  if (!db) throw new Error('Database not initialized')

  const memberRef = doc(db, TEAM_MEMBERS_COLLECTION, memberId)
  await updateDoc(memberRef, { role })
}

// Get user's role in a team
export async function getUserTeamRole(
  teamId: string,
  userId: string
): Promise<TeamRole | null> {
  if (!db) return null

  const membersRef = collection(db, TEAM_MEMBERS_COLLECTION)
  const q = query(
    membersRef,
    where('teamId', '==', teamId),
    where('userId', '==', userId)
  )

  const snapshot = await getDocs(q)
  if (snapshot.empty) return null

  return snapshot.docs[0].data().role as TeamRole
}

// Check if user can manage team (owner or admin)
export function canManageTeam(role: TeamRole | null): boolean {
  return role === 'owner' || role === 'admin'
}

// Check if user can delete team (owner only)
export function canDeleteTeam(role: TeamRole | null): boolean {
  return role === 'owner'
}
