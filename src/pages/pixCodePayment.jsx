import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  FiAlertCircle,
  FiAlertTriangle,
  FiArrowRight,
  FiCheck,
  FiCheckCircle,
  FiClock,
  FiCopy,
  FiRefreshCw,
} from 'react-icons/fi';
import api from '../api/api';
import { PaymentShell, PixMarkIcon } from '../components/PaymentLayout';
import { formatBRL } from '../utils/paymentFormat';

const ease = [0.16, 1, 0.3, 1];

function parseDateSafe(dateStr) {
  if (!dateStr) return null;
  const isoCandidate = String(dateStr).includes('T')
    ? String(dateStr)
    : String(dateStr).replace(' ', 'T');
  const parsed = new Date(isoCandidate);
  if (!Number.isNaN(parsed.getTime())) return parsed;
  const fallback = new Date(dateStr);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

function formatDateBR(dateStr) {
  if (!dateStr) return '—';
  const parts = String(dateStr).split(/[ T]/);
  if (parts.length >= 2 && parts[0].includes('-')) {
    const [year, month, day] = parts[0].split('-');
    const time = parts[1].slice(0, 8);
    return `${day}/${month}/${year} ${time}`;
  }
  const d = parseDateSafe(dateStr);
  return d ? d.toLocaleString('pt-BR') : dateStr;
}

function formatRemaining(ms) {
  if (ms <= 0) return '00:00';
  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

const PixCodePayment = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const reduce = useReducedMotion();

  const [pixData, setPixData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [remainingMs, setRemainingMs] = useState(null);
  const [isCheckingNow, setIsCheckingNow] = useState(false);
  const [checkHint, setCheckHint] = useState('');

  const intervalRef = useRef(null);

  // Busca os dados iniciais do PIX (QR Code, valor, validade)
  useEffect(() => {
    const fetchInitialPixData = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await api.post('/PixGetData', { id });
        setPixData(response.data);
      } catch (err) {
        setError('Não foi possível carregar os dados do PIX.');
        console.error('Erro na busca inicial:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialPixData();
  }, [id]);

  // Verificação silenciosa de confirmação de pagamento
  const verifyPaymentStatus = useCallback(
    async (manual = false) => {
      if (manual) {
        setIsCheckingNow(true);
        setCheckHint('');
      }
      try {
        await api.post('/verifyPremium', { id });
        if (manual) {
          setCheckHint(
            'Ainda aguardando a confirmação do banco. Assim que aprovado, esta tela atualiza sozinha.'
          );
        }
      } catch (err) {
        if (err.response && err.response.status === 401) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
          }
          window.location.reload();
        } else {
          console.error('Erro inesperado durante a verificação:', err);
          if (!manual && intervalRef.current) {
            clearInterval(intervalRef.current);
          }
          if (manual) {
            setCheckHint('Não foi possível verificar agora. Tente novamente em instantes.');
          }
        }
      } finally {
        if (manual) {
          setIsCheckingNow(false);
        }
      }
    },
    [id]
  );

  useEffect(() => {
    intervalRef.current = setInterval(() => verifyPaymentStatus(false), 30000);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [verifyPaymentStatus]);

  // Cronômetro regressivo de validade
  useEffect(() => {
    if (!pixData || pixData.status === 'integrado') {
      setRemainingMs(null);
      return undefined;
    }

    const exp = parseDateSafe(pixData.expDate);
    if (!exp) {
      setRemainingMs(null);
      return undefined;
    }

    const update = () => {
      const diff = exp.getTime() - Date.now();
      setRemainingMs(diff > 0 ? diff : 0);
    };

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [pixData]);

  const handleCopyCode = async () => {
    if (!pixData?.pixCode) return;
    try {
      await navigator.clipboard.writeText(pixData.pixCode);
      setCopied(true);
    } catch {
      const el = document.createElement('textarea');
      el.value = pixData.pixCode;
      el.setAttribute('readonly', '');
      el.style.position = 'absolute';
      el.style.left = '-9999px';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
    }
    setTimeout(() => setCopied(false), 2400);
  };

  if (loading) {
    return (
      <PaymentShell
        narrow
        showTabs={false}
        backTo="/payment/pix"
        backLabel="Voltar para PIX"
      >
        <div className="ubp-qr-card" aria-busy="true">
          <div className="ubp-qr-banner">
            <span className="ubp-skel" style={{ width: 200, height: 18 }} />
            <span className="ubp-skel" style={{ width: 110, height: 28, borderRadius: 100 }} />
          </div>
          <div className="ubp-qr-body">
            <div className="ubp-qr-stage">
              <span className="ubp-skel" style={{ width: 256, height: 256, borderRadius: 20 }} />
              <span className="ubp-skel" style={{ width: 256, height: 68, borderRadius: 14 }} />
            </div>
            <div className="ubp-qr-info">
              <span className="ubp-skel" style={{ width: '65%', height: 28 }} />
              <span className="ubp-skel" style={{ width: '90%', height: 16 }} />
              <span className="ubp-skel" style={{ width: '100%', height: 46, borderRadius: 12 }} />
              <span className="ubp-skel" style={{ width: '100%', height: 110, borderRadius: 12 }} />
            </div>
          </div>
        </div>
      </PaymentShell>
    );
  }

  if (error || !pixData) {
    return (
      <PaymentShell
        narrow
        showTabs={false}
        backTo="/payment/pix"
        backLabel="Voltar para PIX"
      >
        <motion.div
          className="ubp__card"
          style={{ marginTop: 16, textAlign: 'center' }}
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease }}
        >
          <div className="ubp__alert ubp__alert--error" style={{ justifyContent: 'center' }}>
            <FiAlertCircle aria-hidden />
            <span>{error || 'Nenhum dado encontrado para este PIX.'}</span>
          </div>
          <div style={{ marginTop: 20, display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="ubp-btn ubp-btn--solid"
              onClick={() => navigate('/payment/pix')}
            >
              Gerar novo PIX
              <FiArrowRight aria-hidden />
            </button>
            <button
              type="button"
              className="ubp-btn ubp-btn--ghost"
              onClick={() => navigate('/home')}
            >
              Ir ao painel
            </button>
          </div>
        </motion.div>
      </PaymentShell>
    );
  }

  const isPaid = String(pixData.status || '').toLowerCase() === 'integrado';
  const expDateObj = parseDateSafe(pixData.expDate);
  const isExpired =
    !isPaid &&
    (remainingMs === 0 || (expDateObj ? expDateObj.getTime() < Date.now() : false));

  const statusLabel = isPaid
    ? 'Pago'
    : isExpired
    ? 'Expirado'
    : pixData.status || 'Pendente';

  const statusColor = isPaid
    ? 'var(--st-success)'
    : isExpired
    ? 'var(--st-error)'
    : 'var(--st-warn)';

  return (
    <PaymentShell
      narrow
      showTabs={false}
      backTo="/payment/pix"
      backLabel="Voltar para pagamentos PIX"
    >
      <motion.section
        className="ubp-qr-card"
        initial={reduce ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, ease }}
      >
        {/* Banner superior de status */}
        <div
          className={`ubp-qr-banner${
            isPaid
              ? ' ubp-qr-banner--paid'
              : isExpired
              ? ' ubp-qr-banner--expired'
              : ''
          }`}
        >
          {isPaid ? (
            <div className="ubp-qr-live" style={{ color: 'var(--st-success)' }}>
              <FiCheckCircle aria-hidden />
              <span>Pagamento confirmado! Seu acesso Premium está liberado.</span>
            </div>
          ) : isExpired ? (
            <div className="ubp-qr-live" style={{ color: 'var(--st-error)' }}>
              <FiAlertTriangle aria-hidden />
              <span>Este código PIX expirou</span>
            </div>
          ) : (
            <>
              <div className="ubp-qr-live">
                <span className="ubp-pulse-dot" aria-hidden />
                <span>Aguardando pagamento • Verificando automaticamente</span>
              </div>
              {remainingMs !== null && (
                <span className="ubp-timer" aria-label="Tempo restante">
                  <FiClock aria-hidden />
                  Expira em {formatRemaining(remainingMs)}
                </span>
              )}
            </>
          )}
        </div>

        {/* Corpo com QR Code + Copia e Cola + Detalhes */}
        <div className="ubp-qr-body">
          <div className="ubp-qr-stage">
            <div className={`ubp-qr-frame${isExpired ? ' is-expired' : ''}`}>
              <img
                src={`data:image/png;base64,${pixData.pixQrCode}`}
                alt="QR Code PIX"
              />
              {!isPaid && !isExpired && (
                <span className="ubp-qr-scanline" aria-hidden />
              )}
              {isExpired && (
                <div className="ubp-qr-expired-overlay">
                  <FiAlertTriangle aria-hidden />
                  <span>Expirado</span>
                </div>
              )}
            </div>

            <div className="ubp-qr-amount">
              <span>Total a pagar</span>
              <strong>R$ {formatBRL(pixData.total)}</strong>
            </div>
          </div>

          <div className="ubp-qr-info">
            <h1>
              Pagamento via <em>PIX</em>.
            </h1>
            <p>
              {isPaid
                ? 'Tudo certo! Você já pode aproveitar bots ilimitados no painel do UnBot.'
                : isExpired
                ? 'O prazo deste QR Code encerrou. Gere um novo código PIX para finalizar sua compra.'
                : 'Aponte a câmera do app do seu banco para o QR Code ou use o botão abaixo para copiar o código.'}
            </p>

            {!isPaid && !isExpired && (
              <div className="ubp-copy-box">
                <label htmlFor="pixCodeField">PIX Copia e Cola</label>
                <div className="ubp-copy-field">
                  <input
                    id="pixCodeField"
                    type="text"
                    readOnly
                    value={pixData.pixCode || ''}
                    className="ubp-copy-input"
                    onClick={(e) => e.target.select()}
                  />
                  <button
                    type="button"
                    className={`ubp-btn ubp-btn--sm ${
                      copied ? 'ubp-btn--pix' : 'ubp-btn--solid'
                    }`}
                    onClick={handleCopyCode}
                  >
                    {copied ? (
                      <>
                        <FiCheck aria-hidden />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <FiCopy aria-hidden />
                        Copiar código
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            <dl className="ubp-details">
              <div className="ubp-details__row">
                <dt>Status</dt>
                <dd>
                  <span
                    className="ubp-status"
                    style={{ '--c': statusColor }}
                  >
                    {statusLabel}
                  </span>
                </dd>
              </div>
              <div className="ubp-details__row">
                <dt>Pedido</dt>
                <dd className="ubp-details__mono">#{id}</dd>
              </div>
              <div className="ubp-details__row">
                <dt>Criado em</dt>
                <dd className="ubp-details__mono">
                  {formatDateBR(pixData.creationDate)}
                </dd>
              </div>
              <div className="ubp-details__row">
                <dt>Validade</dt>
                <dd className="ubp-details__mono">
                  {formatDateBR(pixData.expDate)}
                </dd>
              </div>
            </dl>

            <AnimatePresence mode="wait">
              {checkHint && (
                <motion.div
                  key="check-hint"
                  className="ubp__alert ubp__alert--warn"
                  initial={reduce ? false : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  role="status"
                >
                  <FiClock aria-hidden />
                  <span>{checkHint}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="ubp-qr-actions">
              {isPaid ? (
                <button
                  type="button"
                  className="ubp-btn ubp-btn--solid ubp-btn--full"
                  onClick={() => navigate('/home')}
                >
                  Ir para o painel
                  <FiArrowRight aria-hidden />
                </button>
              ) : isExpired ? (
                <button
                  type="button"
                  className="ubp-btn ubp-btn--pix ubp-btn--full"
                  onClick={() => navigate('/payment/pix')}
                >
                  <PixMarkIcon size={17} />
                  Gerar novo PIX
                  <FiArrowRight aria-hidden />
                </button>
              ) : (
                <button
                  type="button"
                  className="ubp-btn ubp-btn--ghost ubp-btn--full"
                  onClick={() => verifyPaymentStatus(true)}
                  disabled={isCheckingNow}
                >
                  {isCheckingNow ? (
                    <>
                      <span
                        className="ubp__spinner ubp__spinner--dark"
                        aria-hidden
                      />
                      Verificando pagamento...
                    </>
                  ) : (
                    <>
                      <FiRefreshCw aria-hidden />
                      Já paguei, verificar agora
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.section>
    </PaymentShell>
  );
};

export default PixCodePayment;
