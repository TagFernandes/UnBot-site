// src/components/ProtectedPaymentRoute.jsx
import { useState, useEffect } from 'react';
import api from '../api/api';
import AlreadyPremiumPage from './AlreadyPremiumPage';

const ProtectedPaymentRoute = ({ children }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    const checkPaymentAccess = async () => {
      try {
        const response = await api.post('/verifyPremium');

        if (response.status === 200) {
          setIsAuthorized(true);
        } else {
          setIsAuthorized(false);
        }
      } catch (error) {
        console.error('Erro na verificação de acesso ao pagamento:', error);
        setIsAuthorized(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkPaymentAccess();
  }, []);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Verificando acesso ao checkout"
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '16px',
          minHeight: '100dvh',
          background: '#f5f5f7',
          color: '#64616f',
          fontFamily: '"Inter", -apple-system, sans-serif',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            border: '3px solid rgba(109, 40, 217, 0.16)',
            borderTopColor: '#6d28d9',
            animation: 'ubp-route-spin 0.75s linear infinite',
          }}
        />
        <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>
          Preparando checkout...
        </span>
        <style>
          {`
            body { background: #f5f5f7; }
            @keyframes ubp-route-spin {
              to { transform: rotate(360deg); }
            }
          `}
        </style>
      </div>
    );
  }

  if (!isAuthorized) {
    return <AlreadyPremiumPage />;
  }

  return children;
};

export default ProtectedPaymentRoute;
