import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Heart, Lock, Mail, Users, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import './Register.css';

const Register = () => {
  const [mode, setMode] = useState('couple'); // 'couple' | 'solo'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [person1, setPerson1] = useState('');
  const [person2, setPerson2] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <Lock className="input-icon" size={20} />
            <input
              type="password"
              placeholder="Contraseña (mínimo 6 caracteres)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-primary login-btn" disabled={loading}>
            {loading ? 'Creando cuenta...' : 'Comenzar ahora'}
          </button>
        </form>

        <div className="register-link-container">
          <p>¿Ya tienen una cuenta?</p>
          <Link to="/login">
            Iniciar sesión
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
