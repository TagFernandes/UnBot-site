import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  FiAlertCircle,
  FiArrowRight,
  FiCalendar,
  FiCheckCircle,
  FiCreditCard,
  FiHash,
  FiLock,
  FiShield,
  FiUser,
} from 'react-icons/fi';
import api from '../api/api';
import { PaymentShell, OrderSummaryCard } from '../components/PaymentLayout';
import { maskCPF, maskCardNumber } from '../utils/paymentFormat';
import CreditCardPreview from '../components/CreditCardPreview';

const ease = [0.16, 1, 0.3, 1];

function CardPayment() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();

  // PagSeguro & preço
  const [publicKey, setPublicKey] = useState('');
  const [quantity] = useState(1);
  const [totalPrice, setTotalPrice] = useState(0);
  const [isPriceLoading, setIsPriceLoading] = useState(true);

  // Cupom
  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const [isCouponValid, setIsCouponValid] = useState(null);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [isCheckingCoupon, setIsCheckingCoupon] = useState(false);

  // Dados do cartão (armazenados limpos)
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardMonth, setCardMonth] = useState('');
  const [cardYear, setCardYear] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cpf, setCpf] = useState('');
  const [isCardFlipped, setIsCardFlipped] = useState(false);

  // Feedback de submissão
  const [paymentMessage, setPaymentMessage] = useState('');
  const [isPaymentError, setIsPaymentError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Carrega o SDK do PagSeguro dinamicamente
  useEffect(() => {
    const existing = document.querySelector(
      'script[src="https://assets.pagseguro.com.br/checkout-sdk-js/rc/dist/browser/pagseguro.min.js"]'
    );
    if (existing) return undefined;

    const script = document.createElement('script');
    script.src =
      'https://assets.pagseguro.com.br/checkout-sdk-js/rc/dist/browser/pagseguro.min.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  // Busca a publicKey
  useEffect(() => {
    async function fetchPublicKey() {
      try {
        const response = await api.post('/getPublicKey');
        setPublicKey(response.data);
      } catch (error) {
        console.error('Erro ao buscar a chave pública:', error);
      }
    }
    fetchPublicKey();
  }, []);

  // Busca o preço total atualizado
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

    if (appliedCoupon || quantity) {
      fetchTotalPrice();
    }
  }, [appliedCoupon, quantity]);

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
      console.error('Erro ao validar o cupom:', error);
      setIsCouponValid(false);
      setDiscountPercent(0);
      setCoupon('');
      if (error.response) {
        if (error.response.status === 404) {
          setCouponMessage('Cupom esgotado ou inexistente.');
        } else {
          setCouponMessage(
            error.response.data?.message || 'Não foi possível validar o cupom.'
          );
        }
      } else {
        setCouponMessage('Não foi possível conectar com o servidor.');
      }
      setTimeout(() => setCouponMessage(''), 8000);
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

    if (!cardHolder.trim() || cardNumber.length < 13 || !cardMonth || !cardYear || cardCvv.length < 3 || cpf.length < 11) {
      setPaymentMessage('Preencha todos os dados do cartão e o CPF corretamente.');
      setIsPaymentError(true);
      return;
    }

    if (!window.PagSeguro) {
      setPaymentMessage(
        'O módulo de segurança do PagSeguro ainda está carregando. Tente novamente em instantes.'
      );
      setIsPaymentError(true);
      return;
    }

    setIsSubmitting(true);

    try {
      const normalizedMonth =
        cardMonth.length === 1 ? `0${cardMonth}` : cardMonth;
      const fullCardYear =
        cardYear.length === 2 ? `20${cardYear}` : cardYear;

      const card = window.PagSeguro.encryptCard({
        publicKey,
        holder: cardHolder.trim(),
        number: cardNumber,
        expMonth: normalizedMonth,
        expYear: fullCardYear,
        securityCode: cardCvv,
      });

      if (card.hasErrors || !card.encryptedCard) {
        setPaymentMessage(
          'Verifique o número do cartão, validade e CVV informados.'
        );
        setIsPaymentError(true);
        setIsSubmitting(false);
        return;
      }

      const response = await api.post('/CardPaymentController', {
        encryptedCard: card.encryptedCard,
        coupon: appliedCoupon,
        quantity,
        totalPrice,
        cpf,
        cardHolder: cardHolder.trim(),
      });

      if (response.status === 200) {
        setPaymentMessage(
          response.data.message ||
            'Pagamento realizado com sucesso! Redirecionando...'
        );
        setIsPaymentError(false);
        setTimeout(() => {
          navigate('/home');
        }, 2500);
      }
    } catch (error) {
      if (error.response) {
        setPaymentMessage(
          error.response.data?.message || 'Não foi possível concluir o pagamento.'
        );
      } else {
        setPaymentMessage('Não foi possível conectar ao servidor.');
      }
      setIsPaymentError(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PaymentShell
      activeMethod="card"
      title="Acesso"
      accentWord="Premium"
      subtitle="Desbloqueie bots ilimitados e automatize sua matrícula no SIGAA com segurança."
    >
      <div className="ubp__grid">
        {/* Coluna principal: Cartão */}
        <motion.section
          className="ubp__card"
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
        >
          <div className="ubp__card-head">
            <h2 className="ubp__card-title">
              <span className="ubp__card-title-icon" aria-hidden>
                <FiCreditCard />
              </span>
              Dados do cartão
            </h2>
            <span className="ubp__secure-tag">
              <FiShield aria-hidden />
              SSL Seguro
            </span>
          </div>

          <CreditCardPreview
            number={cardNumber}
            holder={cardHolder}
            month={cardMonth}
            year={cardYear}
            cvv={cardCvv}
            flipped={isCardFlipped}
          />

          <form
            id="formCard"
            onSubmit={handleSubmit}
            className="ubp__form"
            noValidate
          >
            <div className="ubp__field">
              <label htmlFor="cardHolder">Nome impresso no cartão</label>
              <div className="ubp__input">
                <FiUser aria-hidden />
                <input
                  type="text"
                  name="cardHolder"
                  id="cardHolder"
                  autoComplete="cc-name"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  placeholder="Como aparece no cartão"
                  required
                />
              </div>
            </div>

            <div className="ubp__field">
              <label htmlFor="cardNumber">Número do cartão</label>
              <div className="ubp__input ubp__input--mono">
                <FiCreditCard aria-hidden />
                <input
                  type="text"
                  name="cardNumber"
                  id="cardNumber"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  value={maskCardNumber(cardNumber)}
                  onChange={(e) =>
                    setCardNumber(e.target.value.replace(/\D/g, '').slice(0, 16))
                  }
                  placeholder="0000 0000 0000 0000"
                  required
                />
              </div>
            </div>

            <div className="ubp__row">
              <div className="ubp__field">
                <label htmlFor="cardMonth">Mês</label>
                <div className="ubp__input ubp__input--mono">
                  <FiCalendar aria-hidden />
                  <input
                    type="text"
                    name="cardMonth"
                    id="cardMonth"
                    inputMode="numeric"
                    autoComplete="cc-exp-month"
                    maxLength={2}
                    value={cardMonth}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                      if (digits.length === 2 && Number(digits) > 12) return;
                      setCardMonth(digits);
                    }}
                    placeholder="MM"
                    required
                  />
                </div>
              </div>

              <div className="ubp__field">
                <label htmlFor="cardYear">Ano</label>
                <div className="ubp__input ubp__input--mono">
                  <FiCalendar aria-hidden />
                  <input
                    type="text"
                    name="cardYear"
                    id="cardYear"
                    inputMode="numeric"
                    autoComplete="cc-exp-year"
                    maxLength={2}
                    value={cardYear}
                    onChange={(e) =>
                      setCardYear(e.target.value.replace(/\D/g, '').slice(0, 2))
                    }
                    placeholder="AA"
                    required
                  />
                </div>
              </div>

              <div className="ubp__field">
                <label htmlFor="cardCvv">CVV</label>
                <div className="ubp__input ubp__input--mono">
                  <FiLock aria-hidden />
                  <input
                    type="text"
                    name="cardCvv"
                    id="cardCvv"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    maxLength={4}
                    value={cardCvv}
                    onFocus={() => setIsCardFlipped(true)}
                    onBlur={() => setIsCardFlipped(false)}
                    onChange={(e) =>
                      setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="123"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="ubp__field">
              <label htmlFor="cpf">
                CPF do titular
                <span className="ubp__field-hint">Apenas números</span>
              </label>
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
                  key={isPaymentError ? 'pay-err' : 'pay-ok'}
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
              className="ubp-btn ubp-btn--solid ubp-btn--full"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="ubp__spinner" aria-hidden />
                  Processando pagamento...
                </>
              ) : (
                <>
                  Finalizar pagamento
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
    </PaymentShell>
  );
}

export default CardPayment;
