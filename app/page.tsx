'use client'

import LoginButton from './components/LoginButton'
import TaskList from './components/TaskList'
import ThemeToggle from './components/ThemeToggle'
import TeamPanel from './components/TeamPanel'
import { useAuth } from './contexts/AuthContext'

export default function Home() {
  const { user, loading } = useAuth()

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-zinc-950">
      <header className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 sm:px-6 sm:py-4 dark:border-zinc-800">
        <h1 className="text-lg font-semibold text-zinc-900 sm:text-xl dark:text-zinc-100">
          Radar
        </h1>
        <div className="flex items-center gap-2 sm:gap-3">
          {user && <TeamPanel />}
          <ThemeToggle />
          <LoginButton />
        </div>
      </header>

      <main className="flex flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">
        {loading ? (
          <div className="flex flex-1 items-center justify-center text-zinc-500 dark:text-zinc-400">
            Loading...
          </div>
        ) : user ? (
          <div className="mx-auto w-full max-w-2xl">
            <TaskList />
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center sm:gap-6">
            <h2 className="text-2xl font-semibold text-zinc-900 sm:text-3xl dark:text-zinc-100">
              Welcome to Radar
            </h2>
            <p className="max-w-md text-base text-zinc-600 sm:text-lg dark:text-zinc-400">
              A modern task management application to help you stay organized
              and productive.
            </p>
            <LoginButton />
          </div>
        )}
      </main>

      <footer className="border-t border-zinc-200 px-4 py-3 text-center text-xs text-zinc-500 sm:px-6 sm:py-4 sm:text-sm dark:border-zinc-800 dark:text-zinc-400">
        Radar Task Manager
      </footer>
    </div>
  )
}
