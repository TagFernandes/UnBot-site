import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  FiAlertCircle,
  FiAlertTriangle,
  FiArrowLeft,
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiLock,
  FiTrash2,
  FiUser,
} from 'react-icons/fi';
import Cookies from 'js-cookie';
import '../styles/resetData.css';
import api from '../api/api';
import { useAuth } from '../contexts/AuthContext';

const DeleteAccount = () => {
  const [matricula, setMatricula] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmado, setConfirmado] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const { isAuthenticated, logout } = useAuth();

  useEffect(() => {
    const userFromCookie = Cookies.get('MatriculaSigaaBot');
    if (userFromCookie) {
      setMatricula(userFromCookie);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const matriculaLimpa = matricula.trim();
    if (!matriculaLimpa) {
      setErrorMessage('Informe sua matrícula.');
      return;
    }

    if (!senha.trim()) {
      setErrorMessage('Informe sua senha do SIGAA para confirmar.');
      return;
    }

    if (!confirmado) {
      setErrorMessage('Marque a confirmação para prosseguir com a exclusão.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.post('/deleteAccount', {
        matricula: matriculaLimpa,
        senha,
      });
      setSuccessMessage(response.data?.message || 'Conta excluída com sucesso.');
      setTimeout(() => {
        if (isAuthenticated || Cookies.get('MatriculaSigaaBot') === matriculaLimpa) {
          logout();
        }
        navigate('/login', { replace: true });
      }, 2000);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || 'Erro ao excluir a conta. Tente novamente.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const ease = [0.16, 1, 0.3, 1];

  return (
    <div className="ubr">
      <main className="ubr__stage">
        <motion.div
          className="ubr__card"
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
        >
          <a
            className="ubr__back"
            onClick={() => navigate(isAuthenticated ? '/home' : '/')}
          >
            <FiArrowLeft /> {isAuthenticated ? 'Voltar ao painel' : 'Voltar ao início'}
          </a>

          <div className="ubr__brand">
            <img src="/favicon.svg" alt="UnBot" />
            <span>UnBot</span>
          </div>

          <h1 className="ubr__title">
            Excluir <em style={{ color: '#dc2626' }}>conta</em>.
          </h1>
          <p className="ubr__subtitle">
            Informe sua matrícula e senha do SIGAA para confirmar a exclusão dos seus dados.
          </p>

          <div className="ubr-delete__warn" role="note">
            <FiAlertTriangle aria-hidden />
            <span>
              <strong>Ação permanente:</strong> sua conta, saldo de bots,
              monitoramentos ativos e histórico de pedidos serão excluídos e não
              poderão ser recuperados.
            </span>
          </div>

          <form className="ubr__form" onSubmit={handleSubmit} noValidate>
            <div className="ubr__field">
              <label htmlFor="matricula">Matrícula</label>
              <div className="ubr__input">
                <FiUser aria-hidden />
                <input
                  id="matricula"
                  type="text"
                  name="matricula"
                  autoComplete="username"
                  placeholder="sua matrícula da UnB"
                  value={matricula}
                  onChange={(e) => setMatricula(e.target.value)}
                  disabled={isLoading || Boolean(successMessage)}
                  required
                />
              </div>
            </div>

            <div className="ubr__field">
              <label htmlFor="senha">Senha do SIGAA</label>
              <div className="ubr__input">
                <FiLock aria-hidden />
                <input
                  id="senha"
                  type={showPass ? 'text' : 'password'}
                  name="senha"
                  autoComplete="current-password"
                  placeholder="sua senha do SIGAA"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  disabled={isLoading || Boolean(successMessage)}
                  required
                />
                <button
                  type="button"
                  className="ubr__toggle"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPass ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
            </div>

            <label className="ubr-delete__check">
              <input
                type="checkbox"
                checked={confirmado}
                onChange={(e) => setConfirmado(e.target.checked)}
                disabled={isLoading || Boolean(successMessage)}
              />
              <span>
                Entendo que a exclusão da minha conta é permanente e irreversível.
              </span>
            </label>

            {errorMessage && (
              <motion.p
                className="ubr__error"
                initial={reduce ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
              >
                <FiAlertCircle aria-hidden />
                {errorMessage}
              </motion.p>
            )}

            {successMessage && (
              <motion.p
                className="ubr__success"
                initial={reduce ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                role="status"
              >
                <FiCheckCircle aria-hidden />
                {successMessage}
              </motion.p>
            )}

            <button
              className="ubr-btn ubr__submit ubr-delete__submit"
              type="submit"
              disabled={isLoading || Boolean(successMessage)}
            >
              {isLoading ? (
                <>
                  <span className="ubr__spinner" aria-hidden />
                  Verificando e excluindo...
                </>
              ) : (
                <>
                  Excluir minha conta
                  <FiTrash2 />
                </>
              )}
            </button>
          </form>
        </motion.div>
      </main>

      <style>{`
        body { background: #f5f5f7; }
        .ubr-delete__warn {
          margin-top: 18px;
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 12px 14px;
          border-radius: 12px;
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #991b1b;
          font-size: 0.86rem;
          line-height: 1.45;
        }
        .ubr-delete__warn svg {
          flex-shrink: 0;
          margin-top: 2px;
          font-size: 1rem;
        }
        .ubr-delete__check {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 0.86rem;
          line-height: 1.4;
          color: #4b4856;
          cursor: pointer;
          user-select: none;
        }
        .ubr-delete__check input {
          margin-top: 3px;
          width: 16px;
          height: 16px;
          accent-color: #dc2626;
          cursor: pointer;
          flex-shrink: 0;
        }
        .ubr-delete__submit {
          background: #dc2626 !important;
          border-color: #dc2626 !important;
        }
        .ubr-delete__submit:hover:not(:disabled) {
          background: #b91c1c !important;
          border-color: #b91c1c !important;
        }
      `}</style>
    </div>
  );
};

export default DeleteAccount;
