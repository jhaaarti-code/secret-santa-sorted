import React from 'react';
import { CheckIcon, AlertIcon, SparklesIcon } from './Icons.jsx';

export default function ToastStack({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tone || ''}`}>
          {t.tone === 'cranberry' ? (
            <AlertIcon size={16} />
          ) : t.tone === 'brass' ? (
            <SparklesIcon size={16} />
          ) : (
            <CheckIcon size={16} />
          )}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
