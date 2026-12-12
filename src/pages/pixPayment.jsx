import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  FiAlertCircle,
  FiArrowRight,
  FiCheckCircle,
  FiClock,
  FiHash,
  FiInbox,
  FiXCircle,
} from 'react-icons/fi';
import api from '../api/api';
import {
  PaymentShell,
  OrderSummaryCard,
  PixMarkIcon,
} from '../components/PaymentLayout';
import { formatBRL, maskCPF } from '../utils/paymentFormat';

const ease = [0.16, 1, 0.3, 1];

function getStatusMeta(rawStatus) {
  const normalized = String(rawStatus || '').toLowerCase();
  if (normalized === 'pago' || normalized === 'integrado') {
    return {
      key: 'pago',
      label: normalized === 'integrado' ? 'Pago' : rawStatus,
      icon: <FiCheckCircle aria-hidden />,
    };
  }
  if (normalized === 'cancelado' || normalized === 'expirado') {
    return {
      key: 'cancelado',
      label: rawStatus,
      icon: <FiXCircle aria-hidden />,
    };
  }
  return {
    key: 'pendente',
    label: rawStatus || 'Pendente',
    icon: <FiClock aria-hidden />,
  };
}

function PixPayment() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();

  // Estados do pagamento
  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const [isCouponValid, setIsCouponValid] = useState(null);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [isCheckingCoupon, setIsCheckingCoupon] = useState(false);

  const [quantity] = useState(1);
  const [totalPrice, setTotalPrice] = useState(0);
  const [isPriceLoading, setIsPriceLoading] = useState(true);
  const [cpf, setCpf] = useState('');
  const [paymentMessage, setPaymentMessage] = useState('');
  const [isPaymentError, setIsPaymentError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Estados do histórico de PIX
  const [pixHistory, setPixHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');

  // Busca o preço total
  useEffect(() => {
    const fetchTotalPrice = async () => {
      try {
        setIsPriceLoading(true);
        const response = await api.post('/getPrice', {
          cupom: appliedCoupon,
          quantidade: quantity,
        });
        setTotalPrice(response.data.valor);
      } catch (error) {
        console.error('Erro ao calcular o preço total:', error);
        setTotalPrice(0);
      } finally {
        setIsPriceLoading(false);
      }
    };
    fetchTotalPrice();
  }, [appliedCoupon, quantity]);

  // Busca o histórico de PIX
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setHistoryLoading(true);
        const response = await api.post('/GetOpenPix');
        const list = Array.isArray(response.data) ? response.data : [];
        const sortedData = [...list].sort((a, b) => {
          const aPend = String(a.status || '').toLowerCase() === 'pendente';
          const bPend = String(b.status || '').toLowerCase() === 'pendente';
          if (aPend && !bPend) return -1;
          if (!aPend && bPend) return 1;
          return b.pixID - a.pixID;
        });
        setPixHistory(sortedData);
      } catch (err) {
        setHistoryError('Não foi possível carregar o histórico.');
        console.error('Erro ao buscar histórico de PIX:', err);
      } finally {
        setHistoryLoading(false);
      }
    };
    fetchHistory();
  }, []);

  // Validar cupom
  const handleApplyCoupon = async () => {
    const trimmed = coupon.trim();
    if (!trimmed) return;

    setIsCheckingCoupon(true);
    setCouponMessage('');
    try {
      const response = await api.post('/verifyCupom', { cupom: trimmed });
      if (response.status === 200) {
        setIsCouponValid(true);
        setDiscountPercent(Number(response.data.desconto) || 0);
        setCouponMessage(`Cupom aplicado: ${response.data.desconto}% OFF`);
        setAppliedCoupon(trimmed);
      }
    } catch (error) {
      setIsCouponValid(false);
      setDiscountPercent(0);
      setCoupon('');
      setCouponMessage(
        error.response?.data?.message || 'Cupom esgotado ou inexistente.'
      );
      setTimeout(() => setCouponMessage(''), 6000);
    } finally {
      setIsCheckingCoupon(false);
    }
  };

  const handleClearCoupon = () => {
    setCoupon('');
    setCouponMessage('');
    setIsCouponValid(null);
    setDiscountPercent(0);
    setAppliedCoupon('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPaymentMessage('');
    setIsPaymentError(false);

    if (cpf.length < 11) {
      setPaymentMessage('Informe um CPF válido com 11 dígitos.');
      setIsPaymentError(true);
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await api.post('/PixPaymentController', {
        coupon: appliedCoupon,
        quantity,
        totalPrice,
        cpf,
      });

      if (response.status === 200) {
        setPaymentMessage(
          response.data.message ||
            'PIX gerado com sucesso! Abrindo QR Code...'
        );
        setIsPaymentError(false);
        setTimeout(() => {
          navigate('/payment/pix/pixCodePayment/' + response.data.id);
        }, 1600);
      }
    } catch (error) {
      if (error.response) {
        setPaymentMessage(
          error.response.data?.message || 'Não foi possível gerar o PIX.'
        );
      } else {
        setPaymentMessage('Não foi possível conectar ao servidor.');
      }
      setIsPaymentError(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePixClick = (pixID) => {
    navigate(`/payment/pix/pixCodePayment/${pixID}`);
  };

  return (
    <PaymentShell
      activeMethod="pix"
      title="Acesso"
      accentWord="Premium"
      subtitle="Desbloqueie bots ilimitados e automatize sua matrícula no SIGAA com segurança."
    >
      <div className="ubp__grid">
        {/* Coluna principal: Gerar PIX (clean com foco no símbolo PIX) */}
        <motion.section
          className="ubp__card ubp-pix-card"
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
        >
          <div className="ubp-pix-center">
            <motion.div
              className="ubp-pix-emblem"
              initial={reduce ? false : { scale: 0.88, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5, ease }}
              aria-hidden
            >
              <span className="ubp-pix-emblem__ring" />
              <div className="ubp-pix-emblem__core">
                <PixMarkIcon size={44} />
              </div>
            </motion.div>

            <h2 className="ubp-pix-center__title">Pague com PIX</h2>
            <p className="ubp-pix-center__sub">
              QR Code e Copia e Cola gerados na hora.
            </p>
          </div>

          <form
            id="formCard"
            onSubmit={handleSubmit}
            className="ubp__form"
            noValidate
          >
            <div className="ubp__field">
              <label htmlFor="cpf">CPF</label>
              <div className="ubp__input ubp__input--mono">
                <FiHash aria-hidden />
                <input
                  type="text"
                  name="cpf"
                  id="cpf"
                  inputMode="numeric"
                  value={maskCPF(cpf)}
                  onChange={(e) =>
                    setCpf(e.target.value.replace(/\D/g, '').slice(0, 11))
                  }
                  placeholder="000.000.000-00"
                  required
                />
              </div>
            </div>

            <AnimatePresence mode="wait">
              {paymentMessage && (
                <motion.div
                  key={isPaymentError ? 'pix-err' : 'pix-ok'}
                  className={`ubp__alert ${
                    isPaymentError ? 'ubp__alert--error' : 'ubp__alert--success'
                  }`}
                  initial={reduce ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  role={isPaymentError ? 'alert' : 'status'}
                >
                  {isPaymentError ? (
                    <FiAlertCircle aria-hidden />
                  ) : (
                    <FiCheckCircle aria-hidden />
                  )}
                  <span>{paymentMessage}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              className="ubp-btn ubp-btn--pix ubp-btn--full"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="ubp__spinner" aria-hidden />
                  Gerando PIX...
                </>
              ) : (
                <>
                  <PixMarkIcon size={17} />
                  Gerar PIX
                  <FiArrowRight aria-hidden />
                </>
              )}
            </button>
          </form>
        </motion.section>

        {/* Coluna lateral: Resumo & Cupom */}
        <OrderSummaryCard
          coupon={coupon}
          setCoupon={setCoupon}
          appliedCoupon={appliedCoupon}
          couponMessage={couponMessage}
          isCouponValid={isCouponValid}
          discountPercent={discountPercent}
          isCheckingCoupon={isCheckingCoupon}
          onApplyCoupon={handleApplyCoupon}
          onClearCoupon={handleClearCoupon}
          totalPrice={totalPrice}
          isPriceLoading={isPriceLoading}
        />
      </div>

      {/* Histórico de PIX */}
      <section className="ubp-history" aria-labelledby="pix-history-title">
        <div className="ubp-history__head">
          <div className="ubp-history__title-wrap">
            <span className="ubp-history__dot" aria-hidden />
            <h2 id="pix-history-title" className="ubp-history__title">
              Seu histórico de PIX
            </h2>
            {!historyLoading && !historyError && (
              <span className="ubp-history__count">{pixHistory.length}</span>
            )}
          </div>
        </div>

        {historyLoading ? (
          <div className="ubp-history__list" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className="ubp-skel ubp-skel--item" />
            ))}
          </div>
        ) : historyError ? (
          <div className="ubp__alert ubp__alert--error" role="alert">
            <FiAlertCircle aria-hidden />
            <span>{historyError}</span>
          </div>
        ) : pixHistory.length > 0 ? (
          <div className="ubp-history__list">
            {pixHistory.map((pix, index) => {
              const statusMeta = getStatusMeta(pix.status);
              return (
                <motion.button
                  type="button"
                  key={pix.pixID}
                  className={`ubp-pix-item ubp-pix-item--${statusMeta.key}`}
                  onClick={() => handlePixClick(pix.pixID)}
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease, delay: index * 0.04 }}
                >
                  <div className="ubp-pix-item__left">
                    <span className="ubp-pix-item__val">
                      R$ {formatBRL(pix.valor)}
                    </span>
                    <span className="ubp-pix-item__id">Pedido #{pix.pixID}</span>
                  </div>

                  <div className="ubp-pix-item__right">
                    <span className="ubp-status">
                      {statusMeta.icon}
                      {statusMeta.label}
                    </span>
                    <FiArrowRight className="ubp-pix-item__go" aria-hidden />
                  </div>
                </motion.button>
              );
            })}
          </div>
        ) : (
          <div className="ubp-history__empty">
            <FiInbox aria-hidden />
            <span>Você ainda não gerou nenhum pagamento via PIX.</span>
          </div>
        )}
      </section>
    </PaymentShell>
  );
}

export default PixPayment;
