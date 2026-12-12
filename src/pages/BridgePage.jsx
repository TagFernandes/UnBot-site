// BridgePage.jsx
import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import '../styles/BridgePage.css';

const BridgePage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const token = searchParams.get('token');
    const matricula = searchParams.get('matricula');
    const auth = searchParams.get('auth');

    login(token, matricula);

    let timer;

    if (auth != "true") {
      timer = setTimeout(() => {
        navigate('/payment/pix');
      }, 500);
    }

    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [location, navigate, login]);

  return (
    <main
      className="ub-bridge"
      role="status"
      aria-live="polite"
      aria-label="Conectando sua sessão"
    >
      <div className="ub-bridge__content">
        <div className="ub-bridge__brand" aria-hidden="true">
          <img src="/favicon.svg" alt="" />
          <span>UnBot</span>
        </div>
        <div className="ub-bridge__spinner" aria-hidden="true" />
        <p className="ub-bridge__text">Conectando sua conta...</p>
      </div>
    </main>
  );
};

export default BridgePage;
