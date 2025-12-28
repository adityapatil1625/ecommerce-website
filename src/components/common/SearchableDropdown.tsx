import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react'; // Added lucide icon for dropdown

interface DropdownOption {
  id: string;
  name: string;
}

interface SearchableDropdownProps {
  options: DropdownOption[];
  onSelect: (option: DropdownOption) => void;
  placeholder?: string;
  // Props from react-hook-form Controller field
  value: string; // The currently selected value (e.g., village name or business name)
  onChange: (value: string) => void; // Function to update the form state (to ID or Name)
  className?: string; // Prop to allow external styling for width (e.g., w-full)
}

const SearchableDropdown: React.FC<SearchableDropdownProps> = ({
  options,
  onSelect,
  placeholder,
  value,
  onChange,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  // Internal state for the text currently in the input field (used for searching)
  const [searchText, setSearchText] = useState(value);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Update dropdown position when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom + window.scrollY + 8, // 8px gap (mt-2)
        left: rect.left + window.scrollX,
        width: rect.width,
      });
    }
  }, [isOpen]);

  // 1. Sync internal searchText with external value (which is usually the selected option's name/label)
  useEffect(() => {
    // Only update internal search text if the dropdown is closed AND the value has changed externally
    if (!isOpen && value !== searchText) {
        setSearchText(value);
    }
  }, [value, isOpen, searchText]);

  const filteredOptions = options.filter((option) =>
    option.name.toLowerCase().includes(searchText.toLowerCase())
  );

  const handleSelect = (option: DropdownOption) => {
    // 1. Update the display text to the selected name
    setSearchText(option.name); 
    // 2. Call external onSelect handler (which should update the form value, e.g., to the ID)
    onSelect(option); 
    // 3. Close the dropdown
    setIsOpen(false);
    // 4. Ensure input receives focus (important for smooth tab behavior)
    inputRef.current?.focus(); 
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newText = e.target.value;
    setSearchText(newText);
    onChange(newText); // Pass current text to form handler (e.g., for live validation)
    setIsOpen(true); // Open dropdown on typing
  };

  const handleInputToggle = () => {
    setIsOpen(prev => !prev);
    if (!isOpen) {
        // When opening, ensure the search text is either the current value or empty if intending to search from start
        setSearchText(value); 
    }
  }

  const handleInputBlur = () => {
    // We delay the blur logic to allow the click handler (onMouseDown) on the option to fire first.
    setTimeout(() => {
        if (dropdownRef.current && !dropdownRef.current.contains(document.activeElement as Node)) {
            setIsOpen(false);
            
            // Check if the final text in the input matches a valid option name
            const selectedOption = options.find(opt => opt.name === searchText);
            
            if (selectedOption) {
                // The user typed a valid option name, ensure form value is correct (either name or ID, based on the consumer's onChange/onSelect logic)
                // In RegistrationForm, it updates the field value to the name. In EditProductForm, it updates to the ID in onSelect.
                // We trust the parent component's logic and only sync the display text here if the value is different.
                if (value !== searchText) {
                    // If the form's actual value (ID or Name) doesn't match the display text, we need the parent to handle reconciliation.
                    // For now, let's revert the display text to the current form value ('value' prop) if the typed text is invalid.
                    
                    // Since 'value' is the source of truth, if the typed text isn't a valid option, revert display to 'value'.
                    const isNameValidOption = options.some(opt => opt.name === searchText);
                    
                    if (searchText === '') {
                        // If cleared, ensure form value is also cleared
                        onChange(''); 
                    } else if (!isNameValidOption) {
                        // If typed text is not a valid option, revert display text to last known good value (the 'value' prop)
                        setSearchText(value);
                        // And also ensure the form state is updated back if it was set to an invalid partial string
                        onChange(value); 
                    }
                }
            } else if (!selectedOption && searchText !== '') {
                // If text is present but not a valid option, revert to the form's current value (or clear if form value is empty)
                setSearchText(value);
                onChange(value); // Revert form value
            }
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
      {/* FIX: className prop added to outer div for width control */}
      <div className={`relative w-full h-full ${className}`} ref={dropdownRef}>
        <div className="relative w-full h-full flex items-center">
          {/* Input field to display current value or search */}
          <input
            ref={inputRef}
            type="text"
            placeholder={placeholder || 'Select an option'}
            value={searchText}
            onChange={handleInputChange}
            onClick={handleInputToggle}
            onBlur={handleInputBlur} // Use onBlur for sophisticated closing/revert logic
            // Ensure input takes full width with proper text sizing
            className="w-full border-0 bg-transparent text-sm sm:text-base text-gray-900 outline-none placeholder:text-gray-400 pr-7"
            autoComplete="off"
          />
          {/* Dropdown Indicator */}
          <ChevronDown
            className={`absolute right-0 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 transition-transform cursor-pointer`}
            onClick={handleInputToggle} // Allow clicking the icon to toggle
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
          <div className="py-2 max-h-60 overflow-y-auto">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <div
                  key={option.id}
                  // Using onMouseDown to ensure selection is processed before the input's onBlur fires
                  onMouseDown={() => handleSelect(option)}
                  className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer transition-colors"
                >
                  {option.name}
                </div>
              ))
            ) : (
              <div className="px-4 py-2 text-sm text-gray-500">
                No results for "{searchText}"
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default SearchableDropdown;