// Componentes visuales compartidos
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

/** Barra de nota 0–100: lo ya ganado (sólido), la estimación (punto) con su margen de error y la línea de 65. */
export function NotaBar({ est, grande = false, simulada }) {
  const { datos } = useEstado();
  const mae = datos?.meta.maeModelo ?? 6;
  const valor = simulada ?? est.estimada;
  const nivel = valor < 65 ? 'alto' : valor < 75 ? 'medio' : 'bajo';
  const lo = Math.max(0, valor - mae), hi = Math.min(100, valor + mae);
  return (
    <div className={`notabar${grande ? ' grande' : ''}`} role="img"
      aria-label={`Lleva ${est.puntos5.toFixed(1)} puntos ganados. Nota final estimada ${valor.toFixed(0)}, entre ${lo.toFixed(0)} y ${hi.toFixed(0)}.`}>
      <div className="riel" />
      <div className="ganado" style={{ width: `${Math.min(100, est.puntos5)}%` }} />
      <div className="rango" style={{ left: `${lo}%`, width: `${hi - lo}%`, background: COLOR_RIESGO[nivel] }} />
      <div className="minima" style={{ left: '65%' }} />
      <div className="punto" style={{ left: `${valor}%`, background: COLOR_RIESGO[nivel] }} />
    </div>
  );
}

export function LeyendaNota() {
  const { datos } = useEstado();
  return (
    <div className="leyenda-nota">
      <span><i style={{ background: 'var(--pizarra-2)' }} />Puntos ya ganados (de 100)</span>
      <span><i style={{ background: 'var(--alto)', opacity: 0.35, height: 10 }} />Nota final estimada ± {datos?.meta.maeModelo.toFixed(1)} puntos (error promedio del modelo)</span>
      <span><i style={{ background: 'var(--tinta)', width: 2, height: 12 }} />Nota mínima 65</span>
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
