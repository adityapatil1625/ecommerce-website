// Filename: EditServiceForm.tsx
import { useState, useEffect } from "react";
import {
      SubmitHandler,
      useForm,
      useFieldArray,
      Controller,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@hooks/useAuth";
import {
      editServiceSchema,
      EditServiceFormData,
} from "@/components/validation/service/editServiceSchema";
import { getBusinessesByOwnerId } from "@services/firebase/business";
import { getService, updateService } from "@/services/firebase/services";
import { Business } from "@/types/business";
import { UpdateServiceData } from "@/types/service";
import {
      BusinessCategory,
      BusinessStatus,
      getBusinessCategoryLabel,
} from "@/types/enums";
import {
      Package,
      UploadCloud,
      X,
      Loader2,
      Tag,
      Plus,
      Trash2,
      ChevronDown,
      Info,
      ToggleLeft,
      ToggleRight,
      Eye,
      EyeOff,
      CheckCircle,
      XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

// --- Import the CustomSelectDropdown Component ---
// ASSUMPTION: The file is located at "../common/CustomSelectDropdown"
import CustomSelectDropdown from "../common/CustomSelectDropdown";

interface EditServiceFormProps {
      onSuccess?: () => void;
}

const EditServiceForm: React.FC<EditServiceFormProps> = ({ onSuccess }) => {
      // Use useSearchParams to get the serviceId from query
      const [searchParams] = useSearchParams();
      const serviceId = searchParams.get("serviceId");

      const { user } = useAuth();
      const navigate = useNavigate();

      const [userBusinesses, setUserBusinesses] = useState<Business[]>([]);
      const [loadingBusinesses, setLoadingBusinesses] = useState(true);
      const [loadingService, setLoadingService] = useState(true);

      // --- Image State ---
      const [existingImageUrls, setExistingImageUrls] = useState<string[]>([]);
      const [imagesToDelete, setImagesToDelete] = useState<string[]>([]);
      const [newImagePreviews, setNewImagePreviews] = useState<string[]>([]);

      const [isSubmitting, setIsSubmitting] = useState(false);
      const [tagInput, setTagInput] = useState("");
      const [availableCategories, setAvailableCategories] = useState<
            BusinessCategory[]
      >([]);
      const [showSpecExamples, setShowSpecExamples] = useState(false);

      const form = useForm<EditServiceFormData>({
            resolver: zodResolver(editServiceSchema),
            mode: "onChange",
            defaultValues: {
                  businessId: "",
                  name: "",
                  description: "",
                  specification: [],
                  categories: [],
                  tags: [],
                  priceRange: { min: undefined, max: undefined },
                  images: undefined,
                  isAvailable: true,
                  isEnabled: true,
            },
      });

      const {
            handleSubmit,
            watch,
            setValue,
            control,
            setError,
            clearErrors,
            reset,
            formState: { errors, isValid },
      } = form;

      const { register } = form;

      const { fields, append, remove } = useFieldArray({
            control,
            name: "specification",
      });

      // Watch all required values
      const newSelectedImages = watch("images");
      const currentTags = watch("tags");
      const selectedCategories = watch("categories") || [];
      const selectedBusinessId = watch("businessId");
      const priceRange = watch("priceRange");
      const specificationArray = watch("specification") || [];
      const isAvailable = watch("isAvailable");
      const isEnabled = watch("isEnabled");

      // Convert business list for CustomSelectDropdown format
      const businessOptions = userBusinesses.map((b) => ({
            id: b.id,
            name: b.businessName,
      }));

      // Find the currently selected business name for display purposes
      const selectedBusinessName =
            userBusinesses.find((b) => b.id === selectedBusinessId)
                  ?.businessName || "";

      // --- Data Fetching ---

      // 1. Fetch User's VERIFIED Businesses (for the dropdown)
      useEffect(() => {
            if (!user?.uid) {
                  setLoadingBusinesses(false);
                  return;
            }
            const fetchBusinesses = async () => {
                  try {
                        const businesses = await getBusinessesByOwnerId(
                              user.uid
                        );
                        const verifiedBusinesses = businesses.filter(
                              (b) => b.status === BusinessStatus.VERIFIED
                        );
                        setUserBusinesses(verifiedBusinesses);
                  } catch (error) {
                        toast.error("Failed to load your businesses.");
                  } finally {
                        setLoadingBusinesses(false);
                  }
            };
            fetchBusinesses();
      }, [user]);

      // 2. Fetch the Service to Edit (using serviceId from searchParams)
      useEffect(() => {
            if (!serviceId || !user?.uid) {
                  setLoadingService(false);
                  if (!serviceId && !loadingBusinesses) {
                        // Show error only if not loading
                        toast.error("No service ID provided.");
                        navigate("/manage/services");
                  }
                  return;
            }

            const fetchService = async () => {
                  try {
                        setLoadingService(true);
                        const service = await getService(serviceId);

                        if (!service) {
                              toast.error("Service not found.");
                              navigate("/manage/services");
                              return;
                        }

                        if (service.createdBy !== user.uid) {
                              toast.error(
                                    "You are not authorized to edit this service."
                              );
                              navigate("/manage/services");
                              return;
                        }

                        // Populate the form with all fields from the fetched service
                        reset({
                              businessId: service.businessId,
                              name: service.name,
                              description: service.description,
                              specification: service.specification || [],
                              categories: service.categories || [],
                              tags: service.tags || [],
                              priceRange: {
                                    min: service.priceRange.min,
                                    max: service.priceRange.max || undefined,
                              },
                              images: undefined, // 'images' field is only for NEW uploads
                              isAvailable: service.isAvailable,
                              isEnabled: service.isEnabled,
                        });

                        setExistingImageUrls(service.images || []);
                  } catch (error: any) {
                        toast.error(`Failed to load service: ${error.message}`);
                        navigate("/manage/services");
                  } finally {
                        setLoadingService(false);
                  }
            };

            // Run fetchService only when serviceId is available
            fetchService();
      }, [serviceId, user, navigate, reset, loadingBusinesses]);

      // --- Image Handling (unchanged from product form) ---
      useEffect(() => {
            if (newSelectedImages && newSelectedImages.length > 0) {
                  const previews = Array.from(newSelectedImages).map((file) =>
                        URL.createObjectURL(file)
                  );
                  setNewImagePreviews(previews);
                  return () =>
                        previews.forEach((url) => URL.revokeObjectURL(url));
            }
            setNewImagePreviews([]);
      }, [newSelectedImages]);

      const removeExistingImage = (url: string) => {
            setExistingImageUrls((prev) =>
                  prev.filter((imgUrl) => imgUrl !== url)
            );
            setImagesToDelete((prev) => [...prev, url]);
      };

      const removeNewImage = (index: number) => {
            const currentFiles = Array.from(newSelectedImages || []);
            currentFiles.splice(index, 1);
            const dataTransfer = new DataTransfer();
            if (currentFiles.length > 0) {
                  currentFiles.forEach((file) => dataTransfer.items.add(file));
            }
            setValue("images", dataTransfer.files, { shouldValidate: true });
      };

      // --- Dynamic Field Logic (unchanged from product form) ---

      // Handles business change and category validation
      useEffect(() => {
            if (selectedBusinessId && userBusinesses.length > 0) {
                  const newBusiness = userBusinesses.find(
                        (b) => b.id === selectedBusinessId
                  );
                  const newAllowedCategories =
                        newBusiness?.approvedCategories || [];

                  setAvailableCategories(newAllowedCategories);

                  // Filter existing categories
                  const validCategories = (selectedCategories || []).filter(
                        (cat) => newAllowedCategories.includes(cat)
                  );

                  if (validCategories.length < selectedCategories.length) {
                        setValue("categories", validCategories, {
                              shouldValidate: true,
                        });
                        toast.error(
                              "Some categories were removed as they are not approved for the new business. Please review.",
                              { duration: 4000 }
                        );
                  }
            }
      }, [selectedBusinessId, userBusinesses, setValue, selectedCategories]);

      // Real-time price range validation
      useEffect(() => {
            const { min, max } = priceRange;
            if (
                  typeof min === "number" &&
                  typeof max === "number" &&
                  min > max
            ) {
                  setError("priceRange.max", {
                        type: "manual",
                        message: "Maximum price must be greater than or equal to minimum price.",
                  });
            } else {
                  if (!errors.priceRange?.max?.message?.includes("Zod")) {
                        clearErrors("priceRange.max");
                  }
            }
      }, [priceRange, setError, clearErrors, errors.priceRange]);

      // Add a tag
      const addTag = () => {
            const trimmedTag = tagInput.trim();
            const tagsArray = currentTags || [];

            if (trimmedTag && !tagsArray.includes(trimmedTag)) {
                  if (tagsArray.length >= 10) {
                        toast.error("Maximum 10 tags allowed.");
                        return;
                  }
                  setValue("tags", [...tagsArray, trimmedTag], {
                        shouldValidate: true,
                  });
                  setTagInput("");
            } else if (tagsArray.includes(trimmedTag)) {
                  toast.error("Tag already added.");
                  setTagInput("");
            } else {
                  setTagInput("");
            }
      };

      // Remove a tag
      const removeTag = (tagToRemove: string) => {
            setValue(
                  "tags",
                  (currentTags || []).filter((tag) => tag !== tagToRemove),
                  { shouldValidate: true }
            );
      };

      // Toggle a category
      const handleCategoryToggle = (category: BusinessCategory) => {
            const currentCategories = watch("categories") || [];
            const isSelected = currentCategories.includes(category);

            let newCategories: BusinessCategory[];

            if (isSelected) {
                  newCategories = currentCategories.filter(
                        (c) => c !== category
                  );
            } else {
                  if (currentCategories.length >= 5) {
                        toast.error(
                              "You can select a maximum of 5 categories."
                        );
                        return;
                  }
                  newCategories = [...currentCategories, category];
            }
            setValue("categories", newCategories, { shouldValidate: true });
      };

      // Add a specification
      const addSpecification = () => {
            const lastSpec = specificationArray[specificationArray.length - 1];

            if (
                  lastSpec &&
                  (lastSpec.key.trim() === "" || lastSpec.value.trim() === "")
            ) {
                  toast.error(
                        "Please fill out the last specification before adding a new one."
                  );
            } else {
                  append({ key: "", value: "" });
            }
      };

      // --- Form Submission ---
      const onSubmit: SubmitHandler<EditServiceFormData> = async (data) => {
            if (!user?.uid || !serviceId) {
                  toast.error("Authentication error or missing service ID.");
                  return;
            }

            if (data.categories.length === 0) {
                  toast.error("Please select at least one category.");
                  return;
            }

            if (
                  existingImageUrls.length === 0 &&
                  (!data.images || data.images.length === 0)
            ) {
                  toast.error("Service must have at least one image.");
                  return;
            }

            setIsSubmitting(true);

            const { images: newImageFileList, ...formData } = data;
            const newImages = newImageFileList
                  ? Array.from(newImageFileList)
                  : [];

            // Create the final update object based on UpdateServiceData type
            const updateData: UpdateServiceData = {
                  businessId: formData.businessId,
                  name: formData.name,
                  description: formData.description,
                  specification: formData.specification,
                  categories: formData.categories,
                  tags: formData.tags || [],
                  priceRange: {
                        min: formData.priceRange.min,
                        ...(typeof formData.priceRange.max === "number" && {
                              max: formData.priceRange.max,
                        }),
                  },
                  isAvailable: formData.isAvailable,
                  isEnabled: formData.isEnabled,
            };

            try {
                  await updateService(
                        serviceId,
                        user.uid,
                        updateData,
                        newImages,
                        imagesToDelete
                  );

                  toast.success("Service updated successfully!");
                  onSuccess ? onSuccess() : navigate("/manage/services");
            } catch (error: any) {
                  console.error("Error updating service:", error);
                  toast.error(
                        `Failed to update service: ${
                              error.message || "Unknown error"
                        }`
                  );
            } finally {
                  setIsSubmitting(false);
            }
      };

      // --- Loading State ---
      if (loadingService || loadingBusinesses) {
            return (
                  <div className="flex justify-center items-center h-96">
                        <Loader2
                              className="animate-spin text-blue-600"
                              size={40}
                        />
                  </div>
            );
      }

      return (
            <div className="max-w-4xl mx-auto p-4 md:p-8">
                  <div className="bg-white rounded-lg shadow-md border border-gray-200 p-4 md:p-8">
                        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                              <Package size={24} /> Edit Service
                        </h2>

                        <form
                              onSubmit={handleSubmit(onSubmit)}
                              className="space-y-6"
                        >
                              {/* Business Selection (USING CUSTOM SELECT DROPDOWN) */}
                              <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                          Business{" "}
                                          <span className="text-red-600">
                                                *
                                          </span>
                                    </label>

                                    <div
                                          className={`flex items-center gap-3 px-3 py-2 border rounded-lg bg-white ${
                                                errors.businessId
                                                      ? "border-red-500"
                                                      : "border-gray-300"
                                          } focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 ${
                                                userBusinesses.length === 0
                                                      ? "bg-gray-100 cursor-not-allowed"
                                                      : ""
                                          }`}
                                    >
                                          <Package className="text-gray-400 w-5 h-5 flex-shrink-0" />
                                          {loadingBusinesses ? (
                                                <p className="text-sm text-gray-500">
                                                      Loading businesses...
                                                </p>
                                          ) : userBusinesses.length === 0 ? (
                                                <p className="text-sm text-red-500">
                                                      No verified businesses
                                                      available.
                                                </p>
                                          ) : (
                                                <Controller
                                                      name="businessId"
                                                      control={control}
                                                      render={({ field }) => (
                                                            <CustomSelectDropdown
                                                                  className="w-full"
                                                                  options={
                                                                        businessOptions
                                                                  }
                                                                  placeholder="Select Business..."
                                                                  // Display value is the selected Business Name
                                                                  value={
                                                                        selectedBusinessName
                                                                  }
                                                                  onChange={(
                                                                        text
                                                                  ) => {
                                                                        // Find the business ID corresponding to the selected name
                                                                        const selectedOption =
                                                                              businessOptions.find(
                                                                                    (
                                                                                          opt
                                                                                    ) =>
                                                                                          opt.name ===
                                                                                          text
                                                                              );
                                                                        // Set the form value to the ID if matched, or clear the ID if the input is cleared
                                                                        field.onChange(
                                                                              selectedOption
                                                                                    ? selectedOption.id
                                                                                    : ""
                                                                        );
                                                                  }}
                                                                  onSelect={(
                                                                        option
                                                                  ) => {
                                                                        // CRITICAL: Set the form value to the business ID (option.id)
                                                                        field.onChange(
                                                                              option.id
                                                                        );
                                                                  }}
                                                            />
                                                      )}
                                                />
                                          )}
                                    </div>

                                    {userBusinesses.length === 0 &&
                                          !loadingBusinesses && (
                                                <p className="text-xs text-red-600 mt-1">
                                                      You have no verified
                                                      businesses to select.
                                                </p>
                                          )}
                                    {errors.businessId && (
                                          <p className="text-xs text-red-600 mt-1">
                                                {errors.businessId.message}
                                          </p>
                                    )}
                              </div>

                              {/* Status Toggles */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                          <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Service Availability
                                          </label>
                                          <button
                                                type="button"
                                                onClick={() =>
                                                      setValue(
                                                            "isAvailable",
                                                            !isAvailable,
                                                            {
                                                                  shouldValidate:
                                                                        true,
                                                            }
                                                      )
                                                }
                                                className={`flex items-center gap-3 px-4 py-2 rounded-lg w-full ${
                                                      isAvailable
                                                            ? "bg-green-100 text-green-800"
                                                            : "bg-gray-100 text-gray-700"
                                                }`}
                                          >
                                                {isAvailable ? (
                                                      <Eye size={20} />
                                                ) : (
                                                      <EyeOff size={20} />
                                                )}
                                                <span className="font-medium">
                                                      {isAvailable
                                                            ? "Available"
                                                            : "Unavailable"}
                                                </span>
                                                {isAvailable ? (
                                                      <ToggleRight
                                                            size={24}
                                                            className="ml-auto text-green-600"
                                                      />
                                                ) : (
                                                      <ToggleLeft
                                                            size={24}
                                                            className="ml-auto text-gray-500"
                                                      />
                                                )}
                                          </button>
                                          <p className="text-xs text-gray-500 mt-1">
                                                'Unavailable' hides the service
                                                from customers.
                                          </p>
                                    </div>
                                    <div>
                                          <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Service Status
                                          </label>
                                          <button
                                                type="button"
                                                onClick={() =>
                                                      setValue(
                                                            "isEnabled",
                                                            !isEnabled,
                                                            {
                                                                  shouldValidate:
                                                                        true,
                                                            }
                                                      )
                                                }
                                                className={`flex items-center gap-3 px-4 py-2 rounded-lg w-full ${
                                                      isEnabled
                                                            ? "bg-blue-100 text-blue-800"
                                                            : "bg-gray-100 text-gray-700"
                                                }`}
                                          >
                                                {isEnabled ? (
                                                      <CheckCircle size={20} />
                                                ) : (
                                                      <XCircle size={20} />
                                                )}
                                                <span className="font-medium">
                                                      {isEnabled
                                                            ? "Enabled"
                                                            : "Disabled"}
                                                </span>
                                                {isEnabled ? (
                                                      <ToggleRight
                                                            size={24}
                                                            className="ml-auto text-blue-600"
                                                      />
                                                ) : (
                                                      <ToggleLeft
                                                            size={24}
                                                            className="ml-auto text-gray-500"
                                                      />
                                                )}
                                          </button>
                                          <p className="text-xs text-gray-500 mt-1">
                                                'Disabled' makes services
                                                invisible or removed.
                                          </p>
                                    </div>
                              </div>

                              {/* Service Name */}
                              <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                          Service Name
                                          <span className="text-red-600">
                                                *
                                          </span>
                                    </label>
                                    <input
                                          type="text"
                                          {...register("name")}
                                          placeholder="e.g., Website Design Package"
                                          className={`w-full px-3 py-2 border rounded-lg ${
                                                errors.name
                                                      ? "border-red-500"
                                                      : "border-gray-300"
                                          }`}
                                    />
                                    {errors.name && (
                                          <p className="text-xs text-red-600 mt-1">
                                                {errors.name.message}
                                          </p>
                                    )}
                              </div>

                              {/* Description */}
                              <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                          Description{" "}
                                          <span className="text-red-600">
                                                *
                                          </span>
                                    </label>
                                    <textarea
                                          rows={4}
                                          {...register("description")}
                                          placeholder="Describe your service..."
                                          className={`w-full px-3 py-2 border rounded-lg resize-none ${
                                                errors.description
                                                      ? "border-red-500"
                                                      : "border-gray-300"
                                          }`}
                                    />
                                    {errors.description && (
                                          <p className="text-xs text-red-600 mt-1">
                                                {errors.description.message}
                                          </p>
                                    )}
                              </div>

                              {/* Specification */}
                              <div>
                                    <div className="flex justify-between items-center mb-1">
                                          <label className="block text-sm font-medium text-gray-700">
                                                Specifications
                                          </label>
                                          <button
                                                type="button"
                                                onClick={() =>
                                                      setShowSpecExamples(
                                                            !showSpecExamples
                                                      )
                                                }
                                                className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
                                          >
                                                See examples
                                                <ChevronDown
                                                      size={14}
                                                      className={`transition-transform ${
                                                            showSpecExamples
                                                                  ? "rotate-180"
                                                                  : ""
                                                      }`}
                                                />
                                          </button>
                                    </div>
                                    {/* --- MODIFIED SPEC EXAMPLES --- */}
                                    {showSpecExamples && (
                                          <blockquote className="mb-3 p-3 bg-gray-50 border-l-4 border-gray-300 text-sm text-gray-600">
                                                <p className="font-medium mb-2">
                                                      E.g., for a Design
                                                      Service:
                                                </p>
                                                <ul className="list-disc list-inside space-y-1">
                                                      <li>
                                                            <span className="font-semibold">
                                                                  Deliverables:
                                                            </span>{" "}
                                                            Logo, Brand Guide
                                                      </li>
                                                      <li>
                                                            <span className="font-semibold">
                                                                  Revisions:
                                                            </span>{" "}
                                                            3 Rounds
                                                      </li>
                                                      <li>
                                                            <span className="font-semibold">
                                                                  Timeline:
                                                            </span>{" "}
                                                            5-7 Business Days
                                                      </li>
                                                </ul>
                                          </blockquote>
                                    )}
                                    {/* --- END MODIFIED SPEC --- */}
                                    <div className="space-y-3">
                                          {fields.map((field, index) => (
                                                <div
                                                      key={field.id}
                                                      className="flex items-start gap-2"
                                                >
                                                      <div className="grid grid-cols-2 gap-2 flex-1">
                                                            <div className="w-full">
                                                                  <input
                                                                        {...register(
                                                                              `specification.${index}.key`
                                                                        )}
                                                                        placeholder="e.g., Revisions"
                                                                        className={`w-full px-3 py-2 border rounded-lg ${
                                                                              errors
                                                                                    .specification?.[
                                                                                    index
                                                                              ]
                                                                                    ?.key
                                                                                    ? "border-red-500"
                                                                                    : "border-gray-300"
                                                                        }`}
                                                                  />
                                                                  {errors
                                                                        .specification?.[
                                                                        index
                                                                  ]?.key && (
                                                                        <p className="text-xs text-red-600 mt-1">
                                                                              {
                                                                                    errors
                                                                                          .specification[
                                                                                          index
                                                                                    ]
                                                                                          ?.key
                                                                                          ?.message
                                                                              }
                                                                        </p>
                                                                  )}
                                                            </div>
                                                            <div className="w-full">
                                                                  <input
                                                                        {...register(
                                                                              `specification.${index}.value`
                                                                        )}
                                                                        placeholder="e.g., 3 Rounds"
                                                                        className={`w-full px-3 py-2 border rounded-lg ${
                                                                              errors
                                                                                    .specification?.[
                                                                                    index
                                                                              ]
                                                                                    ?.value
                                                                                    ? "border-red-500"
                                                                                    : "border-gray-300"
                                                                        }`}
                                                                  />
                                                                  {errors
                                                                        .specification?.[
                                                                        index
                                                                  ]?.value && (
                                                                        <p className="text-xs text-red-600 mt-1">
                                                                              {
                                                                                    errors
                                                                                          .specification[
                                                                                          index
                                                                                    ]
                                                                                          ?.value
                                                                                          ?.message
                                                                              }
                                                                        </p>
                                                                  )}
                                                            </div>
                                                      </div>
                                                      <button
                                                            type="button"
                                                            onClick={() =>
                                                                  remove(index)
                                                            }
                                                            className="p-2 text-red-600 hover:text-red-800"
                                                            title="Remove specification"
                                                      >
                                                            <Trash2 size={20} />
                                                      </button>
                                                </div>
                                          ))}
                                    </div>
                                    <button
                                          type="button"
                                          onClick={addSpecification}
                                          className="mt-3 inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                                    >
                                          <Plus size={16} />
                                          Add Specification
                                    </button>
                                    {errors.specification && (
                                          <p className="text-xs text-red-600 mt-1">
                                                {typeof errors.specification
                                                      .message === "string"
                                                      ? errors.specification
                                                              .message
                                                      : ""}
                                          </p>
                                    )}
                              </div>

                              {/* Category */}
                              <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                          Categories{" "}
                                          <span className="text-red-600">
                                                *
                                          </span>
                                    </label>
                                    <div
                                          className={`flex flex-wrap gap-2 p-3 border rounded-lg min-h-[42px] ${
                                                errors.categories
                                                      ? "border-red-500"
                                                      : "border-gray-300"
                                          }`}
                                    >
                                          {availableCategories.length > 0 ? (
                                                availableCategories.map(
                                                      (category) => {
                                                            const isSelected =
                                                                  selectedCategories.includes(
                                                                        category
                                                                  );
                                                            return (
                                                                  <button
                                                                        type="button"
                                                                        key={
                                                                              category
                                                                        }
                                                                        onClick={() =>
                                                                              handleCategoryToggle(
                                                                                    category
                                                                              )
                                                                        }
                                                                        className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                                                                              isSelected
                                                                                    ? "bg-blue-600 text-white"
                                                                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                                                        }`}
                                                                  >
                                                                        {getBusinessCategoryLabel(
                                                                              category
                                                                        )}
                                                                  </button>
                                                            );
                                                      }
                                                )
                                          ) : (
                                                <p className="text-sm text-gray-500">
                                                      No categories available
                                                      for this business.
                                                </p>
                                          )}
                                    </div>
                                    {errors.categories && (
                                          <p className="text-xs text-red-600 mt-1">
                                                {errors.categories.message}
                                          </p>
                                    )}
                              </div>

                              {/* Tags section */}
                              <div>
                                    <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
                                          Tags (Up to 10)
                                          <span
                                                className="text-gray-400 cursor-help"
                                                title="Tags help customers find your service."
                                          >
                                                <Info size={14} />
                                          </span>
                                    </label>
                                    <div className="flex gap-2 items-center py-2.5 md:py-3 px-3 md:px-4 bg-white border border-gray-300 rounded-lg focus-within:border-blue-500">
                                          <Tag className="text-gray-600 text-base md:text-lg flex-shrink-0" />
                                          <input
                                                type="text"
                                                placeholder="e.g., design"
                                                value={tagInput}
                                                onChange={(e) =>
                                                      setTagInput(
                                                            e.target.value
                                                      )
                                                }
                                                onKeyPress={(e) => {
                                                      if (e.key === "Enter") {
                                                            e.preventDefault();
                                                            addTag();
                                                      }
                                                }}
                                                className="flex-1 border-0 outline-none text-sm md:text-base placeholder:text-gray-400"
                                          />
                                          <button
                                                type="button"
                                                onClick={addTag}
                                                className="py-1.5 px-3 md:px-4 border-0 rounded-md font-medium text-xs md:text-sm cursor-pointer transition-colors flex-shrink-0 bg-blue-600 text-white hover:bg-blue-700"
                                          >
                                                Add
                                          </button>
                                    </div>
                                    {currentTags && currentTags.length > 0 && (
                                          <div className="flex flex-wrap gap-2 mt-2">
                                                {(currentTags || []).map(
                                                      (tag) => (
                                                            <span
                                                                  key={
                                                                        tag ||
                                                                        Math.random().toString()
                                                                  }
                                                                  className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-full text-[13px] font-medium bg-blue-100 text-blue-800"
                                                            >
                                                                  {tag}
                                                                  <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                              removeTag(
                                                                                    tag
                                                                              )
                                                                        }
                                                                        className="bg-transparent border-0 text-current cursor-pointer p-0 flex items-center justify-center transition-opacity hover:opacity-70"
                                                                  >
                                                                        <X
                                                                              size={
                                                                                    14
                                                                              }
                                                                        />
                                                                  </button>
                                                            </span>
                                                      )
                                                )}
                                          </div>
                                    )}
                                    {errors.tags && (
                                          <p className="text-xs text-red-600 mt-1">
                                                {typeof errors.tags.message ===
                                                "string"
                                                      ? errors.tags.message
                                                      : ""}
                                          </p>
                                    )}
                              </div>

                              {/* Price Range */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                          <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Minimum Price (₹){" "}
                                                <span className="text-red-600">
                                                      *
                                                </span>
                                          </label>
                                          <input
                                                type="number"
                                                {...register("priceRange.min", {
                                                      valueAsNumber: true,
                                                })}
                                                placeholder="e.g., 5000"
                                                min="0"
                                                step="any"
                                                className={`w-full px-3 py-2 border rounded-lg ${
                                                      errors.priceRange?.min
                                                            ? "border-red-500"
                                                            : "border-gray-300"
                                                }`}
                                          />
                                          {errors.priceRange?.min && (
                                                <p className="text-xs text-red-600 mt-1">
                                                      {
                                                            errors.priceRange
                                                                  .min.message
                                                      }
                                                </p>
                                          )}
                                    </div>
                                    <div>
                                          <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Maximum Price (₹) (Optional)
                                          </label>
                                          <input
                                                type="number"
                                                {...register("priceRange.max", {
                                                      setValueAs: (v) =>
                                                            v === ""
                                                                  ? undefined
                                                                  : parseFloat(
                                                                          v
                                                                    ),
                                                })}
                                                placeholder="e.g., 8000"
                                                min="0"
                                                step="any"
                                                className={`w-full px-3 py-2 border rounded-lg ${
                                                      errors.priceRange?.max
                                                            ? "border-red-500"
                                                            : "border-gray-300"
                                                }`}
                                          />
                                          {errors.priceRange?.max && (
                                                <p className="text-xs text-red-600 mt-1">
                                                      {
                                                            errors.priceRange
                                                                  .max.message
                                                      }
                                                </p>
                                          )}
                                    </div>
                              </div>

                              {/* --- Modified Image Upload Section --- */}
                              <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                          Service Images (Up to 5 total)
                                    </label>

                                    {/* 1. Existing Images */}
                                    {existingImageUrls.length > 0 && (
                                          <div className="mt-2 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                                                {existingImageUrls.map(
                                                      (url) => (
                                                            <div
                                                                  key={url}
                                                                  className="relative group"
                                                            >
                                                                  <img
                                                                        src={
                                                                              url
                                                                        }
                                                                        alt="Existing service"
                                                                        className="h-24 w-full object-cover rounded-md border border-gray-200"
                                                                  />
                                                                  <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                              removeExistingImage(
                                                                                    url
                                                                              )
                                                                        }
                                                                        className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                                                                        title="Remove image"
                                                                  >
                                                                        <X
                                                                              size={
                                                                                    14
                                                                              }
                                                                        />
                                                                  </button>
                                                            </div>
                                                      )
                                                )}
                                          </div>
                                    )}

                                    {/* 2. New Image Upload Box */}
                                    <div
                                          className={`mt-4 flex justify-center px-6 pt-5 pb-6 border-2 rounded-lg border-dashed ${
                                                errors.images
                                                      ? "border-red-500"
                                                      : "border-gray-300"
                                          }`}
                                    >
                                          <div className="space-y-1 text-center">
                                                <UploadCloud className="mx-auto h-12 w-12 text-gray-400" />
                                                <div className="flex text-sm text-gray-600 justify-center">
                                                      <label
                                                            htmlFor="images"
                                                            className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500"
                                                      >
                                                            <span>
                                                                  Upload new
                                                                  images
                                                            </span>
                                                            <input
                                                                  id="images"
                                                                  type="file"
                                                                  multiple
                                                                  {...register(
                                                                        "images"
                                                                  )}
                                                                  className="sr-only"
                                                                  accept="image/png, image/jpeg, image/jpg, image/webp"
                                                            />
                                                      </label>
                                                </div>
                                                <p className="text-xs text-gray-500">
                                                      (Optional) PNG, JPG, WEBP
                                                      up to 5MB each
                                                </p>
                                          </div>
                                    </div>
                                    {errors.images && (
                                          <p className="text-xs text-red-600 mt-1">
                                                {
                                                      errors.images
                                                            .message as string
                                                }
                                          </p>
                                    )}

                                    {/* 3. New Image Previews */}
                                    {newImagePreviews.length > 0 && (
                                          <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                                                {newImagePreviews.map(
                                                      (previewUrl, index) => (
                                                            <div
                                                                  key={index}
                                                                  className="relative group"
                                                            >
                                                                  <img
                                                                        src={
                                                                              previewUrl
                                                                        }
                                                                        alt={`New preview ${
                                                                              index +
                                                                              1
                                                                        }`}
                                                                        className="h-24 w-full object-cover rounded-md border border-gray-200"
                                                                  />
                                                                  <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                              removeNewImage(
                                                                                    index
                                                                              )
                                                                        }
                                                                        className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                                                                        title="Remove new image"
                                                                  >
                                                                        <X
                                                                              size={
                                                                                    14
                                                                              }
                                                                        />
                                                                  </button>
                                                            </div>
                                                      )
                                                )}
                                          </div>
                                    )}
                              </div>
                              {/* --- End of Image Section --- */}

                              {/* Submit */}
                              <div className="pt-4">
                                    <button
                                          type="submit"
                                          disabled={!isValid || isSubmitting}
                                          className="w-full flex justify-center items-center gap-2 px-6 py-3 rounded-lg text-white bg-blue-600 hover:bg-blue-700 focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                                    >
                                          {isSubmitting ? (
                                                <>
                                                      <Loader2
                                                            className="animate-spin"
                                                            size={20}
                                                      />{" "}
                                                      Saving Changes...
                                                </>
                                          ) : (
                                                "Save Changes"
                                          )}
                                    </button>
                              </div>
                        </form>
                  </div>
            </div>
      );
};

export default EditServiceForm;
