// Estado global: datos publicados desde el Data Warehouse, sesión y tutorías asignadas.
import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, addDoc, onSnapshot, updateDoc, doc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, firebaseActivo } from './firebase.js';

const Ctx = createContext(null);
const CLAVE_DEMO = 'proyecta.tutorias.demo';
const CLAVE_SESION = 'proyecta.sesion.demo';

function leerLocal(clave, defecto) {
  try { const v = localStorage.getItem(clave); return v ? JSON.parse(v) : defecto; } catch { return defecto; }
}
function guardarLocal(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); } catch { /* sin almacenamiento: se queda en memoria */ }
}

export function ProveedorEstado({ children }) {
  const [datos, setDatos] = useState(null);
  const [errorDatos, setErrorDatos] = useState(null);
  const [usuario, setUsuario] = useState(undefined); // undefined = verificando
  const [tutorias, setTutorias] = useState([]);
  const [guardando, setGuardando] = useState(() => new Set());   // matrículas que se están guardando
  const [aviso, setAviso] = useState(null);                       // error visible (por ejemplo, permisos de Firestore)
  const [notificaciones, setNotificaciones] = useState([]);       // mensajes breves de confirmación (toasts)

  const notificar = useCallback((titulo, texto = '', tipo = 'exito') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setNotificaciones((prev) => [...prev.slice(-3), { id, titulo, texto, tipo }]);
  }, []);
  const descartarNotificacion = useCallback((id) => setNotificaciones((prev) => prev.filter((n) => n.id !== id)), []);

  // ---- datos publicados (public/data/*.json)
  useEffect(() => {
    Promise.all(['meta', 'secciones', 'estudiantes', 'historico'].map((n) =>
      fetch(`/data/${n}.json`).then((r) => { if (!r.ok) throw new Error(n); return r.json(); })))
      .then(([meta, secciones, estudiantes, historico]) => {
        const porSeccion = new Map(secciones.map((s) => [s.id, s]));
        setDatos({ meta, secciones, estudiantes, historico, porSeccion,
          porId: new Map(estudiantes.map((e) => [e.id, e])) });
      })
      .catch((e) => setErrorDatos(`No se pudieron cargar los datos publicados (${e.message}.json). Ejecuta el paso de publicación de datos y vuelve a cargar la página.`));
  }, []);

  // ---- sesión
  useEffect(() => {
    if (firebaseActivo) return onAuthStateChanged(auth, (u) => setUsuario(u ? { correo: u.email, uid: u.uid } : null));
    setUsuario(leerLocal(CLAVE_SESION, null));
  }, []);

  const entrar = useCallback(async (correo, clave) => {
    if (firebaseActivo) { await signInWithEmailAndPassword(auth, correo, clave); return; }
    const u = { correo: correo || 'demo@universidadhorizonte.hn', uid: 'demo' };
    guardarLocal(CLAVE_SESION, u); setUsuario(u);
  }, []);
  const salir = useCallback(async () => {
    if (firebaseActivo) { await signOut(auth); return; }
    guardarLocal(CLAVE_SESION, null); setUsuario(null);
  }, []);

  // ---- tutorías asignadas (Firestore, o este navegador en modo demostración)
  useEffect(() => {
    if (!usuario) { setTutorias([]); return undefined; }
    if (firebaseActivo) {
      return onSnapshot(collection(db, 'tutorias'),
        (snap) => { setTutorias(snap.docs.map((d) => ({ id: d.id, ...d.data() }))); setAviso(null); },
        (err) => setAviso(explicarError(err, 'leer las tutorías')));
    }
    setTutorias(leerLocal(CLAVE_DEMO, []));
    return undefined;
  }, [usuario]);

  const marcar = (ids, activo) => setGuardando((prev) => {
    const n = new Set(prev); ids.forEach((i) => (activo ? n.add(i) : n.delete(i))); return n;
  });

  const nombreAsignatura = useCallback((codigo) => datos?.meta.nombresAsignaturas[codigo] ?? codigo, [datos]);

  /** Asigna una tutoría. Con { silencioso: true } no muestra la confirmación (la muestra quien asigna varias). */
  const asignarTutoria = useCallback(async (est, sesiones = 4, { silencioso = false } = {}) => {
    const nueva = { matriculaId: est.id, cuenta: est.cuenta, asignatura: est.asignatura, area: est.area, seccion: est.seccion,
      sesiones, estado: 'Asignada', estimadaAlAsignar: est.estimada, asignadaPor: usuario?.correo ?? '' };
    const confirmar = () => { if (!silencioso) notificar('Tutoría asignada', `Cuenta ${est.cuenta}, ${nombreAsignatura(est.asignatura)}: ${sesiones} sesiones.`); };
    if (firebaseActivo) {
      marcar([est.id], true);
      try { await addDoc(collection(db, 'tutorias'), { ...nueva, creada: serverTimestamp() }); setAviso(null); confirmar(); return true; }
      catch (err) { setAviso(explicarError(err, 'asignar la tutoría')); return false; }
      finally { marcar([est.id], false); }
    }
    setTutorias((prev) => { const t = [...prev, { ...nueva, id: `demo-${est.id}-${Date.now()}`, creada: new Date().toISOString() }]; guardarLocal(CLAVE_DEMO, t); return t; });
    confirmar();
    return true;
  }, [usuario, notificar, nombreAsignatura]);

  // Asigna a varios estudiantes; si Firestore rechaza uno, se detiene. Muestra una sola confirmación al final.
  const asignarVarias = useCallback(async (lista, sesiones = 4) => {
    let hechas = 0;
    for (const est of lista) {
      const ok = await asignarTutoria(est, sesiones, { silencioso: true });
      if (!ok) break;
      hechas += 1;
    }
    if (hechas > 0) notificar(hechas === 1 ? 'Tutoría asignada' : `${hechas} tutorías asignadas`, `${sesiones} sesiones cada una.`);
    return hechas === lista.length;
  }, [asignarTutoria, notificar]);

  const actualizarTutoria = useCallback(async (id, cambios) => {
    const texto = cambios.estado ? `Estado: ${cambios.estado}.` : `Sesiones: ${cambios.sesiones}.`;
    if (firebaseActivo) {
      try { await updateDoc(doc(db, 'tutorias', id), cambios); setAviso(null); notificar('Tutoría actualizada', texto); }
      catch (err) { setAviso(explicarError(err, 'actualizar la tutoría')); }
      return;
    }
    setTutorias((prev) => { const t = prev.map((x) => (x.id === id ? { ...x, ...cambios } : x)); guardarLocal(CLAVE_DEMO, t); return t; });
    notificar('Tutoría actualizada', texto);
  }, [notificar]);

  const quitarTutoria = useCallback(async (id) => {
    if (firebaseActivo) {
      try { await deleteDoc(doc(db, 'tutorias', id)); setAviso(null); notificar('Tutoría quitada', '', 'info'); }
      catch (err) { setAviso(explicarError(err, 'quitar la tutoría')); }
      return;
    }
    setTutorias((prev) => { const t = prev.filter((x) => x.id !== id); guardarLocal(CLAVE_DEMO, t); return t; });
    notificar('Tutoría quitada', '', 'info');
  }, [notificar]);

  const tutoriaDe = useMemo(() => new Map(tutorias.map((t) => [t.matriculaId, t])), [tutorias]);

  const valor = { datos, errorDatos, usuario, entrar, salir, tutorias, tutoriaDe, asignarTutoria, asignarVarias, actualizarTutoria, quitarTutoria,
    guardando, aviso, cerrarAviso: () => setAviso(null), notificaciones, descartarNotificacion, firebaseActivo };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export const useEstado = () => useContext(Ctx);

// Traduce los errores de Firebase a un mensaje con la solución.
function explicarError(err, accion) {
  const codigo = err?.code ?? '';
  if (codigo === 'permission-denied') {
    return `No se pudo ${accion}: Firestore rechazó la operación por permisos. Falta publicar las reglas de seguridad `
      + '(consola de Firebase > Firestore Database > Reglas: pega el contenido de firestore.rules y publica, '
      + 'o ejecuta "firebase deploy --only firestore:rules").';
  }
  if (codigo === 'not-found' || codigo === 'failed-precondition') {
    return `No se pudo ${accion}: el proyecto de Firebase todavía no tiene base de datos Firestore. Créala en la consola (Firestore Database > Crear base de datos).`;
  }
  if (codigo === 'unauthenticated') return `No se pudo ${accion}: la sesión expiró. Cierra sesión y vuelve a entrar.`;
  if (codigo === 'unavailable') return `No se pudo ${accion}: no hay conexión con Firebase. Revisa tu internet y vuelve a intentarlo.`;
  return `No se pudo ${accion} (${codigo || err?.message || 'error desconocido'}).`;
}

// ---- utilidades compartidas
export const pct = (x, dec = 0) => (x === null || x === undefined ? 'Sin dato' : `${(x * 100).toFixed(dec)} %`);
export const nota = (x) => (x === null || x === undefined ? '—' : x.toFixed(0));
export function prioridad(e) {
  // 1.º criterio: en riesgo y cerca de 65 (lo más recuperable con unas 4 tutorías: unos 6 puntos debajo).
  // 2.º criterio (desempate dentro del mismo punto): menor asistencia y sin tutorías previas,
  //    porque son quienes más pueden ganar con el apoyo. El desempate nunca supera 2 puntos de prioridad.
  const distancia = Math.max(0, 65 - e.estimada);
  const base = e.riesgo === 'alto' ? 100 - Math.abs(Math.round(distancia) - 6) * 2 : e.riesgo === 'medio' ? 40 - (e.estimada - 65) : 0;
  const asistencia = e.asistencia === null || e.asistencia === undefined ? 0.85 : e.asistencia;
  return base + (1 - asistencia) + (e.tutorias5 === 0 ? 0.8 : 0) + (e.entregas !== null ? (1 - e.entregas) * 0.2 : 0);
}
