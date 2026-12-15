import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatFechaLarga, formatHora, claseYaPaso } from "@/lib/dias";
import type { Clase } from "@/lib/classes";

/** Bloques de la pantalla del gimnasio pensados para quien todavía no
 * reserva — mismos que en la web (gym-highlights.tsx del repo web). */

export type CalificacionGimnasio = { promedio: number; cantidad: number; comentarios: string[] };

function primeraFrase(texto: string | null | undefined, max = 110): string | null {
  if (!texto) return null;
  const frase = texto.trim().split(/(?<=[.!])\s+|\n+/)[0].trim().replace(/[.]$/, "");
  return frase.length > max ? `${frase.slice(0, max - 1).trimEnd()}…` : frase;
}

function duracionTipica(classes: Clase[]): number | null {
  const conteo = new Map<number, number>();
  for (const c of classes) {
    const d = c.duracionMinutos;
    if (d) conteo.set(d, (conteo.get(d) ?? 0) + 1);
  }
  return [...conteo].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

export function PrimeraClase({
  ropaCalzado,
  nivelRecomendado,
  puntualidad,
  classes,
}: {
  ropaCalzado: string | null;
  nivelRecomendado: string | null;
  puntualidad: string | null;
  classes: Clase[];
}) {
  const duracion = duracionTipica(classes);
  const items = [
    { label: "Qué llevar", valor: primeraFrase(ropaCalzado) },
    { label: "Nivel", valor: primeraFrase(nivelRecomendado) },
    { label: "Duración", valor: duracion ? `${duracion} min` : null },
    { label: "Llegada", valor: primeraFrase(puntualidad) },
  ].filter((i) => i.valor);
  if (items.length === 0) return null;
  return (
    <View style={styles.primera}>
      <Text style={styles.primeraKicker}>TU PRIMERA CLASE</Text>
      {items.map((i) => (
        <View key={i.label} style={{ marginTop: 10 }}>
          <Text style={styles.primeraLabel}>{i.label}</Text>
          <Text style={styles.primeraValor}>{i.valor}</Text>
        </View>
      ))}
    </View>
  );
}

/** Solo el promedio (sin cuántas son) y un comentario real. `deLaRed`:
 * el gimnasio todavía no tiene suficientes propias, así que se muestra el
 * promedio de todas las clases UNIQUE, diciéndolo. */
export function Calificacion({ promedio, comentario, deLaRed = false }: { promedio: number; comentario?: string; deLaRed?: boolean }) {
  const valor = promedio.toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={styles.rating}>
        <Text style={{ color: "#ff4f3f" }}>★</Text> {valor}
        {deLaRed && <Text style={styles.ratingRed}> · calificación promedio de las clases UNIQUE</Text>}
      </Text>
      {comentario && (
        <Text style={styles.ratingComentario}>
          “{comentario}” <Text style={{ fontStyle: "normal", color: "#06300980" }}>· Lo que dicen quienes fueron</Text>
        </Text>
      )}
    </View>
  );
}

export function proximaClaseConCupo(classes: Clase[], cutoffMinutes: number): Clase | null {
  const limite = Date.now() + cutoffMinutes * 60 * 1000;
  return (
    classes
      .filter(
        (c) =>
          c.fecha &&
          !claseYaPaso(c.fecha) &&
          new Date(c.fecha).getTime() > limite &&
          c.cuposDisponibles > 0 &&
          !c.proximamente &&
          !c.linkExterno
      )
      .sort((a, b) => (a.fecha as string).localeCompare(b.fecha as string))[0] ?? null
  );
}

export function ProximaClase({ clase, onPress }: { clase: Clase; onPress: () => void }) {
  const fecha = clase.fecha as string;
  const dia = formatFechaLarga(fecha);
  return (
    <Pressable style={styles.proxima} onPress={onPress}>
      <View style={{ flex: 1 }}>
        <Text style={styles.proximaKicker}>PRÓXIMA CLASE CON CUPO</Text>
        <Text style={styles.proximaTexto} numberOfLines={1}>
          {clase.name} · {dia.charAt(0).toUpperCase() + dia.slice(1)} · {formatHora(fecha)}
        </Text>
      </View>
      <Text style={styles.proximaCta}>Ver →</Text>
    </Pressable>
  );
}

/** Barra fija abajo para quien no tiene cuenta. */
export function BarraComprar({ onPress }: { onPress: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.barra, { paddingBottom: Math.max(12, insets.bottom) }]}>
      <Pressable style={styles.barraBoton} onPress={onPress}>
        <Text style={styles.barraTitulo}>Comprar</Text>
        <Text style={styles.barraDetalle}>Prueba de 1 semana, planes o créditos sueltos</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  primera: { marginTop: 16, backgroundColor: "#063009", borderRadius: 20, padding: 18 },
  primeraKicker: { color: "#D4FF3F", fontSize: 11, fontWeight: "900", letterSpacing: 1.5 },
  primeraLabel: { color: "#ffffff99", fontSize: 12, fontWeight: "700" },
  primeraValor: { color: "#fff", fontSize: 14, marginTop: 2, lineHeight: 19 },
  rating: { fontSize: 14, fontWeight: "700", color: "#063009" },
  ratingRed: { fontWeight: "400", color: "#06300999" },
  ratingComentario: { fontSize: 13, color: "#063009b3", fontStyle: "italic", marginTop: 3 },
  proxima: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "#ff4f3f55",
    backgroundColor: "#ff4f3f0d",
    borderRadius: 16,
    padding: 14,
  },
  proximaKicker: { color: "#ff4f3f", fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  proximaTexto: { color: "#063009", fontSize: 14, fontWeight: "700", marginTop: 2 },
  proximaCta: { color: "#ff4f3f", fontSize: 14, fontWeight: "800" },
  barra: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#ffffffF2",
    borderTopWidth: 1,
    borderTopColor: "#06300914",
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  barraBoton: { backgroundColor: "#ff4f3f", borderRadius: 18, paddingVertical: 11, alignItems: "center" },
  barraTitulo: { color: "#fff", fontSize: 15, fontWeight: "800" },
  barraDetalle: { color: "#ffffffd9", fontSize: 12, marginTop: 2 },
});
