import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useEstado } from './estado.jsx';
import Login from './pages/Login.jsx';
import Panel from './pages/Panel.jsx';
import Secciones from './pages/Secciones.jsx';
import Seccion from './pages/Seccion.jsx';
import Estudiante from './pages/Estudiante.jsx';
import Tutorias from './pages/Tutorias.jsx';
import Modelo from './pages/Modelo.jsx';

const Icono = ({ d }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

export default function App() {
  const { usuario, salir, datos, errorDatos, tutoriaDe, firebaseActivo, aviso, cerrarAviso } = useEstado();
  if (usuario === undefined) return <div className="vacio">Verificando la sesión…</div>;
  if (!usuario) return <Login />;

  const sinTutoria = datos ? datos.estudiantes.filter((e) => e.riesgo === 'alto' && !tutoriaDe.has(e.id)).length : 0;
  return (
    <div className="app">
      <nav className="nav" aria-label="Secciones de PROYECTA">
        <div className="marca">
          <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#2b4d46" /><rect x="6" y="19" width="20" height="3" rx="1.5" fill="#f4f6f5" opacity=".35" /><rect x="6" y="19" width="12" height="3" rx="1.5" fill="#f4f6f5" /><rect x="17.5" y="9" width="2" height="16" rx="1" fill="#f2b705" /></svg>
          <div><strong>PROYECTA</strong><span>Universidad Horizonte</span></div>
        </div>
        <NavLink to="/" end><Icono d="M3 12h4l3-8 4 16 3-8h4" />Panel</NavLink>
        <NavLink to="/secciones"><Icono d="M4 5h16M4 12h16M4 19h10" />Secciones</NavLink>
        <NavLink to="/tutorias"><Icono d="M12 3 2 8l10 5 10-5-10-5zM6 10.5V16c3 2 9 2 12 0v-5.5" />Tutorías {sinTutoria > 0 && <span className="cuenta" title="Estudiantes en riesgo sin tutoría">{sinTutoria}</span>}</NavLink>
        <NavLink to="/modelo"><Icono d="M4 20V10M10 20V4M16 20v-7M22 20H2" />Cómo se estima</NavLink>
        <div className="pie">
          <div>{usuario.correo}</div>
          {!firebaseActivo && <div>Modo demostración</div>}
          <button type="button" onClick={salir}>Cerrar sesión</button>
        </div>
      </nav>
      <main className="contenido">
        {errorDatos && <div className="aviso demo" role="alert">{errorDatos}</div>}
        {aviso && (
          <div className="aviso error" role="alert">
            <span>{aviso}</span>
            <button type="button" className="boton secundario chico" onClick={cerrarAviso}>Cerrar</button>
          </div>
        )}
        {!datos && !errorDatos && <div className="vacio">Cargando datos del período…</div>}
        {datos && (
          <Routes>
            <Route path="/" element={<Panel />} />
            <Route path="/secciones" element={<Secciones />} />
            <Route path="/secciones/:id" element={<Seccion />} />
            <Route path="/estudiantes/:id" element={<Estudiante />} />
            <Route path="/tutorias" element={<Tutorias />} />
            <Route path="/modelo" element={<Modelo />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
    </div>
  );
}
