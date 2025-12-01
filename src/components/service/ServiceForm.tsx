import { useState, useEffect } from "react";
import { SubmitHandler, useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@hooks/useAuth";
import {
  serviceSchema,
  ServiceFormData,
} from "@/components/validation/service/servicesschema";
import {
  createService,
  updateService,
  getService,
} from "@services/firebase/services";
import { CreateServiceData, UpdateServiceData } from "@/types/service";
import { BusinessCategory, getBusinessCategoryLabel } from "@/types/enums";
import { useBusiness } from "@/contexts/BusinessContext";
import {
  Package,
  UploadCloud,
  X,
  Loader2,
  Plus,
  Trash2,
  ChevronDown,
} from "lucide-react";
import toast from "react-hot-toast";
import { compressMultipleImages } from "@services/imageCompression";

interface ServiceFormProps {
  mode: "create" | "edit";
  onSuccess?: () => void;
  serviceId?: string;
}

const ServiceForm: React.FC<ServiceFormProps> = ({
  mode,
  onSuccess,
  serviceId: propServiceId,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const serviceIdFromQuery = searchParams.get("serviceId");
  const serviceId = propServiceId || serviceIdFromQuery;

  const {
    businesses,
    selectedBusinessId: contextSelectedBusinessId,
    loading: loadingBusinesses,
  } = useBusiness();

  // State for images
  const [existingImageUrls, setExistingImageUrls] = useState<string[]>([]);
  const [imagesToDelete, setImagesToDelete] = useState<string[]>([]);
  const [newImagePreviews, setNewImagePreviews] = useState<string[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingService, setLoadingService] = useState(mode === "edit");
  const [availableCategories, setAvailableCategories] = useState<
    BusinessCategory[]
  >([]);
  const [showSpecExamples, setShowSpecExamples] = useState(false);

  // Service state for edit mode
  const [serviceState, setServiceState] = useState<{
    isEnabled: boolean;
  }>({
    isEnabled: true,
  });

  const form = useForm<ServiceFormData>({
    resolver: zodResolver(serviceSchema),
    mode: "onChange",
    defaultValues: {
      businessId: "",
      name: "",
      description: "",
      specification: [],
      categories: [],
      tags: [],
      priceRange: {
        min: undefined,
        max: undefined,
      },
      images: undefined,
    },
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    setError,
    clearErrors,
    reset,
    formState: { errors, isValid },
  } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: "specification",
  });

  const selectedImages = watch("images");
  const selectedCategories = watch("categories") || [];
  const selectedBusinessId = watch("businessId");
  const priceRange = watch("priceRange");
  const specificationArray = watch("specification") || [];

  // Fetch service data for edit mode
  useEffect(() => {
    if (mode === "edit" && serviceId && user?.uid) {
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
            toast.error("You are not authorized to edit this service.");
            navigate("/manage-business/services");
            return;
          }

          // Populate form with service data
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
            images: undefined,
          });

          setServiceState({
            isEnabled: service.isEnabled ?? true,
          });

          setExistingImageUrls(service.images || []);
        } catch (error: any) {
          toast.error(`Failed to load service: ${error.message}`);
          navigate("/manage-business/services");
        } finally {
          setLoadingService(false);
        }
      };

      fetchService();
    } else if (mode === "edit" && !serviceId && !loadingBusinesses) {
      toast.error("No service ID provided.");
      navigate("/manage-business/services");
    }
  }, [mode, serviceId, user, navigate, reset, loadingBusinesses]);

  // Sync form businessId with context selectedBusinessId (create mode only)
  useEffect(() => {
    if (mode === "create" && contextSelectedBusinessId && !selectedBusinessId) {
      setValue("businessId", contextSelectedBusinessId);
    }
  }, [mode, contextSelectedBusinessId, selectedBusinessId, setValue]);

  // Create image previews for new images
  useEffect(() => {
    if (selectedImages && selectedImages.length > 0) {
      const previews = Array.from(selectedImages).map((file) =>
        URL.createObjectURL(file)
      );
      setNewImagePreviews(previews);
      return () => previews.forEach((url) => URL.revokeObjectURL(url));
    }
    setNewImagePreviews([]);
  }, [selectedImages]);

  // Update available categories and auto-select first one
  useEffect(() => {
    if (selectedBusinessId) {
      const selectedBusiness = businesses.find(
        (b) => b.id === selectedBusinessId
      );

      if (
        selectedBusiness &&
        selectedBusiness.approvedCategories &&
        selectedBusiness.approvedCategories.length > 0
      ) {
        const categories = selectedBusiness.approvedCategories;
        setAvailableCategories(categories);

        // Auto-select first category only in create mode and if no category is selected
        if (mode === "create" && selectedCategories.length === 0) {
          setValue("categories", [categories[0]], { shouldValidate: true });
        } else if (mode === "edit") {
          // In edit mode, validate existing categories
          const validCategories = selectedCategories.filter((cat) =>
            categories.includes(cat)
          );
          if (validCategories.length < selectedCategories.length) {
            setValue("categories", validCategories, { shouldValidate: true });
            toast.error(
              "Some categories were removed as they are not approved for this business.",
              { duration: 4000 }
            );
          }
        }
      } else {
        setAvailableCategories([]);
        setValue("categories", [], { shouldValidate: true });
      }
    } else {
      setAvailableCategories([]);
      setValue("categories", [], { shouldValidate: true });
    }
  }, [
    selectedBusinessId,
    businesses,
    setValue,
    selectedCategories.length,
    mode,
  ]);

  // Price range validation
  useEffect(() => {
    const { min, max } = priceRange;
    if (typeof min === "number" && typeof max === "number" && min > max) {
      setError("priceRange.max", {
        type: "manual",
        message:
          "Maximum price must be greater than or equal to minimum price.",
      });
    } else {
      clearErrors("priceRange.max");
    }
  }, [priceRange, setError, clearErrors]);

  // Remove existing image (edit mode)
  const removeExistingImage = (url: string) => {
    setExistingImageUrls((prev) => prev.filter((imgUrl) => imgUrl !== url));
    setImagesToDelete((prev) => [...prev, url]);
  };

  // Remove new image
  const removeNewImage = (index: number) => {
    const currentFiles = Array.from(selectedImages || []);
    currentFiles.splice(index, 1);
    const dataTransfer = new DataTransfer();
    if (currentFiles.length > 0) {
      currentFiles.forEach((file) => dataTransfer.items.add(file));
    }
    setValue("images", dataTransfer.files, { shouldValidate: true });
  };

  // Handle category selection
  const handleCategorySelect = (category: BusinessCategory) => {
    setValue("categories", [category], { shouldValidate: true });
  };

  // Extract tags from description
  const extractTagsFromDescription = (description: string): string[] => {
    const hashtagRegex = /#(\w+)/g;
    const matches = description.match(hashtagRegex);
    if (!matches) return [];

    const tags = matches
      .map((tag) => tag.slice(1))
      .filter((tag, index, self) => self.indexOf(tag) === index);
    return tags.slice(0, 10);
  };

  // Add specification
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

  // Form submission
  const onSubmit: SubmitHandler<ServiceFormData> = async (data) => {
    if (!user?.uid) {
      toast.error("You must be logged in to manage services.");
      return;
    }

    if (data.categories.length === 0) {
      toast.error("Please select at least one category.");
      return;
    }

    // Image validation
    if (mode === "create") {
      if (!data.images || data.images.length === 0) {
        toast.error("Please upload at least one image.");
        return;
      }
    } else {
      // Edit mode: check if there are existing or new images
      if (
        existingImageUrls.length === 0 &&
        (!data.images || data.images.length === 0)
      ) {
        toast.error("Service must have at least one image.");
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const imageFiles = data.images ? Array.from(data.images) : [];
      const extractedTags = extractTagsFromDescription(data.description);

      const priceRangeToSend = {
        min: data.priceRange.min!,
        ...(typeof data.priceRange.max === "number" && {
          max: data.priceRange.max,
        }),
      };

      // Compress images
      const compressedImages =
        imageFiles.length > 0 ? await compressMultipleImages(imageFiles) : [];

      if (mode === "create") {
        const serviceData: CreateServiceData = {
          businessId: data.businessId,
          name: data.name,
          description: data.description,
          specification: data.specification || [],
          categories: data.categories as BusinessCategory[],
          tags: extractedTags,
          priceRange: priceRangeToSend,
          images: compressedImages,
        };

        await createService(data.businessId, user.uid, serviceData);
        toast.success("Service created successfully!");
      } else {
        const updateData: UpdateServiceData = {
          businessId: data.businessId,
          name: data.name,
          description: data.description,
          specification: data.specification || [],
          categories: data.categories,
          tags: extractedTags,
          priceRange: priceRangeToSend,
          isEnabled: serviceState.isEnabled,
        };

        await updateService(
          serviceId!,
          user.uid,
          updateData,
          compressedImages,
          imagesToDelete
        );
        toast.success("Service updated successfully!");
      }

      onSuccess ? onSuccess() : navigate("/manage-business/services");
    } catch (error: any) {
      console.error(
        `Error ${mode === "create" ? "creating" : "updating"} service:`,
        error
      );
      toast.error(
        `Failed to ${mode === "create" ? "create" : "update"} service: ${
          error.message || "Unknown error"
        }`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state
  if (loadingService || loadingBusinesses) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="animate-spin text-blue-600" size={40} />
      </div>
    );
  }

  // Calculate total images
  const totalImages = existingImageUrls.length + newImagePreviews.length;

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-5">
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-3 md:p-4">
        <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4 md:mb-5 flex items-center gap-2">
          <Package className="w-5 h-5 md:w-6 md:h-6" />{" "}
          {mode === "create" ? "Add New Service" : "Edit Service"}
        </h2>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4 md:space-y-5"
        >
          {/* Service Name */}
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Service Name <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              id="name"
              {...register("name")}
              placeholder="e.g., Professional Plumbing Service"
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                errors.name ? "border-red-600" : "border-gray-300"
              }`}
            />
            {errors.name && (
              <p className="text-red-600 text-xs mt-1">{errors.name.message}</p>
            )}
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Service Images (Up to 5){" "}
              {mode === "create" && <span className="text-red-600">*</span>}
            </label>
            <div
              className={`mt-1 flex justify-center px-4 py-4 md:py-5 border-2 rounded-lg border-dashed cursor-pointer hover:border-blue-400 transition-colors ${
                errors.images ? "border-red-600" : "border-gray-300"
              } ${totalImages >= 5 ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <label
                htmlFor="images"
                className={`w-full ${
                  totalImages >= 5 ? "cursor-not-allowed" : "cursor-pointer"
                }`}
              >
                <div className="flex flex-col items-center justify-center gap-1 text-xs md:text-sm text-gray-600">
                  <div className="flex items-center gap-1.5">
                    <UploadCloud className="h-4 w-4 md:h-5 md:w-5 text-gray-400 flex-shrink-0" />
                    <span className="font-medium text-blue-600 hover:text-blue-500">
                      Upload files
                    </span>
                  </div>
                  <span className="text-gray-500 text-[10px] md:text-sm">
                    PNG, JPG, WEBP (5MB max)
                  </span>
                </div>
                <input
                  id="images"
                  type="file"
                  multiple
                  {...register("images")}
                  className="sr-only"
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  disabled={totalImages >= 5}
                />
              </label>
            </div>
            {errors.images && (
              <p className="text-xs text-red-600 mt-1">
                {errors.images.message as string}
              </p>
            )}
          </div>

          {/* Image Previews */}
          {(existingImageUrls.length > 0 || newImagePreviews.length > 0) && (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 md:gap-4">
              {/* Existing images (edit mode) */}
              {existingImageUrls.map((url, index) => (
                <div key={`existing-${index}`} className="relative group">
                  <img
                    src={url}
                    alt={`Existing ${index + 1}`}
                    className="w-full h-20 md:h-24 object-cover rounded-lg border border-gray-300"
                  />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(url)}
                    className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full p-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shadow-lg"
                    aria-label="Remove image"
                  >
                    <X className="h-3 w-3 md:h-3.5 md:w-3.5" />
                  </button>
                  <span className="absolute bottom-1 left-1 bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded">
                    Existing
                  </span>
                </div>
              ))}

              {/* New images */}
              {newImagePreviews.map((preview, index) => (
                <div key={`new-${index}`} className="relative group">
                  <img
                    src={preview}
                    alt={`Preview ${index + 1}`}
                    className="w-full h-20 md:h-24 object-cover rounded-lg border border-gray-300"
                  />
                  <button
                    type="button"
                    onClick={() => removeNewImage(index)}
                    className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full p-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shadow-lg"
                    aria-label="Remove image"
                  >
                    <X className="h-3 w-3 md:h-3.5 md:w-3.5" />
                  </button>
                  <span className="absolute bottom-1 left-1 bg-green-600 text-white text-xs px-1.5 py-0.5 rounded">
                    New
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Description <span className="text-red-600">*</span>
            </label>
            <textarea
              rows={4}
              id="description"
              {...register("description")}
              placeholder="Describe your service... Use #hashtags for tags (e.g., #certified #professional #reliable)"
              className={`w-full px-3 py-2 md:py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 resize-none ${
                errors.description ? "border-red-600" : "border-gray-300"
              }`}
            />
            <p className="text-xs text-gray-500 mt-1">
              Tip: Use #hashtags in your description to automatically generate
              tags
            </p>
            {errors.description && (
              <p className="text-red-600 text-xs mt-1">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Specifications */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                Specifications
              </label>

              <button
                type="button"
                onClick={() => setShowSpecExamples(!showSpecExamples)}
                className="text-blue-600 text-xs flex items-center gap-1 hover:underline"
              >
                {showSpecExamples ? "Hide" : "Show"} Examples
                <ChevronDown
                  size={14}
                  className={`transition-transform ${
                    showSpecExamples ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            {showSpecExamples && (
              <div className="bg-blue-50 p-3 rounded-lg mb-3 text-xs">
                <p className="font-semibold mb-1">Examples:</p>
                <ul className="space-y-1 text-gray-700">
                  <li>• Experience: 10+ Years</li>
                  <li>• Availability: 24/7</li>
                  <li>• Service Area: Within 50 km</li>
                  <li>• Warranty: 1 Year</li>
                </ul>
              </div>
            )}

            {fields.length > 0 && (
              <div className="space-y-2 md:space-y-2.5 mb-3">
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="flex gap-1.5 md:gap-2.5 items-start"
                  >
                    <input
                      type="text"
                      {...register(`specification.${index}.key`)}
                      placeholder="Experience"
                      className="flex-1 px-2 md:px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-xs md:text-sm min-w-0"
                    />
                    <input
                      type="text"
                      {...register(`specification.${index}.value`)}
                      placeholder="10+ Years"
                      className="flex-1 px-2 md:px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-xs md:text-sm min-w-0"
                    />
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="p-1.5 md:p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                      aria-label="Remove specification"
                    >
                      <Trash2 className="h-3.5 w-3.5 md:h-5 md:w-5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={addSpecification}
              disabled={fields.length >= 20}
              className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 text-xs md:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="h-4 w-4" /> Add Specification
            </button>

            {errors.specification && (
              <p className="text-red-600 text-xs mt-1">
                {errors.specification.message}
              </p>
            )}
          </div>

          {/* Category Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Service Category <span className="text-red-600">*</span>
            </label>

            {availableCategories.length > 0 ? (
              <div className="flex flex-wrap gap-2 md:gap-2.5">
                {availableCategories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => handleCategorySelect(category)}
                    className={`px-3 md:px-4 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-medium transition-all ${
                      selectedCategories.includes(category)
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {getBusinessCategoryLabel(category)}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-xs md:text-sm italic">
                {selectedBusinessId
                  ? "This business has no approved categories. Please contact support."
                  : "Please select a business first to see available categories."}
              </p>
            )}

            {errors.categories && (
              <p className="text-red-600 text-xs mt-1">
                {errors.categories.message}
              </p>
            )}
          </div>

          {/* Price Range */}
          <div className="grid grid-cols-2 gap-2 md:gap-3">
            <div>
              <label
                htmlFor="priceMin"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Min Price (₹) <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                id="priceMin"
                {...register("priceRange.min", { valueAsNumber: true })}
                placeholder="100"
                min="0"
                step="0.01"
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                  errors.priceRange?.min ? "border-red-600" : "border-gray-300"
                }`}
              />
              {errors.priceRange?.min && (
                <p className="text-red-600 text-xs mt-1">
                  {errors.priceRange.min.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="priceMax"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Max
              </label>
              <input
                type="number"
                id="priceMax"
                {...register("priceRange.max", { valueAsNumber: true })}
                placeholder="500"
                min="0"
                step="0.01"
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                  errors.priceRange?.max ? "border-red-600" : "border-gray-300"
                }`}
              />
              {errors.priceRange?.max && (
                <p className="text-red-600 text-xs mt-1">
                  {errors.priceRange.max.message}
                </p>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex gap-2 md:gap-3">
            <button
              type="button"
              onClick={() => navigate("/manage-business/services")}
              className="px-4 md:px-6 py-2 md:py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm md:text-base"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting || !isValid}
              className="flex-1 bg-blue-600 text-white py-2 md:py-2.5 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-1.5 md:gap-2 text-sm md:text-base"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin h-4 w-4 md:h-5 md:w-5" />
                  {mode === "create" ? "Creating..." : "Updating..."}
                </>
              ) : (
                <>
                  <Package className="h-4 w-4 md:h-5 md:w-5" />
                  {mode === "create" ? "Create Service" : "Update Service"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ServiceForm;
