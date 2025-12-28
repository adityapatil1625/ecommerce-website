import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';

interface DropdownOption {
  id: string;
  name: string;
}

interface CustomSelectDropdownProps {
  options: DropdownOption[];
  onSelect: (option: DropdownOption) => void;
  placeholder?: string;
  // Props for form integration
  value: string; // The currently selected value's label (name)
  onChange: (value: string) => void; // Function to update the form state (to ID or Name, depends on onSelect)
  className?: string; // Prop to allow external styling for width
}

const CustomSelectDropdown: React.FC<CustomSelectDropdownProps> = ({
  options,
  onSelect,
  placeholder,
  value,
  onChange,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // The displayed text is simply the 'value' prop from the form, or the placeholder.
  const displayText = value || placeholder || 'Select an option';

  // Update dropdown position when opened
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom + window.scrollY + 8, // 8px gap (mt-2)
        left: rect.left + window.scrollX,
        width: rect.width,
      });
    }
  }, [isOpen]);

  const handleSelect = (option: DropdownOption) => {
    // 1. Call external onSelect handler (to update the form ID/value)
    onSelect(option); 
    // 2. Also call onChange with the name to update the display value in the form state (for consistency)
    onChange(option.name); 
    // 3. Close the dropdown
    setIsOpen(false);
  };

  const handleInputToggle = () => {
    setIsOpen(prev => !prev);
  }

  const handleInputBlur = () => {
    // We delay the blur logic to allow the click handler (onMouseDown) on the option to fire first.
    setTimeout(() => {
        if (dropdownRef.current && !dropdownRef.current.contains(document.activeElement as Node)) {
            setIsOpen(false);
        }
    }, 150);
  };
  
  // Logic to close when clicking outside the component
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []); 

  return (
    <>
      {/* Styling adjusted to fit the form wrapper (like the SearchableDropdown) */}
      <div className={`relative w-full ${className}`} ref={dropdownRef}>
        <div className="relative w-full">
          {/* Clickable area that acts as the select input */}
          <button
            ref={buttonRef}
            type="button"
            onClick={handleInputToggle}
            onBlur={handleInputBlur}
            className="w-full text-left border-0 bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400 pr-7 py-0 h-full cursor-pointer truncate"
          >
            {/* Display current value or placeholder */}
            <span className={!value && placeholder ? "text-gray-400" : "text-gray-900"}>
              {displayText}
            </span>
          </button>

          {/* Dropdown Indicator */}
          <ChevronDown
            className={`absolute right-0 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 transition-transform cursor-pointer pointer-events-none`}
            style={{ transform: `translateY(-50%) rotate(${isOpen ? 180 : 0}deg)` }}
          />
        </div>
      </div>

      {/* Render dropdown as portal to escape overflow constraints */}
      {isOpen && createPortal(
        <div
          className="fixed z-[9999] rounded-xl shadow-lg bg-white ring-1 ring-black ring-opacity-5"
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: `${dropdownPosition.width}px`,
          }}
        >
          {/* FIXED HEIGHT AND SCROLLABLE CONTAINER */}
          <div className="py-2 max-h-40 overflow-y-auto">
            {options.length > 0 ? (
              options.map((option) => (
                <div
                  key={option.id}
                  // Using onMouseDown to ensure selection is processed before the input's onBlur fires
                  onMouseDown={() => handleSelect(option)}
                  className={`block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer transition-colors
                              ${value === option.name ? 'bg-blue-50 font-medium text-blue-700' : ''}`}
                >
                  {option.name}
                </div>
              ))
            ) : (
              <div className="px-4 py-2 text-sm text-gray-500">
                No options available
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default CustomSelectDropdown;