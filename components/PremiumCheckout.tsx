import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@clerk/expo";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { apiFetch } from "@/lib/api";
import type { Clase } from "@/lib/classes";

type Cotizacion = {
  precioPublico: number;
  precioComunidad: number;
  esComunidad: boolean;
  maxCreditos: number;
  valorCredito: number;
};

const cop = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`;

/** Reserva de una experiencia Premium (créditos + plata). Siempre muestra
 * los dos precios para que se vea el beneficio de tener plan; con plan,
 * deja elegir cuántos créditos usar. El pago se hace en el Web Checkout de
 * Wompi (navegador) y la reserva la crea el backend cuando se aprueba. */
export default function PremiumCheckout({ clase, onDone }: { clase: Clase; onDone: () => void }) {
  const { isSignedIn, getToken } = useAuth();
  const [cot, setCot] = useState<Cotizacion | null>(null);
  const [creditos, setCreditos] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pagando, setPagando] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const token = isSignedIn ? await getToken() : null;
        const r = await apiFetch<{ cotizacion: Cotizacion }>(`/experiencias-premium/${clase.id}`, token);
        setCot(r.cotizacion);
        setCreditos(r.cotizacion.maxCreditos);
      } catch (e) {
        setError(e instanceof Error ? e.message : "No pudimos cargar el precio.");
      }
    })();
  }, [clase.id, isSignedIn, getToken]);

  const publico = cot?.precioPublico ?? clase.precioPublico ?? 0;
  const comunidad = cot?.precioComunidad ?? clase.precioComunidad ?? 0;
  const valorCredito = cot?.valorCredito ?? 8000;
  const precio = cot?.esComunidad ? comunidad : publico;
  const plata = precio - creditos * valorCredito;

  async function pagar() {
    setError(null);
    setPagando(true);
    try {
      const token = await getToken();
      const r = await apiFetch<{ ok: boolean; url: string }>(`/experiencias-premium/${clase.id}`, token, {
        method: "POST",
        body: { creditos },
      });
      await WebBrowser.openBrowserAsync(r.url);
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos abrir el pago.");
    } finally {
      setPagando(false);
    }
  }

  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <Text style={styles.muted}>Precio público general</Text>
        <Text style={styles.precioPublico}>{cop(publico)}</Text>
      </View>
      <View style={[styles.row, styles.rowBorder]}>
        <Text style={styles.label}>Precio Comunidad UNIQUE</Text>
        <Text style={styles.precioComunidad}>{cop(comunidad)}</Text>
      </View>

      {!isSignedIn ? (
        <>
          <Text style={styles.nota}>
            Crea tu cuenta para reservar. Con un plan UNIQUE pagas {cop(comunidad)} y puedes usar tus créditos.
          </Text>
          <Pressable style={styles.boton} onPress={() => router.push("/sign-up")}>
            <Text style={styles.botonTexto}>Crear cuenta y reservar</Text>
          </Pressable>
        </>
      ) : !cot ? (
        error ? null : <ActivityIndicator style={{ marginTop: 12 }} color="#063009" />
      ) : (
        <>
          {cot.esComunidad && cot.maxCreditos > 0 && (
            <View style={styles.creditosBox}>
              <Text style={styles.label}>¿Cuántos créditos quieres usar?</Text>
              <Text style={styles.maxTxt}>
                Máximo puedes usar {cot.maxCreditos} {cot.maxCreditos === 1 ? "crédito" : "créditos"} en esta experiencia.
              </Text>
              <View style={styles.stepper}>
                <Pressable
                  style={[styles.stepBtn, creditos <= 0 && styles.stepOff]}
                  onPress={() => setCreditos((c) => Math.max(0, c - 1))}
                  disabled={creditos <= 0}
                >
                  <Text style={styles.stepTxt}>−</Text>
                </Pressable>
                <View style={{ alignItems: "center" }}>
                  <Text style={styles.big}>{creditos}</Text>
                  <Text style={styles.small}>{creditos === 1 ? "crédito" : "créditos"}</Text>
                </View>
                <Pressable
                  style={[styles.stepBtn, creditos >= cot.maxCreditos && styles.stepOff]}
                  onPress={() => setCreditos((c) => Math.min(cot.maxCreditos, c + 1))}
                  disabled={creditos >= cot.maxCreditos}
                >
                  <Text style={styles.stepTxt}>+</Text>
                </Pressable>
              </View>
            </View>
          )}

          {cot.esComunidad ? (
            <View style={styles.resumen}>
              <View style={styles.row}>
                <Text style={styles.resumenMuted}>Precio público general</Text>
                <Text style={styles.resumenTxt}>{cop(publico)}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.resumenMuted}>Descuento Comunidad UNIQUE</Text>
                <Text style={styles.resumenLime}>−{cop(publico - comunidad)}</Text>
              </View>
              {creditos > 0 && (
                <View style={styles.row}>
                  <Text style={styles.resumenMuted}>Pagas con {creditos} {creditos === 1 ? "crédito" : "créditos"}</Text>
                  <Text style={styles.resumenTxt}>−{cop(creditos * valorCredito)}</Text>
                </View>
              )}
              <View style={[styles.row, styles.resumenTotal]}>
                <Text style={styles.resumenBold}>Pagas en plata</Text>
                <Text style={styles.resumenBold}>{cop(plata)}</Text>
              </View>
            </View>
          ) : (
            <Text style={styles.nota}>Con un plan UNIQUE pagarías {cop(comunidad)} y podrías usar tus créditos.</Text>
          )}

          <Pressable style={styles.boton} onPress={pagar} disabled={pagando}>
            {pagando ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.botonTexto}>
                {creditos > 0
                  ? `Pagar ${creditos} ${creditos === 1 ? "crédito" : "créditos"} + ${cop(plata)}`
                  : `Pagar ${cop(plata)}`}
              </Text>
            )}
          </Pressable>
          <Text style={styles.small}>Puedes cancelar hasta 5 días antes y te devolvemos todo.</Text>
        </>
      )}
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderColor: "#0630091a", borderRadius: 16, padding: 14, marginTop: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", paddingVertical: 4 },
  rowBorder: { borderTopWidth: 1, borderTopColor: "#0630091a" },
  muted: { color: "#06300999", fontSize: 13 },
  label: { color: "#063009", fontSize: 14, fontWeight: "700" },
  precioPublico: { color: "#063009", fontSize: 15, fontWeight: "700" },
  precioComunidad: { color: "#063009", fontSize: 20, fontWeight: "900" },
  nota: { color: "#063009b3", fontSize: 13, marginTop: 10 },
  creditosBox: { backgroundColor: "#D4FF3F4d", borderRadius: 14, padding: 12, marginTop: 10 },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 },
  stepBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#063009", alignItems: "center", justifyContent: "center" },
  stepOff: { opacity: 0.25 },
  maxTxt: { color: "#063009b3", fontSize: 12, marginTop: 2 },
  stepTxt: { color: "#fff", fontSize: 24, fontWeight: "700", marginTop: -2 },
  big: { color: "#063009", fontSize: 24, fontWeight: "900" },
  small: { color: "#06300980", fontSize: 11, textAlign: "center", marginTop: 6 },
  resumen: { backgroundColor: "#063009", borderRadius: 14, padding: 12, marginTop: 10 },
  resumenMuted: { color: "#ffffffb3", fontSize: 13 },
  resumenTxt: { color: "#fff", fontSize: 13 },
  resumenLime: { color: "#D4FF3F", fontSize: 13, fontWeight: "700" },
  resumenTotal: { borderTopWidth: 1, borderTopColor: "#ffffff26", marginTop: 4, paddingTop: 6 },
  resumenBold: { color: "#fff", fontSize: 14, fontWeight: "800" },
  boton: { backgroundColor: "#FF4F3F", borderRadius: 999, paddingVertical: 14, alignItems: "center", marginTop: 12 },
  botonTexto: { color: "#fff", fontSize: 14, fontWeight: "800" },
  error: { color: "#FF4F3F", fontSize: 13, marginTop: 8 },
});
