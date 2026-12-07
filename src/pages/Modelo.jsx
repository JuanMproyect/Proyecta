import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useEstado } from '../estado.jsx';
import { Encabezado, useMovil } from '../components/ui.jsx';

const ejes = { stroke: '#c2c2c2', tick: { fill: '#55625f', fontSize: 12 } };
const NOMBRES_VAR = {
  pct_puntos_sem5: 'Puntos a la semana 5', pct_examen_I: 'Examen del I Parcial', reprobadas_previas: 'Asignaturas reprobadas antes',
  promedio_bachillerato: 'Promedio de bachillerato', tasa_asistencia_sem5: 'Asistencia', tasa_entrega_sem5: 'Actividades entregadas',
  edad: 'Edad', horas_trabajo_semana: 'Horas de trabajo', carga_periodo: 'Asignaturas del período', entregas_tardias_sem5: 'Entregas tardías',
  tutorias_sem5: 'Tutorías hasta la semana 5', colegio_publico: 'Colegio público', sin_asistencia: 'Modalidad sin asistencia',
};

export default function Modelo() {
  const { datos } = useEstado();
  const { meta } = datos;
  const movil = useMovil();
  const ejeY = movil ? { width: 118, tick: { fill: '#55625f', fontSize: 11 } } : { width: 190 };
  const errores = meta.modelos.map((m) => ({ nombre: m.nombre, MAE: m.mae }));
  const imp = meta.importancia.map((i) => ({ variable: NOMBRES_VAR[i.variable] ?? i.variable, valor: +(100 * i.importancia).toFixed(1) }));
  return (
    <>
      <Encabezado titulo="Cómo se estima la nota" texto="La estimación usa lo que se sabe de cada estudiante al cierre del I Parcial: los puntos ganados, el examen, la asistencia, las entregas, las tutorías y sus antecedentes." />
      {meta.origenEstimaciones === 'demostracion' && (
        <div className="aviso demo" style={{ marginBottom: 18 }}>
          Las estimaciones que ves vienen de un modelo de demostración. Se reemplazarán por las del modelo entrenado en KNIME al publicar los datos del Data Warehouse.
        </div>
      )}
      <div className="row g-3">
        <div className="col-12 col-xl-6">
        <section className="hoja bloque h-100">
          <h2>Error promedio de cada método</h2>
          <p className="muted small">Puntos que se equivoca en promedio (MAE) al estimar la nota final de {meta.prueba.periodos}; menos es mejor.</p>
          <div style={{ height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={errores} layout="vertical" margin={{ left: movil ? 0 : 20, right: 40 }}>
                <CartesianGrid horizontal={false} stroke="#e7e7e7" />
                <XAxis type="number" {...ejes} />
                <YAxis type="category" dataKey="nombre" {...ejes} {...ejeY} />
                <Tooltip formatter={(v) => `${v} puntos`} />
                <Bar dataKey="MAE" fill="#257de0" radius={[0, 4, 4, 0]} barSize={22}>
                  <LabelList dataKey="MAE" position="right" style={{ fill: '#18211f', fontSize: 12 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        </div>
        <div className="col-12 col-xl-6">
        <section className="hoja bloque h-100">
          <h2>Qué pesa más en la estimación</h2>
          <p className="muted small">Importancia de cada variable (porcentaje del total), calculada con un Gradient Boosted Trees equivalente entrenado con los mismos datos de 2025.</p>
          {imp.length === 0 ? <p className="vacio">La importancia de variables se publica junto con el modelo de KNIME.</p> : (
            <div style={{ height: 250 }}>
              <ResponsiveContainer>
                <BarChart data={imp} layout="vertical" margin={{ left: movil ? 0 : 20, right: movil ? 16 : 40 }}>
                  <CartesianGrid horizontal={false} stroke="#e7e7e7" />
                  <XAxis type="number" unit=" %" {...ejes} />
                  <YAxis type="category" dataKey="variable" {...ejes} {...ejeY} />
                  <Tooltip formatter={(v) => `${v} %`} />
                  <Bar dataKey="valor" fill="#257de0" radius={[0, 4, 4, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
        </div>
      </div>
      <section className="hoja hoja-lista" style={{ marginTop: 18 }}>
        <div className="bloque" style={{ paddingBottom: 6 }}>
          <h2>Comparación completa</h2>
          <p className="muted small">Entrenado con {meta.entrenamiento.periodos} ({meta.entrenamiento.n.toLocaleString('es-HN')} matrículas) y probado con {meta.prueba.periodos} ({meta.prueba.n.toLocaleString('es-HN')}). Detección = estudiantes que terminaron con menos de 65 y el método marcó en riesgo.</p>
        </div>
        <div className="tabla-envoltura">
          <table className="tabla-tarjetas">
            <thead><tr><th>Método</th><th className="der">Error promedio (MAE)</th><th className="der">RMSE</th><th className="der">R²</th><th className="der">Detecta a quienes reprueban</th><th className="der">Acierta cuando marca riesgo</th></tr></thead>
            <tbody>{meta.modelos.map((m) => (
              <tr key={m.nombre}><td className="c-titulo">{m.nombre}</td><td className="der num" data-label="Error (MAE)">{m.mae.toFixed(2)}</td><td className="der num" data-label="RMSE">{m.rmse.toFixed(2)}</td>
                <td className="der num" data-label="R²">{m.r2.toFixed(3)}</td><td className="der num" data-label="Detecta a quienes reprueban">{(100 * m.recall).toFixed(0)} %</td><td className="der num c-doble" data-label="Acierta cuando marca riesgo">{(100 * m.precision).toFixed(0)} %</td></tr>))}
            </tbody>
          </table>
        </div>
        <div className="bloque">
          <p className="small muted">Simulador: cada sesión de tutoría entre las semanas 6 y 10 se asocia con +{meta.simulador.puntos_por_tutoria} puntos, y cada 10 puntos porcentuales más de asistencia con +{meta.simulador.puntos_por_10pct_asistencia}, comparando estudiantes con un desempeño similar a la semana 5. Datos publicados el {meta.generado}.</p>
        </div>
      </section>
    </>
  );
}
