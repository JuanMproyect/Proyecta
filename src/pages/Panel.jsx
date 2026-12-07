import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useEstado } from '../estado.jsx';
import { Encabezado, RelojPeriodo } from '../components/ui.jsx';

const ejes = { stroke: '#c2c2c2', tick: { fill: '#55625f', fontSize: 12 } };

export default function Panel() {
  const { datos, tutoriaDe } = useEstado();
  const navegar = useNavigate();
  const { meta, estudiantes, secciones, historico } = datos;

  const r = useMemo(() => {
    const alto = estudiantes.filter((e) => e.riesgo === 'alto');
    const cubiertos = alto.filter((e) => tutoriaDe.has(e.id)).length;
    const areas = {};
    for (const e of estudiantes) {
      areas[e.area] ??= { area: e.area, total: 0, alto: 0, medio: 0 };
      areas[e.area].total += 1;
      if (e.riesgo !== 'bajo') areas[e.area][e.riesgo] += 1;
    }
    const porArea = Object.values(areas)
      .map((a) => ({ area: a.area, 'En riesgo': +(100 * a.alto / a.total).toFixed(1), 'Atención': +(100 * a.medio / a.total).toFixed(1) }))
      .sort((a, b) => b['En riesgo'] - a['En riesgo']);
    const periodos = {};
    for (const h of historico) {
      periodos[h.periodo] ??= { periodo: h.periodo, n: 0, rep: 0 };
      periodos[h.periodo].n += h.matriculas; periodos[h.periodo].rep += h.reprobacion * h.matriculas;
    }
    const serie = Object.values(periodos).filter((p) => p.periodo !== meta.periodoActual)
      .map((p) => ({ periodo: p.periodo, 'No aprobaron': +(100 * p.rep / p.n).toFixed(1) }));
    serie.push({ periodo: meta.periodoActual, 'Estimación': +(100 * alto.length / estudiantes.length).toFixed(1) });
    if (serie.length > 1) serie[serie.length - 2]['Estimación'] = serie[serie.length - 2]['No aprobaron'];
    const criticas = [...secciones].map((s) => ({ ...s, pct: s.enRiesgo / s.estudiantes })).sort((a, b) => b.pct - a.pct).slice(0, 8);
    return { alto, cubiertos, porArea, serie, criticas };
  }, [estudiantes, secciones, historico, tutoriaDe, meta]);

  const regla = meta.modelos[0];
  return (
    <>
      <Encabezado titulo="Panel del período" texto={`Estimaciones calculadas al cierre del I Parcial para ${estudiantes.length.toLocaleString('es-HN')} matrículas en ${secciones.length} secciones.`}>
        <RelojPeriodo />
      </Encabezado>

      <section className="cifras" aria-label="Resumen">
        <div className="cifra">
          <div className="valor num">{r.alto.length.toLocaleString('es-HN')}</div>
          <div className="que">matrículas con nota estimada menor a 65</div>
        </div>
        <div className="cifra">
          <div className="valor num">{(100 * r.alto.length / estudiantes.length).toFixed(1)} %</div>
          <div className="que">de las matrículas no aprobarían si nadie interviene</div>
        </div>
        <div className="cifra">
          <div className="valor num">{r.cubiertos.toLocaleString('es-HN')} de {r.alto.length.toLocaleString('es-HN')}</div>
          <div className="que">estudiantes en riesgo ya tienen tutoría asignada</div>
        </div>
        <div className="cifra">
          <div className="valor num">± {meta.maeModelo.toFixed(1)}</div>
          <div className="que">puntos de error promedio del modelo (duplicar el I Parcial se equivoca ± {regla.mae.toFixed(1)})</div>
        </div>
      </section>

      <div className="row g-3">
        <div className="col-12 col-xl-6">
        <section className="hoja bloque h-100">
          <h2>Riesgo por área</h2>
          <p className="muted small">Porcentaje de matrículas del período en cada nivel de riesgo.</p>
          <div style={{ height: 270 }}>
            <ResponsiveContainer>
              <BarChart data={r.porArea} layout="vertical" margin={{ left: 10, right: 20 }} barCategoryGap={8}>
                <CartesianGrid horizontal={false} stroke="#e7e7e7" />
                <XAxis type="number" unit=" %" {...ejes} />
                <YAxis type="category" dataKey="area" width={92} {...ejes} />
                <Tooltip formatter={(v) => `${v} %`} />
                <Legend iconType="circle" itemSorter={(i) => ['En riesgo', 'Atención'].indexOf(i.value)} wrapperStyle={{ fontSize: 13 }} formatter={(v) => <span style={{ color: '#18211f' }}>{v}</span>} />
                <Bar dataKey="En riesgo" stackId="a" fill="#dc3c3d" stroke="#fff" strokeWidth={2} />
                <Bar dataKey="Atención" stackId="a" fill="#fbb315" stroke="#fff" strokeWidth={2} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        </div>

        <div className="col-12 col-xl-6">
        <section className="hoja bloque h-100">
          <h2>Matrículas que no aprobaron, por período</h2>
          <p className="muted small">Incluye reprobados, retiros y abandonos. El período en curso muestra la estimación de la semana 5.</p>
          <div style={{ height: 270 }}>
            <ResponsiveContainer>
              <LineChart data={r.serie} margin={{ left: -10, right: 20, top: 10 }}>
                <CartesianGrid vertical={false} stroke="#e7e7e7" />
                <XAxis dataKey="periodo" {...ejes} />
                <YAxis unit=" %" domain={[0, 50]} ticks={[0, 10, 20, 30, 40, 50]} {...ejes} />
                <Tooltip formatter={(v) => `${v} %`} />
                <Legend itemSorter={(i) => ['No aprobaron', 'Estimación'].indexOf(i.value)} wrapperStyle={{ fontSize: 13 }} formatter={(v) => <span style={{ color: '#18211f' }}>{v}</span>} />
                <Line dataKey="No aprobaron" stroke="#257de0" strokeWidth={2} dot={{ r: 4 }} />
                <Line dataKey="Estimación" stroke="#257de0" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
        </div>
      </div>

      <section className="hoja hoja-lista" style={{ marginTop: 18 }}>
        <div className="bloque" style={{ paddingBottom: 6 }}>
          <h2>Secciones que más necesitan apoyo</h2>
          <p className="muted small">Ordenadas por la proporción de estudiantes con nota estimada menor a 65. <Link to="/secciones">Ver todas las secciones</Link></p>
        </div>
        <div className="tabla-envoltura">
          <table className="tabla-tarjetas">
            <thead><tr><th>Sección</th><th>Asignatura</th><th>Modalidad</th><th className="der">Estudiantes</th><th className="der">En riesgo</th><th className="der">Nota estimada promedio</th></tr></thead>
            <tbody>
              {r.criticas.map((s) => (
                <tr key={s.id} className="clic" onClick={() => navegar(`/secciones/${s.id}`)}>
                  <td className="c-titulo"><Link to={`/secciones/${s.id}`} onClick={(e) => e.stopPropagation()}>{s.codigo}</Link></td>
                  <td className="c-ancha">{meta.nombresAsignaturas[s.asignatura] ?? s.asignatura}</td>
                  <td className="c-esquina c-modalidad">{s.modalidad}</td>
                  <td className="der num" data-label="Estudiantes">{s.estudiantes}</td>
                  <td className="der num" data-label="En riesgo">{s.enRiesgo} ({(100 * s.pct).toFixed(0)} %)</td>
                  <td className="der num" data-label="Promedio">{s.promedio.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
