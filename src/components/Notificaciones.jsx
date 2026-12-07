// Mensajes breves de confirmación (por ejemplo, "Tutoría asignada"), con Toast de React-Bootstrap.
import { Toast, ToastContainer } from 'react-bootstrap';
import { useEstado } from '../estado.jsx';

const ICONO = {
  exito: <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor" /><path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  info: <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor" /><path d="M12 11v6M12 7.5v.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></svg>,
};

export default function Notificaciones() {
  const { notificaciones, descartarNotificacion } = useEstado();
  return (
    <ToastContainer className="notificaciones p-3" position="bottom-end" containerPosition="fixed" aria-live="polite">
      {notificaciones.map((n) => (
        <Toast key={n.id} className={`notificacion ${n.tipo}`} onClose={() => descartarNotificacion(n.id)} delay={3500} autohide>
          <Toast.Body>
            <span className="icono">{ICONO[n.tipo] ?? ICONO.info}</span>
            <span className="cuerpo"><strong>{n.titulo}</strong>{n.texto && <span>{n.texto}</span>}</span>
            <button type="button" className="btn-close" aria-label="Cerrar" onClick={() => descartarNotificacion(n.id)} />
          </Toast.Body>
        </Toast>
      ))}
    </ToastContainer>
  );
}
