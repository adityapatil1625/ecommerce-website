import { useState, useEffect } from "react";
import { SubmitHandler, useForm, useFieldArray} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@hooks/useAuth";
import {
      productSchema,
      ProductFormData, 
} from "@/components/validation/productschema";
import { getBusinessesByOwnerId } from "@services/firebase/business";
import { createProduct } from "@services/firebase/products";
import { Business, ProductCreateData } from "@/types/business";
import {
      BusinessCategory,
      BusinessStatus,
      getBusinessCategoryLabel,
} from "@/types/enums";
import { Package, UploadCloud, X, Loader2, Tag, Plus, Trash2 } from "lucide-react"; 
import toast from "react-hot-toast";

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

      const form = useForm<ProductFormData>({
            resolver: zodResolver(productSchema),
            defaultValues: {
                  businessId: "",
                  name: "",
                  description: "",
                  specification: [],
                  categories: [], // ✅ FIX: Changed from 'category' to 'categories'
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
            formState: { errors },
      } = form;

      const { fields, append, remove } = useFieldArray({
            control,
            name: "specification",
      });

      const selectedImages = watch("images");
      const currentTags = watch("tags");
      // ✅ FIX: Added missing 'selectedCategories' variable
      const selectedCategories = watch("categories") || [];

      // ... (useEffect for fetching businesses is unchanged) ...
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
                        if (businesses.length === 1) {
                              setValue("businessId", businesses[0].id);
                        }
                  } catch (error) {
                        toast.error("Failed to load your businesses.");
                  } finally {
                        setLoadingBusinesses(false);
                  }
            };
            fetchBusinesses();
      }, [user, setValue]);

      // ... (useEffect for image previews is unchanged) ...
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

      useEffect(() => {
            const selectedBusinessId = watch("businessId");
            console.log(selectedBusinessId)
            if (selectedBusinessId) {
                  const selectedBusiness = userBusinesses.find(
                        (b) => b.id === selectedBusinessId
                  );
                  if (selectedBusiness) {
                        setAvailableCategories(
                              // ✅ FIX: Property is 'approvedCategories'
                              selectedBusiness.approvedCategories || [] 
                        );
                  }
            } else {
                  setAvailableCategories([]);
                  setValue("categories", [], { shouldValidate: true });
            }
      }, [watch("businessId"), userBusinesses, setValue]);

      // ... (removeImage function is unchanged) ...
      const removeImage = (index: number) => {
            const currentFiles = Array.from(selectedImages || []);
            currentFiles.splice(index, 1);
            const dataTransfer = new DataTransfer();
            if (currentFiles.length > 0) {
                  currentFiles.forEach((file) => dataTransfer.items.add(file));
            }
            setValue("images", dataTransfer.files, { shouldValidate: true });
      };

      // ... (addTag function is unchanged) ...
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

      // ... (removeTag function is unchanged) ...
      const removeTag = (tagToRemove: string) => {
            setValue(
                  "tags",
                  (currentTags || []).filter((tag) => tag !== tagToRemove),
                  { shouldValidate: true } 
            );
      };
      
      // ✅ FIX: Added missing 'handleCategoryToggle' function
      const handleCategoryToggle = (category: BusinessCategory) => {
            const currentCategories = watch("categories") || [];
            const isSelected = currentCategories.includes(category);
            
            let newCategories: BusinessCategory[];

            if (isSelected) {
                  // Remove the category
                  newCategories = currentCategories.filter((c) => c !== category);
            } else {
                   // Check max categories from schema
                  if (currentCategories.length >= 5) { // Assuming max 5 from schema
                        toast.error("You can select a maximum of 5 categories.");
                        return;
                  }
                  // Add the category
                  newCategories = [...currentCategories, category];
            }
            
            // Update the form state and trigger validation
            setValue("categories", newCategories, { shouldValidate: true });
      };

      // ... (onSubmit function is unchanged) ...
      const onSubmit: SubmitHandler<ProductFormData> = async (data) => {
            if (!user?.uid) {
                  toast.error("You must be logged in to create a product.");
                  return;
            }
            if (!data.images || data.images.length === 0) {
                  toast.error("Please upload at least one image.");
                  return;
            }

            const imageFiles = Array.from(data.images);
            setIsSubmitting(true);

            try {
                  const productData: ProductCreateData = {
                        name: data.name,
                        description: data.description,
                        specification: data.specification,
                        categories: data.categories as BusinessCategory[], 
                        tags: data.tags, 
                        priceRange: data.priceRange,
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
                        {/* Business Selection (Unchanged) */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Business{" "}
                                    <span className="text-red-600">*</span>
                              </label>
                              <select
                                    {...register("businessId")}
                                    disabled={
                                          loadingBusinesses ||
                                          userBusinesses.length === 0
                                    }
                                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                                          errors.businessId
                                                ? "border-red-500"
                                                : "border-gray-300"
                                    }`}
                              >
                                    <option value="">Select Business...</option>
                                    {userBusinesses.map((b) => (
                                          <option key={b.id} value={b.id}>
                                                {b.businessName}
                                          </option>
                                    ))}
                              </select>
                              {errors.businessId && (
                                    <p className="text-xs text-red-600 mt-1">
                                          {errors.businessId.message}
                                    </p>
                              )}
                        </div>

                        {/* Product Name (Unchanged) */}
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

                        {/* Description (Unchanged) */}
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

                        {/* Specification (Unchanged) */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Specifications
                              </label>
                              
                              <div className="space-y-3">
                                    {fields.map((field, index) => (
                                          <div key={field.id} className="flex items-start gap-2">
                                                <div className="grid grid-cols-2 gap-2 flex-1">
                                                      <div className="w-full">
                                                            <input
                                                                  {...register(`specification.${index}.key`)}
                                                                  placeholder="e.g., Color"
                                                                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                                                                        errors.specification?.[index]?.key
                                                                              ? "border-red-500"
                                                                              : "border-gray-300"
                                                                  }`}
                                                            />
                                                            {errors.specification?.[index]?.key && (
                                                                  <p className="text-xs text-red-600 mt-1">
                                                                        {errors.specification[index]?.key?.message}
                                                                  </p>
                                                            )}
                                                      </div>
                                                      <div className="w-full">
                                                            <input
                                                                  {...register(`specification.${index}.value`)}
                                                                  placeholder="e.g., Midnight Blue"
                                                                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                                                                        errors.specification?.[index]?.value
                                                                              ? "border-red-500"
                                                                              : "border-gray-300"
                                                                  }`}
                                                            />
                                                            {errors.specification?.[index]?.value && (
                                                                  <p className="text-xs text-red-600 mt-1">
                                                                        {errors.specification[index]?.value?.message}
                                                                  </p>
                                                            )}
                                                      </div>
                                                </div>
                                                <button
                                                      type="button"
                                                      onClick={() => remove(index)}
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
                                    onClick={() => append({ key: "", value: "" })}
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

                        {/* Category (Unchanged) */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Categories (Max 5){" "}
                                    <span className="text-red-600">*</span>
                              </label>
                              <div className="flex flex-wrap gap-2 p-3 border border-gray-300 rounded-lg min-h-[42px]">
                                    {availableCategories.length > 0 ? (
                                          availableCategories.map((category) => {
                                                const isSelected = selectedCategories.includes(category);
                                                return (
                                                      <button
                                                            type="button"
                                                            key={category}
                                                            onClick={() => handleCategoryToggle(category)}
                                                            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                                                                  isSelected
                                                                        ? "bg-blue-600 text-white"
                                                                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                                            }`}
                                                      >
                                                            {getBusinessCategoryLabel(category)}
                                                      </button>
                                                );
                                          })
                                    ) : (
                                          <p className="text-sm text-gray-500">
                                                {watch("businessId")
                                                      ? "No categories available for this business."
                                                      : "Please select a business first."}
                                          </p>
                                    )}
                              </div>
                              {errors.categories && (
                                    <p className="text-xs text-red-600 mt-1">
                                          {errors.categories.message}
                                    </p>
                              )}
                        </div>

                        {/* Tags section (Unchanged) */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Tags (Up to 10){" "}
                                    <span className="text-red-600">*</span>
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
                                          {currentTags.map((tag) => (
                                                <span
                                                      key={tag}
                                                      className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-full text-[13px] font-medium bg-blue-100 text-blue-800"
                                                >
                                                      #{tag}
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

                        {/* Price Range (Unchanged) */}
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
                                          Maximum Price (₹){" "}
                                          <span className="text-red-600">
                                                *
                                          </span>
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

                        {/* Image Upload (Unchanged) */}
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

                        {/* Image Previews (Unchanged) */}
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

                        {/* Submit (Unchanged) */}
                        <div className="pt-4">
                              <button
                                    type="submit"
                                    disabled={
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