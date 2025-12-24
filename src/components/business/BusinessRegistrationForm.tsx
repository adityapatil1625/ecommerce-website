import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { X, Upload, CheckCircle, AlertCircle, Search } from "lucide-react";
import { useAuth } from "@hooks/useAuth";
import { BusinessCategory, getBusinessCategoryLabel } from "@/types/enums";
import { useTranslation } from "react-i18next";
import { createBusinessRegistration, updatePendingBusiness } from "@services/firebase/business";
import type { BusinessRegistrationData, BusinessUpdateData, Business } from "@/types/business";
import ConfirmDialog, { ConfirmDialogVariant } from "@/components/common/ConfirmDialog";

import { useForm, Controller, FormProvider, Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  businessRegistrationSchema,
  businessEditSchema,
  type BusinessFormData,
  type BusinessEditFormData,
} from "../validation/business/businessRegistrationSchema";

// Union type for form data
type FormData = BusinessFormData | BusinessEditFormData;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  editMode?: boolean;
  businessId?: string;
  initialData?: Business;
}

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4MB

const BusinessRegistrationForm = ({ isOpen, onClose, onSuccess, editMode = false, businessId, initialData }: Props) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [step, setStep] = useState(1);
  const [categorySearch, setCategorySearch] = useState("");
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<FormData | null>(null);
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);

  const gstFileRef = useRef<HTMLInputElement>(null);
  const registrationFileRef = useRef<HTMLInputElement>(null);
  const aadharFileRef = useRef<HTMLInputElement>(null);

  // Prevent background scrolling when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    // Cleanup function to restore scroll on unmount
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const formatPhoneNumber = (phone: string | undefined | null) => {
    if (!phone) return "";
    // Remove any non-digit characters first, then take last 10
    const digits = phone.replace(/\D/g, "");
    return digits.slice(-10);
  };

  // Helper function to get default values - reusable logic
  const getDefaultValues = (): Partial<FormData> => {
    const baseDefaults = {
      businessName: "",
      address: {
        street: "",
        area: "",
        town: "Humnabad",
        city: "Bidar",
        state: "Karnataka",
        pincode: "",
      },
      contactPhone: formatPhoneNumber(user?.phoneNumber) || "",
      contactWhatsApp: "",
      categories: [],
      gstNumber: "",
      gstDocument: null,
      registrationDocument: null,
      aadharNumber: "",
      aadharName: "",
      aadharAddress: "",
      aadharDocument: undefined,
    };

    if (editMode && initialData) {
      return {
        ...baseDefaults,
        businessName: initialData.businessName || "",
        address: {
          street: initialData.address?.street || "",
          area: initialData.address?.area || "",
          town: initialData.address?.town || "Humnabad",
          city: initialData.address?.city || "Bidar",
          state: initialData.address?.state || "Karnataka",
          pincode: initialData.address?.pincode || "",
        },
        contactPhone: formatPhoneNumber(initialData.contact?.phone) || "",
        contactWhatsApp: initialData.contact?.whatsapp || "",
        categories: initialData.pendingCategories?.map((pc) => pc.category) || [],
        gstNumber: initialData.gstNumber || "",
        aadharNumber: initialData.ownerAadhar?.number || "",
        aadharName: initialData.ownerAadhar?.name || "",
        aadharAddress: initialData.ownerAadhar?.address || "",
      };
    }

    return baseDefaults;
  };

  // --- React Hook Form Setup ---
  const methods = useForm<FormData>({
    resolver: zodResolver(editMode ? businessEditSchema : businessRegistrationSchema),
    mode: "onChange",
    defaultValues: getDefaultValues(),
  });

  const {
    register,
    control,
    handleSubmit,
    trigger,
    formState: { errors },
  } = methods;

  const validateFile = (file: File): string | null => {
    if (file.size > MAX_FILE_SIZE) {
      return "File size must be less than 4MB";
    }
    const validTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "application/pdf",
    ];
    if (!validTypes.includes(file.type)) {
      return "Only JPG, PNG, and PDF files are allowed";
    }
    return null;
  };

  const stepFields: Path<BusinessFormData>[][] = [
    // Step 1
    [
      "businessName",
      "address.street",
      "address.area",
      "address.pincode",
      "address.town",
      "contactPhone",
      "contactWhatsApp",
    ],
    // Step 2
    ["categories"],
    // Step 3
    ["gstNumber", "gstDocument", "registrationDocument"],
    // Step 4
    ["aadharNumber", "aadharName", "aadharAddress", "aadharDocument"],
  ];

  const handleNumericInput = (
    value: string,
    maxLength: number,
    onChange: (value: string) => void
  ) => {
    const numericValue = value.replace(/[^0-9]/g, "");
    if (numericValue.length <= maxLength) {
      onChange(numericValue);
    }
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    onChange: (file: File | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      const error = validateFile(file);
      if (error) {
        setSubmissionError(error);
        e.target.value = "";
        return;
      }
      onChange(file);
      setSubmissionError("");
    } else {
      onChange(null);
    }
  };

  // --- Form Submission ---
  const onFormSubmit = async (data: FormData) => {
    // Show confirmation dialog instead of submitting directly
    setPendingFormData(data);
    setShowConfirmDialog(true);
  };

  const handleConfirmSubmit = async () => {
    if (!user || !pendingFormData) return;
    setLoading(true);
    setSubmissionError("");
    setShowConfirmDialog(false);

    try {
      if (editMode && businessId) {
        // Update existing business - use BusinessUpdateData type
        const updateData: BusinessUpdateData = {
          ownerName: user.name,
          ownerPhone: user.phoneNumber || pendingFormData.contactPhone,
          ownerEmail: user.email || "",
          businessName: pendingFormData.businessName,
          address: pendingFormData.address,
          contact: {
            phone: pendingFormData.contactPhone,
            whatsapp: pendingFormData.contactWhatsApp || "",
            email: user.email || "",
          },
          categories: pendingFormData.categories,
          gstNumber: pendingFormData.gstNumber || undefined,
          gstDocument: pendingFormData.gstDocument || undefined,
          registrationDocument: pendingFormData.registrationDocument || undefined,
          ownerAadhar: {
            number: pendingFormData.aadharNumber!, // Required in edit mode - Zod ensures it exists
            name: pendingFormData.aadharName,
            address: pendingFormData.aadharAddress,
            document: pendingFormData.aadharDocument || undefined, // Optional - uses existing if not provided
          },
        };
        await updatePendingBusiness(businessId, user.uid, updateData);
      } else {
        // Create new business - use BusinessRegistrationData type
        const registrationData: BusinessRegistrationData = {
          ownerName: user.name,
          ownerPhone: user.phoneNumber || pendingFormData.contactPhone,
          ownerEmail: user.email || "",
          businessName: pendingFormData.businessName,
          address: pendingFormData.address,
          contact: {
            phone: pendingFormData.contactPhone,
            whatsapp: pendingFormData.contactWhatsApp || "",
            email: user.email || "",
          },
          categories: pendingFormData.categories,
          gstNumber: pendingFormData.gstNumber || undefined,
          gstDocument: pendingFormData.gstDocument || undefined,
          registrationDocument: pendingFormData.registrationDocument || undefined,
          ownerAadhar: {
            number: pendingFormData.aadharNumber!, // Required in create mode - Zod ensures it exists
            name: pendingFormData.aadharName,
            address: pendingFormData.aadharAddress,
            document: pendingFormData.aadharDocument!, // Required in create mode - Zod ensures it exists
          },
        };
        await createBusinessRegistration(user.uid, registrationData);
      }

      if (onSuccess) {
        onSuccess();
      } else {
        navigate("/profile");
      }
      onClose();
      setPendingFormData(null);
    } catch (err) {
      console.error("Business registration error:", err);
      setSubmissionError(
        err instanceof Error ? err.message : "Failed to submit registration"
      );
    } finally {
      setLoading(false);
    }
  };

  // --- Close Handlers ---
  const handleClose = () => {
    setShowDiscardDialog(true);
  };

  const handleConfirmDiscard = () => {
    setShowDiscardDialog(false);
    onClose();
  };

  // --- Step Navigation ---
  const nextStep = async () => {
    const fieldsToValidate = stepFields[step - 1];
    const isValid = await trigger(fieldsToValidate); // 'any' handles nested paths

    if (isValid) {
      setStep((s) => s + 1);
    }
  };

  const prevStep = () => setStep((s) => s - 1);

  // Handle close with confirmation
  const handleCloseClick = () => {
    setShowExitConfirm(true);
  };

  const handleConfirmExit = () => {
    setShowExitConfirm(false);
    onClose();
  };

  const renderStep1 = () => (
    <div className="space-y-3 sm:space-y-4 pb-4 sm:pb-0">
      <h3 className="text-base sm:text-lg font-semibold text-gray-900">
        Business Information
      </h3>

      {/* Business Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Business Name <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          {...register("businessName")}
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            errors.businessName ? "border-red-500" : "border-gray-300"
          }`}
          placeholder="Enter your business name"
        />
        {errors.businessName && (
          <p className="text-xs text-red-600 mt-1">
            {errors.businessName.message}
          </p>
        )}
      </div>

      {/* Street Address */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Street Address <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          {...register("address.street")}
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            errors.address?.street ? "border-red-500" : "border-gray-300"
          }`}
          placeholder="Shop/Building address"
        />
        {errors.address?.street && (
          <p className="text-xs text-red-600 mt-1">
            {errors.address.street.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Village */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Village
          </label>
          <input
            type="text"
            {...register("address.area")}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.address?.area ? "border-red-500" : "border-gray-300"
            }`}
          />
          {errors.address?.area && (
            <p className="text-xs text-red-600 mt-1">
              {errors.address.area.message}
            </p>
          )}
        </div>

        {/* Pincode (Using Controller for sanitization) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Pincode <span className="text-red-500">*</span>
          </label>
          <Controller
            name="address.pincode"
            control={control}
            render={({ field }) => (
              <input
                type="tel"
                {...field}
                onChange={(e) =>
                  handleNumericInput(e.target.value, 6, field.onChange)
                }
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.address?.pincode ? "border-red-500" : "border-gray-300"
                }`}
                maxLength={6}
                inputMode="numeric"
                placeholder="XXXXXX"
              />
            )}
          />
          {errors.address?.pincode && (
            <p className="text-xs text-red-600 mt-1">
              {errors.address.pincode.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Contact Phone (Using Controller) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Contact Phone <span className="text-red-500">*</span>
          </label>
          <Controller
            name="contactPhone"
            control={control}
            render={({ field }) => (
              <input
                type="tel"
                {...field}
                // Use field.value directly (pre-filled via defaultValues)
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.contactPhone ? "border-red-500" : "border-gray-300"
                }`}
                maxLength={10}
                inputMode="numeric"
                placeholder="Business phone"
              />
            )}
          />

          {errors.contactPhone && (
            <p className="text-xs text-red-600 mt-1">
              {errors.contactPhone.message}
            </p>
          )}
        </div>

        {/* WhatsApp (Using Controller) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            WhatsApp
          </label>
          <Controller
            name="contactWhatsApp"
            control={control}
            render={({ field }) => (
              <input
                type="tel"
                {...field}
                onChange={(e) =>
                  handleNumericInput(e.target.value, 10, field.onChange)
                }
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.contactWhatsApp ? "border-red-500" : "border-gray-300"
                }`}
                maxLength={10}
                inputMode="numeric"
                placeholder="WhatsApp number"
              />
            )}
          />
          {errors.contactWhatsApp && (
            <p className="text-xs text-red-600 mt-1">
              {errors.contactWhatsApp.message}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => {
    // Filter categories based on search
    const filteredCategories = Object.values(BusinessCategory).filter(
      (category) => {
        if (!categorySearch.trim()) return true;
        const searchRegex = new RegExp(
          categorySearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
          "i"
        );
        const label = getBusinessCategoryLabel(category);
        return searchRegex.test(label) || searchRegex.test(category);
      }
    );

    return (
      <div className="space-y-3 sm:space-y-4 pb-4 sm:pb-0">
        <div>
          <h3 className="text-base sm:text-lg font-semibold text-gray-900">
            Business Categories
          </h3>
          <p className="text-xs sm:text-sm text-gray-600 mt-0.5 sm:mt-1">
            Select up to 10 categories for your business
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={20}
          />
          <input
            type="text"
            value={categorySearch}
            onChange={(e) => setCategorySearch(e.target.value)}
            placeholder="Search categories..."
            className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow shadow-sm"
          />
          {categorySearch && (
            <button
              type="button"
              onClick={() => setCategorySearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Clear search"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Categories (Using Controller) */}
        <Controller
          name="categories"
          control={control}
          render={({ field }) => (
            <>
              {filteredCategories.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>No categories found matching "{categorySearch}"</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 max-h-80 sm:max-h-96 overflow-y-auto p-1 sm:p-2">
                  {filteredCategories.map((category) => {
                    const isSelected = field.value.includes(category);
                    return (
                      <button
                        type="button"
                        key={category}
                        onClick={() => {
                          const newValue = isSelected
                            ? field.value.filter((c) => c !== category)
                            : [...field.value, category];

                          if (newValue.length > 10) {
                            setSubmissionError("Maximum 10 categories allowed");
                          } else {
                            field.onChange(newValue);
                            setSubmissionError("");
                          }
                        }}
                        className={`px-4 py-3 rounded-lg border-2 transition-all text-left ${
                          isSelected
                            ? "border-blue-900 bg-blue-50 text-blue-900"
                            : "border-gray-200 hover:border-blue-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">
                            {getBusinessCategoryLabel(category)}
                          </span>
                          {isSelected && (
                            <CheckCircle className="text-blue-900 text-xl" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        />
        {errors.categories && (
          <p className="text-xs text-red-600 mt-1">
            {errors.categories.message}
          </p>
        )}
      </div>
    );
  };

  const renderStep3 = () => (
    <div className="space-y-3 sm:space-y-4 pb-4 sm:pb-0">
      <h3 className="text-base sm:text-lg font-semibold text-gray-900">
        Documents
      </h3>

      {/* GST Number (Using Controller for toUpperCase) */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          GST Number
        </label>
        <Controller
          name="gstNumber"
          control={control}
          render={({ field }) => (
            <input
              type="text"
              {...field}
              onChange={(e) => field.onChange(e.target.value.toUpperCase())}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                errors.gstNumber ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="22AAAAA0000A1Z5"
              maxLength={15}
            />
          )}
        />
        {errors.gstNumber && (
          <p className="text-xs text-red-600 mt-1">
            {errors.gstNumber.message}
          </p>
        )}
      </div>

      {/* GST Certificate (Using Controller) */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          GST Certificate
        </label>
        {editMode && initialData?.gstDocument?.url && (
          <p className="text-xs text-green-600 mb-2 flex items-start sm:items-center flex-wrap gap-1">
            <CheckCircle size={14} className="flex-shrink-0 mt-0.5 sm:mt-0" />
            <span className="flex-shrink-0">Document uploaded.</span>
            <a
              href={initialData.gstDocument.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-green-700 whitespace-nowrap"
            >
              View current
            </a>
            <span>or upload new to update.</span>
          </p>
        )}
        <Controller
          name="gstDocument"
          control={control}
          render={({ field: { onChange, value } }) => (
            <>
              <input
                type="file"
                ref={gstFileRef}
                onChange={(e) => handleFileChange(e, onChange)}
                accept="image/*,.pdf"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => gstFileRef.current?.click()}
                className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 transition-colors flex items-center justify-center gap-2"
              >
                <Upload className="text-xl" />
                {value ? (
                  <span className="text-sm text-green-600 flex items-center gap-1">
                    <CheckCircle className="text-lg" />
                    {value.name}
                  </span>
                ) : (
                  <span className="text-sm text-gray-600">
                    Upload GST Certificate
                  </span>
                )}
              </button>
            </>
          )}
        />
        {errors.gstDocument && (
          <p className="text-xs text-red-600 mt-1">
            {errors.gstDocument.message as string}
          </p>
        )}
      </div>

      {/* Registration Document (Using Controller) */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Registration/License
        </label>
        {editMode && initialData?.registrationDocument?.url && (
          <p className="text-xs text-green-600 mb-2 flex items-start sm:items-center flex-wrap gap-1">
            <CheckCircle size={14} className="flex-shrink-0 mt-0.5 sm:mt-0" />
            <span className="flex-shrink-0">Document uploaded.</span>
            <a
              href={initialData.registrationDocument.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-green-700 whitespace-nowrap"
            >
              View current
            </a>
            <span>or upload new to update.</span>
          </p>
        )}
        <Controller
          name="registrationDocument"
          control={control}
          render={({ field: { onChange, value } }) => (
            <>
              <input
                type="file"
                ref={registrationFileRef}
                onChange={(e) => handleFileChange(e, onChange)}
                accept="image/*,.pdf"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => registrationFileRef.current?.click()}
                className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 transition-colors flex items-center justify-center gap-2"
              >
                <Upload className="text-xl" />
                {value ? (
                  <span className="text-sm text-green-600 flex items-center gap-1">
                    <CheckCircle className="text-lg" />
                    {value.name}
                  </span>
                ) : (
                  <span className="text-sm text-gray-600">
                    Upload Registration
                  </span>
                )}
              </button>
            </>
          )}
        />
        {errors.registrationDocument && (
          <p className="text-xs text-red-600 mt-1">
            {errors.registrationDocument.message as string}
          </p>
        )}
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-3 sm:space-y-4 pb-8 sm:pb-0">
      <div>
        <h3 className="text-base sm:text-lg font-semibold text-gray-900">
          Owner Aadhar Details
        </h3>
        <p className="text-xs sm:text-sm text-gray-600 mt-0.5 sm:mt-1">
          Required for verification
        </p>
      </div>

      {/* Aadhar Number (Using Controller) */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Aadhar Number <span className="text-red-500">*</span>
        </label>
        <Controller
          name="aadharNumber"
          control={control}
          render={({ field }) => (
            <input
              type="tel"
              {...field}
              onChange={(e) =>
                handleNumericInput(e.target.value, 12, field.onChange)
              }
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                errors.aadharNumber ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="123456789012"
              maxLength={12}
              inputMode="numeric"
            />
          )}
        />
        {errors.aadharNumber && (
          <p className="text-xs text-red-600 mt-1">
            {errors.aadharNumber.message}
          </p>
        )}
      </div>

      {/* Aadhar Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Name on Aadhar <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          {...register("aadharName")}
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            errors.aadharName ? "border-red-500" : "border-gray-300"
          }`}
          placeholder="Full name as on Aadhar"
        />
        {errors.aadharName && (
          <p className="text-xs text-red-600 mt-1">
            {errors.aadharName.message}
          </p>
        )}
      </div>

      {/* Aadhar Address */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Address on Aadhar
        </label>
        <textarea
          {...register("aadharAddress")}
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            errors.aadharAddress ? "border-red-500" : "border-gray-300"
          }`}
          placeholder="Full address as on Aadhar"
          rows={3}
        />
        {errors.aadharAddress && (
          <p className="text-xs text-red-600 mt-1">
            {errors.aadharAddress.message}
          </p>
        )}
      </div>

      {/* Aadhar Document (Using Controller) */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Aadhar Document {!editMode && <span className="text-red-500">*</span>}
        </label>
        {editMode && initialData?.ownerAadhar?.documentUrl && (
          <p className="text-xs text-green-600 mb-2 flex items-start sm:items-center flex-wrap gap-1">
            <CheckCircle size={14} className="flex-shrink-0 mt-0.5 sm:mt-0" />
            <span className="flex-shrink-0">Document uploaded.</span>
            <a
              href={initialData.ownerAadhar.documentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-green-700 whitespace-nowrap"
            >
              View current
            </a>
            <span>or upload new to replace.</span>
          </p>
        )}
        <Controller
          name="aadharDocument"
          control={control}
          render={({ field: { onChange, value } }) => (
            <>
              <input
                type="file"
                ref={aadharFileRef}
                onChange={(e) => handleFileChange(e, onChange)}
                accept="image/*,.pdf"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => aadharFileRef.current?.click()}
                className={`w-full px-4 py-3 border-2 border-dashed rounded-lg hover:border-blue-500 transition-colors flex items-center justify-center gap-2 ${
                  errors.aadharDocument ? "border-red-500" : "border-gray-300"
                }`}
              >
                <Upload className="text-xl" />
                {value ? (
                  <span className="text-sm text-green-600 flex items-center gap-1">
                    <CheckCircle className="text-lg" />
                    {value.name}
                  </span>
                ) : (
                  <span className="text-sm text-gray-600">
                    {editMode ? "Upload New Aadhar Card (Optional)" : "Upload Aadhar Card"}
                  </span>
                )}
              </button>
            </>
          )}
        />
        {errors.aadharDocument && (
          <p className="text-xs text-red-600 mt-1">
            {errors.aadharDocument.message as string}
          </p>
        )}
      </div>
    </div>
  );

  if (!isOpen) return null;

  return (
    <FormProvider {...methods}>
      <div className="fixed inset-0 z-[1002] flex items-center justify-center bg-gradient-to-br from-black/60 via-black/50 to-black/60 backdrop-blur-sm p-2 sm:p-4 pb-8 sm:pb-4">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[calc(100vh-140px)] sm:max-h-[90vh] overflow-hidden flex flex-col">
          {/* Header - Fixed */}
          <div className="flex-shrink-0 px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200 flex items-center justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                Register Your Business
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5 sm:mt-1">
                Step {step} of 4
              </p>
            </div>
            <button
              onClick={handleCloseClick}
              className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
              disabled={loading}
            >
              <X className="w-5 h-5 sm:w-6 sm:h-6 text-gray-500" />
            </button>
          </div>

          {/* Progress Bar - Fixed */}
          <div className="flex-shrink-0 px-4 sm:px-6 py-2 border-b border-gray-200">
            <div className="flex gap-1.5 sm:gap-2">
              {[1, 2, 3, 4].map((s) => (
                <div
                  key={s}
                  className={`flex-1 h-1.5 sm:h-2 rounded-full transition-colors ${
                    s <= step ? "bg-blue-900" : "bg-gray-200"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Content - Scrollable */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-3 sm:py-4 min-h-0">
            {submissionError && (
              <div className="mb-3 sm:mb-4 p-3 sm:p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 sm:gap-3">
                <AlertCircle className="text-red-600 w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-red-800">
                  {submissionError}
                </p>
              </div>
            )}

            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderStep4()}
          </div>

          {/* Footer - Fixed */}
          <div className="flex-shrink-0 px-4 sm:px-6 py-3 sm:py-4 border-t border-gray-200 bg-gray-50">
            <div className="flex justify-between gap-2 sm:gap-3">
              {step > 1 && (
                <button
                  type="button"
                  onClick={prevStep}
                  disabled={loading}
                  className="px-4 sm:px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base font-medium"
                >
                  Back
                </button>
              )}
              {step < 4 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  disabled={loading}
                  className="ml-auto px-4 sm:px-6 py-2 bg-blue-900 text-white rounded-lg hover:bg-blue-950 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base font-medium"
                >
                  Next
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit(onFormSubmit)}
                  disabled={loading}
                  className="ml-auto px-4 sm:px-6 py-2 bg-blue-900 text-white rounded-lg hover:bg-blue-950 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm sm:text-base font-medium"
                >
                  {loading ? (
                    <>
                      <svg
                        className="animate-spin h-4 w-4 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Submitting...
                    </>
                  ) : (
                    "Submit"
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Exit Confirmation Dialog */}
        <ConfirmDialog
          isOpen={showExitConfirm}
          onClose={() => setShowExitConfirm(false)}
          onConfirm={handleConfirmExit}
          title={t('profile.discardChangesTitle')}
          message={t('profile.discardChangesMessage')}
          confirmText={t('profile.discardChangesButton')}
          cancelText={t('profile.keepEditing')}
          variant={ConfirmDialogVariant.WARNING}
        />
      </div>

      {/* Submit Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showConfirmDialog}
        onClose={() => setShowConfirmDialog(false)}
        onConfirm={handleConfirmSubmit}
        title={editMode ? "Update Business?" : "Register Business?"}
        message={
          editMode
            ? "Are you sure you want to update your business registration? The changes will be reviewed by our team."
            : "Are you sure you want to submit your business registration? Please review all information before submitting."
        }
        confirmText={editMode ? "Update" : "Submit"}
        cancelText="Review Again"
        variant={ConfirmDialogVariant.INFO}
        isLoading={loading}
      />

      {/* Discard Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDiscardDialog}
        onClose={() => setShowDiscardDialog(false)}
        onConfirm={handleConfirmDiscard}
        title="Discard Changes?"
        message="Are you sure you want to close this form? All unsaved changes will be lost."
        confirmText="Discard"
        cancelText="Continue Editing"
        variant={ConfirmDialogVariant.WARNING}
        isLoading={false}
      />
    </FormProvider>
  );
};
export default BusinessRegistrationForm;
