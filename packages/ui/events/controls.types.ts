import type { ReactNode } from "react"
export type ActionProps = {
  label: string
  onPress: () => void
  selected?: boolean
  expanded?: boolean
  primary?: boolean
  disabled?: boolean
  danger?: boolean
}
export type FieldProps = {
  label: string
  value: string
  change: (text: string) => void
  type?: "date" | "email" | "password" | "text"
  placeholder?: string
}
export type StackProps = { children: ReactNode; row?: boolean; panel?: boolean; grid?: boolean }
export type CopyProps = {
  children: ReactNode
  kind?: "title" | "heading" | "accent" | "muted" | "plan" | "event" | "notice"
}
export type FrameProps = {
  children: ReactNode
  header: ReactNode
  footer?: ReactNode
  offset?: number
  remember?: (offset: number) => void
}
