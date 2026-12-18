export const activityNotice = (en: boolean) =>
  en
    ? "Radar lets you discover and share municipal listings, community events and plans from other people. Unless expressly stated, the organizer runs and supervises the activity. Check times, capacity, prices, entry and cancellations with them before attending or paying. Report inaccurate information or risky conduct from the detail page. This does not limit statutory rights or responsibilities."
    : "Radar permite descubrir y compartir actividades organizadas por la comunidad y por terceros, incluidas las de la agenda municipal y los planes. Salvo indicación expresa, la organización y supervisión corresponden a quien convoca. Consultá con el organizador los horarios, cupos, precios, condiciones de acceso y cancelaciones antes de asistir o pagar. Podés reportar información incorrecta o conductas riesgosas desde la ficha. Esta información no limita los derechos ni las responsabilidades previstos por la legislación aplicable."
export const visibilityNotice = (en: boolean) =>
  en
    ? "People nearby will see your nickname and an approximate distance based on your last recorded location. You’ll remain visible even if you close Radar or log out. You can hide at any time using invisible mode in Profile."
    : "Las personas cercanas podrán ver tu apodo y una distancia aproximada calculada desde tu última ubicación registrada. Seguirás apareciendo aunque cierres Radar o cierres sesión. Podés ocultarte en cualquier momento desde Perfil con el modo invisible."

export const locationHelp = (en: boolean) =>
  en
    ? "Device permission controls new location readings. Invisible mode removes your profile from Radar without deleting stored data. If you make it visible again, your last recorded area may be out of date."
    : "El permiso del dispositivo controla las nuevas lecturas. El modo invisible retira tu perfil del radar sin borrar los datos guardados. Si volvés a mostrarlo, la última zona registrada puede estar desactualizada."

export const privacyNotice = (en: boolean) =>
  [
    en
      ? "Your nickname is public. People can send private messages without being friends. City browsing requires no GPS. Nearby searches can use a one-time reading. When you activate Radar, we store your last coordinates to find nearby people and events. Updates happen in the foreground. Other users receive distance bands and, when appropriate, an approximate direction, never your exact coordinates."
      : "Tu apodo es público. Podés recibir mensajes privados sin amistad previa. Explorar por ciudad no requiere GPS. Las búsquedas cercanas pueden usar una lectura puntual. Cuando activás Radar guardamos tus últimas coordenadas para encontrar personas y eventos cercanos. Las lecturas se actualizan en primer plano. Los demás reciben franjas de distancia y, cuando corresponde, una dirección aproximada, nunca tus coordenadas exactas.",
    visibilityNotice(en),
    locationHelp(en),
    en
      ? "Chat quotes, participation history and reports have no automatic deletion period. Leaving a plan stops future access to the invitation but does not remove you from WhatsApp or revoke copied invitations. Opening it can expose your phone number."
      : "Las citas del chat, el historial de participación y los reportes no tienen un plazo de borrado automático. Salir del plan corta el acceso futuro a la invitación, pero no te quita de WhatsApp ni revoca enlaces copiados. Al abrir el grupo tu número puede quedar visible.",
  ].join("\n\n")
