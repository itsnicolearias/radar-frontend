import { memo, type CSSProperties } from "react"
import { ambientMotion, ambientParticles } from "./ambient-field"
import { radarMotion } from "./radar-motion"
import { AmbientDepth } from "./ambient-depth"

const fieldStyle = {
  inset: `${(1 - radarMotion.edge) * 50}%`,
  "--ambient-easing": `cubic-bezier(${ambientMotion.easing.join(",")})`,
  "--ambient-scale": ambientMotion.peakScale,
} as CSSProperties

export const RadarAmbient = memo(function RadarAmbient({ animated }: { animated: boolean }) {
  return (
    <div aria-hidden="true" data-radar-ambient="" data-animated={animated} className="radar-ambient" style={fieldStyle}>
      <AmbientDepth />
      {ambientParticles.map((particle) => (
        <span
          key={particle.periodMs}
          className="radar-ambient-particle"
          style={{
            left: `calc(${particle.x}% - ${particle.size / 2}px)`,
            top: `calc(${particle.y}% - ${particle.size / 2}px)`,
            width: particle.size,
            height: particle.size,
            backgroundColor: particle.color,
            "--ambient-x": `${particle.dx}px`,
            "--ambient-y": `${particle.dy}px`,
            "--ambient-opacity": particle.opacity,
            "--ambient-peak-opacity": particle.peakOpacity,
            "--ambient-period": `${particle.periodMs}ms`,
          } as CSSProperties}
        />
      ))}
    </div>
  )
})
