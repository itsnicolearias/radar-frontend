const es = {
  title: "Elegí tu apodo",
  description: "Así te van a ver los demás. Podés cambiarlo después.",
  notice: "Con el radar activo, las personas cercanas pueden ver tu apodo y encontrarte según tu última ubicación, incluso si cerrás la app. Podés ocultarte cuando quieras con el modo invisible.",
  privacy: "Política de privacidad",
  activate: "Guardar apodo y activar Radar",
  save: "Solo guardar apodo",
  retry: "Reintentar activación",
  finish: "Terminar sin activar",
  close: "Cerrar",
  visible: "Tu radar seguirá activo.",
  invisible: "Tu modo invisible seguirá activo.",
  unavailable: "Por ahora solo podés guardar tu apodo.",
  invalid: "Ingresá entre 1 y 50 caracteres.",
  failed: "No pudimos guardar tu apodo. Volvé a intentar.",
  gps: "Apodo guardado. No pudimos obtener tu ubicación. Seguís sin aparecer.",
  inactive: "Apodo guardado. No se activó Radar. Podés volver a intentarlo.",
  unknown: "Apodo guardado. No pudimos confirmar el estado de Radar.",
  check: "Comprobar activación",
}

const en: typeof es = {
  title: "Choose your nickname",
  description: "This is how others will see you. You can change it later.",
  notice: "When Radar is on, people nearby can see your nickname and find you based on your last location, even after you close the app. You can hide at any time with invisible mode.",
  privacy: "Privacy policy",
  activate: "Save nickname and activate Radar",
  save: "Save nickname only",
  retry: "Retry activation",
  finish: "Finish without activating",
  close: "Close",
  visible: "Your Radar will stay active.",
  invisible: "Invisible mode will stay on.",
  unavailable: "For now, you can only save your nickname.",
  invalid: "Enter between 1 and 50 characters.",
  failed: "We couldn’t save your nickname. Please try again.",
  gps: "Nickname saved. We couldn’t get your location. You’re still hidden.",
  inactive: "Nickname saved. Radar is still off. You can try again.",
  unknown: "Nickname saved. We couldn’t confirm your Radar status.",
  check: "Check activation",
}

export function nicknameMessages(locale: string) {
  return locale === "en" ? en : es
}
