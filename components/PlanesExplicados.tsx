import { Link } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { apiFetch } from "@/lib/api";
import { getCached, setCached } from "@/lib/cache";
import {
  CREDIT_PLANS,
  TRIAL_PLAN,
  PRECIO_CREDITO_SUELTO,
  MINIMO_CREDITOS_SUELTOS,
  formatCOP,
} from "@/lib/credits-pricing";

/** Lo que más le cuesta entender a la gente es cómo funcionan los créditos.
 * Igual que /planes en la web: arriba los 3 pasos, abajo cuántas clases te
 * alcanzan con cada plan, cuánto cuesta cada gimnasio y preguntas. Los
 * números vienen de los gimnasios reales (api/mobile/planes-explicados). */

type DatosPlanes = {
  minRed: number;
  maxRed: number;
  tipico: { creditos: number; ejemplos: string[] }[];
  porGimnasio: { id: string; name: string; activities: string[]; photoUrl: string | null; min: number; max: number }[];
};

const CACHE_KEY = "planesExplicados";

function useDatosPlanes(): DatosPlanes | null {
  const [datos, setDatos] = useState<DatosPlanes | null>(() => getCached<DatosPlanes>(CACHE_KEY) ?? null);
  useEffect(() => {
    apiFetch<DatosPlanes>("/planes-explicados")
      .then((d) => {
        setCached(CACHE_KEY, d);
        setDatos(d);
      })
      .catch(() => {});
  }, []);
  return datos;
}

function rango(min: number, max: number): string {
  return min === max ? `${min} créditos` : `${min} a ${max} créditos`;
}

const creditosPlanes = CREDIT_PLANS.map((p) => p.credits).join(", ").replace(/, (\d+)$/, " o $1");

export function PlanesArriba() {
  const datos = useDatosPlanes();
  const minRed = datos?.minRed ?? 4;
  const maxRed = datos?.maxRed ?? 9;
  const pasos = [
    ["Eliges tu plan", `Cada mes recibes un paquete de créditos: ${creditosPlanes}, según el plan.`],
    ["Cada clase cuesta créditos", `Depende del gimnasio y de la clase: entre ${minRed} y ${maxRed} créditos. Siempre ves cuánto cuesta antes de reservar.`],
    ["Vas a lo que quieras", "Un día pilates, otro boxeo, otro una caminata a una cascada. Reservas en el gimnasio que quieras."],
  ];
  return (
    <View style={styles.bloque}>
      <Text style={styles.kicker}>PLANES UNIQUE</Text>
      <Text style={styles.titulo}>Un plan, muchas experiencias. Así funcionan los créditos.</Text>
      <Text style={styles.sub}>
        En vez de pagar una mensualidad en cada gimnasio, con UNIQUE tienes créditos para gastar donde quieras.
      </Text>
      {pasos.map(([titulo, texto], i) => (
        <View key={titulo} style={styles.paso}>
          <View style={styles.pasoNum}>
            <Text style={styles.pasoNumText}>{i + 1}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.pasoTitulo}>{titulo}</Text>
            <Text style={styles.pasoTexto}>{texto}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function Pregunta({ q, a }: { q: string; a: string }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <Pressable style={styles.faq} onPress={() => setAbierta((v) => !v)}>
      <View style={styles.faqHeader}>
        <Text style={styles.faqQ}>{q}</Text>
        <Text style={styles.faqMas}>{abierta ? "–" : "+"}</Text>
      </View>
      {abierta && <Text style={styles.faqA}>{a}</Text>}
    </Pressable>
  );
}

export function PlanesAbajo() {
  const datos = useDatosPlanes();
  const minRed = datos?.minRed ?? 4;
  const maxRed = datos?.maxRed ?? 9;
  const starter = CREDIT_PLANS[0];
  const faqs = [
    ["¿Qué es un crédito?", `Es la moneda de UNIQUE. Tu plan te da créditos cada mes y cada clase descuenta los suyos: entre ${minRed} y ${maxRed}, según el gimnasio y la clase.`],
    ["¿Qué pasa si no uso todos mis créditos?", "Los créditos de tu plan duran 1 mes. Al renovarse el plan recibes los nuevos."],
    ["¿Y si se me acaban antes de que termine el mes?", `Compras créditos sueltos, los que necesites (mínimo ${MINIMO_CREDITOS_SUELTOS}), a ${formatCOP(PRECIO_CREDITO_SUELTO)} cada uno.`],
    ["¿Puedo cancelar?", "El plan se cobra automáticamente cada mes y lo cancelas cuando quieras. Una clase la puedes cancelar sin costo hasta 24 horas antes."],
    ["¿Puedo ir siempre al mismo gimnasio?", "Puedes ir hasta 3 veces al mes a cada gimnasio, para que conozcas más lugares. Con el resto de créditos vas a otros."],
    ["¿No sé qué plan escoger?", `Empieza con la prueba de 1 semana (${formatCOP(TRIAL_PLAN.price)}, ${TRIAL_PLAN.credits} créditos). Si no la cancelas, sigue el plan ${starter.name}. También puedes comprar créditos sueltos sin plan (mínimo ${MINIMO_CREDITOS_SUELTOS}).`],
  ];

  return (
    <View style={styles.bloque}>
      {datos && datos.tipico.length > 0 && (
        <>
          <Text style={styles.h2}>¿Qué te alcanza con cada plan?</Text>
          <Text style={styles.sub}>Depende de cuántos créditos cueste cada clase. Puedes mezclar como quieras.</Text>
          {CREDIT_PLANS.map((p) => (
            <View key={p.id} style={styles.alcanza}>
              <Text style={styles.alcanzaPlan}>{p.name?.toUpperCase()}</Text>
              <Text style={styles.alcanzaCreditos}>{p.credits} créditos</Text>
              <Text style={styles.alcanzaPrecio}>{formatCOP(p.price)} al mes</Text>
              {datos.tipico.map((t) => (
                <View key={t.creditos} style={styles.alcanzaFila}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.alcanzaTexto}>
                      Clases de <Text style={{ fontWeight: "800" }}>{t.creditos} créditos</Text>
                    </Text>
                    {t.ejemplos.length > 0 && (
                      <Text style={styles.alcanzaEjemplo} numberOfLines={1}>
                        ej. {t.ejemplos.join(", ")}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.alcanzaClases}>{Math.floor(p.credits / t.creditos)} clases</Text>
                </View>
              ))}
            </View>
          ))}
        </>
      )}

      {datos && datos.porGimnasio.length > 0 && (
        <>
          <Text style={[styles.h2, { marginTop: 28 }]}>¿Cuánto cuesta una clase en cada gimnasio?</Text>
          <Text style={styles.sub}>El costo depende del gimnasio y del tipo de clase. Así está hoy:</Text>
          <View style={styles.lista}>
            {datos.porGimnasio.map((g, i) => (
              <Link key={g.id} href={{ pathname: "/gimnasios/[id]", params: { id: g.id } }} asChild>
                <Pressable style={i === 0 ? styles.gymFila : styles.gymFilaBorde}>
                  {g.photoUrl ? (
                    <Image source={{ uri: g.photoUrl }} style={styles.gymFoto} />
                  ) : (
                    <View style={styles.gymFoto} />
                  )}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.gymNombre} numberOfLines={1}>{g.name}</Text>
                    <Text style={styles.gymActividades} numberOfLines={1}>{g.activities.join(" · ")}</Text>
                  </View>
                  <Text style={styles.gymRango}>{rango(g.min, g.max)}</Text>
                </Pressable>
              </Link>
            ))}
          </View>
        </>
      )}

      <Text style={[styles.h2, { marginTop: 28 }]}>Preguntas frecuentes</Text>
      {faqs.map(([q, a]) => (
        <Pregunta key={q} q={q} a={a} />
      ))}
    </View>
  );
}

const verde = "#063009";
const coral = "#ff4f3f";

const styles = StyleSheet.create({
  bloque: { marginBottom: 20 },
  kicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1.5, color: coral },
  titulo: { fontSize: 24, fontWeight: "800", color: verde, marginTop: 6, lineHeight: 30 },
  sub: { fontSize: 13.5, color: "#063009b3", marginTop: 6, marginBottom: 14, lineHeight: 19 },
  paso: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#0630091a",
    borderRadius: 20,
    padding: 16,
    marginBottom: 10,
  },
  pasoNum: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#d4ff3f", alignItems: "center", justifyContent: "center" },
  pasoNumText: { fontSize: 15, fontWeight: "800", color: verde },
  pasoTitulo: { fontSize: 15, fontWeight: "700", color: verde },
  pasoTexto: { fontSize: 13, color: "#063009b3", marginTop: 3, lineHeight: 18 },
  h2: { fontSize: 20, fontWeight: "800", color: verde },
  alcanza: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#0630091a",
    borderRadius: 20,
    padding: 18,
    marginBottom: 12,
  },
  alcanzaPlan: { fontSize: 11, fontWeight: "800", letterSpacing: 1.5, color: coral },
  alcanzaCreditos: { fontSize: 20, fontWeight: "800", color: verde, marginTop: 2 },
  alcanzaPrecio: { fontSize: 12.5, color: "#06300999", marginBottom: 8 },
  alcanzaFila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#0630090d",
  },
  alcanzaTexto: { fontSize: 13.5, color: verde },
  alcanzaEjemplo: { fontSize: 11.5, color: "#06300980", marginTop: 1 },
  alcanzaClases: { fontSize: 14, fontWeight: "800", color: verde },
  lista: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#0630091a", borderRadius: 20, overflow: "hidden" },
  gymFila: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  gymFilaBorde: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#0630091a",
  },
  gymFoto: { width: 44, height: 44, borderRadius: 12, backgroundColor: "#0630090d" },
  gymNombre: { fontSize: 14, fontWeight: "700", color: verde },
  gymActividades: { fontSize: 12, color: "#06300999", marginTop: 1 },
  gymRango: {
    fontSize: 12,
    fontWeight: "700",
    color: coral,
    backgroundColor: "#ff4f3f1a",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
  },
  faq: { borderBottomWidth: 1, borderBottomColor: "#0630091a", paddingVertical: 14 },
  faqHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  faqQ: { flex: 1, fontSize: 15, fontWeight: "700", color: verde },
  faqMas: { fontSize: 20, fontWeight: "700", color: coral },
  faqA: { fontSize: 13.5, color: "#063009bf", marginTop: 6, lineHeight: 19 },
});
