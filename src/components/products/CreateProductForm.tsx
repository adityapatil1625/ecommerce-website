import { useState, useEffect } from "react";
import { SubmitHandler, useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@hooks/useAuth";
import {
      productSchema,
      ProductFormData,
} from "@/components/validation/product/productschema";
import { getBusinessesByOwnerId } from "@services/firebase/business";
import { createProduct } from "@services/firebase/products";
import { Business } from "@/types/business";
import { ProductCreateData } from "@/types/product";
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
} from "lucide-react";
import toast from "react-hot-toast";

// --- Import the CustomSelectDropdown Component ---
// ASSUMPTION: The file is located at "../common/CustomSelectDropdown"
import CustomSelectDropdown from "../common/CustomSelectDropdown";

interface CreateProductFormProps {
      onSuccess?: () => void;
}

const CreateProductForm: React.FC<CreateProductFormProps> = ({ onSuccess }) => {
      const { user } = useAuth();
      const navigate = useNavigate();

      const [userBusinesses, setUserBusinesses] = useState<Business[]>([]);
      const [loadingBusinesses, setLoadingBusinesses] = useState(true);
      const [imagePreviews, setImagePreviews] = useState<string[]>([]);
      const [isSubmitting, setIsSubmitting] = useState(false);

      const [tagInput, setTagInput] = useState("");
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
      const currentTags = watch("tags");
      const selectedCategories = watch("categories") || [];
      const selectedBusinessId = watch("businessId");

      const priceRange = watch("priceRange");
      const specificationArray = watch("specification") || [];

      // Convert business list for CustomSelectDropdown format
      const businessOptions = userBusinesses.map(b => ({
            id: b.id,
            name: b.businessName,
      }));

      // Find the currently selected business name for display purposes
      const selectedBusinessName = userBusinesses.find(b => b.id === selectedBusinessId)?.businessName || '';

      // Fetch user's verified businesses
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
                        if (verifiedBusinesses.length === 1) {
                              setValue("businessId", verifiedBusinesses[0].id);
                        }
                  } catch (error) {
                        toast.error("Failed to load your businesses.");
                  } finally {
                        setLoadingBusinesses(false);
                  }
            };
            fetchBusinesses();
      }, [user, setValue]);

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
                  const selectedBusiness = userBusinesses.find(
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
      }, [selectedBusinessId, userBusinesses, setValue, selectedCategories.length]);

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

      // Add a tag to the tags array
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

      // Remove a tag from the tags array
      const removeTag = (tagToRemove: string) => {
            setValue(
                  "tags",
                  (currentTags || []).filter((tag) => tag !== tagToRemove),
                  { shouldValidate: true }
            );
      };

      // Add/Remove a category from the categories array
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
                  // We can also trigger validation manually if needed
                  // form.trigger("categories");
                  return;
            }

            const imageFiles = Array.from(data.images);
            const priceRangeToSend = {
                  min: data.priceRange.min,
                  ...(typeof data.priceRange.max === "number" && {
                        max: data.priceRange.max,
                  }),
            };
            setIsSubmitting(true);

            try {
                  const productData: ProductCreateData = {
                        name: data.name,
                        description: data.description,
                        specification: data.specification,
                        categories: data.categories as BusinessCategory[],
                        tags: data.tags || [],
                        priceRange: priceRangeToSend,
                        images: imageFiles,
                  };

                  await createProduct(data.businessId, user.uid, productData);

                  toast.success("Product created successfully!");
                  onSuccess ? onSuccess() : navigate("/manage/products");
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
                        {/* Business Selection (USING CUSTOM SELECT DROPDOWN) */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Business{" "}
                                    <span className="text-red-600">*</span>
                              </label>
                              
                              <div
                                  className={`flex items-center gap-3 px-3 py-2 border rounded-lg bg-white ${
                                          errors.businessId
                                              ? "border-red-500"
                                              : "border-gray-300"
                                  } focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 ${
                                    userBusinesses.length === 0 ? 'bg-gray-100 cursor-not-allowed' : ''
                                  }`}
                              >
                                  <Package className="text-gray-400 w-5 h-5 flex-shrink-0"/>
                                  {loadingBusinesses ? (
                                        <p className="text-sm text-gray-500">Loading businesses...</p>
                                  ) : userBusinesses.length === 0 ? (
                                        <p className="text-sm text-red-500">No verified businesses available.</p>
                                  ) : (
                                        <Controller
                                              name="businessId"
                                              control={control}
                                              render={({ field }) => (
                                                    <CustomSelectDropdown
                                                          className="w-full" 
                                                          options={businessOptions}
                                                          placeholder="Select Business..."
                                                          // Display value is the selected Business Name
                                                          value={selectedBusinessName} 
                                                          onChange={(text) => {
                                                                // Find the business ID corresponding to the selected name
                                                                const selectedOption = businessOptions.find(opt => opt.name === text);
                                                                // Set the form value to the ID if matched, or clear the ID if the input is cleared
                                                                field.onChange(selectedOption ? selectedOption.id : '');
                                                          }}
                                                          onSelect={(option) => {
                                                                // CRITICAL: Set the form value to the business ID (option.id)
                                                                field.onChange(option.id);
                                                          }}
                                                    />
                                              )}
                                        />
                                  )}
                              </div>
                              
                              {errors.businessId && (
                                    <p className="text-xs text-red-600 mt-1">
                                          {errors.businessId.message}
                                    </p>
                              )}
                        </div>

                        {/* Product Name */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Product Name{" "}
                                    <span className="text-red-600">*</span>
                              </label>
                              <input
                                    type="text"
                                    {...register("name")}
                                    placeholder="e.g., Handcrafted Clay Pot"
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

                        {/* Description */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Description{" "}
                                    <span className="text-red-600">*</span>
                              </label>
                              <textarea
                                    rows={4}
                                    {...register("description")}
                                    placeholder="Describe your product..."
                                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 resize-none ${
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
                              {showSpecExamples && (
                                    <blockquote className="mb-3 p-3 bg-gray-50 border-l-4 border-gray-300 text-sm text-gray-600">
                                          <p className="font-medium mb-2">
                                                E.g., for a T-Shirt:
                                          </p>
                                          <ul className="list-disc list-inside space-y-1">
                                                <li>
                                                      <span className="font-semibold">
                                                            Color:
                                                      </span>{" "}
                                                      Midnight Blue
                                                </li>
                                                <li>
                                                      <span className="font-semibold">
                                                            Material:
                                                      </span>{" "}
                                                      100% Cotton
                                                </li>
                                                <li>
                                                      <span className="font-semibold">
                                                            Weight:
                                                      </span>{" "}
                                                      180 gsm
                                                </li>
                                                <li>
                                                      <span className="font-semibold">
                                                            Origin:
                                                      </span>{" "}
                                                      Made in India
                                                </li>
                                                <li>
                                                      <span className="font-semibold">
                                                            Fit:
                                                      </span>{" "}
                                                      Regular Fit
                                                </li>
                                                <li>
                                                      <span className="font-semibold">
                                                            Wash:
                                                      </span>{" "}
                                                      Machine Washable
                                                </li>
                                          </ul>
                                    </blockquote>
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
                                    Categories {" "}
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

                        {/* Tags section */}
                        <div>
                              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
                                    Tags (Up to 10)
                                    <span
                                          className="text-gray-400 cursor-help"
                                          title="Tags help customers find your product. Add up to 10 relevant keywords (e.g., 'handmade', 'coffee', 'eco-friendly'). Press Enter to add."
                                    >
                                          <Info size={14} />
                                    </span>
                              </label>
                              <div className="flex gap-2 items-center py-2.5 md:py-3 px-3 md:px-4 bg-white border border-gray-300 rounded-lg transition-colors focus-within:border-blue-500">
                                    <Tag className="text-gray-600 text-base md:text-lg flex-shrink-0" />
                                    <input
                                          type="text"
                                          placeholder="e.g., handmade"
                                          value={tagInput}
                                          onChange={(e) =>
                                                setTagInput(e.target.value)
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
                                          {(currentTags || []).map((tag) => (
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
                                                                  removeTag(tag)
                                                            } 
                                                            className="bg-transparent border-0 text-current cursor-pointer p-0 flex items-center justify-center transition-opacity hover:opacity-70"
                                                      >
                                                            <X className="text-sm" />
                                                      </button>
                                                </span>
                                          ))}
                                    </div>
                              )}
                              {errors.tags && (
                                    <p className="text-xs text-red-600 mt-1">
                                          {errors.tags.message}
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

                        {/* Image Upload */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Product Images (Up to 5){" "}
                                    <span className="text-red-600">*</span>
                              </label>
                              <div
                                    className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 rounded-lg border-dashed ${
                                          errors.images
                                                ? "border-red-500"
                                                : "border-gray-300"
                                    }`}
                              >
                                    <div className="space-y-1 text-center">
                                          <UploadCloud className="mx-auto h-12 w-1im 2 text-gray-400" />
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
                              <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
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

                        {/* Submit */}
                        <div className="pt-4">
                              <button
                                    type="submit"
                                    disabled={
                                          !isValid || 
                                          isSubmitting ||
                                          userBusinesses.length === 0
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