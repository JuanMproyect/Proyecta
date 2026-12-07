import { useState } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { Offcanvas } from 'react-bootstrap';
import { useEstado } from './estado.jsx';
import Notificaciones from './components/Notificaciones.jsx';
import Login from './pages/Login.jsx';
import Panel from './pages/Panel.jsx';
import Secciones from './pages/Secciones.jsx';
import Seccion from './pages/Seccion.jsx';
import Estudiante from './pages/Estudiante.jsx';
import Tutorias from './pages/Tutorias.jsx';
import Asignadas from './pages/Asignadas.jsx';
import Modelo from './pages/Modelo.jsx';

const Icono = ({ d }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

export const Logo = ({ tam = 34 }) => (
  <svg width={tam} height={tam} viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#2b4d46" /><rect x="6" y="19" width="20" height="3" rx="1.5" fill="#f4f6f5" opacity=".35" /><rect x="6" y="19" width="12" height="3" rx="1.5" fill="#f4f6f5" /><rect x="17.5" y="9" width="2" height="16" rx="1" fill="#f2b705" /></svg>
);

const Marca = () => (
  <div className="marca">
    <Logo />
    <div><strong>PROYECTA</strong><span>Universidad Horizonte</span></div>
  </div>
);

export default function App() {
  const { usuario, salir, datos, errorDatos, tutorias, tutoriaDe, firebaseActivo, aviso, cerrarAviso } = useEstado();
  const [menuAbierto, setMenuAbierto] = useState(false);
  if (usuario === undefined) return <div className="vacio">Verificando la sesión…</div>;
  if (!usuario) return <><Login /><Notificaciones /></>;

  const sinTutoria = datos ? datos.estudiantes.filter((e) => e.riesgo === 'alto' && !tutoriaDe.has(e.id)).length : 0;
  const cerrar = () => setMenuAbierto(false);
  return (
    <div className="app">
      {/* Barra superior: solo en teléfonos y tabletas */}
      <header className="barra-movil d-lg-none">
        <Marca />
        <button type="button" className="boton-menu" aria-label="Abrir el menú" aria-controls="menu-principal" aria-expanded={menuAbierto} onClick={() => setMenuAbierto(true)}>
          <Icono d="M4 6h16M4 12h16M4 18h16" />
        </button>
      </header>

      {/* Menú: columna fija en pantallas grandes, panel deslizable en pantallas pequeñas */}
      <Offcanvas id="menu-principal" show={menuAbierto} onHide={cerrar} responsive="lg" placement="start" className="menu-lateral" aria-label="Menú de PROYECTA">
        <Offcanvas.Header closeButton closeVariant="white" className="d-lg-none">
          <Offcanvas.Title as="div"><Marca /></Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          <nav className="menu" aria-label="Secciones de PROYECTA">
            <div className="d-none d-lg-block"><Marca /></div>
            <NavLink to="/" end onClick={cerrar}><Icono d="M3 12h4l3-8 4 16 3-8h4" />Panel</NavLink>
            <NavLink to="/secciones" onClick={cerrar}><Icono d="M4 5h16M4 12h16M4 19h10" />Secciones</NavLink>
            <NavLink to="/tutorias" onClick={cerrar}><Icono d="M12 3 2 8l10 5 10-5-10-5zM6 10.5V16c3 2 9 2 12 0v-5.5" />Tutorías {sinTutoria > 0 && <span className="cuenta" title="Estudiantes en riesgo sin tutoría">{sinTutoria}</span>}</NavLink>
            <NavLink to="/asignadas" onClick={cerrar}><Icono d="M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" />Asignadas {tutorias.length > 0 && <span className="cuenta neutra" title="Tutorías asignadas">{tutorias.length}</span>}</NavLink>
            <NavLink to="/modelo" onClick={cerrar}><Icono d="M4 20V10M10 20V4M16 20v-7M22 20H2" />Cómo se estima</NavLink>
            <div className="pie">
              <div className="text-truncate" title={usuario.correo}>{usuario.correo}</div>
              {!firebaseActivo && <div>Modo demostración</div>}
              <button type="button" onClick={salir}>Cerrar sesión</button>
            </div>
          </nav>
        </Offcanvas.Body>
      </Offcanvas>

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
            <Route path="/asignadas" element={<Asignadas />} />
            <Route path="/modelo" element={<Modelo />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
      <Notificaciones />
    </div>
  );
}
