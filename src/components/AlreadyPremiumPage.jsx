import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import Cookies from 'js-cookie';
import {
  FiArrowRight,
  FiAward,
  FiCheck,
  FiDownload,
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
        <div className={styles.bgGrid} aria-hidden />
        <div className={styles.bgAura} aria-hidden />
        <div className={styles.pulse} aria-hidden>
          <span className={styles.ring} />
          <span className={styles.ring} />
          <span className={styles.ring} />
        </div>

        <motion.section
          className={styles.card}
          initial={reduce ? false : { opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease }}
        >
          <motion.div
            className={styles.emblem}
            initial={reduce ? false : { scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.08, ease }}
            aria-hidden
          >
            <FiAward />
            <span className={styles.emblemCheck}>
              <FiCheck />
            </span>
          </motion.div>

          <h1 className={styles.title}>
            Você já é <em>Premium</em>.
          </h1>

          <p className={styles.subtitle}>
            Seu acesso ilimitado está ativo — não é necessário realizar um novo
            pagamento.
          </p>

          <motion.div
            className={styles.pass}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.14, ease }}
          >
            <span className={styles.passShine} aria-hidden />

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
          </motion.div>

          <div className={styles.actions}>
            <Link to="/home" className={styles.btnPrimary}>
              Ir para o painel
              <FiArrowRight aria-hidden />
            </Link>
            <Link
              to="/download"
              state={{ from: '/home' }}
              className={styles.btnGhost}
            >
              <FiDownload aria-hidden />
              Baixar app
            </Link>
          </div>
        </motion.section>
      </main>
      <style>{`body { background: #f5f5f7; }`}</style>
    </>
  );
};

export default AlreadyPremiumPage;
