import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { APP_NAME, CONTACT_EMAIL, LAST_UPDATED } from '../config/legal';
import './Legal.css';

const Terminos = () => {
  const { currentUser } = useAuth();
  useEffect(() => { window.scrollTo(0, 0); }, []);

  return (
    <div className="legal-page">
      <article className="glass-panel legal-box">
        <Link to={currentUser ? '/' : '/login'} className="legal-back">
          <ArrowLeft size={18} /> Volver
        </Link>
        <h1>Términos y Condiciones</h1>
        <p className="legal-updated">Última actualización: {LAST_UPDATED}</p>

        <h2>1. Qué es {APP_NAME}</h2>
        <p>
          {APP_NAME} es una aplicación para registrar y organizar las finanzas personales o de pareja:
          saldo, gastos, gastos fijos, ingresos, ahorros y metas. Es una herramienta de registro.
          No es un banco ni una billetera virtual: no mueve dinero, no se conecta a cuentas bancarias
          y no brinda asesoramiento financiero, contable ni impositivo.
        </p>

        <h2>2. Aceptación</h2>
        <p>
          Al crear una cuenta o usar la aplicación aceptás estos Términos y la{' '}
          <Link to="/privacidad">Política de Privacidad</Link>. Si no estás de acuerdo, no uses la aplicación.
        </p>

        <h2>3. Tu cuenta</h2>
        <ul>
          <li>Tenés que ser mayor de 18 años para crear una cuenta.</li>
          <li>Los datos que cargues al registrarte tienen que ser verdaderos.</li>
          <li>
            Sos responsable de mantener tu contraseña en secreto y de lo que se haga con tu cuenta.
            Si creés que alguien más accedió, cambiá la contraseña.
          </li>
          <li>
            En una cuenta de pareja, las dos personas acceden a la misma información. Cada una es
            responsable de compartir la cuenta solo con quien corresponda.
          </li>
        </ul>

        <h2>4. Uso permitido</h2>
        <p>
          Podés usar la aplicación para fines personales y no comerciales. No está permitido intentar
          acceder a cuentas o datos de otras personas, interferir con el funcionamiento del servicio,
          usarlo para actividades ilegales ni copiar o revender la aplicación.
        </p>

        <h2>5. Tus datos</h2>
        <p>
          La información que cargás es tuya. Cómo la tratamos y protegemos se explica en la{' '}
          <Link to="/privacidad">Política de Privacidad</Link>.
        </p>

        <h2>6. Disponibilidad del servicio</h2>
        <p>
          La aplicación se ofrece de forma gratuita y tal como está. Hacemos lo posible para que funcione
          bien y sin interrupciones, pero puede haber cortes, errores o cambios. Te recomendamos no usarla
          como único respaldo de información importante.
        </p>

        <h2>7. Responsabilidad</h2>
        <p>
          Los totales, porcentajes y gráficos se calculan con los datos que vos cargás y son orientativos.
          Las decisiones sobre tu dinero son tuyas. En la medida en que lo permita la ley, no somos
          responsables por pérdidas derivadas de datos mal cargados, del uso de la aplicación o de su
          falta de disponibilidad. Nada de esto limita los derechos que te reconoce la Ley de Defensa
          del Consumidor N° 24.240.
        </p>

        <h2>8. Baja de la cuenta</h2>
        <p>
          Podés eliminar tu cuenta y todos tus datos cuando quieras desde la{' '}
          <Link to="/privacidad">Política de Privacidad</Link>, al final de la página. Podemos suspender
          cuentas que incumplan estos Términos.
        </p>

        <h2>9. Cambios en estos Términos</h2>
        <p>
          Si cambiamos estos Términos de forma importante, te avisaremos dentro de la aplicación.
          Seguir usándola después del aviso significa que aceptás la nueva versión.
        </p>

        <h2>10. Ley aplicable</h2>
        <p>Estos Términos se rigen por las leyes de la República Argentina.</p>

        <h2>11. Contacto</h2>
        <p>
          Por cualquier consulta escribinos a <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </article>
    </div>
  );
};

export default Terminos;
