import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Heart, Lock, Mail } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import './Login.css';
import './Legal.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, resetPassword } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/too-many-requests') {
        setError('Demasiados intentos. Esperá unos minutos o recuperá tu contraseña.');
      } else {
        setError('Correo o contraseña incorrectos.');
      }
    }
    setLoading(false);
  };

  const handleForgot = async () => {
    setError('');
    setInfo('');
    if (!email) {
      setError('Escribí tu correo arriba y tocá de nuevo "¿Olvidaste tu contraseña?".');
      return;
    }
    try {
      await resetPassword(email);
    } catch (err) {
      console.error(err);
    }
    // Mismo mensaje exista o no el correo, para no revelar qué cuentas existen
    setInfo('Si ese correo tiene una cuenta, te enviamos un enlace para crear una contraseña nueva. Revisá también la carpeta de spam.');
  };

  return (
    <div className="login-container">
      <div className="blob blob-1"></div>
      <div className="blob blob-2"></div>
      <div className="blob blob-3"></div>

      <motion.div 
        className="glass-panel login-box"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="login-header">
          <motion.div 
            animate={{ scale: [1, 1.1, 1] }} 
            transition={{ repeat: Infinity, duration: 2 }}
          >
            <Heart size={48} fill="var(--primary-color)" color="var(--primary-color)" />
          </motion.div>
          <h2>Nuestra Finanza</h2>
          <p>Ingresa a tu espacio seguro</p>
        </div>

        {error && (
          <motion.div 
            className="error-message"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {error}
          </motion.div>
        )}

        {info && <div className="info-message" role="status">{info}</div>}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="input-group">
            <Mail className="input-icon" size={20} />
            <input
              type="email"
              placeholder="Correo electrónico"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <Lock className="input-icon" size={20} />
            <input 
              type="password" 
              placeholder="Contraseña" 
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="button" className="forgot-link" onClick={handleForgot}>
            ¿Olvidaste tu contraseña?
          </button>

          <button type="submit" className="btn-primary login-btn" disabled={loading}>
            {loading ? 'Iniciando...' : 'Entrar a nuestro espacio'}
          </button>
        </form>

        <div className="register-link-container">
          <p>¿No tienes una cuenta?</p>
          <Link to="/register">
            Crear una cuenta
          </Link>
        </div>

        <nav className="legal-links" aria-label="Información legal">
          <Link to="/terminos">Términos y Condiciones</Link>
          <Link to="/privacidad">Política de Privacidad</Link>
        </nav>
      </motion.div>
    </div>
  );
};

export default Login;
