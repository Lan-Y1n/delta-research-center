import type { InstituteIconKey, SocialPlatformId } from '@/data'

export function DeltaLogo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 3.2L29.2 26.8H2.8L16 3.2Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M16 10.6L23.1 23.2H8.9L16 10.6Z"
        fill="currentColor"
        fillOpacity="0.24"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <circle cx="16" cy="18.6" r="1.9" fill="currentColor" />
    </svg>
  )
}

export function ArrowUpRightIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M5.5 14.5L14.5 5.5M14.5 5.5H7.2M14.5 5.5V12.8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function LockIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="4.2" y="9" width="11.6" height="8.2" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M6.8 9V6.4a3.2 3.2 0 1 1 6.4 0V9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function InstituteGlyph({
  icon,
  className = 'h-5 w-5',
}: {
  icon: InstituteIconKey
  className?: string
}) {
  switch (icon) {
    case 'atom':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="12" cy="12" rx="9.5" ry="4" stroke="currentColor" strokeWidth="1.5" transform="rotate(30 12 12)" />
          <ellipse cx="12" cy="12" rx="9.5" ry="4" stroke="currentColor" strokeWidth="1.5" transform="rotate(-30 12 12)" />
          <circle cx="12" cy="12" r="2" fill="currentColor" />
        </svg>
      )
    case 'dna':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M7 3c0 5 10 7 10 12s-10 6-10 6M17 3c0 5-10 7-10 12s10 6 10 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M8.5 7h7M8.5 17h7M9.5 12h5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      )
    case 'flask':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M9 3h6M10 3v5.4L5.2 17.5A2 2 0 0 0 7 20.4h10a2 2 0 0 0 1.8-2.9L14 8.4V3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7.3 15h9.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )
    case 'sigma':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M18 5H6l6.5 7L6 19h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'compass':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.8" stroke="currentColor" strokeWidth="1.5" />
          <path d="M15.6 8.4l-2.1 5.1-5.1 2.1 2.1-5.1 5.1-2.1Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      )
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3l7.5 3.2v5.4c0 4.8-3.1 8.2-7.5 9.6-4.4-1.4-7.5-4.8-7.5-9.6V6.2L12 3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 7.5v9M8.5 11.5h7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )
  }
}

export function SocialGlyph({
  platform,
  className = 'h-5 w-5',
}: {
  platform: SocialPlatformId
  className?: string
}) {
  switch (platform) {
    case 'github':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
        </svg>
      )
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.24 3h2.88l-6.29 7.19L22.23 21h-5.8l-4.54-5.94L6.7 21H3.8l6.73-7.69L3.43 3h5.94l4.1 5.42L18.24 3Zm-1.01 16.28h1.6L8.48 4.63H6.76l10.47 14.65Z" />
        </svg>
      )
    case 'bilibili':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="6.8" width="17" height="12.2" rx="3.2" stroke="currentColor" strokeWidth="1.7" />
          <path d="M8.2 3.6L10.8 6.6M15.8 3.6L13.2 6.6M8.8 11.6v2.6M15.2 11.6v2.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      )
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M6.94 8.5v10.56H3.56V8.5h3.38ZM5.25 3.2a1.96 1.96 0 1 1 0 3.92 1.96 1.96 0 0 1 0-3.92ZM20.44 12.68v6.38h-3.37v-5.95c0-1.49-.53-2.51-1.88-2.51-1.03 0-1.64.69-1.91 1.36-.1.24-.12.57-.12.91v6.19H9.79s.05-10.04 0-10.56h3.37v1.5c.45-.69 1.25-1.67 3.04-1.67 2.22 0 4.24 1.45 4.24 4.35Z" />
        </svg>
      )
    case 'weibo':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="10.8" cy="14.5" rx="7.2" ry="5.2" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="9.4" cy="14.8" r="1.4" fill="currentColor" />
          <circle cx="12.5" cy="13.9" r="0.9" fill="currentColor" />
          <path d="M14.8 6.5a4.5 4.5 0 0 1 4.2 4.2M14.5 3.8a7.4 7.4 0 0 1 6.8 6.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    case 'scholar':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 4L3 9l9 5 9-5-9-5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M6.5 11.2v4.6c0 1.8 2.5 3.2 5.5 3.2s5.5-1.4 5.5-3.2v-4.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.8" stroke="currentColor" strokeWidth="1.6" />
          <path d="M3.6 12h16.8M12 3.4c2.8 2.6 2.8 14.6 0 17.2M12 3.4c-2.8 2.6-2.8 14.6 0 17.2" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      )
  }
}
