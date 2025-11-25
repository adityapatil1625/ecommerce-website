// Filename: EditServiceForm.tsx
import { useState, useEffect } from "react";
import {
      SubmitHandler,
      useForm,
      useFieldArray,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@hooks/useAuth";
import {
      editServiceSchema,
      EditServiceFormData,
} from "@/components/validation/service/editServiceSchema";
import { getService, updateService } from "@/services/firebase/services";
import { UpdateServiceData } from "@/types/service";
import {
      BusinessCategory,
      getBusinessCategoryLabel,
} from "@/types/enums";
import { useBusiness } from "@/contexts/BusinessContext";
import {
      Package,
      UploadCloud,
      X,
      Loader2,
      Plus,
      Trash2,
      ChevronDown,
      ToggleLeft,
      ToggleRight,
      Eye,
      EyeOff,
      CheckCircle,
      XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { compressMultipleImages } from "@services/imageCompression";

interface EditServiceFormProps{
      onSuccess?: () => void;
}

const EditServiceForm: React.FC<EditServiceFormProps> = ({ onSuccess }) => {
      // Use useSearchParams to get the serviceId from query
      const [searchParams] = useSearchParams();
      const serviceId = searchParams.get("serviceId");

      const { user } = useAuth();
      const navigate = useNavigate();
      const { businesses, loading: loadingBusinesses } = useBusiness();

      const [loadingService, setLoadingService] = useState(true);

      // --- Image State ---
      const [existingImageUrls, setExistingImageUrls] = useState<string[]>([]);
      const [imagesToDelete, setImagesToDelete] = useState<string[]>([]);
      const [newImagePreviews, setNewImagePreviews] = useState<string[]>([]);

      const [isSubmitting, setIsSubmitting] = useState(false);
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
      const selectedCategories = watch("categories") || [];
      const selectedBusinessId = watch("businessId");
      const priceRange = watch("priceRange");
      const specificationArray = watch("specification") || [];
      const isAvailable = watch("isAvailable");
      const isEnabled = watch("isEnabled");

      // --- Data Fetching ---

      // 2. Fetch the Service to Edit (using serviceId from searchParams)
      useEffect(() => {
            if (!serviceId || !user?.uid) {
                  setLoadingService(false);
                  if (!serviceId) {
                        toast.error("No service ID provided.");
                        navigate("/manage-business/services");
                  }
                  return;
            }

            const fetchService = async () => {
                  try {
                        setLoadingService(true);
                        const service = await getService(serviceId);

                        if (!service) {
                              toast.error("Service not found.");
                              navigate("/manage-business/services");
                              return;
                        }

                        if (service.createdBy !== user.uid) {
                              toast.error(
                                    "You are not authorized to edit this service."
                              );
                              navigate("/manage-business/services");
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
                        navigate("/manage-business/services");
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
            if (selectedBusinessId && businesses.length > 0) {
                  const newBusiness = businesses.find(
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
      }, [selectedBusinessId, businesses, setValue, selectedCategories]);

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

      // Handle single category selection (radio)
      const handleCategorySelect = (category: BusinessCategory) => {
            setValue("categories", [category], { shouldValidate: true });
      };

      // Extract tags from description (words with # prefix)
      const extractTagsFromDescription = (description: string): string[] => {
            const hashtagRegex = /#(\w+)/g;
            const matches = description.match(hashtagRegex);
            if (!matches) return [];

            // Remove # and get unique tags, limit to 10
            const tags = matches.map(tag => tag.slice(1)).filter((tag, index, self) => self.indexOf(tag) === index);
            return tags.slice(0, 10);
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

            // Extract tags from description
            const extractedTags = extractTagsFromDescription(formData.description);

            // Create the final update object based on UpdateServiceData type
            const updateData: UpdateServiceData = {
                  businessId: formData.businessId,
                  name: formData.name,
                  description: formData.description,
                  specification: formData.specification,
                  categories: formData.categories,
                  tags: extractedTags,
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
                  // Compress new images before uploading
                  const compressedImages = newImages.length > 0
                        ? await compressMultipleImages(newImages)
                        : [];

                  await updateService(
                        serviceId,
                        user.uid,
                        updateData,
                        compressedImages,
                        imagesToDelete
                  );

                  toast.success("Service updated successfully!");
                  onSuccess ? onSuccess() : navigate("/manage-business/services");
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
                                          className={`mt-4 flex justify-center px-6 py-4 border-2 rounded-lg border-dashed ${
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
                                          placeholder="Describe your service... Use #hashtags for tags (e.g., #design #consulting #premium)"
                                          className={`w-full px-3 py-2 border rounded-lg resize-none ${
                                                errors.description
                                                      ? "border-red-500"
                                                      : "border-gray-300"
                                          }`}
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                          Tip: Add #hashtags in your description to automatically create tags (e.g., #design #consulting)
                                    </p>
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
                                    {showSpecExamples && (
                                          <div className="mb-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                                <p className="text-sm font-semibold text-blue-900 mb-3">
                                                      Example for a Design Service:
                                                </p>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                                                      <div className="flex items-start gap-2">
                                                            <span className="font-medium text-gray-700 min-w-[100px]">Deliverables:</span>
                                                            <span className="text-gray-600">Logo, Brand Guide</span>
                                                      </div>
                                                      <div className="flex items-start gap-2">
                                                            <span className="font-medium text-gray-700 min-w-[100px]">Revisions:</span>
                                                            <span className="text-gray-600">3 Rounds</span>
                                                      </div>
                                                      <div className="flex items-start gap-2">
                                                            <span className="font-medium text-gray-700 min-w-[100px]">Timeline:</span>
                                                            <span className="text-gray-600">5-7 Business Days</span>
                                                      </div>
                                                </div>
                                          </div>
                                    )}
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
                                                                              handleCategorySelect(
                                                                                    category
                                                                              )
                                                                        }
                                                                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border-2 ${
                                                                              isSelected
                                                                                    ? "bg-blue-600 text-white border-blue-600"
                                                                                    : "bg-white text-gray-700 border-gray-300 hover:border-blue-400 hover:bg-blue-50"
                                                                        }`}
                                                                  >
                                                                        <span className="flex items-center gap-2">
                                                                              {isSelected && (
                                                                                    <span className="w-4 h-4 rounded-full bg-white flex items-center justify-center">
                                                                                          <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                                                                                    </span>
                                                                              )}
                                                                              {!isSelected && (
                                                                                    <span className="w-4 h-4 rounded-full border-2 border-gray-400"></span>
                                                                              )}
                                                                              {getBusinessCategoryLabel(
                                                                                    category
                                                                              )}
                                                                        </span>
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
