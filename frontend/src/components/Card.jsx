// frontend/src/components/Card.jsx
import { motion } from 'framer-motion';
import { BrainCircuit } from 'lucide-react';

export default function Card({ title, icon: Icon = BrainCircuit, children }) {
  return (
    <motion.div
      className="bg-brand-surface border border-brand-border rounded-lg shadow-lg overflow-hidden"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="p-5 border-b border-brand-border flex items-center space-x-3">
        <Icon className="h-6 w-6 text-brand-primary" />
        <h2 className="text-xl font-semibold text-brand-text">{title}</h2>
      </div>
      <div className="p-5">
        {children}
      </div>
    </motion.div>
  );
}