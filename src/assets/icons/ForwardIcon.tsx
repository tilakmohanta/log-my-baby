import { Icon, type IconProps } from './Icon'

export function ForwardIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 18l6-6-6-6" />
    </Icon>
  )
}
