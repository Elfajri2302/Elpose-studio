
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="mb-16 text-center">
      <h1 className="text-4xl font-black tracking-tighter text-slate-100 mb-4">
        PosePro<span className="text-sky-500">.Studio</span>
      </h1>
      <p className="text-sky-400/60 text-[11px] font-bold uppercase tracking-[0.2em] max-w-md mx-auto leading-relaxed border-y border-sky-900/20 py-2">
        High-Fidelity AI Product Posing
      </p>
    </header>
  );
};

export default Header;
