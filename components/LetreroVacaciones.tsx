import { StyleSheet, Text, View } from "react-native";
import { formatFechaLarga } from "@/lib/dias";

/** Vacaciones de un gimnasio — las define el backend (cierres.ts en el
 * repo web) y llegan en gym.cierres. Fechas YYYY-MM-DD hora Colombia, las
 * dos incluidas. */
export type CierreGimnasio = { desde: string; hasta: string };

export function cierreEnFecha(cierres: CierreGimnasio[] | undefined, fecha: string): CierreGimnasio | null {
  return (cierres ?? []).find((c) => fecha >= c.desde && fecha <= c.hasta) ?? null;
}

function diaDeRegreso(cierre: CierreGimnasio): string {
  const [y, m, d] = cierre.hasta.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

/** Letrero de "estamos de vacaciones" en vez de "no hay clases". */
export default function LetreroVacaciones({ cierre }: { cierre: CierreGimnasio }) {
  const regreso = formatFechaLarga(`${diaDeRegreso(cierre)}T12:00:00-05:00`).replace(",", "");
  return (
    <View style={styles.card}>
      <Text style={[styles.deco, { top: 10, left: 14, fontSize: 24, transform: [{ rotate: "-12deg" }] }]}>🎄</Text>
      <Text style={[styles.deco, { top: 12, right: 16, fontSize: 24, transform: [{ rotate: "12deg" }] }]}>🌴</Text>
      <Text style={[styles.deco, { bottom: 12, left: 18, fontSize: 18 }]}>✨</Text>
      <Text style={[styles.deco, { bottom: 12, right: 18, fontSize: 24, transform: [{ rotate: "-6deg" }] }]}>🎁</Text>

      <Text style={styles.kicker}>FELICES FIESTAS</Text>
      <Text style={styles.title}>Por ahora estamos de vacaciones 🎄</Text>
      <Text style={styles.body}>
        Estamos descansando y celebrando las festividades. ¡Nos vemos muy pronto para seguir entrenando
        juntos!
      </Text>
      <View style={styles.pill}>
        <Text style={styles.pillText}>Volvemos el {regreso}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#063009",
    borderRadius: 22,
    paddingVertical: 30,
    paddingHorizontal: 22,
    alignItems: "center",
    overflow: "hidden",
    marginTop: 4,
  },
  deco: { position: "absolute" },
  kicker: { color: "#FF4F3F", fontSize: 12, fontWeight: "900", letterSpacing: 2.5 },
  title: { color: "#fff", fontSize: 22, fontWeight: "900", textAlign: "center", marginTop: 8 },
  body: { color: "#ffffffbf", fontSize: 13.5, textAlign: "center", marginTop: 8, lineHeight: 19 },
  pill: { backgroundColor: "#D4FF3F", borderRadius: 999, paddingVertical: 9, paddingHorizontal: 18, marginTop: 16 },
  pillText: { color: "#063009", fontWeight: "900", fontSize: 14 },
});
