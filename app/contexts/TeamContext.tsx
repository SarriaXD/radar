'use client'

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react'
import { useAuth } from './AuthContext'
import {
  Team,
  TeamMember,
  TeamInvite,
  TeamInput,
  InviteInput,
  TeamRole,
  subscribeToUserTeams,
  subscribeToTeamMembers,
  subscribeToUserInvites,
  createTeam,
  updateTeam,
  deleteTeam,
  inviteToTeam,
  acceptInvite,
  declineInvite,
  removeMember,
  updateMemberRole,
  canManageTeam,
  canDeleteTeam,
} from '../lib/teams'

interface TeamContextType {
  teams: Team[]
  currentTeam: Team | null
  teamMembers: TeamMember[]
  pendingInvites: TeamInvite[]
  loading: boolean
  userRole: TeamRole | null

  // Team operations
  setCurrentTeam: (team: Team | null) => void
  addTeam: (input: TeamInput) => Promise<string>
  editTeam: (teamId: string, updates: Partial<TeamInput>) => Promise<void>
  removeTeam: (teamId: string) => Promise<void>

  // Invite operations
  sendInvite: (input: InviteInput) => Promise<string>
  handleAcceptInvite: (inviteId: string) => Promise<void>
  handleDeclineInvite: (inviteId: string) => Promise<void>

  // Member operations
  removeMemberFromTeam: (memberId: string) => Promise<void>
  changeMemberRole: (memberId: string, role: TeamRole) => Promise<void>

  // Permission checks
  canManage: boolean
  canDelete: boolean
}

const TeamContext = createContext<TeamContextType | undefined>(undefined)

export function TeamProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [teams, setTeams] = useState<Team[]>([])
  const [currentTeam, setCurrentTeam] = useState<Team | null>(null)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [pendingInvites, setPendingInvites] = useState<TeamInvite[]>([])
  const [loading, setLoading] = useState(true)
  const [userRole, setUserRole] = useState<TeamRole | null>(null)

  // Subscribe to user's teams
  useEffect(() => {
    if (!user) {
      setTeams([])
      setCurrentTeam(null)
      setLoading(false)
      return
    }

    setLoading(true)
    const unsubscribe = subscribeToUserTeams(user.uid, (fetchedTeams) => {
      setTeams(fetchedTeams)
      // If current team was deleted, clear it
      if (currentTeam && !fetchedTeams.find((t) => t.id === currentTeam.id)) {
        setCurrentTeam(null)
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [user, currentTeam])

  // Subscribe to current team's members
  useEffect(() => {
    if (!currentTeam) {
      setTeamMembers([])
      setUserRole(null)
      return
    }

    const unsubscribe = subscribeToTeamMembers(currentTeam.id, (members) => {
      setTeamMembers(members)
      // Find current user's role
      const currentMember = members.find((m) => m.userId === user?.uid)
      setUserRole(currentMember?.role || null)
    })

    return () => unsubscribe()
  }, [currentTeam, user?.uid])

  // Subscribe to pending invites
  useEffect(() => {
    if (!user?.email) {
      setPendingInvites([])
      return
    }

    const unsubscribe = subscribeToUserInvites(user.email, (invites) => {
      setPendingInvites(invites)
    })

    return () => unsubscribe()
  }, [user?.email])

  // Team operations
  const addTeam = useCallback(
    async (input: TeamInput): Promise<string> => {
      if (!user) throw new Error('Must be logged in')
      return createTeam(
        user.uid,
        user.email || '',
        user.displayName || 'Unknown',
        user.photoURL || undefined,
        input
      )
    },
    [user]
  )

  const editTeam = useCallback(
    async (teamId: string, updates: Partial<TeamInput>): Promise<void> => {
      await updateTeam(teamId, updates)
    },
    []
  )

  const removeTeam = useCallback(async (teamId: string): Promise<void> => {
    await deleteTeam(teamId)
  }, [])

  // Invite operations
  const sendInvite = useCallback(
    async (input: InviteInput): Promise<string> => {
      if (!user || !currentTeam) throw new Error('Must be logged in and have a team selected')
      return inviteToTeam(
        currentTeam.id,
        currentTeam.name,
        user.uid,
        user.displayName || 'Unknown',
        input
      )
    },
    [user, currentTeam]
  )

  const handleAcceptInvite = useCallback(
    async (inviteId: string): Promise<void> => {
      if (!user) throw new Error('Must be logged in')
      await acceptInvite(
        inviteId,
        user.uid,
        user.email || '',
        user.displayName || 'Unknown',
        user.photoURL || undefined
      )
    },
    [user]
  )

  const handleDeclineInvite = useCallback(async (inviteId: string): Promise<void> => {
    await declineInvite(inviteId)
  }, [])

  // Member operations
  const removeMemberFromTeam = useCallback(async (memberId: string): Promise<void> => {
    await removeMember(memberId)
  }, [])

  const changeMemberRole = useCallback(
    async (memberId: string, role: TeamRole): Promise<void> => {
      await updateMemberRole(memberId, role)
    },
    []
  )

  const canManage = canManageTeam(userRole)
  const canDelete = canDeleteTeam(userRole)

  return (
    <TeamContext.Provider
      value={{
        teams,
        currentTeam,
        teamMembers,
        pendingInvites,
        loading,
        userRole,
        setCurrentTeam,
        addTeam,
        editTeam,
        removeTeam,
        sendInvite,
        handleAcceptInvite,
        handleDeclineInvite,
        removeMemberFromTeam,
        changeMemberRole,
        canManage,
        canDelete,
      }}
    >
      {children}
    </TeamContext.Provider>
  )
}

export function useTeam() {
  const context = useContext(TeamContext)
  if (context === undefined) {
    throw new Error('useTeam must be used within a TeamProvider')
  }
  return context
}
