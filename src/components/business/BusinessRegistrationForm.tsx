import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {X, Upload, CheckCircle, AlertCircle,} from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { BusinessCategory, getBusinessCategoryLabel } from '@/types/enums';
import { createBusinessRegistration } from '@services/firebase/business';
import type { BusinessRegistrationData } from '@/types/business';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4MB

const BusinessRegistrationForm = ({ isOpen, onClose, onSuccess }: Props) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1);

  // Form state
  const [businessName, setBusinessName] = useState('');
  const [address, setAddress] = useState({
    street: '',
    village: '',
    taluk: 'Humnabad',
    district: 'Bidar',
    state: 'Karnataka',
    pincode: '',
  });
  const [contactPhone, setContactPhone] = useState('');
  const [contactWhatsApp, setContactWhatsApp] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [whatsappError, setWhatsappError] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<BusinessCategory[]>([]);
  const [gstNumber, setGstNumber] = useState('');
  const [gstDocument, setGstDocument] = useState<File | null>(null);
  const [registrationDocument, setRegistrationDocument] = useState<File | null>(null);
  const [aadharNumber, setAadharNumber] = useState('');
  const [aadharName, setAadharName] = useState('');
  const [aadharAddress, setAadharAddress] = useState('');
  const [aadharDocument, setAadharDocument] = useState<File | null>(null);

  const gstFileRef = useRef<HTMLInputElement>(null);
  const registrationFileRef = useRef<HTMLInputElement>(null);
  const aadharFileRef = useRef<HTMLInputElement>(null);

  // Phone validation handler
  const handleNumberChange = (
    value: string,
    setter: React.Dispatch<React.SetStateAction<string>>,
    errorSetter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    setter(value);
    if (!value) {
      errorSetter('');
    } else if (value.length < 10 || !/^[6-9]/.test(value)) {
      errorSetter('Invalid number');
    } else {
      errorSetter('');
    }
  };

  const validateFile = (file: File): string | null => {
    if (file.size > MAX_FILE_SIZE) {
      return 'File size must be less than 4MB';
    }
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      return 'Only JPG, PNG, and PDF files are allowed';
    }
    return null;
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (file: File | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      const error = validateFile(file);
      if (error) {
        setError(error);
        e.target.value = '';
        return;
      }
      setter(file);
      setError('');
    }
  };

  const handleCategoryToggle = (category: BusinessCategory) => {
    if (selectedCategories.includes(category)) {
      setSelectedCategories(selectedCategories.filter(c => c !== category));
    } else {
      if (selectedCategories.length >= 5) {
        setError('Maximum 5 categories allowed');
        return;
      }
      setSelectedCategories([...selectedCategories, category]);
      setError('');
    }
  };

  const handleSubmit = async () => {
    if (!user) return;

    // Validate all required fields
    if (!businessName.trim()) {
      setError('Business name is required');
      return;
    }
    if (!address.street || !address.village || !address.pincode) {
      setError('Complete address is required');
      return;
    }
    if (!contactPhone || !contactWhatsApp) {
      setError('Contact phone and WhatsApp are required');
      return;
    }
    if (phoneError) {
      setError('Contact phone number is invalid');
      return;
    }
    if (whatsappError) {
      setError('WhatsApp number is invalid');
      return;
    }
    if (selectedCategories.length === 0) {
      setError('Select at least one business category');
      return;
    }
    if (!aadharNumber || !aadharName || !aadharAddress || !aadharDocument) {
      setError('Complete Aadhar information is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const registrationData: BusinessRegistrationData = {
        ownerName: user.name,
        ownerPhone: user.phoneNumber || contactPhone,
        ownerEmail: user.email || '',
        businessName: businessName.trim(),
        address,
        contact: {
          phone: contactPhone,
          whatsapp: contactWhatsApp,
          email: user.email || '',
        },
        initialCategories: selectedCategories,
        gstNumber: gstNumber || undefined,
        gstDocument: gstDocument || undefined,
        registrationDocument: registrationDocument || undefined,
        ownerAadhar: {
          number: aadharNumber,
          name: aadharName,
          address: aadharAddress,
          document: aadharDocument,
        },
      };

      await createBusinessRegistration(user.uid, registrationData);

      // Success
      if (onSuccess) {
        onSuccess();
      } else {
        navigate('/profile');
      }
      onClose();
    } catch (err) {
      console.error('Business registration error:', err);
      setError(err instanceof Error ? err.message : 'Failed to submit registration');
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Business Information</h3>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Business Name <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Enter your business name"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Street Address <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={address.street}
          onChange={(e) => setAddress({ ...address, street: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Shop/Building address"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Village/Town <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={address.village}
            onChange={(e) => setAddress({ ...address, village: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Pincode <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={address.pincode}
            onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            maxLength={6}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Contact Phone <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            value={contactPhone}
            onChange={(e) => handleNumberChange(e.target.value, setContactPhone, setPhoneError)}
            pattern="[0-9]*"
            inputMode="numeric"
            maxLength={10}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              phoneError ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Business phone"
          />
          {phoneError && <p className="text-xs text-red-600 mt-1">{phoneError}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            WhatsApp <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            value={contactWhatsApp}
            onChange={(e) => handleNumberChange(e.target.value, setContactWhatsApp, setWhatsappError)}
            pattern="[0-9]*"
            inputMode="numeric"
            maxLength={10}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              whatsappError ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="WhatsApp number"
          />
          {whatsappError && <p className="text-xs text-red-600 mt-1">{whatsappError}</p>}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={() => setStep(2)}
          disabled={!!phoneError || !!whatsappError || !contactPhone || !contactWhatsApp}
          className="px-6 py-2 bg-blue-900 text-white rounded-lg hover:bg-blue-950 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Business Categories</h3>
      <p className="text-sm text-gray-600">Select up to 5 categories for your business</p>

      <div className="grid grid-cols-2 gap-2 max-h-96 overflow-y-auto">
        {Object.values(BusinessCategory).map((category) => (
          <button
            key={category}
            onClick={() => handleCategoryToggle(category)}
            className={`px-4 py-3 rounded-lg border-2 transition-all text-left ${
              selectedCategories.includes(category)
                ? 'border-blue-900 bg-blue-50 text-blue-900'
                : 'border-gray-200 hover:border-blue-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">
                {getBusinessCategoryLabel(category)}
              </span>
              {selectedCategories.includes(category) && (
                <CheckCircle className="text-blue-900 text-xl" />
              )}
            </div>
          </button>
        ))}
      </div>

      <div className="flex justify-between">
        <button
          onClick={() => setStep(1)}
          className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Back
        </button>
        <button
          onClick={() => setStep(3)}
          disabled={selectedCategories.length === 0}
          className="px-6 py-2 bg-blue-900 text-white rounded-lg hover:bg-blue-950 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Documents</h3>

      {/* GST (Optional) */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          GST Number (Optional)
        </label>
        <input
          type="text"
          value={gstNumber}
          onChange={(e) => setGstNumber(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="22AAAAA0000A1Z5"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          GST Certificate (Optional)
        </label>
        <input
          type="file"
          ref={gstFileRef}
          onChange={(e) => handleFileChange(e, setGstDocument)}
          accept="image/*,.pdf"
          className="hidden"
        />
        <button
          onClick={() => gstFileRef.current?.click()}
          className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 transition-colors flex items-center justify-center gap-2"
        >
          <Upload className="text-xl" />
          {gstDocument ? (
            <span className="text-sm text-green-600 flex items-center gap-1">
              <CheckCircle className="text-lg" />
              {gstDocument.name}
            </span>
          ) : (
            <span className="text-sm text-gray-600">Upload GST Certificate</span>
          )}
        </button>
      </div>

      {/* Registration Document (Optional) */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Registration/License (Optional)
        </label>
        <input
          type="file"
          ref={registrationFileRef}
          onChange={(e) => handleFileChange(e, setRegistrationDocument)}
          accept="image/*,.pdf"
          className="hidden"
        />
        <button
          onClick={() => registrationFileRef.current?.click()}
          className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 transition-colors flex items-center justify-center gap-2"
        >
          <Upload className="text-xl" />
          {registrationDocument ? (
            <span className="text-sm text-green-600 flex items-center gap-1">
              <CheckCircle className="text-lg" />
              {registrationDocument.name}
            </span>
          ) : (
            <span className="text-sm text-gray-600">Upload Registration</span>
          )}
        </button>
      </div>

      <div className="flex justify-between">
        <button
          onClick={() => setStep(2)}
          className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Back
        </button>
        <button
          onClick={() => setStep(4)}
          className="px-6 py-2 bg-blue-900 text-white rounded-lg hover:bg-blue-950 transition-colors"
        >
          Next
        </button>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Owner Aadhar Details</h3>
      <p className="text-sm text-gray-600">Required for verification</p>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Aadhar Number <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={aadharNumber}
          onChange={(e) => setAadharNumber(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="XXXX-XXXX-XXXX"
          maxLength={12}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Name on Aadhar <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={aadharName}
          onChange={(e) => setAadharName(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Full name as on Aadhar"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Address on Aadhar <span className="text-red-500">*</span>
        </label>
        <textarea
          value={aadharAddress}
          onChange={(e) => setAadharAddress(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Full address as on Aadhar"
          rows={3}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Aadhar Document <span className="text-red-500">*</span>
        </label>
        <input
          type="file"
          ref={aadharFileRef}
          onChange={(e) => handleFileChange(e, setAadharDocument)}
          accept="image/*,.pdf"
          className="hidden"
        />
        <button
          onClick={() => aadharFileRef.current?.click()}
          className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 transition-colors flex items-center justify-center gap-2"
        >
          <Upload className="text-xl" />
          {aadharDocument ? (
            <span className="text-sm text-green-600 flex items-center gap-1">
              <CheckCircle className="text-lg" />
              {aadharDocument.name}
            </span>
          ) : (
            <span className="text-sm text-gray-600">Upload Aadhar Card</span>
          )}
        </button>
      </div>

      <div className="flex justify-between">
        <button
          onClick={() => setStep(3)}
          className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Back
        </button>
        <button
          onClick={handleSubmit}
          disabled={loading || !aadharNumber || !aadharName || !aadharAddress || !aadharDocument}
          className="px-6 py-2 bg-blue-900 text-white rounded-lg hover:bg-blue-950 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Submitting...
            </>
          ) : (
            'Submit Application'
          )}
        </button>
      </div>
    </div>
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Register Your Business</h2>
            <p className="text-sm text-gray-600 mt-1">Step {step} of 4</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            disabled={loading}
          >
            <X className="text-2xl text-gray-500" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="px-6 py-2 border-b border-gray-200">
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`flex-1 h-2 rounded-full transition-colors ${
                  s <= step ? 'bg-blue-900' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
              <AlertCircle className="text-red-600 text-xl flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}
        </div>
      </div>
    </div>
  );
};

export default BusinessRegistrationForm;
