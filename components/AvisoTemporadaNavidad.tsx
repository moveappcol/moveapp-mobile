import { StyleSheet, Text, View } from "react-native";

/** Aviso de horarios de fin de año: en diciembre y hasta el festivo de Reyes
 * (lun 11 ene 2027) los gimnasios cambian horarios o cierran algunos días.
 * Va en Inicio y en cada gimnasio; desaparece solo el 12 de enero. */
const TEMPORADA = {
  inicio: new Date("2026-12-01T00:00:00-05:00"),
  fin: new Date("2027-01-12T00:00:00-05:00"),
};

export function esTemporadaNavidena(ahora: Date = new Date()): boolean {
  return ahora >= TEMPORADA.inicio && ahora < TEMPORADA.fin;
}

export default function AvisoTemporadaNavidad({ style }: { style?: object }) {
  if (!esTemporadaNavidena()) return null;

  return (
    <View style={[styles.card, style]}>
      <Text style={styles.title}>🎄 Horarios de temporada navideña</Text>
      <Text style={styles.body}>
        Hasta el 11 de enero, los gimnasios pueden cambiar sus horarios o cerrar algunos días,
        sobre todo el 24, 25 y 31 de diciembre y el 1 de enero. Revisa bien el día y la hora de tu
        clase antes de reservar.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff4ec",
    borderWidth: 1,
    borderColor: "#ff4f3f55",
    borderRadius: 16,
    padding: 14,
  },
  title: { fontSize: 14, fontWeight: "800", color: "#063009" },
  body: { fontSize: 13, color: "#063009cc", marginTop: 4, lineHeight: 18 },
});
