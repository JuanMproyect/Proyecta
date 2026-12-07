import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { pct, useEstado } from '../estado.jsx';
import { Encabezado, LeyendaNota, NotaBar, Riesgo } from '../components/ui.jsx';

export default function Estudiante() {
  const { id } = useParams();
  const { datos, tutoriaDe, asignarTutoria, guardando } = useEstado();
  const e = datos.porId.get(Number(id));
  const [tutorias, setTutorias] = useState(4);
  const [asistenciaExtra, setAsistenciaExtra] = useState(0);
  if (!e) return <div className="vacio">No existe la matrícula {id}. <Link to="/secciones">Volver a secciones</Link></div>;

  const sec = datos.porSeccion.get(e.seccion);
  const sim = datos.meta.simulador;
  const nombre = datos.meta.nombresAsignaturas[e.asignatura] ?? e.asignatura;
  const maxAsis = e.asistencia === null ? 0 : Math.round((1 - e.asistencia) * 100);
  const mejora = tutorias * sim.puntos_por_tutoria + (asistenciaExtra / 10) * sim.puntos_por_10pct_asistencia;
  const simulada = Math.min(100, e.estimada + mejora);
  const t = tutoriaDe.get(e.id);
  const pasa = e.estimada < 65 && simulada >= 65;

  return (
    <>
      <Encabezado titulo={`Cuenta ${e.cuenta}`}
        migas={<><Link to="/secciones">Secciones</Link> / <Link to={`/secciones/${e.seccion}`}>{sec?.codigo}</Link> / Estudiante</>}
        texto={`${nombre}, ${e.modalidad}. ${e.carga} asignaturas este período.`}>
        <Riesgo nivel={e.riesgo} />
      </Encabezado>

      <div className="row g-3">
        <div className="col-12 col-xl-6">
        <section className="hoja bloque h-100">
          <h2>Nota final estimada</h2>
          <p className="muted small">Calculada con lo que se sabe al cierre de la semana 5.</p>
          <div className="estimacion" style={{ margin: '14px 0 6px' }}>
            <span className="grande num">{e.estimada.toFixed(0)}</span>
            <span className="muted">entre {Math.max(0, e.estimada - datos.meta.maeModelo).toFixed(0)} y {Math.min(100, e.estimada + datos.meta.maeModelo).toFixed(0)} puntos</span>
          </div>
          <NotaBar est={e} grande />
          <LeyendaNota conMargen />
          <dl className="datos-lista" style={{ marginTop: 18 }}>
            <div><dt>Puntos ganados hasta la semana 5</dt><dd className="num">{e.puntos5.toFixed(1)} de {e.posibles5.toFixed(1)} posibles ({pct(e.pct5)})</dd></div>
            <div><dt>Examen del I Parcial</dt><dd className="num">{pct(e.examen1)}</dd></div>
            <div><dt>Asistencia</dt><dd className="num">{e.asistencia === null ? 'Sin sesiones (modalidad Virtual)' : pct(e.asistencia)}</dd></div>
            <div><dt>Actividades entregadas</dt><dd className="num">{pct(e.entregas)}{e.tardias ? `, ${e.tardias} con atraso` : ''}</dd></div>
            <div><dt>Tutorías hasta la semana 5</dt><dd className="num">{e.tutorias5}</dd></div>
            <div><dt>Asignaturas reprobadas antes</dt><dd className="num">{e.reprobadasPrevias}</dd></div>
            <div><dt>Trabaja</dt><dd>{e.trabaja === 'Sí' ? `Sí, ${e.horas} horas por semana` : 'No'}</dd></div>
          </dl>
        </section>
        </div>

        <div className="col-12 col-xl-6">
        <section className="hoja bloque h-100">
          <h2>¿Qué pasa si…?</h2>
          <p className="muted small">Mueve los controles para ver cuánto podría cambiar la nota estimada. Es una referencia basada en estudiantes con un desempeño parecido en períodos anteriores, no una garantía.</p>
          <div style={{ margin: '18px 0 8px' }}>
            <label htmlFor="tut"><strong>Tutorías entre las semanas 6 y 10: {tutorias}</strong></label>
            <input id="tut" className="form-range" type="range" min="0" max={sim.max_tutorias} value={tutorias} onChange={(ev) => setTutorias(Number(ev.target.value))} />
            <span className="muted small">Cada sesión se asocia con +{sim.puntos_por_tutoria.toFixed(1)} puntos en promedio.</span>
          </div>
          {maxAsis > 0 && (
            <div style={{ margin: '14px 0 8px' }}>
              <label htmlFor="asis"><strong>Subir la asistencia en {asistenciaExtra} puntos porcentuales</strong></label>
              <input id="asis" className="form-range" type="range" min="0" max={maxAsis} step="5" value={Math.min(asistenciaExtra, maxAsis)} onChange={(ev) => setAsistenciaExtra(Number(ev.target.value))} />
              <span className="muted small">Hoy asiste al {pct(e.asistencia)} de las sesiones.</span>
            </div>
          )}
          <div className="estimacion" style={{ margin: '18px 0 8px' }}>
            <span className="grande num">{simulada.toFixed(0)}</span>
            <span className="delta">+{mejora.toFixed(1)} puntos</span>
          </div>
          <NotaBar est={e} grande simulada={simulada} />
          <p style={{ marginTop: 12 }}>
            {pasa ? 'Con este apoyo, la estimación supera la nota mínima de 65.'
              : e.estimada < 65 ? 'Aun con este apoyo la estimación queda debajo de 65: conviene combinar la tutoría con un plan de recuperación con el docente.'
                : 'La estimación ya está sobre la nota mínima; la tutoría ayuda a asegurar el resultado.'}
          </p>
          <div style={{ marginTop: 16, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {t ? <span className="aviso">Tutoría {t.estado.toLowerCase()} ({t.sesiones} sesiones).</span>
              : <button type="button" className="boton" disabled={guardando.has(e.id)} onClick={() => asignarTutoria(e, Math.max(1, tutorias))}>{guardando.has(e.id) ? 'Guardando…' : `Asignar ${Math.max(1, tutorias)} sesiones de tutoría`}</button>}
            <Link className="boton secundario" to="/tutorias">Ver tutorías</Link>
          </div>
        </section>
        </div>
      </div>
    </>
  );
}
