import { useAuth } from "@clerk/expo";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { apiFetch } from "@/lib/api";
import { BackButton } from "@/components/BackButton";
import { tokenizeCard } from "@/lib/wompi";
import { MetodoPagoToggle, NequiFields, type MetodoPago } from "@/components/MetodoPago";

type Config = { wompiPublicKey: string; permalinkAcceptance: string; permalinkPersonalAuth: string };
type Cotizacion = { precioPublico: number; precioComunidad: number; esComunidad: boolean; maxCreditos: number; valorCredito: number };
type PagoResult = { ok: true; referencia: string } | { ok: false; error: string; pending?: boolean; referencia?: string };

const cop = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`;

/** Pago de una experiencia Premium dentro de la app — mismo formulario de
 * tarjeta / Nequi que los créditos sueltos. Los créditos a usar vienen de
 * la tarjeta de la experiencia (PremiumCheckout). La reserva la crea el
 * backend cuando Wompi aprueba. */
export default function ExperienciaPremiumPagoScreen() {
  const router = useRouter();
  const { claseId, creditos: creditosParam, nombre, fecha } = useLocalSearchParams<{
    claseId: string;
    creditos?: string;
    nombre?: string;
    fecha?: string;
  }>();
  const { getToken } = useAuth();
  const creditos = Math.max(0, Number(creditosParam ?? 0) || 0);

  const [config, setConfig] = useState<Config | null>(null);
  const [cot, setCot] = useState<Cotizacion | null>(null);
  const [number, setNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [expMonth, setExpMonth] = useState("");
  const [expYear, setExpYear] = useState("");
  const [cvc, setCvc] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [metodo, setMetodo] = useState<MetodoPago>("tarjeta");
  const [telefonoNequi, setTelefonoNequi] = useState("");
  const [esperandoNequi, setEsperandoNequi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    apiFetch<Config>("/config").then(setConfig).catch(() => setError("No pudimos conectar con la pasarela de pagos."));
    (async () => {
      try {
        const r = await apiFetch<{ cotizacion: Cotizacion }>(`/experiencias-premium/${claseId}`, await getToken());
        setCot(r.cotizacion);
      } catch (e) {
        setError(e instanceof Error ? e.message : "No pudimos cargar el precio.");
      }
    })();
  }, [claseId, getToken]);

  const publico = cot?.precioPublico ?? 0;
  const comunidad = cot?.precioComunidad ?? 0;
  const usados = cot ? Math.min(creditos, cot.maxCreditos) : 0;
  const plata = (cot?.esComunidad ? comunidad : publico) - usados * (cot?.valorCredito ?? 8000);

  async function esperarAprobacion(referencia: string) {
    setEsperandoNequi(true);
    for (let i = 0; i < 200; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const r = await apiFetch<{ estado: string | null }>(
        `/experiencias-premium/${claseId}/pagar?referencia=${encodeURIComponent(referencia)}`,
        await getToken()
      ).catch(() => null);
      if (r?.estado === "Aprobado") return setListo(true);
      if (r?.estado === "Rechazado") return setError("El pago no se aprobó. No se cobró nada ni se usaron tus créditos.");
    }
    setError("Todavía no vemos la aprobación. Si ya pagaste, tu cupo aparecerá en unos minutos en Reservas.");
  }

  async function pagar() {
    setError(null);
    if (!accepted) return setError("Debes aceptar los términos y el tratamiento de datos.");
    if (!config) return setError("La pasarela de pagos todavía no está lista, intenta de nuevo.");
    setSubmitting(true);
    try {
      const body =
        metodo === "nequi"
          ? { creditos: usados, metodo: "nequi", telefono: telefonoNequi }
          : {
              creditos: usados,
              cardToken: await tokenizeCard({ publicKey: config.wompiPublicKey, number, cvc, expMonth, expYear, cardHolder }),
            };
      const r = await apiFetch<PagoResult>(`/experiencias-premium/${claseId}/pagar`, await getToken(), {
        method: "POST",
        body,
      });
      if (r.ok) setListo(true);
      else if (r.pending && r.referencia) await esperarAprobacion(r.referencia);
      else setError(r.error);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos procesar el pago.");
    } finally {
      setEsperandoNequi(false);
      setSubmitting(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "Reservar experiencia", headerLeft: () => <BackButton /> }} />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.premium}>PREMIUM</Text>
        <Text style={styles.title}>{nombre ?? "Experiencia"}</Text>
        {fecha ? <Text style={styles.subtitle}>{fecha}</Text> : null}

        {listo ? (
          <View style={styles.okBox}>
            <Text style={styles.okTitle}>¡Tu cupo está confirmado! 🎉</Text>
            <Text style={styles.okText}>
              Te mandamos la confirmación a tu correo. Unos días antes te escribimos con el punto de encuentro, la hora
              exacta y qué llevar.
            </Text>
            <Pressable style={styles.button} onPress={() => router.replace("/(tabs)/reservas")}>
              <Text style={styles.buttonText}>Ver mis reservas</Text>
            </Pressable>
          </View>
        ) : !cot ? (
          error ? <Text style={styles.errorText}>{error}</Text> : <ActivityIndicator style={{ marginTop: 24 }} />
        ) : (
          <View style={styles.form}>
            <View style={styles.resumen}>
              <View style={styles.row}>
                <Text style={styles.resumenMuted}>Precio público general</Text>
                <Text style={styles.resumenTxt}>{cop(publico)}</Text>
              </View>
              {cot.esComunidad && (
                <View style={styles.row}>
                  <Text style={styles.resumenMuted}>Descuento Comunidad UNIQUE</Text>
                  <Text style={styles.resumenLime}>−{cop(publico - comunidad)}</Text>
                </View>
              )}
              {usados > 0 && (
                <View style={styles.row}>
                  <Text style={styles.resumenMuted}>Pagas con {usados} {usados === 1 ? "crédito" : "créditos"}</Text>
                  <Text style={styles.resumenTxt}>−{cop(usados * cot.valorCredito)}</Text>
                </View>
              )}
              <View style={[styles.row, styles.resumenTotal]}>
                <Text style={styles.resumenBold}>Pagas en plata</Text>
                <Text style={styles.resumenBold}>{cop(plata)}</Text>
              </View>
            </View>

            <MetodoPagoToggle metodo={metodo} setMetodo={setMetodo} />
            {metodo === "nequi" ? (
              <NequiFields
                telefono={telefonoNequi}
                setTelefono={setTelefonoNequi}
                esperando={false}
                ayuda="Te llegará una notificación a tu app de Nequi para aprobar este pago. Es un pago único: no se vincula tu cuenta."
              />
            ) : (
              <>
                <Text style={styles.label}>Número de tarjeta</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  placeholder="4242 4242 4242 4242"
                  placeholderTextColor="#06300966"
                  value={number}
                  onChangeText={setNumber}
                />
                <Text style={styles.label}>Nombre en la tarjeta</Text>
                <TextInput style={styles.input} value={cardHolder} onChangeText={setCardHolder} />
                <View style={styles.inputsRow}>
                  <View style={styles.rowItem}>
                    <Text style={styles.label}>Mes</Text>
                    <TextInput style={styles.input} keyboardType="number-pad" maxLength={2} placeholder="MM" placeholderTextColor="#06300966" value={expMonth} onChangeText={setExpMonth} />
                  </View>
                  <View style={styles.rowItem}>
                    <Text style={styles.label}>Año</Text>
                    <TextInput style={styles.input} keyboardType="number-pad" maxLength={2} placeholder="AA" placeholderTextColor="#06300966" value={expYear} onChangeText={setExpYear} />
                  </View>
                  <View style={styles.rowItem}>
                    <Text style={styles.label}>CVC</Text>
                    <TextInput style={styles.input} keyboardType="number-pad" maxLength={4} value={cvc} onChangeText={setCvc} />
                  </View>
                </View>
              </>
            )}

            {esperandoNequi && (
              <Text style={styles.nequiEsperando}>
                📲 Te enviamos el pago a tu app de Nequi. Ábrela, toca la campanita de Notificaciones y aprueba el pago de
                UNIQUE. Tienes 10 minutos; cuando vuelvas, terminamos.
              </Text>
            )}

            <View style={styles.acceptRow}>
              <Switch value={accepted} onValueChange={setAccepted} />
              <Text style={styles.acceptText}>
                Acepto los términos y condiciones y la autorización de tratamiento de datos de Wompi.
                {config && (
                  <Text style={styles.linkText}>
                    {"\n"}
                    <Text onPress={() => Linking.openURL(config.permalinkAcceptance)}>Ver términos</Text>
                    {"  ·  "}
                    <Text onPress={() => Linking.openURL(config.permalinkPersonalAuth)}>Ver tratamiento de datos</Text>
                  </Text>
                )}
              </Text>
            </View>

            {error && <Text style={styles.errorText}>{error}</Text>}

            <Pressable
              disabled={submitting || !config}
              onPress={pagar}
              style={[styles.button, (submitting || !config) && styles.buttonDisabled]}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>
                  {usados > 0 ? `Pagar ${usados} ${usados === 1 ? "crédito" : "créditos"} + ${cop(plata)}` : `Pagar ${cop(plata)}`}
                </Text>
              )}
            </Pressable>
            <Text style={styles.small}>Puedes cancelar hasta 5 días antes y te devolvemos todo.</Text>
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  premium: { alignSelf: "flex-start", backgroundColor: "#FF4F3F", color: "#fff", fontSize: 11, fontWeight: "900", letterSpacing: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, overflow: "hidden" },
  title: { fontSize: 22, fontWeight: "800", color: "#063009", marginTop: 8 },
  subtitle: { fontSize: 14, color: "#06300999", marginTop: 4 },
  form: { marginTop: 16 },
  resumen: { backgroundColor: "#063009", borderRadius: 16, padding: 14, marginBottom: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  resumenMuted: { color: "#ffffffb3", fontSize: 13 },
  resumenTxt: { color: "#fff", fontSize: 13 },
  resumenLime: { color: "#D4FF3F", fontSize: 13, fontWeight: "700" },
  resumenTotal: { borderTopWidth: 1, borderTopColor: "#ffffff26", marginTop: 4, paddingTop: 6 },
  resumenBold: { color: "#fff", fontSize: 15, fontWeight: "800" },
  label: { fontSize: 13, fontWeight: "600", color: "#063009" },
  input: { marginTop: 6, marginBottom: 14, borderWidth: 1, borderColor: "#06300933", borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, fontSize: 16, color: "#063009" },
  inputsRow: { flexDirection: "row", gap: 10 },
  rowItem: { flex: 1 },
  acceptRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginTop: 4, marginBottom: 16 },
  acceptText: { flex: 1, fontSize: 12.5, color: "#063009" },
  linkText: { color: "#ff4f3f", fontWeight: "600" },
  errorText: { color: "#ff4f3f", fontSize: 13, marginTop: 4, marginBottom: 8 },
  nequiEsperando: { marginTop: 12, backgroundColor: "#d9f99d66", borderRadius: 12, padding: 12, fontSize: 13, fontWeight: "700", color: "#063009" },
  button: { marginTop: 8, width: "100%", backgroundColor: "#ff4f3f", borderRadius: 999, paddingVertical: 14, alignItems: "center" },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  small: { color: "#06300980", fontSize: 11, textAlign: "center", marginTop: 8 },
  okBox: { marginTop: 24, backgroundColor: "#D4FF3F4d", borderRadius: 16, padding: 16 },
  okTitle: { fontSize: 18, fontWeight: "800", color: "#063009" },
  okText: { fontSize: 14, color: "#063009", marginTop: 6, marginBottom: 8 },
});
