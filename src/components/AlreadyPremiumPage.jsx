import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import Cookies from 'js-cookie';
import {
  FiArrowRight,
  FiAward,
  FiCheck,
  FiZap,
} from 'react-icons/fi';
import styles from './AlreadyPremiumPage.module.css';

const ease = [0.16, 1, 0.3, 1];

const AlreadyPremiumPage = () => {
  const reduce = useReducedMotion();
  const matricula = Cookies.get('MatriculaSigaaBot') || 'Conta UnBot';

  return (
    <>
      <main className={styles.page}>
        <motion.section
          className={styles.card}
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease }}
        >
          <div className={styles.emblem} aria-hidden>
            <FiAward />
            <span className={styles.emblemCheck}>
              <FiCheck />
            </span>
          </div>

          <h1 className={styles.title}>
            Você já é <em>Premium</em>.
          </h1>

          <p className={styles.subtitle}>
            Seu acesso ilimitado está ativo — não é necessário realizar um novo
            pagamento.
          </p>

          <div className={styles.pass}>
            <div className={styles.passTop}>
              <span className={styles.passBrand}>
                <img src="/favicon.svg" alt="" aria-hidden />
                UnBot Pass
              </span>
              <span className={styles.passStatus}>
                <span className={styles.passDot} aria-hidden />
                Ativo
              </span>
            </div>

            <div className={styles.passDivider} aria-hidden />

            <div className={styles.passFoot}>
              <div className={styles.passMeta}>
                <span className={styles.passLabel}>Conta</span>
                <span className={styles.passValue}>{matricula}</span>
              </div>
              <span className={styles.passTag}>
                <FiZap aria-hidden />
                Bots ilimitados
              </span>
            </div>
          </div>

          <div className={styles.actions}>
            <Link to="/home" className={styles.btnPrimary}>
              Ir para o painel
              <FiArrowRight aria-hidden />
            </Link>
          </div>
        </motion.section>
      </main>
      <style>{`body { background: #f5f5f7; }`}</style>
    </>
  );
};

export default AlreadyPremiumPage;
