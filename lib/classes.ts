export type Clase = {
  id: string;
  name: string;
  credits: number;
  descuentoCreditos: number | null;
  cuposTotales: number;
  cuposDisponibles: number;
  fecha: string | null;
  duracionMinutos: number;
  descripcion: string | null;
  gimnasioId: string | null;
  actividad: string | null;
  /** true si todavía no se puede reservar (se anuncia antes de abrir
   * cupos) — mientras sea true, la UI siempre muestra "Avísame cuando
   * pueda reservar" en vez de Reservar/clase llena, sin importar los
   * cupos. Ver el mismo campo en el backend (src/lib/classes.ts). */
  proximamente: boolean;
  /** Experiencia Premium (créditos + plata): la tarjeta muestra la etiqueta
   * PREMIUM. Opcional porque versiones viejas del backend no lo mandan. */
  premium?: boolean;
  /** Solo Premium: precios en pesos (con plan / sin plan). */
  precioComunidad?: number | null;
  precioPublico?: number | null;
  /** Fotos propias de la clase (solo se muestran en Experiencias) — versión
   * liviana para la tarjeta y versión completa para el visor. Opcionales:
   * vacías o ausentes si la clase no tiene. */
  fotos?: string[];
  fotosFull?: string[];
  /** Link a la página de reservas de un aliado (ej. Ozlo): si viene, el
   * botón Reservar abre ese link en vez de reservar con créditos. */
  linkExterno?: string | null;
};

export function precioEfectivo(clase: Pick<Clase, "credits" | "descuentoCreditos">): number {
  return clase.descuentoCreditos !== null && clase.descuentoCreditos < clase.credits
    ? clase.descuentoCreditos
    : clase.credits;
}
