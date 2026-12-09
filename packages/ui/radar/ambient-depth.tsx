import { useId } from "react"
import { ambientDepth } from "./ambient-field"

export function AmbientDepth() {
  const id = useId()
  return (
    <svg width="100%" height="100%" viewBox="0 0 100 100" style={{ display: "block" }}>
      <defs>
        {ambientDepth.map(({ x, y, radius, color, opacity }, index) => (
          <radialGradient key={color} id={`${id}-${index}`} cx={x} cy={y} r={radius} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={color} stopOpacity={opacity} />
            <stop offset="1" stopColor={color} stopOpacity={0} />
          </radialGradient>
        ))}
      </defs>
      {ambientDepth.map(({ color }, index) => <rect key={color} width="100" height="100" fill={`url(#${id}-${index})`} />)}
    </svg>
  )
}
