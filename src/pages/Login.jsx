import { useState } from 'react';
import { useEstado } from '../estado.jsx';

export default function Login() {
  const { entrar, firebaseActivo } = useEstado();
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(ev) {
    ev.preventDefault();
    setError(''); setEnviando(true);
    try { await entrar(correo.trim(), clave); }
    catch { setError('Correo o contraseña incorrectos. Revisa los datos o pide acceso a la coordinación académica.'); }
    finally { setEnviando(false); }
  }

  return (
    <div className="login">
      <section className="login-lado">
        <div className="marca" style={{ padding: 0 }}>
          <svg width="40" height="40" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#2b4d46" /><rect x="6" y="19" width="20" height="3" rx="1.5" fill="#f4f6f5" opacity=".35" /><rect x="6" y="19" width="12" height="3" rx="1.5" fill="#f4f6f5" /><rect x="17.5" y="9" width="2" height="16" rx="1" fill="#f2b705" /></svg>
          <div><strong>PROYECTA</strong><span>Universidad Horizonte</span></div>
        </div>
        <div>
          <h1>Saber en la semana 5 quién necesita tutoría</h1>
          <p>Al cerrar el primer parcial, PROYECTA estima la nota final de cada estudiante en cada clase para que la tutoría llegue antes de que sea tarde.</p>
        </div>
        <p className="small">Universidad Horizonte es una institución ficticia; todos los datos son simulados.</p>
      </section>
      <section className="login-form">
        <form onSubmit={enviar}>
          <h2>Iniciar sesión</h2>
          {!firebaseActivo && (
            <div className="aviso demo">Modo demostración: escribe cualquier correo y entra. Las tutorías que asignes se guardan solo en este navegador.</div>
          )}
          <label>Correo institucional
            <input type="email" className="form-control" required={firebaseActivo} autoComplete="username" value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="docente@universidadhorizonte.hn" />
          </label>
          {firebaseActivo && (
            <label>Contraseña
              <input type="password" className="form-control" required autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} />
            </label>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="boton" type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        </form>
      </section>
    </div>
  );
}
