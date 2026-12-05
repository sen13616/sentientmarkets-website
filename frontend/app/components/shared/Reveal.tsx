'use client';

import { ReactNode } from 'react';
import { motion } from 'framer-motion';

/* Standard docs/design/DESIGN.md §6 entrance: fade + rise + deblur, fired once on first
   scroll into view. Every property set in `initial` is reset in `whileInView`. */
export default function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-100px' }}
      transition={{ duration: 1.2, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
