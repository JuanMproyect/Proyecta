// Componentes visuales compartidos
import { useEffect, useId, useRef, useState } from 'react';
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import { useEstado } from '../estado.jsx';

const ICONOS = {
  alto: <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1 11 10H1z" fill="currentColor" /></svg>,
  medio: <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="1.5" y="1.5" width="9" height="9" rx="1" fill="currentColor" transform="rotate(45 6 6)" /></svg>,
  bajo: <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="currentColor" /></svg>,
};
const TEXTO = { alto: 'En riesgo', medio: 'Atención', bajo: 'Va bien' };
export const COLOR_RIESGO = { alto: 'var(--alto)', medio: 'var(--medio)', bajo: 'var(--bajo)' };

export function Riesgo({ nivel }) {
  return <span className={`riesgo ${nivel}`}>{ICONOS[nivel]}{TEXTO[nivel]}</span>;
}

/** true cuando la pantalla es de teléfono (menos de 768 px de ancho). */
export function useMovil() {
  const consulta = '(max-width: 767.98px)';
  const [movil, setMovil] = useState(() => typeof window !== 'undefined' && window.matchMedia(consulta).matches);
  useEffect(() => {
    const mq = window.matchMedia(consulta);
    const cambio = () => setMovil(mq.matches);
    mq.addEventListener('change', cambio);
    return () => mq.removeEventListener('change', cambio);
  }, []);
  return movil;
}

const AVISO_NIVEL = {
  alto: 'Debajo de 65: en riesgo de reprobar.',
  medio: 'Entre 65 y 74: aprobaría, pero con poco margen.',
  bajo: '75 o más: va bien.',
};

/** Parte de la barra que muestra un globo de ayuda al pasar el cursor (o al tocarla en el teléfono). */
function Zona({ globo, className, style, enfocable = false }) {
  const id = useId();
  return (
    <OverlayTrigger placement="top" delay={{ show: 40, hide: 0 }}
      overlay={<Tooltip id={`globo${id}`} className="globo-nota">{globo}</Tooltip>}>
      <div className={className} style={style} tabIndex={enfocable ? 0 : undefined} />
    </OverlayTrigger>
  );
}

/**
 * Barra de nota de 0 a 100:
 *  - verde sólido: puntos ya ganados hasta la semana 5;
 *  - rayado del color del riesgo: lo que se estima que ganará de la semana 6 a la 11;
 *  - perilla: la nota final estimada (con margen ± error del modelo en la versión grande);
 *  - línea: la nota mínima de 65.
 * Cada parte explica lo que es al pasar el cursor.
 */
export function NotaBar({ est, grande = false, simulada }) {
  const { datos } = useEstado();
  const tactil = useRef(false);
  const mae = datos?.meta.maeModelo ?? 6;
  const valor = simulada ?? est.estimada;
  const nivel = valor < 65 ? 'alto' : valor < 75 ? 'medio' : 'bajo';
  const lo = Math.max(0, valor - mae), hi = Math.min(100, valor + mae);
  const ganado = Math.min(100, est.puntos5);
  const porGanar = Math.max(0, valor - ganado);
  const n0 = (x) => x.toFixed(0), n1 = (x) => x.toFixed(1);

  return (
    <div className={`notabar ${nivel}${grande ? ' grande' : ''}`} role="img"
      aria-label={`Lleva ${n1(est.puntos5)} puntos ganados. Nota final estimada ${n0(valor)}, entre ${n0(lo)} y ${n0(hi)}. Nota mínima 65.`}
      onPointerDown={(e) => { tactil.current = e.pointerType !== 'mouse'; }}
      onClick={(e) => { if (tactil.current) e.stopPropagation(); }}>
      <div className="riel" />
      <div className="relleno ganado" style={{ width: `${ganado}%` }} />
      {porGanar > 0 && <div className="relleno por-ganar" style={{ left: `${ganado}%`, width: `${porGanar}%` }} />}
      {grande && <div className="margen" style={{ left: `${lo}%`, width: `${hi - lo}%` }} />}
      <div className="minima" style={{ left: '65%' }}><span>65</span></div>
      <div className="perilla" style={{ left: `${valor}%` }} />

      {/* zonas sensibles al cursor, más grandes que lo que se dibuja */}
      <Zona className="zona zona-ganado" style={{ left: 0, width: `${ganado}%` }}
        globo={<><strong>Puntos ya ganados: {n1(est.puntos5)}</strong><span>De {n1(est.posibles5)} puntos posibles hasta la semana 5{est.pct5 != null ? ` (${n0(100 * est.pct5)} %)` : ''}. El período completo vale 100 puntos.</span></>} />
      {porGanar > 0 && (
        <Zona className="zona" style={{ left: `${ganado}%`, width: `${porGanar}%` }}
          globo={<><strong>Lo que se estima que ganará: +{n1(porGanar)}</strong><span>Puntos que le faltan entre las semanas 6 y 11 para llegar a la nota estimada{simulada !== undefined ? ', con el apoyo simulado' : ''}.</span></>} />
      )}
      <Zona className="zona minima-zona" style={{ left: '65%' }}
        globo={<><strong>Nota mínima para aprobar: 65</strong><span>Quien queda a la izquierda de esta línea reprobaría.</span></>} />
      <Zona className="zona perilla-zona" style={{ left: `${valor}%` }} enfocable
        globo={<><strong>{simulada !== undefined ? 'Nota estimada con el apoyo' : 'Nota final estimada'}: {n0(valor)}</strong>
          <span>Puede quedar entre {n0(lo)} y {n0(hi)} (± {n1(mae)} puntos, el error promedio del modelo).</span>
          <span className={`globo-nivel ${nivel}`}>{AVISO_NIVEL[nivel]}</span></>} />
    </div>
  );
}

export function LeyendaNota({ conMargen = false }) {
  const { datos } = useEstado();
  return (
    <div className="leyenda-nota">
      <span><i className="m-ganado" />Puntos ya ganados</span>
      <span><i className="m-por-ganar" />Lo que se estima que ganará</span>
      <span><i className="m-perilla" />Nota final estimada</span>
      {conMargen && <span><i className="m-margen" />Margen ± {datos?.meta.maeModelo.toFixed(1)} (error promedio)</span>}
      <span><i className="m-minima" />Nota mínima 65</span>
      <span className="muted d-none d-md-inline-flex">Pasa el cursor sobre la barra para ver los números.</span>
      <span className="muted d-md-none">Toca la barra para ver los números.</span>
    </div>
  );
}

/** Las 11 semanas del período, con la semana actual marcada y los exámenes señalados. */
export function RelojPeriodo() {
  const { datos } = useEstado();
  if (!datos) return null;
  const { semana, semanasPeriodo, periodoActual } = datos.meta;
  return (
    <div className="reloj" aria-label={`Período ${periodoActual}, semana ${semana} de ${semanasPeriodo}`}>
      <div className="reloj-semanas">
        {Array.from({ length: semanasPeriodo }, (_, i) => i + 1).map((s) => (
          <span key={s} title={`Semana ${s}${s === 5 ? ': examen del I Parcial' : s === 10 ? ': examen del II Parcial' : ''}`}
            className={`${s < semana ? 'pasada' : ''} ${s === semana ? 'actual' : ''} ${s === 5 || s === 10 ? 'examen' : ''}`} />
        ))}
      </div>
      <div className="reloj-texto">
        <strong>Semana {semana} de {semanasPeriodo}</strong>
        <span className="muted">Período {periodoActual}, retiros en semanas 8 y 9</span>
      </div>
    </div>
  );
}

export function Encabezado({ titulo, texto, migas, children }) {
  return (
    <header className="encabezado">
      <div>
        {migas && <div className="migas">{migas}</div>}
        <h1>{titulo}</h1>
        {texto && <p>{texto}</p>}
      </div>
      {children}
    </header>
  );
}
