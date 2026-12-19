// Coordinates are percentages of the dial, including its outer scale.
export const markers = [
  { id: "L", x: 31, y: 26 },
  { id: "M", x: 75, y: 31 },
  { id: "V", x: 18, y: 49 },
  { id: "event", x: 82, y: 52 },
] as const

export type MarkerId = (typeof markers)[number]["id"]
export const initialMarker: MarkerId = "M"
export const steps = ["explore", "signal", "chat"] as const

const es = {
  login: "Iniciar sesión",
  eyebrow: "Señales de Radar",
  title: "Conocé gente y",
  plans: "armá planes",
  nearby: "cerca tuyo",
  subtitle: "Mandá una señal con tu plan y dejá que te escriban quienes estén cerca.",
  cta: "Crear cuenta gratis",
  hint: "Tocá los marcadores para probar Radar",
  example: "Ejemplo de señal",
  event: "Ejemplo de evento",
  examples: {
    L: "¿Alguien para salir a correr por el parque a las seis?",
    M: "¿Unos mates en la Costanera? ¿Quién se prende?",
    V: "Voy por un café después de clase. ¿Quién se suma?",
    event: "Música en vivo en la plaza. Hoy a las 20 h.",
  },
  how: "Cómo funciona",
  explore: { title: "Explorá tu zona", text: "Mirá los perfiles y eventos que aparecen en tu radar." },
  signal: { title: "Mandá una señal", text: "Contá qué te gustaría hacer y cuándo." },
  chat: { title: "Seguí por chat", text: "Si alguien se suma, coordinen los detalles por mensaje." },
}

const en: typeof es = {
  login: "Log in",
  eyebrow: "Radar signals",
  title: "Meet people and",
  plans: "make plans",
  nearby: "near you",
  subtitle: "Send a signal with your plan and let people nearby message you.",
  cta: "Create a free account",
  hint: "Tap the markers to try Radar",
  example: "Sample signal",
  event: "Sample event",
  examples: {
    L: "Anyone up for a run in the park at six?",
    M: "Mate by the waterfront? Who’s in?",
    V: "Grabbing coffee after class. Want to join?",
    event: "Live music in the square tonight at 8 pm.",
  },
  how: "How it works",
  explore: { title: "Explore your area", text: "See profiles and events on your radar." },
  signal: { title: "Send a signal", text: "Share what you’d like to do and when." },
  chat: { title: "Chat about the details", text: "When someone joins, make plans together in chat." },
}

export function landingMessages(locale: string) {
  return locale === "en" ? en : es
}

// Both SVG renderers use a 400 × 400 view box with 96 divisions.
export const ringRadii = [35, 72, 108, 144, 180]
export const scaleDash = (2 * Math.PI * 197) / 96
