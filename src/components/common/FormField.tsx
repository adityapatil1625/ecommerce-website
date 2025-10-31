import { ReactNode } from 'react';

interface FormFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  required?: boolean;
  type?: 'text' | 'textarea' | 'datetime-local';
  min?: string;
  icon?: ReactNode;
  rows?: number;
}

const FormField = ({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  required = false,
  type = 'text',
  min,
  icon,
  rows = 6,
}: FormFieldProps) => {
  const baseInputClass = "w-full py-3 md:py-3.5 px-4 bg-white border-2 border-gray-300 rounded-xl text-sm md:text-base transition-all focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-gray-400";

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm md:text-base font-semibold text-gray-800 flex items-center justify-between">
        <span>{label} {required && '*'}</span>
        {maxLength && (
          <span className="text-xs font-normal text-gray-500">
            {value.length}/{maxLength}
          </span>
        )}
      </label>
      {icon ? (
        <div className="flex items-center gap-3 py-3 md:py-3.5 px-4 bg-white border-2 border-gray-300 rounded-xl transition-all focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
          {icon}
          <input
            type={type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            maxLength={maxLength}
            required={required}
            min={min}
            className="flex-1 border-0 outline-none text-sm md:text-base placeholder:text-gray-400 bg-transparent"
          />
        </div>
      ) : type === 'textarea' ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          required={required}
          rows={rows}
          className={`${baseInputClass} resize-y min-h-[120px] md:min-h-[140px]`}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          required={required}
          min={min}
          className={baseInputClass}
        />
      )}
    </div>
  );
};

export default FormField;
