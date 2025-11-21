import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Building2, AlertTriangle, X } from 'lucide-react';
import { useBusiness } from '@/contexts/BusinessContext';

const BusinessSelector = () => {
  const { businesses, selectedBusiness, selectedBusinessId, setSelectedBusinessId, loading } = useBusiness();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [pendingBusinessId, setPendingBusinessId] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Don't show if no businesses or only one business
  if (loading || businesses.length === 0 || businesses.length === 1) {
    return null;
  }

  const handleBusinessSelect = (businessId: string) => {
    // If selecting the same business, just close dropdown
    if (businessId === selectedBusinessId) {
      setShowDropdown(false);
      return;
    }

    // Show confirmation dialog
    setPendingBusinessId(businessId);
    setShowDropdown(false);
    setShowConfirmation(true);
  };

  const confirmBusinessSwitch = () => {
    if (pendingBusinessId) {
      setSelectedBusinessId(pendingBusinessId);
    }
    setShowConfirmation(false);
    setPendingBusinessId(null);
  };

  const cancelBusinessSwitch = () => {
    setShowConfirmation(false);
    setPendingBusinessId(null);
  };

  const pendingBusiness = businesses.find(b => b.id === pendingBusinessId);

  return (
    <>
      <div className="relative" ref={dropdownRef}>
        {/* Desktop Business Selector */}
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-all border border-gray-300"
        >
          <Building2 className="w-4 h-4 text-gray-600" />
          <span className="text-sm font-medium text-gray-900 max-w-[150px] truncate">
            {selectedBusiness?.businessName || 'Select Business'}
          </span>
          <ChevronDown className={`w-4 h-4 text-gray-600 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
        </button>

        {/* Mobile Business Selector */}
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="md:hidden flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 transition-all"
        >
          <Building2 className="w-4 h-4 text-gray-600" />
          <span className="text-xs font-medium text-gray-900 max-w-[100px] truncate">
            {selectedBusiness?.businessName || 'Select'}
          </span>
          <ChevronDown className={`w-3 h-3 text-gray-600 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
        </button>

        {/* Dropdown Menu */}
        {showDropdown && (
          <div className="absolute right-0 mt-2 w-64 md:w-72 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50 max-h-80 overflow-y-auto">
            {businesses.map((business) => (
              <button
                key={business.id}
                onClick={() => handleBusinessSelect(business.id)}
                className={`w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors ${
                  selectedBusinessId === business.id ? 'bg-blue-50' : ''
                }`}
              >
                <Building2 className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                  selectedBusinessId === business.id ? 'text-blue-600' : 'text-gray-400'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${
                    selectedBusinessId === business.id ? 'text-blue-900' : 'text-gray-900'
                  }`}>
                    {business.businessName}
                  </p>
                  {business.contact?.phone && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      {business.contact.phone}
                    </p>
                  )}
                </div>
                {selectedBusinessId === business.id && (
                  <div className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 flex-shrink-0"></div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {showConfirmation && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-6 relative">
            {/* Close button */}
            <button
              onClick={cancelBusinessSwitch}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Icon and Title */}
            <div className="flex items-start gap-4 mb-4">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Switch Business?
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  You're about to switch to <span className="font-semibold text-gray-900">{pendingBusiness?.businessName}</span>. All current views and forms will update to show data for the selected business.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 justify-end mt-6">
              <button
                onClick={cancelBusinessSwitch}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmBusinessSwitch}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Switch Business
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default BusinessSelector;
