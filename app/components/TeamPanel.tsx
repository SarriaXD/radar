'use client'

import { useState } from 'react'
import { useTeam } from '../contexts/TeamContext'
import { useAuth } from '../contexts/AuthContext'
import { Team, TeamRole } from '../lib/teams'

type PanelView = 'list' | 'create' | 'members' | 'invite'

export default function TeamPanel() {
  const { user } = useAuth()
  const {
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
  } = useTeam()

  const [isOpen, setIsOpen] = useState(false)
  const [view, setView] = useState<PanelView>('list')
  const [newTeamName, setNewTeamName] = useState('')
  const [newTeamDesc, setNewTeamDesc] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<TeamRole>('member')
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  if (!user) return null

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTeamName.trim()) return

    try {
      setError(null)
      await addTeam({ name: newTeamName.trim(), description: newTeamDesc.trim() })
      setNewTeamName('')
      setNewTeamDesc('')
      setView('list')
      setSuccessMessage('Team created successfully!')
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create team')
    }
  }

  const handleSelectTeam = (team: Team | null) => {
    setCurrentTeam(team)
    setView('list')
  }

  const handleDeleteTeam = async (teamId: string) => {
    if (!confirm('Are you sure you want to delete this team? This cannot be undone.')) return

    try {
      setError(null)
      await removeTeam(teamId)
      if (currentTeam?.id === teamId) {
        setCurrentTeam(null)
      }
      setSuccessMessage('Team deleted successfully!')
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete team')
    }
  }

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteEmail.trim()) return

    try {
      setError(null)
      await sendInvite({ email: inviteEmail.trim().toLowerCase(), role: inviteRole })
      setInviteEmail('')
      setInviteRole('member')
      setSuccessMessage('Invitation sent!')
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send invite')
    }
  }

  const handleAccept = async (inviteId: string) => {
    try {
      setError(null)
      await handleAcceptInvite(inviteId)
      setSuccessMessage('Joined team successfully!')
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to accept invite')
    }
  }

  const handleDecline = async (inviteId: string) => {
    try {
      setError(null)
      await handleDeclineInvite(inviteId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to decline invite')
    }
  }

  const handleRemoveMember = async (memberId: string, memberName: string) => {
    if (!confirm(`Remove ${memberName} from the team?`)) return

    try {
      setError(null)
      await removeMemberFromTeam(memberId)
      setSuccessMessage('Member removed!')
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove member')
    }
  }

  const handleRoleChange = async (memberId: string, newRole: TeamRole) => {
    try {
      setError(null)
      await changeMemberRole(memberId, newRole)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role')
    }
  }

  const getRoleBadgeColor = (role: TeamRole) => {
    switch (role) {
      case 'owner':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
      case 'admin':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      default:
        return 'bg-zinc-100 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-200'
    }
  }

  return (
    <div className="relative">
      {/* Team Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
        {currentTeam ? currentTeam.name : 'Personal'}
        {pendingInvites.length > 0 && (
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white">
            {pendingInvites.length}
          </span>
        )}
        <svg className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />

          {/* Panel */}
          <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-lg border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
            {/* Messages */}
            {error && (
              <div className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600 dark:border-red-800 dark:bg-red-900/30 dark:text-red-400">
                {error}
              </div>
            )}
            {successMessage && (
              <div className="border-b border-green-200 bg-green-50 px-4 py-2 text-sm text-green-600 dark:border-green-800 dark:bg-green-900/30 dark:text-green-400">
                {successMessage}
              </div>
            )}

            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-700">
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                {view === 'list' && 'Teams'}
                {view === 'create' && 'Create Team'}
                {view === 'members' && (currentTeam?.name || 'Members')}
                {view === 'invite' && 'Invite Member'}
              </h3>
              {view !== 'list' && (
                <button
                  onClick={() => setView('list')}
                  className="text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
                >
                  Back
                </button>
              )}
            </div>

            {/* Content */}
            <div className="max-h-96 overflow-y-auto p-4">
              {loading ? (
                <div className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  Loading...
                </div>
              ) : view === 'list' ? (
                <div className="space-y-4">
                  {/* Pending Invites */}
                  {pendingInvites.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-xs font-semibold uppercase text-zinc-500 dark:text-zinc-400">
                        Pending Invitations
                      </h4>
                      <div className="space-y-2">
                        {pendingInvites.map((invite) => (
                          <div
                            key={invite.id}
                            className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 dark:border-yellow-800 dark:bg-yellow-900/20"
                          >
                            <div className="mb-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              {invite.teamName}
                            </div>
                            <div className="mb-2 text-xs text-zinc-500 dark:text-zinc-400">
                              Invited by {invite.invitedByName} as {invite.role}
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleAccept(invite.id)}
                                className="flex-1 rounded bg-green-600 px-3 py-1 text-xs font-medium text-white hover:bg-green-700"
                              >
                                Accept
                              </button>
                              <button
                                onClick={() => handleDecline(invite.id)}
                                className="flex-1 rounded border border-zinc-300 px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-700"
                              >
                                Decline
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Personal Tasks Option */}
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase text-zinc-500 dark:text-zinc-400">
                      Workspace
                    </h4>
                    <button
                      onClick={() => handleSelectTeam(null)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${
                        !currentTeam
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                          : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-700'
                      }`}
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-200 text-zinc-600 dark:bg-zinc-600 dark:text-zinc-300">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </span>
                      <span>Personal Tasks</span>
                    </button>
                  </div>

                  {/* Teams List */}
                  {teams.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-xs font-semibold uppercase text-zinc-500 dark:text-zinc-400">
                        Teams
                      </h4>
                      <div className="space-y-1">
                        {teams.map((team) => (
                          <div
                            key={team.id}
                            className={`group flex items-center gap-3 rounded-lg px-3 py-2 ${
                              currentTeam?.id === team.id
                                ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-700'
                            }`}
                          >
                            <button
                              onClick={() => handleSelectTeam(team)}
                              className="flex flex-1 items-center gap-3 text-left text-sm"
                            >
                              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-200 text-blue-600 dark:bg-blue-800 dark:text-blue-300">
                                {team.name.charAt(0).toUpperCase()}
                              </span>
                              <span className="flex-1 truncate">{team.name}</span>
                            </button>
                            {currentTeam?.id === team.id && (
                              <button
                                onClick={() => setView('members')}
                                className="rounded p-1 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-600 dark:hover:text-zinc-200"
                                title="View members"
                              >
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                                </svg>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Create Team Button */}
                  <button
                    onClick={() => setView('create')}
                    className="flex w-full items-center gap-2 rounded-lg border border-dashed border-zinc-300 px-3 py-2 text-sm text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 dark:border-zinc-600 dark:text-zinc-400 dark:hover:border-zinc-500 dark:hover:text-zinc-300"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Create New Team
                  </button>
                </div>
              ) : view === 'create' ? (
                <form onSubmit={handleCreateTeam} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Team Name
                    </label>
                    <input
                      type="text"
                      value={newTeamName}
                      onChange={(e) => setNewTeamName(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100"
                      placeholder="e.g., Product Team"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Description (optional)
                    </label>
                    <textarea
                      value={newTeamDesc}
                      onChange={(e) => setNewTeamDesc(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100"
                      placeholder="What is this team for?"
                      rows={3}
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Create Team
                  </button>
                </form>
              ) : view === 'members' ? (
                <div className="space-y-4">
                  {/* Team Description */}
                  {currentTeam?.description && (
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      {currentTeam.description}
                    </p>
                  )}

                  {/* Members List */}
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase text-zinc-500 dark:text-zinc-400">
                      Members ({teamMembers.length})
                    </h4>
                    <div className="space-y-2">
                      {teamMembers.map((member) => (
                        <div
                          key={member.id}
                          className="flex items-center gap-3 rounded-lg bg-zinc-50 p-2 dark:bg-zinc-700/50"
                        >
                          {member.userPhoto ? (
                            <img
                              src={member.userPhoto}
                              alt={member.userName}
                              className="h-8 w-8 rounded-full"
                            />
                          ) : (
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-300 text-zinc-600 dark:bg-zinc-600 dark:text-zinc-300">
                              {member.userName.charAt(0).toUpperCase()}
                            </span>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              {member.userName}
                              {member.userId === user?.uid && ' (You)'}
                            </div>
                            <div className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                              {member.userEmail}
                            </div>
                          </div>
                          <span className={`rounded px-2 py-0.5 text-xs font-medium ${getRoleBadgeColor(member.role)}`}>
                            {member.role}
                          </span>
                          {canManage && member.userId !== user?.uid && member.role !== 'owner' && (
                            <div className="flex items-center gap-1">
                              <select
                                value={member.role}
                                onChange={(e) => handleRoleChange(member.id, e.target.value as TeamRole)}
                                className="rounded border border-zinc-300 bg-white px-1 py-0.5 text-xs dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100"
                              >
                                <option value="member">member</option>
                                <option value="admin">admin</option>
                              </select>
                              <button
                                onClick={() => handleRemoveMember(member.id, member.userName)}
                                className="rounded p-1 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/30"
                                title="Remove member"
                              >
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Invite Button */}
                  {canManage && (
                    <button
                      onClick={() => setView('invite')}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                      </svg>
                      Invite Member
                    </button>
                  )}

                  {/* Delete Team */}
                  {canDelete && (
                    <button
                      onClick={() => currentTeam && handleDeleteTeam(currentTeam.id)}
                      className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/30"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Delete Team
                    </button>
                  )}
                </div>
              ) : view === 'invite' ? (
                <form onSubmit={handleSendInvite} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100"
                      placeholder="colleague@example.com"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Role
                    </label>
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as TeamRole)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100"
                    >
                      <option value="member">Member - Can view and edit tasks</option>
                      <option value="admin">Admin - Can also manage members</option>
                    </select>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    The invitation will expire in 7 days.
                  </p>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Send Invitation
                  </button>
                </form>
              ) : null}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
