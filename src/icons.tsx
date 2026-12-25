import type { ComponentChildren } from 'preact'

function Icon({ children }: { children: ComponentChildren }) {
  return (
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
      {children}
    </svg>
  )
}

export const MoonIcon = () => (
  <Icon>
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
  </Icon>
)

export const SoundIcon = ({ on }: { on: boolean }) => (
  <Icon>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
    <path d={on ? 'M15.5 9a4.5 4.5 0 0 1 0 6M18 6a9 9 0 0 1 0 12' : 'M16 9.5l5 5M21 9.5l-5 5'} />
  </Icon>
)

export const FullscreenIcon = () => (
  <Icon>
    <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
  </Icon>
)

export const SettingsIcon = () => (
  <Icon>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </Icon>
)

export const RestoreIcon = () => (
  <Icon>
    <path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />
  </Icon>
)

export const CloseIcon = () => (
  <Icon>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
)

export const BackIcon = () => (
  <Icon>
    <path d="M15 5l-7 7 7 7" />
  </Icon>
)

export const PlayIcon = () => (
  <Icon>
    <path d="M7 4.5v15l12-7.5z" fill="currentColor" />
  </Icon>
)

export const WheelIcon = () => (
  <Icon>
    <circle cx="11" cy="12" r="8" />
    <path d="M11 4v16M4.1 8l13.8 8M4.1 16l13.8-8" />
    <path d="M23 9.5v5L19.5 12z" fill="currentColor" />
  </Icon>
)

export const MarblesIcon = () => (
  <Icon>
    <path d="M3 5l11 5M21 13l-11 5M3 21h18" />
    <circle cx="16.5" cy="6.5" r="2.5" fill="currentColor" />
    <circle cx="7" cy="14" r="2.5" />
  </Icon>
)

export const DuckIcon = () => (
  <Icon>
    <path d="M3 11c2 1.5 5 1.8 7.5 1A4.5 4.5 0 1 1 18 10.5c1 3-1 7.5-6 7.5H9c-4 0-6-3-6-7z" />
    <path d="M18.5 6.5L22 8l-3.5 1.5z" fill="currentColor" />
    <path d="M2 21.5h20" />
  </Icon>
)

export const ZoneIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9.5" stroke-dasharray="3 2.5" />
    <circle cx="12" cy="12" r="5.5" />
    <circle cx="12" cy="12" r="1.8" fill="currentColor" />
  </Icon>
)

export const VoteIcon = () => (
  <Icon>
    <rect x="4" y="7.5" width="16" height="11.5" rx="3" />
    <path d="M12 7.5V4M2 12v3M22 12v3M9.5 16h5" />
    <circle cx="12" cy="3" r="1" fill="currentColor" />
    <circle cx="9" cy="12" r="1.2" fill="currentColor" />
    <circle cx="15" cy="12" r="1.2" fill="currentColor" />
  </Icon>
)

export const ClawIcon = () => (
  <Icon>
    <path d="M12 2v5M8.5 7h7M8.5 7c-4 2-4.5 6-2.5 9M15.5 7c4 2 4.5 6 2.5 9" />
    <circle cx="12" cy="14" r="3.5" fill="currentColor" />
    <path d="M3 21.5h18" />
  </Icon>
)

export const AlarmIcon = () => (
  <Icon>
    <circle cx="12" cy="13" r="7.5" />
    <path d="M12 9v4l2.5 2M3 6.5L6.5 3.5M21 6.5L17.5 3.5M7 19l-2 2.5M17 19l2 2.5" />
  </Icon>
)

export const SignalIcon = () => (
  <Icon>
    <rect x="7.5" y="2" width="9" height="20" rx="4.5" />
    <circle cx="12" cy="6.5" r="1.8" fill="currentColor" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="12" cy="17.5" r="1.8" />
  </Icon>
)

export const CardsIcon = () => (
  <Icon>
    <path d="M8 6l-4.5 1.5 4 12.5 3-1" />
    <rect x="9" y="3" width="11.5" height="16" rx="1.5" />
    <path d="M12.8 8.7a2 2 0 1 1 2.9 1.8c-.7.4-1 .8-1 1.6M14.7 15v.1" />
  </Icon>
)

export const SatelliteIcon = () => (
  <Icon>
    <rect x="9" y="4" width="6" height="7" rx="1.5" />
    <path d="M9 7.5H7M15 7.5h2M2 5h5v5H2zM17 5h5v5h-5zM12 11v2.5" />
    <path d="M9.5 16a3.6 3.6 0 0 1 5 0M6.5 19.5a7.8 7.8 0 0 1 11 0" />
  </Icon>
)
