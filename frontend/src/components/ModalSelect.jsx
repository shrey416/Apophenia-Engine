// frontend/src/components/ModalSelect.jsx
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Check } from 'lucide-react';

function AnimatedCheckbox({ checked }) {
  return (
    <div className={`w-5 h-5 rounded border-2 transition-colors ${checked ? 'bg-brand-primary border-brand-primary' : 'border-brand-border'}`}>
      <AnimatePresence>
        {checked && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex items-center justify-center h-full"
          >
            <Check className="w-4 h-4 text-white" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ModalSelect({ options, selected, onChange, isMulti = false, placeholder, label }) {
  const [isOpen, setIsOpen] = useState(false);

  const handleSelect = (option) => {
    if (isMulti) {
      const isSelected = selected.some(s => s.value === option.value);
      if (isSelected) {
        onChange(selected.filter(s => s.value !== option.value));
      } else {
        onChange([...selected, option]);
      }
    } else {
      onChange(option);
      setIsOpen(false);
    }
  };

  const getDisplayValue = () => {
    if (isMulti) {
      if (selected.length === 0) return <span className="text-brand-text-light">{placeholder}</span>;
      return (
        <div className="flex flex-wrap gap-1">
          {selected.map(s => (
            <span key={s.value} className="bg-brand-secondary/50 text-brand-primary text-xs font-medium px-2 py-1 rounded-full">
              {s.label}
            </span>
          ))}
        </div>
      );
    }
    return selected ? selected.label : <span className="text-brand-text-light">{placeholder}</span>;
  };

  return (
    <div>
      <label className="block text-sm font-medium text-brand-text-light mb-1">{label}</label>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full min-h-[42px] bg-brand-bg border border-brand-border rounded-md px-3 py-2 text-left text-brand-text focus:ring-brand-primary focus:border-brand-primary"
      >
        {getDisplayValue()}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 20, stiffness: 300 }}
              className="bg-brand-surface w-full max-w-md rounded-lg border border-brand-border shadow-2xl overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex justify-between items-center p-4 border-b border-brand-border">
                <h3 className="font-semibold">{label}</h3>
                <button onClick={() => setIsOpen(false)} className="text-brand-text-light hover:text-white transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-2 max-h-[60vh] overflow-y-auto">
                {options.map(option => {
                  const isSelected = isMulti
                    ? selected.some(s => s.value === option.value)
                    : selected?.value === option.value;
                  return (
                    <div
                      key={option.value}
                      onClick={() => handleSelect(option)}
                      className="flex items-center space-x-3 p-3 rounded-md hover:bg-brand-border/50 cursor-pointer transition-colors"
                    >
                      <AnimatedCheckbox checked={isSelected} />
                      <span>{option.label}</span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}