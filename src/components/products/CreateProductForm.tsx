import { useState, useEffect } from "react";
import { SubmitHandler, useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@hooks/useAuth";
import {
      productSchema,
      ProductFormData,
} from "@/components/validation/product/productschema";
import { createProduct } from "@services/firebase/products";
import { ProductCreateData } from "@/types/product";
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
} from "lucide-react";
import toast from "react-hot-toast";
import { compressMultipleImages } from "@services/imageCompression";

interface CreateProductFormProps {
      onSuccess?: () => void;
}

const CreateProductForm: React.FC<CreateProductFormProps> = ({ onSuccess }) => {
      const { user } = useAuth();
      const navigate = useNavigate();
      const { businesses, selectedBusinessId: contextSelectedBusinessId } = useBusiness();

      const [imagePreviews, setImagePreviews] = useState<string[]>([]);
      const [isSubmitting, setIsSubmitting] = useState(false);
      const [availableCategories, setAvailableCategories] = useState<
            BusinessCategory[]
      >([]);
      const [showSpecExamples, setShowSpecExamples] = useState(false);

      const form = useForm<ProductFormData>({
            resolver: zodResolver(productSchema),
            mode: "onChange",
            defaultValues: {
                  businessId: "",
                  name: "",
                  description: "",
                  specification: [],
                  categories: [],
                  tags: [],
                  priceRange: {
                        min: NaN,
                        max: null,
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

      // Sync form businessId with context selectedBusinessId
      useEffect(() => {
            if (contextSelectedBusinessId && !selectedBusinessId) {
                  setValue("businessId", contextSelectedBusinessId);
            }
      }, [contextSelectedBusinessId, selectedBusinessId, setValue]);

      // Create image previews
      useEffect(() => {
            if (selectedImages && selectedImages.length > 0) {
                  const previews = Array.from(selectedImages).map((file) =>
                        URL.createObjectURL(file)
                  );
                  setImagePreviews(previews);
                  return () =>
                        previews.forEach((url) => URL.revokeObjectURL(url));
            }
            setImagePreviews([]);
      }, [selectedImages]);

      // Update available categories AND select the first one by default
      useEffect(() => {
            if (selectedBusinessId) {
                  const selectedBusiness = businesses.find(
                        (b) => b.id === selectedBusinessId
                  );

                  // Check if a business was found and it has approved categories
                  if (
                        selectedBusiness &&
                        selectedBusiness.approvedCategories &&
                        selectedBusiness.approvedCategories.length > 0
                  ) {
                        const categories = selectedBusiness.approvedCategories;

                        // 1. Set the list of available categories for the UI
                        setAvailableCategories(categories);

                        // 2. Automatically select the FIRST category if none are selected
                        if (selectedCategories.length === 0) {
                              setValue("categories", [categories[0]], {
                                    shouldValidate: true,
                              });
                        }
                  } else {
                        // No business, or business has no categories
                        setAvailableCategories([]);
                        setValue("categories", [], { shouldValidate: true });
                  }
            } else {
                  // No businessId is selected (e.g., user cleared the dropdown)
                  setAvailableCategories([]);
                  setValue("categories", [], { shouldValidate: true });
            }
      }, [selectedBusinessId, businesses, setValue, selectedCategories.length]);

      useEffect(() => {
            const { min, max } = priceRange;
            // Check if both values are numbers and if min > max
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
                  // Clear the error if the condition is no longer met
                  clearErrors("priceRange.max");
            }
      }, [priceRange, setError, clearErrors]);

      // Remove an image from the FileList
      const removeImage = (index: number) => {
            const currentFiles = Array.from(selectedImages || []);
            currentFiles.splice(index, 1);
            const dataTransfer = new DataTransfer();
            if (currentFiles.length > 0) {
                  currentFiles.forEach((file) => dataTransfer.items.add(file));
            }
            setValue("images", dataTransfer.files, { shouldValidate: true });
      };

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

      const addSpecification = () => {
            const lastSpec = specificationArray[specificationArray.length - 1];

            // Check if the array is not empty and the last item is incomplete
            if (
                  lastSpec &&
                  (lastSpec.key.trim() === "" || lastSpec.value.trim() === "")
            ) {
                  toast.error(
                        "Please fill out the last specification before adding a new one."
                  );
            } else {
                  // All good, add a new empty row
                  append({ key: "", value: "" });
            }
      };

      // Form submission handler
      const onSubmit: SubmitHandler<ProductFormData> = async (data) => {
            if (!user?.uid) {
                  toast.error("You must be logged in to create a product.");
                  return;
            }
            if (!data.images || data.images.length === 0) {
                  toast.error("Please upload at least one image.");
                  return;
            }

            // This check is to prevent submitting if the user deselects the default category
            if (data.categories.length === 0) {
                  toast.error("Please select at least one category.");
                  return;
            }

            // Extract tags from description
            const extractedTags = extractTagsFromDescription(data.description);

            const imageFiles = Array.from(data.images);
            const priceRangeToSend = {
                  min: data.priceRange.min,
                  ...(typeof data.priceRange.max === "number" && {
                        max: data.priceRange.max,
                  }),
            };
            setIsSubmitting(true);

            try {
                  // Compress images before uploading
                  const compressedImages = await compressMultipleImages(imageFiles);

                  const productData: ProductCreateData = {
                        name: data.name,
                        description: data.description,
                        specification: data.specification,
                        categories: data.categories as BusinessCategory[],
                        tags: extractedTags,
                        priceRange: priceRangeToSend,
                        images: compressedImages,
                  };

                  await createProduct(data.businessId, user.uid, productData);

                  toast.success("Product created successfully!");
                  onSuccess ? onSuccess() : navigate("/manage-business/products");
            } catch (error: any) {
                  console.error("Error creating product:", error);
                  toast.error(
                        `Failed to create product: ${
                              error.message || "Unknown error"
                        }`
                  );
            } finally {
                  setIsSubmitting(false);
            }
      };

      return (
            <div className="max-w-4xl mx-auto p-4 md:p-8 bg-white rounded-lg shadow-md border border-gray-200">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                        <Package size={24} /> Add New Product
                  </h2>

                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        {/* Product Name */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Product Name{" "}
                                    <span className="text-red-600">*</span>
                              </label>
                              <input
                                    type="text"
                                    {...register("name")}
                                    placeholder="Handcrafted Clay Pot"
                                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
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

                        {/* Image Upload */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Product Images (Up to 5){" "}
                                    <span className="text-red-600">*</span>
                              </label>
                              <div
                                    className={`mt-1 flex justify-center px-6 py-4 border-2 rounded-lg border-dashed ${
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
                                                      <span>Upload files</span>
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
                                                <p className="pl-1">
                                                      or drag and drop
                                                </p>
                                          </div>
                                          <p className="text-xs text-gray-500">
                                                PNG, JPG, WEBP up to 5MB each
                                          </p>
                                    </div>
                              </div>
                              {errors.images && (
                                    <p className="text-xs text-red-600 mt-1">
                                          {errors.images.message as string}
                                    </p>
                              )}
                        </div>

                        {/* Image Previews */}
                        {imagePreviews.length > 0 && (
                              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                                    {imagePreviews.map((previewUrl, index) => (
                                          <div
                                                key={index}
                                                className="relative group"
                                          >
                                                <img
                                                      src={previewUrl}
                                                      alt={`Preview ${
                                                            index + 1
                                                      }`}
                                                      className="h-24 w-full object-cover rounded-md border border-gray-200"
                                                />
                                                <button
                                                      type="button"
                                                      onClick={() =>
                                                            removeImage(index)
                                                      }
                                                      className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                                                      title="Remove image"
                                                >
                                                      <X size={14} />
                                                </button>
                                          </div>
                                    ))}
                              </div>
                        )}

                        {/* Description */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Description{" "}
                                    <span className="text-red-600">*</span>
                              </label>
                              <textarea
                                    rows={4}
                                    {...register("description")}
                                    placeholder="Describe your product... Use #hashtags for tags (e.g., #cotton #premium #comfortable)"
                                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 resize-none ${
                                          errors.description
                                                ? "border-red-500"
                                                : "border-gray-300"
                                    }`}
                              />
                              <p className="text-xs text-gray-500 mt-1">
                                    Tip: Add #hashtags in your description to automatically create tags (e.g., #handmade #organic)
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
                                                Example for a T-Shirt:
                                          </p>
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                                                <div className="flex items-start gap-2">
                                                      <span className="font-medium text-gray-700 min-w-[80px]">Color:</span>
                                                      <span className="text-gray-600">Midnight Blue</span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                      <span className="font-medium text-gray-700 min-w-[80px]">Material:</span>
                                                      <span className="text-gray-600">100% Cotton</span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                      <span className="font-medium text-gray-700 min-w-[80px]">Weight:</span>
                                                      <span className="text-gray-600">180 gsm</span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                      <span className="font-medium text-gray-700 min-w-[80px]">Origin:</span>
                                                      <span className="text-gray-600">Made in India</span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                      <span className="font-medium text-gray-700 min-w-[80px]">Fit:</span>
                                                      <span className="text-gray-600">Regular Fit</span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                      <span className="font-medium text-gray-700 min-w-[80px]">Wash Care:</span>
                                                      <span className="text-gray-600">Machine Washable</span>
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
                                                                  placeholder="e.g., Color"
                                                                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                                                                        errors
                                                                              .specification?.[
                                                                              index
                                                                        ]?.key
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
                                                                  placeholder="e.g., Midnight Blue"
                                                                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                                                                        errors
                                                                              .specification?.[
                                                                              index
                                                                        ]?.value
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
                                          {errors.specification.message}
                                    </p>
                              )}
                        </div>

                        {/* Category */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Category {" "}
                                    <span className="text-red-600">*</span>
                              </label>

                              {!selectedBusinessId ? (
                                    // If NO business is selected, show this disabled-looking box.
                                    <div className="flex items-center gap-2 p-3 border border-gray-200 bg-gray-50 rounded-lg min-h-[42px]">
                                          <p className="text-sm text-gray-500">
                                                Please select a business first
                                                to see categories.
                                          </p>
                                    </div>
                              ) : (
                                    // If a business IS selected, show the real selector.
                                    <>
                                          <div
                                                className={`flex flex-wrap gap-2 p-3 border rounded-lg min-h-[42px] ${
                                                      errors.categories
                                                            ? "border-red-500"
                                                            : "border-gray-300"
                                                }`}
                                          >
                                                {availableCategories.length >
                                                0 ? (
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
                                                            No categories
                                                            available for this
                                                            business.
                                                      </p>
                                                )}
                                          </div>
                                          {errors.categories && (
                                                <p className="text-xs text-red-600 mt-1">
                                                      {
                                                            errors.categories
                                                                  .message
                                                      }
                                                </p>
                                          )}
                                    </>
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
                                          placeholder="e.g., 500"
                                          min="0"
                                          step="any"
                                          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                                                errors.priceRange?.min
                                                      ? "border-red-500"
                                                      : "border-gray-300"
                                          }`}
                                    />
                                    {errors.priceRange?.min && (
                                          <p className="text-xs text-red-600 mt-1">
                                                {errors.priceRange.min.message}
                                          </p>
                                    )}
                              </div>
                              <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                          Maximum Price (₹)
                                    </label>
                                    <input
                                          type="number"
                                          {...register("priceRange.max", {
                                                valueAsNumber: true,
                                          })}
                                          placeholder="e.g., 800"
                                          min="0"
                                          step="any"
                                          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                                                errors.priceRange?.max
                                                      ? "border-red-500"
                                                      : "border-gray-300"
                                          }`}
                                    />
                                    {errors.priceRange?.max && (
                                          <p className="text-xs text-red-600 mt-1">
                                                {errors.priceRange.max.message}
                                          </p>
                                    )}
                              </div>
                        </div>

                        {/* Submit */}
                        <div className="pt-4">
                              <button
                                    type="submit"
                                    disabled={
                                          !isValid ||
                                          isSubmitting ||
                                          businesses.length === 0
                                    }
                                    className="w-full flex justify-center items-center gap-2 px-6 py-3 rounded-lg text-white bg-blue-600 hover:bg-blue-700 focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                              >
                                    {isSubmitting ? (
                                          <>
                                                <Loader2
                                                      className="animate-spin"
                                                      size={20}
                                                />{" "}
                                                Submitting...
                                          </>
                                    ) : (
                                          "Create Product"
                                    )}
                              </button>
                        </div>
                  </form>
            </div>
      );
};

export default CreateProductForm;