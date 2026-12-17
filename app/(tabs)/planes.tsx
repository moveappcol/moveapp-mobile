import { Link, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  CREDIT_PLANS,
  TRIAL_PLAN,
  formatCOP,
  ahorroPorcentaje,
  bonoBlackFridayPorcentaje,
  creditosCompraPlan,
  PRECIO_CREDITO_SUELTO,
  MINIMO_CREDITOS_SUELTOS,
} from "@/lib/credits-pricing";
import NavidadCard from "@/components/NavidadCard";
import { PlanesAbajo, PlanesArriba } from "@/components/PlanesExplicados";

export default function PlanesScreen() {
  const { cupon } = useLocalSearchParams<{ cupon?: string }>();
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <NavidadCard />
      <PlanesArriba />
      {/* Zona de compra: fondo propio para que se distinga de la explicación
          de arriba y de abajo. Primero los planes, luego los créditos sueltos. */}
      <View style={styles.compraZona}>
      <Text style={styles.zonaKicker}>COMPRAR</Text>
      <Text style={styles.title}>Elige tu plan</Text>
      <Text style={styles.subtitle}>Planes mensuales de créditos. Cancelas cuando quieras.</Text>

      <View style={styles.trialCard}>
        <Text style={styles.trialTitle}>¿No estás seguro todavía?</Text>
        <Text style={styles.trialBody}>
          Prueba 1 semana por {formatCOP(TRIAL_PLAN.price)} — {TRIAL_PLAN.credits} créditos. Si no
          cancelas, se activa tu plan Starter automáticamente.
        </Text>
        <Link href="/prueba" asChild>
          <Pressable style={styles.trialButton}>
            <Text style={styles.buttonText}>Empezar mi prueba</Text>
          </Pressable>
        </Link>
      </View>

      {CREDIT_PLANS.map((plan) => (
        <View key={plan.id} style={styles.card}>
          <Text style={styles.cardTitle}>{plan.name}</Text>
          {bonoBlackFridayPorcentaje(plan.id) > 0 ? (
            <Text style={styles.cardSubtitle}>
              <Text style={{ textDecorationLine: "line-through" }}>{plan.label}</Text>{" "}
              <Text style={{ fontWeight: "800", color: "#FF4F3F" }}>
                {creditosCompraPlan(plan)} créditos · Black Friday +{bonoBlackFridayPorcentaje(plan.id)}%
              </Text>
            </Text>
          ) : (
            <Text style={styles.cardSubtitle}>{plan.label}</Text>
          )}
          <Text style={styles.price}>{formatCOP(plan.price)}/mes</Text>
          <Text style={styles.ahorras}>
            Ahorras ~{ahorroPorcentaje(plan)}% vs. clase suelta en el gimnasio
          </Text>
          <Link href={cupon ? `/planes/${plan.id}?cupon=${encodeURIComponent(cupon)}` : `/planes/${plan.id}`} asChild>
            <Pressable style={styles.button}>
              <Text style={styles.buttonText}>Suscribirme</Text>
            </Pressable>
          </Link>
          <Link href={`/regalar/${plan.id}`} asChild>
            <Pressable style={styles.giftLink}>
              <Text style={styles.giftLinkText}>Regalar este plan 🎁</Text>
            </Pressable>
          </Link>
        </View>
      ))}

      <View style={styles.separador} />
      <Text style={styles.title}>Créditos sueltos</Text>
      <Text style={styles.subtitle}>Sin plan y sin suscripción: compras solo los que necesitas.</Text>

      <View style={styles.sueltosCard}>
        <Text style={styles.sueltosEtiqueta}>PAGO ÚNICO</Text>
        <Text style={styles.sueltosPrecio}>{formatCOP(PRECIO_CREDITO_SUELTO)} por crédito</Text>
        <Text style={styles.sueltosBody}>
          Mínimo {MINIMO_CREDITOS_SUELTOS} créditos. Ideal para esa clase que quieres probar o si se te acabaron los del plan.
        </Text>
        <Link href="/creditos-sueltos" asChild>
          <Pressable style={styles.sueltosButton}>
            <Text style={styles.sueltosButtonText}>Comprar créditos sueltos</Text>
          </Pressable>
        </Link>
      </View>

      <Link href="/canjear" asChild>
        <Pressable style={styles.canjearLink}>
          <Text style={styles.canjearLinkText}>¿Te regalaron un plan? Canjéalo aquí →</Text>
        </Pressable>
      </Link>
      <Text style={styles.descuentoNota}>
        ¿Tienes un código de descuento? Elige tu plan arriba y escríbelo en "Código de descuento" antes de pagar.
      </Text>
      </View>

      <PlanesAbajo />

      <Text style={styles.disclaimer}>
        Puedes cancelar las clases hasta 24h antes sin costo. Para promover la diversidad de la
        red, puedes acceder a cada gimnasio un máximo de 3 veces al mes.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: "800", color: "#063009" },
  subtitle: { fontSize: 14, color: "#06300999", marginTop: 4, marginBottom: 20 },
  trialCard: {
    borderWidth: 1,
    borderColor: "#ff4f3f",
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
    backgroundColor: "#fff",
  },
  trialTitle: { fontSize: 16, fontWeight: "800", color: "#063009" },
  trialBody: { fontSize: 13, color: "#06300999", marginTop: 4, lineHeight: 18 },
  trialButton: {
    marginTop: 12,
    backgroundColor: "#ff4f3f",
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
  },
  card: {
    backgroundColor: "#063009",
    borderRadius: 20,
    padding: 22,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#ff4f3f",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  cardSubtitle: { fontSize: 16, fontWeight: "700", color: "#fff", marginTop: 4 },
  price: { fontSize: 22, fontWeight: "800", color: "#fff", marginTop: 10 },
  ahorras: { fontSize: 12, fontWeight: "600", color: "#ffffffb3", marginTop: 4 },
  button: {
    marginTop: 16,
    backgroundColor: "#ff4f3f",
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  giftLink: { marginTop: 10, alignItems: "center" },
  giftLinkText: { color: "#ffffffb3", fontSize: 12.5, fontWeight: "700" },
  canjearLink: {
    marginTop: 4,
    marginBottom: 4,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#06300922",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  canjearLinkText: { fontSize: 13, fontWeight: "700", color: "#063009" },
  descuentoNota: { fontSize: 12, color: "#063009b3", textAlign: "center", marginTop: 6, marginHorizontal: 12, lineHeight: 17 },
  compraZona: {
    backgroundColor: "#eaf7c9",
    borderRadius: 26,
    padding: 16,
    paddingTop: 20,
    marginTop: 8,
    marginHorizontal: -4,
    marginBottom: 8,
  },
  zonaKicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1.5, color: "#ff4f3f", marginBottom: 4 },
  separador: { height: 1, backgroundColor: "#06300922", marginTop: 4, marginBottom: 20 },
  sueltosCard: {
    backgroundColor: "#ff4f3f",
    borderRadius: 20,
    padding: 22,
    marginBottom: 16,
  },
  sueltosEtiqueta: { fontSize: 13, fontWeight: "700", color: "#ffffffd9", letterSpacing: 0.5 },
  sueltosPrecio: { fontSize: 22, fontWeight: "800", color: "#fff", marginTop: 6 },
  sueltosBody: { fontSize: 13, color: "#ffffffe6", marginTop: 6, lineHeight: 18 },
  sueltosButton: {
    marginTop: 16,
    backgroundColor: "#fff",
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
  },
  sueltosButtonText: { color: "#ff4f3f", fontSize: 14, fontWeight: "800" },
  disclaimer: { fontSize: 12, color: "#06300999", marginTop: 24, lineHeight: 18 },
});
