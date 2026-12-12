import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  FiAlertCircle,
  FiArrowLeft,
  FiCheckCircle,
  FiCreditCard,
  FiLock,
  FiTag,
  FiX,
  FiZap,
} from 'react-icons/fi';
import { formatBRL } from '../utils/paymentFormat';
import '../styles/Payment.css';

/* Ícone oficial minimalista do PIX (losango) */
export const PixMarkIcon = ({ size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M15.88 18.21c-.88 0-1.71-.34-2.34-.97l-1.54-1.54-1.54 1.54a3.29 3.29 0 0 1-2.34.97H7.3l2.68 2.68a2.86 2.86 0 0 0 4.04 0l2.68-2.68h-.82ZM8.12 5.79c.88 0 1.71.34 2.34.97L12 8.3l1.54-1.54a3.29 3.29 0 0 1 2.34-.97h.82l-2.68-2.68a2.86 2.86 0 0 0-4.04 0L7.3 5.79h.82Z"
      fill="currentColor"
    />
    <path
      d="M20.89 9.98 18.2 7.29h-2.32c-.48 0-.94.19-1.28.53l-1.92 1.92a.96.96 0 0 1-1.36 0L9.4 7.82a1.81 1.81 0 0 0-1.28-.53H5.8L3.11 9.98a2.86 2.86 0 0 0 0 4.04l2.69 2.69h2.32c.48 0 .94-.19 1.28-.53l1.92-1.92a.96.96 0 0 1 1.36 0l1.92 1.92c.34.34.8.53 1.28.53h2.32l2.69-2.69a2.86 2.86 0 0 0 0-4.04Z"
      fill="currentColor"
    />
  </svg>
);

const ease = [0.16, 1, 0.3, 1];

export function PaymentShell({
  activeMethod,
  title,
  accentWord,
  subtitle,
  children,
  narrow = false,
  backTo = '/home',
  backLabel = 'Voltar ao painel',
  showTabs = true,
}) {
  const navigate = useNavigate();
  const reduce = useReducedMotion();

  return (
    <div className="ubp">
      <main className={`ubp__wrap${narrow ? ' ubp__wrap--narrow' : ''}`}>
        <div className="ubp__nav">
          <button
            type="button"
            className="ubp__back"
            onClick={() => navigate(backTo)}
          >
            <FiArrowLeft aria-hidden />
            {backLabel}
          </button>

          <button
            type="button"
            className="ubp__brand"
            onClick={() => navigate('/home')}
          >
            <img src="/favicon.svg" alt="" aria-hidden />
            <span>UnBot</span>
          </button>
        </div>

        {showTabs && (
          <motion.section
            className="ubp__head"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease }}
          >
            <span className="ubp__kicker">
              <FiZap aria-hidden />
              Checkout UnBot
            </span>

            <h1 className="ubp__title">
              {title} <em>{accentWord}</em>.
            </h1>

            {subtitle && <p className="ubp__sub">{subtitle}</p>}

            <div className="ubp__tabs" role="tablist" aria-label="Forma de pagamento">
              <button
                type="button"
                role="tab"
                aria-selected={activeMethod === 'pix'}
                className={`ubp__tab${activeMethod === 'pix' ? ' is-active' : ''}`}
                onClick={() => activeMethod !== 'pix' && navigate('/payment/pix')}
              >
                {activeMethod === 'pix' && (
                  <motion.span
                    layoutId="ubp-method-pill"
                    className="ubp__tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <PixMarkIcon size={17} />
                PIX
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeMethod === 'card'}
                className={`ubp__tab${activeMethod === 'card' ? ' is-active' : ''}`}
                onClick={() => activeMethod !== 'card' && navigate('/payment/credit-card')}
              >
                {activeMethod === 'card' && (
                  <motion.span
                    layoutId="ubp-method-pill"
                    className="ubp__tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <FiCreditCard aria-hidden />
                Cartão de crédito
              </button>
            </div>
          </motion.section>
        )}

        {children}
      </main>
      <style>{`body { background: #f5f5f7; }`}</style>
    </div>
  );
}

export function OrderSummaryCard({
  coupon,
  setCoupon,
  appliedCoupon,
  couponMessage,
  isCouponValid,
  discountPercent,
  isCheckingCoupon,
  onApplyCoupon,
  onClearCoupon,
  totalPrice,
  isPriceLoading,
}) {
  const reduce = useReducedMotion();

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (coupon.trim() && isCouponValid !== true && !isCheckingCoupon) {
        onApplyCoupon();
      }
    }
  };

  return (
    <motion.aside
      className="ubp__card ubp__card--sticky"
      initial={reduce ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.08, ease }}
    >
      <div className="ubp__summary-head">
        <h2>Resumo do pedido</h2>
      </div>

      <div className="ubp-coupon ubp-coupon--top">
        <label htmlFor="coupon" className="ubp-coupon__label">
          <FiTag aria-hidden />
          Cupom de desconto
        </label>

        {isCouponValid === true ? (
          <motion.div
            className="ubp-coupon__applied"
            initial={reduce ? false : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease }}
          >
            <div className="ubp-coupon__applied-info">
              <FiCheckCircle aria-hidden />
              <span className="ubp-coupon__code">{appliedCoupon}</span>
              {discountPercent > 0 && (
                <span className="ubp-coupon__off">-{discountPercent}%</span>
              )}
            </div>
            <button
              type="button"
              className="ubp-coupon__remove"
              onClick={onClearCoupon}
              aria-label="Remover cupom"
            >
              <FiX aria-hidden />
              Remover
            </button>
          </motion.div>
        ) : (
          <div className="ubp-coupon__row">
            <div className="ubp__input ubp__input--mono">
              <input
                type="text"
                name="coupon"
                id="coupon"
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Digite seu cupom"
                autoComplete="off"
              />
              {coupon && (
                <button
                  type="button"
                  className="ubp__input-clear"
                  onClick={onClearCoupon}
                  aria-label="Limpar cupom"
                >
                  <FiX />
                </button>
              )}
            </div>
            <button
              type="button"
              className="ubp-btn ubp-btn--ghost ubp-btn--sm"
              onClick={onApplyCoupon}
              disabled={!coupon.trim() || isCheckingCoupon}
            >
              {isCheckingCoupon ? (
                <span className="ubp__spinner ubp__spinner--dark" aria-hidden />
              ) : (
                'Aplicar'
              )}
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          {couponMessage && isCouponValid !== true && (
            <motion.p
              key="coupon-err"
              className="ubp__alert ubp__alert--error"
              initial={reduce ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              role="alert"
            >
              <FiAlertCircle aria-hidden />
              <span>{couponMessage}</span>
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div className="ubp-total">
        {isCouponValid === true && discountPercent > 0 && (
          <div className="ubp-total__line ubp-total__line--discount">
            <span>Desconto ({appliedCoupon.toUpperCase()})</span>
            <span>-{discountPercent}% OFF</span>
          </div>
        )}

        <div className="ubp-total__final">
          <span className="ubp-total__final-label">Total a pagar</span>
          {isPriceLoading ? (
            <span className="ubp-skel ubp-skel--price" aria-label="Calculando valor" />
          ) : (
            <motion.span
              key={totalPrice}
              className="ubp-total__final-value"
              initial={reduce ? false : { opacity: 0.4, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease }}
            >
              <small>R$</small>
              {formatBRL(totalPrice)}
            </motion.span>
          )}
        </div>
      </div>

      <div className="ubp__trust">
        <FiLock aria-hidden />
        <span>Pagamento protegido com criptografia ponta a ponta</span>
      </div>
    </motion.aside>
  );
}
