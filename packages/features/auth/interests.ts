const options = [
  ["music", "Música", "Music"],
  ["coffee", "Café", "Coffee"],
  ["art", "Arte", "Art"],
  ["running", "Running", "Running"],
  ["photography", "Fotografía", "Photography"],
  ["travel", "Viajes", "Travel"],
  ["gaming", "Videojuegos", "Gaming"],
  ["food", "Gastronomía", "Food"],
  ["nature", "Naturaleza", "Nature"],
  ["movies", "Cine", "Movies"],
  ["reading", "Lectura", "Reading"],
  ["sports", "Deportes", "Sports"],
  ["cooking", "Cocina", "Cooking"],
  ["technology", "Tecnología", "Technology"],
]
const key = (s: string) =>
  s
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
const option = (s: string) => options.find((row) => row.some((alias) => key(alias) === key(s)))
export const interestIds = options.map((row) => row[0])
export const interestLabel = (s: string, en: boolean) => option(s)?.[en ? 2 : 1] ?? s
export const normalizeInterests = (values?: string[] | null) => [
  ...new Set((values ?? []).map((s) => option(s)?.[0] ?? s)),
]
