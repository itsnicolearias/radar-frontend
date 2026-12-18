const es = {
  image: "URL de foto pública (opcional)",
  invalidImage: "Usá una URL HTTPS de una imagen que puedas publicar.",
  plan: "Crear plan",
  editPlan: "Editar plan",
  zone: "Zona o barrio",
  invalidZone: "Hasta 100 caracteres.",
  group: "Invitación de WhatsApp (opcional)",
  removeGroup: "Quitar la invitación actual",
  groupHelp:
    "Podés reemplazar la invitación. Salir de Radar no expulsa del grupo ni revoca enlaces copiados.",
  invalidGroup: "Usá una invitación HTTPS de chat.whatsapp.com con código.",
  preview: "Vista previa",
  capacityHelp: "Cupo total · Te contamos a vos",
  planCapacity: "Ingresá un entero de al menos 2.",
  publicPlace: "Elegí un lugar público. Evitá domicilios personales.",
  PLAN_FULL: "El plan está completo.",
  PLAN_CLOSED: "El plan ya cerró.",
  ACTIVE_PLAN_LIMIT: "Ya tenés un plan activo.",
  CAPACITY_BELOW_CONFIRMED: "El cupo no puede ser menor que el total confirmado.",
  forbidden: "Acceso denegado. Revisá tu plan y la verificación del correo en Perfil.",
  create: "Crear evento",
  edit: "Editar evento",
  save: "Guardar cambios",
  saving: "Guardando…",
  loading: "Cargando evento…",
  unavailable: "No se pudo abrir el evento para editarlo.",
  back: "Volver",
  title: "Título",
  description: "Descripción",
  cover: "Foto de portada",
  selectCover: "Elegir foto de portada",
  discardCover: "Descartar foto seleccionada",
  invalidCover: "Elegí una imagen JPEG, PNG o WebP de hasta 5 MB.",
  coverPickerFailed: "No se pudo abrir la galería.",
  category: "Categoría",
  address: "Ubicación",
  city: "Ciudad",
  province: "Provincia",
  venueName: "Nombre del establecimiento",
  approximate: "Ubicación aproximada. Revisá el punto en el mapa.",
  ambiguousPlaces: "Hay varias coincidencias. Elegí el lugar que corresponda.",
  invalidSearch: "Completá la dirección, la ciudad y la provincia.",
  invalidVenue: "El nombre del establecimiento debe tener hasta 150 caracteres.",
  reverseFailed: "No encontramos una dirección para tu ubicación actual. Buscá la dirección del evento.",
  pinChanged: "El punto cambió. Confirmá las nuevas coordenadas.",
  placeUnavailable: "El lugar ya no está disponible. Buscalo de nuevo.",
  placeRateLimited: "Se alcanzó el límite de búsquedas. Esperá antes de volver a intentar.",
  addressPlaceholder: "Dirección, ciudad, provincia o establecimiento",
  search: "Buscar",
  venueTime: "Zona horaria del evento",
  currentLocation: "Usar mi ubicación actual",
  keepOriginalLocation: "Conservar la ubicación original",
  lookingUp: "Buscando ubicación…",
  confirm: "Confirmar ubicación",
  confirmed: "Ubicación confirmada",
  map: "Mapa de la ubicación",
  loadingMap: "Cargando mapa…",
  checkPin: "Verificá que el punto del mapa marque el lugar exacto del evento.",
  mapUnavailable: "No se pudo cargar el mapa.",
  retryMap: "Recargar mapa",
  startDate: "Fecha y hora de inicio",
  endDate: "Fecha y hora de finalización",
  chooseDate: "Elegir fecha",
  chooseTime: "Elegir hora",
  done: "Listo",
  cancel: "Cancelar",
  localTime: "Las fechas y horas se muestran en la zona horaria de tu dispositivo.",
  maxAttendees: "Asistentes máx.",
  price: "Precio",
  isPublic: "Evento público",
  invalidTitle: "Ingresá un título de entre 1 y 100 caracteres.",
  invalidCategory: "La categoría puede tener hasta 255 caracteres.",
  invalidAddress: "La dirección puede tener hasta 150 caracteres.",
  unconfirmedLocation: "Seleccioná una dirección y confirmá su ubicación en el mapa.",
  invalidDate: "Elegí una fecha y hora válidas.",
  pastEndDate: "Un evento nuevo debe finalizar en el futuro.",
  invalidCoordinates: "No se pudo validar el punto seleccionado.",
  invalidEndDate: "La fecha de finalización debe ser posterior a la de inicio.",
  invalidCapacity: "Ingresá un número entero válido.",
  invalidPrice: "Ingresá un precio entre −99999999,99 y 99999999,99.",
  shortQuery: "Ingresá al menos 3 caracteres para buscar.",
  noMatches: "No encontramos coincidencias. Probá agregando una ciudad o provincia.",
  searchFailed: "No se pudo buscar la dirección. Volvé a intentarlo.",
  currentFailed:
    "No pudimos obtener tu ubicación. Buscá una dirección o habilitá el permiso de ubicación en la configuración del navegador o del dispositivo.",
  saveFailed: "No se pudo guardar el evento. Volvé a intentarlo.",
}

const en: typeof es = {
  image: "Public photo URL (optional)",
  invalidImage: "Use an HTTPS image URL you have permission to publish.",
  plan: "Create plan",
  editPlan: "Edit plan",
  zone: "Area or neighborhood",
  invalidZone: "Up to 100 characters.",
  group: "WhatsApp invitation (optional)",
  removeGroup: "Remove current invitation",
  groupHelp: "You can replace the invitation. Leaving Radar does not remove members or revoke copied links.",
  invalidGroup: "Use an HTTPS chat.whatsapp.com invitation with a code.",
  preview: "Preview",
  capacityHelp: "Total capacity includes you",
  planCapacity: "Enter a whole number of at least 2.",
  publicPlace: "Choose a public place. Avoid home addresses.",
  PLAN_FULL: "Plan full.",
  PLAN_CLOSED: "Plan closed.",
  ACTIVE_PLAN_LIMIT: "You already have an active plan.",
  CAPACITY_BELOW_CONFIRMED: "Capacity cannot be below confirmed attendance.",
  forbidden: "Access denied. Check your plan and email verification in Profile.",
  create: "Create event",
  edit: "Edit event",
  save: "Save changes",
  saving: "Saving…",
  loading: "Loading event…",
  unavailable: "The event could not be opened for editing.",
  back: "Back",
  title: "Title",
  description: "Description",
  cover: "Cover photo",
  selectCover: "Choose a cover photo",
  discardCover: "Discard selected photo",
  invalidCover: "Choose a JPEG, PNG, or WebP image up to 5 MB.",
  coverPickerFailed: "The photo library could not be opened.",
  category: "Category",
  address: "Location",
  city: "City",
  province: "Province",
  venueName: "Venue name",
  approximate: "Approximate location. Check the pin on the map.",
  ambiguousPlaces: "Several places match. Choose the correct location.",
  invalidSearch: "Enter an address, city and province.",
  invalidVenue: "The venue name can have up to 150 characters.",
  reverseFailed: "We couldn’t find an address for your current location. Search for the event address.",
  pinChanged: "The pin moved. Confirm the updated coordinates.",
  placeUnavailable: "This place is no longer available. Search for it again.",
  placeRateLimited: "Too many location requests. Wait a moment and try again.",
  addressPlaceholder: "Address, city, province or venue",
  search: "Search",
  venueTime: "Event time zone",
  currentLocation: "Use my current location",
  keepOriginalLocation: "Keep the original location",
  lookingUp: "Looking up location…",
  confirm: "Confirm location",
  confirmed: "Location confirmed",
  map: "Location map",
  loadingMap: "Loading map…",
  checkPin: "Check that the pin marks the exact location of the event.",
  mapUnavailable: "The map could not be loaded.",
  retryMap: "Reload map",
  startDate: "Start date and time",
  endDate: "End date and time",
  chooseDate: "Choose date",
  chooseTime: "Choose time",
  done: "Done",
  cancel: "Cancel",
  localTime: "Dates and times use your device’s time zone.",
  maxAttendees: "Maximum attendees",
  price: "Price",
  isPublic: "Public event",
  invalidTitle: "Enter a title between 1 and 100 characters.",
  invalidCategory: "The category can have up to 255 characters.",
  invalidAddress: "The address can have up to 150 characters.",
  unconfirmedLocation: "Select an address and confirm its location on the map.",
  invalidDate: "Choose a valid date and time.",
  pastEndDate: "A new event must end in the future.",
  invalidCoordinates: "We couldn’t validate the selected point.",
  invalidEndDate: "The end date must be after the start date.",
  invalidCapacity: "Enter a valid whole number.",
  invalidPrice: "Enter a price between −99999999.99 and 99999999.99.",
  shortQuery: "Enter at least 3 characters to search.",
  noMatches: "No matches found. Try adding a city or province.",
  searchFailed: "The address search failed. Try again.",
  currentFailed:
    "We couldn’t get your location. Search for an address or allow location access in your browser or device settings.",
  saveFailed: "The event could not be saved. Try again.",
}

export type EventEditorMessages = typeof es

export function eventEditorMessages(locale: string): EventEditorMessages {
  return locale.startsWith("en") ? en : es
}

const categories = [
  { value: "social", es: "Social", en: "Social" },
  { value: "deportes", es: "Deportes", en: "Sports" },
  { value: "música", es: "Música", en: "Music" },
  { value: "arte", es: "Arte", en: "Art" },
  { value: "gastronomía", es: "Gastronomía", en: "Food" },
  { value: "educación", es: "Educación", en: "Education" },
  { value: "tecnología", es: "Tecnología", en: "Technology" },
  { value: "otro", es: "Otro", en: "Other" },
]

export function eventCategoryOptions(locale: string) {
  return categories.map((category) => ({
    value: category.value,
    label: locale.startsWith("en") ? category.en : category.es,
  }))
}

function comparableCategory(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
}

export function matchesEventCategory(category: string | null | undefined, selection: string) {
  if (!category) return false
  const selected = comparableCategory(selection)
  const value = comparableCategory(category)
  if (selected === value) return true
  return categories.some(({ es, en }) => {
    const aliases = [comparableCategory(es), comparableCategory(en)]
    return aliases.includes(selected) && aliases.includes(value)
  })
}

// The API matches categories exactly. Older forms stored Spanish labels and
// municipal imports use English identifiers.
export function categoryKeys(value?: string) {
  const match = categories.find((c) => c.value === value)
  return match ? [...new Set([match.value, match.en.toLowerCase()])] : [value]
}
