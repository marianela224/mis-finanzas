import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Heart, Lock, Mail, Users, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import './Register.css';
import './Legal.css';

const Register = () => {
  const [mode, setMode] = useState('couple'); // 'couple' | 'solo'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [person1, setPerson1] = useState('');
  const [person2, setPerson2] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setError('La contraseña debe tener al menos 8 caracteres, con letras y números.');
      return;
    }

    if (!acceptedTerms) {
      setError('Para crear la cuenta tenés que aceptar los Términos y la Política de Privacidad.');
      return;
    }

    setLoading(true);
    try {
      await register(email, password, person1, mode === 'couple' ? person2 : null);
      navigate('/');
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        setError('Este correo ya está registrado.');
      } else if (err.code === 'auth/weak-password') {
        setError('La contraseña es muy débil. Probá con una más larga.');
      } else if (err.code === 'auth/invalid-email') {
        setError('El correo no es válido.');
      } else {
        setError('Error al crear la cuenta. Inténtalo de nuevo.');
      }
    }
    setLoading(false);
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
          <h2>{mode === 'couple' ? 'Nueva Pareja' : 'Nueva Cuenta'}</h2>
          <p>{mode === 'couple' ? 'Creen su espacio financiero seguro' : 'Crea tu espacio financiero seguro'}</p>
        </div>

        <div className="mode-toggle">
          <button
            type="button"
            className={`mode-btn ${mode === 'couple' ? 'active' : ''}`}
            onClick={() => setMode('couple')}
          >
            <Users size={18} />
            <span>En pareja</span>
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'solo' ? 'active' : ''}`}
            onClick={() => setMode('solo')}
          >
            <User size={18} />
            <span>Solo yo</span>
          </button>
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

        <form onSubmit={handleSubmit} className="login-form">
          <div className="input-group">
            <Users className="input-icon" size={20} />
            <input
              type="text"
              placeholder="Tu nombre (Ej: Marianela)"
              value={person1}
              onChange={(e) => setPerson1(e.target.value)}
              required
            />
          </div>

          {mode === 'couple' && (
            <div className="input-group">
              <Users className="input-icon" size={20} />
              <input
                type="text"
                placeholder="Nombre de tu pareja (Ej: Vanina)"
                value={person2}
                onChange={(e) => setPerson2(e.target.value)}
                required
              />
            </div>
          )}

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
              placeholder="Contraseña (8+ caracteres, letras y números)"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <label className="terms-check">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              required
            />
            <span>
              Leí y acepto los <Link to="/terminos" target="_blank" rel="noopener">Términos y Condiciones</Link> y
              la <Link to="/privacidad" target="_blank" rel="noopener">Política de Privacidad</Link>.
            </span>
          </label>

          <button type="submit" className="btn-primary login-btn" disabled={loading || !acceptedTerms}>
            {loading ? 'Creando cuenta...' : 'Comenzar ahora'}
          </button>
        </form>

        <div className="register-link-container">
          <p>¿Ya tienen una cuenta?</p>
          <Link to="/login">
            Iniciar sesión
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

export default Register;
