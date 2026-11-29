import { Icon, type IconProps } from './Icon'

export function BottleIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M10 2h4M9 5h6l1 3H8z" />
      <path d="M8 8h8v11a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3z" />
      <path d="M8 13h3M8 17h3" />
    </Icon>
  )
}
