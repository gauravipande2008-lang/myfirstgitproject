import { motion } from 'framer-motion';

export function Card({ children, className = '' }) {
  return (
    <motion.article
      className={`premium-card ${className}`}
      whileHover={{ y: -6 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
    >
      {children}
    </motion.article>
  );
}
