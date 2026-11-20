import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { APP_NAME, CONTACT_EMAIL, LAST_UPDATED } from '../config/legal';
import './Legal.css';

const DeleteAccount = () => {
  const { deleteAccount } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDelete = async (e) => {
    e.preventDefault();
    setError('');
    if (confirmText.trim().toUpperCase() !== 'ELIMINAR') {
      setError('Escribí ELIMINAR para confirmar.');
      return;
    }
    setLoading(true);
    try {
      await deleteAccount(password);
      navigate('/login', { replace: true });
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('La contraseña no es correcta.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Demasiados intentos. Esperá unos minutos y probá de nuevo.');
      } else {
        setError('No pudimos eliminar la cuenta. Probá de nuevo más tarde.');
      }
      setLoading(false);
    }
  };

  return (
    <form className="danger-zone" onSubmit={handleDelete}>
      <h2>Eliminar mi cuenta</h2>
      <p>
        Se borran para siempre tu cuenta y todos los datos guardados: saldo, gastos, ingresos,
        ahorros, metas e historial. No se puede deshacer.
      </p>
      <div>
        <label htmlFor="del-pass">Tu contraseña</label>
        <input id="del-pass" type="password" autoComplete="current-password"
          value={password} onChange={(e) => setPassword(e.target.value)} required />
      </div>
      <div>
        <label htmlFor="del-confirm">Escribí ELIMINAR para confirmar</label>
        <input id="del-confirm" type="text" autoComplete="off"
          value={confirmText} onChange={(e) => setConfirmText(e.target.value)} required />
      </div>
      {error && <span className="danger-msg" role="alert">{error}</span>}
      <button type="submit" className="danger-btn" disabled={loading}>
        {loading ? 'Eliminando...' : 'Eliminar cuenta y datos'}
      </button>
    </form>
  );
};

const Privacidad = () => {
  const { currentUser } = useAuth();
  useEffect(() => { window.scrollTo(0, 0); }, []);

  return (
    <div className="legal-page">
      <article className="glass-panel legal-box">
        <Link to={currentUser ? '/' : '/login'} className="legal-back">
          <ArrowLeft size={18} /> Volver
        </Link>
        <h1>Política de Privacidad</h1>
        <p className="legal-updated">Última actualización: {LAST_UPDATED}</p>

        <p>
          En {APP_NAME} cuidamos tu información. Esta política explica qué datos guardamos, para qué
          y qué derechos tenés, de acuerdo con la Ley de Protección de los Datos Personales N° 25.326.
        </p>

        <h2>1. Responsable</h2>
        <p>
          El responsable de los datos es {APP_NAME}. Podés contactarnos en{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>

        <h2>2. Qué datos guardamos</h2>
        <ul>
          <li><strong>Datos de la cuenta:</strong> correo electrónico, tu nombre y, si es una cuenta de pareja, el nombre de tu pareja.</li>
          <li>
            <strong>Contraseña:</strong> la gestiona Firebase Authentication (Google) y se guarda cifrada.
            Nosotros nunca la vemos.
          </li>
          <li>
            <strong>Datos que cargás:</strong> saldo, cotización del dólar, gastos, gastos fijos, ingresos,
            ahorros, metas, categorías propias e historial de meses cerrados.
          </li>
          <li><strong>Datos de registro:</strong> fecha de creación de la cuenta y de aceptación de estos documentos.</li>
        </ul>
        <p>No pedimos DNI, datos de tarjetas ni claves bancarias. No los cargues en la aplicación.</p>

        <h2>3. Para qué los usamos</h2>
        <p>
          Solo para que la aplicación funcione: mostrarte tu información, hacer los cálculos y guardar tu
          historial. No vendemos ni compartimos tus datos con fines comerciales, no mostramos publicidad
          y no armamos perfiles.
        </p>

        <h2>4. Dónde se guardan</h2>
        <p>
          Los datos se guardan en Google Firebase (Authentication y Cloud Firestore). La aplicación se
          publica a través de Vercel, que registra datos técnicos de las visitas (como la dirección IP y
          el navegador) para operar y proteger el sitio. Estos proveedores pueden tener sus servidores
          fuera de Argentina; al usar la aplicación aceptás esa transferencia, que se hace solo para
          prestar el servicio.
        </p>

        <h2>5. Quién puede ver tu información</h2>
        <p>
          Solo quien inicia sesión con tu cuenta. Las reglas de seguridad de la base de datos impiden que
          otros usuarios lean o modifiquen tus datos. Quienes administramos la aplicación solo accederíamos
          a ellos si nos lo pedís para darte soporte o si lo exige una autoridad competente.
        </p>

        <h2>6. Seguridad</h2>
        <p>
          Toda la comunicación viaja cifrada (HTTPS), las contraseñas las gestiona Firebase y cada cuenta
          está aislada de las demás. Ningún sistema es 100% seguro: usá una contraseña única y no la
          compartas fuera de tu pareja.
        </p>

        <h2>7. Información guardada en tu dispositivo</h2>
        <p>
          La aplicación guarda en tu navegador la sesión iniciada y algunos archivos para cargar más rápido
          y funcionar sin conexión. No usamos cookies de publicidad ni de seguimiento.
        </p>

        <h2>8. Por cuánto tiempo</h2>
        <p>
          Guardamos tus datos mientras tu cuenta exista. Si la eliminás, se borran de la base de datos.
        </p>

        <h2>9. Tus derechos</h2>
        <p>
          Podés acceder, rectificar, actualizar y suprimir tus datos. Podés corregirlos directamente en la
          aplicación, eliminar tu cuenta desde el final de esta página o escribirnos a{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
        <p className="legal-note">
          El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos
          en forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés
          legítimo al efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley N° 25.326.
          La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley
          N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes
          resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de
          protección de datos personales.
        </p>

        <h2>10. Menores de edad</h2>
        <p>La aplicación no está pensada para menores de 18 años.</p>

        <h2>11. Cambios en esta política</h2>
        <p>
          Si la cambiamos de forma importante, te avisaremos dentro de la aplicación. También podés leer
          los <Link to="/terminos">Términos y Condiciones</Link>.
        </p>

        {currentUser && <DeleteAccount />}
      </article>
    </div>
  );
};

export default Privacidad;
