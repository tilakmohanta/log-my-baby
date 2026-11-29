import { Icon, type IconProps } from './Icon'

export function DiaperIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 6h18v4a9 9 0 0 1-18 0z" />
      <path d="M8 6v3M16 6v3" />
    </Icon>
  )
}
