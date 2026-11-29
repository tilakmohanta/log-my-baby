import type { IconProps } from './Icon'

/** Filled stop square. */
export function StopIcon({ size = 24, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      <rect x="5" y="5" width="14" height="14" rx="3" />
    </svg>
  )
}
