// Utilidades de texto compartidas.

/** Normaliza para buscar: sin tildes ni diéresis, sin distinguir mayúsculas ("Programación" = "programacion"). */
export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** true si alguno de los campos contiene la búsqueda (ya normalizada o no). */
export function coincide(busqueda, ...campos) {
  const b = normalizar(busqueda);
  return !b || campos.some((c) => normalizar(c).includes(b));
}
