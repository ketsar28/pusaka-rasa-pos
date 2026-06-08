import { useState, useEffect } from 'react';

const NumberInput = ({ 
  value, 
  onChange, 
  placeholder = "0", 
  className = "",
  prefix = "Rp",
  required = false
}) => {
  const [displayValue, setDisplayValue] = useState('');

  useEffect(() => {
    // Format initial value if it exists
    if (value !== undefined && value !== null) {
      setDisplayValue(formatNumber(value));
    } else {
      setDisplayValue('');
    }
  }, [value]);

  const formatNumber = (num) => {
    if (!num) return '';
    return new Intl.NumberFormat('id-ID').format(num);
  };

  const handleChange = (e) => {
    // Get raw input value
    const inputValue = e.target.value;
    
    // Remove non-digit characters
    const numericValue = inputValue.replace(/\D/g, '');
    
    // Update parent with actual number value
    const finalValue = numericValue === '' ? '' : parseInt(numericValue, 10);
    onChange(finalValue);

    // Update local display with formatted value
    setDisplayValue(formatNumber(numericValue));
  };

  return (
    <div className="relative">
      {prefix && (
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <span className="text-gray-500 sm:text-sm font-bold">{prefix}</span>
        </div>
      )}
      <input
        type="text" // Use text to allow formatting
        inputMode="numeric" // Virtual keyboard hint for mobile
        value={displayValue}
        onChange={handleChange}
        className={`bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-xl focus:ring-primary-500 focus:border-primary-500 block w-full ${prefix ? 'pl-10' : 'pl-3'} p-2.5 font-bold tracking-wide ${className}`}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
      />
    </div>
  );
};

export default NumberInput;
