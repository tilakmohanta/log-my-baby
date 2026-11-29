import { Icon, type IconProps } from './Icon'

export function BurpIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="14" r="5" />
      <circle cx="17" cy="7" r="3" />
      <circle cx="18.5" cy="15.5" r="1.5" />
    </Icon>
  )
}
