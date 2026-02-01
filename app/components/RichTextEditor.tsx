'use client'

import { useRef, useCallback, useEffect } from 'react'

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Add notes...',
  className = '',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)
  const isInternalChange = useRef(false)

  useEffect(() => {
    if (editorRef.current && !isInternalChange.current) {
      if (editorRef.current.innerHTML !== value) {
        editorRef.current.innerHTML = value
      }
    }
    isInternalChange.current = false
  }, [value])

  const handleInput = useCallback(() => {
    if (editorRef.current) {
      isInternalChange.current = true
      onChange(editorRef.current.innerHTML)
    }
  }, [onChange])

  const execCommand = useCallback((command: string, value?: string) => {
    document.execCommand(command, false, value)
    editorRef.current?.focus()
    handleInput()
  }, [handleInput])

  const handleBold = () => execCommand('bold')
  const handleItalic = () => execCommand('italic')
  const handleUnderline = () => execCommand('underline')
  const handleStrikethrough = () => execCommand('strikeThrough')
  const handleBulletList = () => execCommand('insertUnorderedList')
  const handleNumberedList = () => execCommand('insertOrderedList')

  const handleLink = () => {
    const url = prompt('Enter URL:')
    if (url) {
      execCommand('createLink', url)
    }
  }

  const handleClearFormatting = () => execCommand('removeFormat')

  return (
    <div className={`rounded-lg border border-zinc-300 dark:border-zinc-600 ${className}`}>
      <div className="flex flex-wrap gap-0.5 border-b border-zinc-200 bg-zinc-50 p-1.5 sm:gap-1 sm:p-2 dark:border-zinc-700 dark:bg-zinc-800">
        <ToolbarButton onClick={handleBold} title="Bold (Ctrl+B)">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" />
            <path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" />
          </svg>
        </ToolbarButton>
        <ToolbarButton onClick={handleItalic} title="Italic (Ctrl+I)">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path d="M19 4h-9M14 20H5M15 4L9 20" />
          </svg>
        </ToolbarButton>
        <ToolbarButton onClick={handleUnderline} title="Underline (Ctrl+U)">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path d="M6 3v7a6 6 0 0 0 12 0V3M4 21h16" />
          </svg>
        </ToolbarButton>
        <ToolbarButton onClick={handleStrikethrough} title="Strikethrough">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path d="M16 4H9a3 3 0 0 0 0 6h6M8 12h8a3 3 0 1 1 0 6H6M4 12h16" />
          </svg>
        </ToolbarButton>
        <div className="mx-0.5 h-5 w-px bg-zinc-300 sm:mx-1 sm:h-6 dark:bg-zinc-600" />
        <ToolbarButton onClick={handleBulletList} title="Bullet List">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
          </svg>
        </ToolbarButton>
        <ToolbarButton onClick={handleNumberedList} title="Numbered List">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path d="M10 6h11M10 12h11M10 18h11M4 6h1v4M4 10h2M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" />
          </svg>
        </ToolbarButton>
        <div className="mx-0.5 h-5 w-px bg-zinc-300 sm:mx-1 sm:h-6 dark:bg-zinc-600" />
        <ToolbarButton onClick={handleLink} title="Insert Link">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        </ToolbarButton>
        <ToolbarButton onClick={handleClearFormatting} title="Clear Formatting">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path d="M4 7V4h16v3M9 20h6M12 4v16M5 19l14-14" />
          </svg>
        </ToolbarButton>
      </div>
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        className="min-h-[80px] p-2 text-sm text-zinc-900 focus:outline-none sm:min-h-[100px] sm:p-3 dark:bg-zinc-800 dark:text-zinc-100 [&_ul]:ml-4 [&_ul]:list-disc [&_ol]:ml-4 [&_ol]:list-decimal [&_a]:text-blue-600 [&_a]:underline dark:[&_a]:text-blue-400"
        data-placeholder={placeholder}
        style={{
          minHeight: '80px',
        }}
        suppressContentEditableWarning
      />
      <style jsx>{`
        div[contenteditable]:empty:before {
          content: attr(data-placeholder);
          color: #a1a1aa;
          pointer-events: none;
        }
      `}</style>
    </div>
  )
}

interface ToolbarButtonProps {
  onClick: () => void
  title: string
  children: React.ReactNode
}

function ToolbarButton({ onClick, title, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="rounded p-1 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-800 sm:p-1.5 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-200"
    >
      {children}
    </button>
  )
}
