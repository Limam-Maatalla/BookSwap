import React, { useState } from 'react';
import { EyeIcon, EyeOffIcon } from './Icons';

const PasswordInput = ({
  value,
  onChange,
  placeholder = '',
  required = false,
  className = '',
  name,
  id,
}) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative flex items-center">
      <input
        type={visible ? 'text' : 'password'}
        name={name}
        id={id}
        required={required}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className={`w-full rounded-xl border border-slate-300 bg-white py-2.5 ps-4 pe-11 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white ${className}`}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        title={visible ? 'إخفاء كلمة المرور' : 'عرض كلمة المرور'}
        aria-label={visible ? 'إخفاء كلمة المرور' : 'عرض كلمة المرور'}
        className="absolute end-2.5 inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
      >
        {visible ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
      </button>
    </div>
  );
};

export default PasswordInput;
