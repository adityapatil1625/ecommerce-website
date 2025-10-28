import { useState, useEffect } from "react";
import { SubmitHandler, useForm } from "react-hook-form";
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
      PricingType,
      getBusinessCategoryLabel,
      getPricingTypeLabel,
} from "@/types/enums";
import { Package, UploadCloud, X, Loader2 } from "lucide-react";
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

      // useForm is still correctly typed with ProductFormData
      const form = useForm<ProductFormData>({
            // ✅ FIX: Removed the incorrect <ProductFormData> generic from here.
            resolver: zodResolver(productSchema),
            defaultValues: {
                  businessId: "",
                  name: "",
                  description: "",
                  category: undefined,
                  pricingType: undefined,
                  price: undefined,
                  stock: undefined,
                  images: undefined,
            },
      });

      const {
            register,
            handleSubmit,
            watch,
            setValue,
            formState: { errors },
      } = form;

      const selectedImages = watch("images");
      const selectedPricingType = watch("pricingType");

      // ... (useEffect hooks remain the same) ...

      // Fetch businesses owned by user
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

      // Generate and clean up image previews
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

      // Remove specific image
      const removeImage = (index: number) => {
            const currentFiles = Array.from(selectedImages || []);
            currentFiles.splice(index, 1);

            const dataTransfer = new DataTransfer();

            if (currentFiles.length > 0) {
                  currentFiles.forEach((file) => dataTransfer.items.add(file));
            }

            setValue("images", dataTransfer.files, { shouldValidate: true });
      };

      // ✅ This handler's type is now perfectly aligned with the form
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
                  // ✅ This logic is still correct and works perfectly.
                  const productData: ProductCreateData = {
                        name: data.name,
                        description: data.description,
                        category: data.category,
                        pricingType: data.pricingType,
                        ...(data.price !== undefined
                              ? { price: data.price }
                              : {}),
                        ...(data.stock !== undefined
                              ? { stock: data.stock }
                              : {}),
                  };

                  await createProduct(
                        data.businessId,
                        user.uid,
                        productData,
                        imageFiles
                  );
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

                  {/* ✅ This handleSubmit is now correctly typed */}
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        {/* ... (Business, Name, Description, Category fields are unchanged) ... */}

                        {/* Business Selection */}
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

                        {/* Category */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Category{" "}
                                    <span className="text-red-600">*</span>
                              </label>
                              <select
                                    {...register("category")}
                                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 bg-white ${
                                          errors.category
                                                ? "border-red-500"
                                                : "border-gray-300"
                                    }`}
                              >
                                    <option value="">Select Category...</option>
                                    {Object.values(BusinessCategory).map(
                                          (value) => (
                                                <option
                                                      key={value}
                                                      value={value}
                                                >
                                                      {getBusinessCategoryLabel(
                                                            value
                                                      )}
                                                </option>
                                          )
                                    )}
                              </select>
                              {errors.category && (
                                    <p className="text-xs text-red-600 mt-1">
                                          {errors.category.message}
                                    </p>
                              )}
                        </div>

                        {/* Pricing Section */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                          Pricing Type{" "}
                                          <span className="text-red-600">
                                                *
                                          </span>
                                    </label>
                                    <select
                                          {...register("pricingType")}
                                          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 bg-white ${
                                                errors.pricingType
                                                      ? "border-red-500"
                                                      : "border-gray-300"
                                          }`}
                                    >
                                          <option value="">
                                                Select Pricing...
                                          </option>
                                          {Object.values(PricingType).map(
                                                (type) => (
                                                      <option
                                                            key={type}
                                                            value={type}
                                                      >
                                                            {getPricingTypeLabel(
                                                                  type
                                                            )}
                                                      </option>
                                                )
                                          )}
                                    </select>
                                    {errors.pricingType && (
                                          <p className="text-xs text-red-600 mt-1">
                                                {errors.pricingType.message}
                                          </p>
                                    )}
                              </div>

                              {/* Price */}
                              <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                          Price (₹){" "}
                                          {selectedPricingType !==
                                                PricingType.CONTACT_FOR_PRICE && (
                                                <span className="text-red-600">
                                                      *
                                                </span>
                                          )}
                                    </label>
                                    <input
                                          type="number"
                                          // ✅ FIX: Added { valueAsNumber: true }
                                          {...register("price", {
                                                valueAsNumber: true,
                                          })}
                                          placeholder={
                                                selectedPricingType ===
                                                PricingType.CONTACT_FOR_PRICE
                                                      ? "Optional"
                                                      : "e.g., 500"
                                          }
                                          disabled={
                                                selectedPricingType ===
                                                PricingType.CONTACT_FOR_PRICE
                                          }
                                          min="0"
                                          step="any"
                                          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                                                errors.price
                                                      ? "border-red-500"
                                                      : "border-gray-300"
                                          }`}
                                    />
                                    {errors.price && (
                                          <p className="text-xs text-red-600 mt-1">
                                                {errors.price.message}
                                          </p>
                                    )}
                              </div>
                        </div>

                        {/* Stock */}
                        <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Stock Quantity (Optional)
                              </label>
                              <input
                                    type="number"
                                    // ✅ FIX: Added { valueAsNumber: true }
                                    {...register("stock", {
                                          valueAsNumber: true,
                                    })}
                                    placeholder="Leave blank if not applicable"
                                    min="0"
                                    step="1"
                                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                                          errors.stock
                                                ? "border-red-500"
                                                : "border-gray-300"
                                    }`}
                              />
                              {errors.stock && (
                                    <p className="text-xs text-red-600 mt-1">
                                          {errors.stock.message}
                                    </p>
                              )}
                        </div>

                        {/* ... (Image Upload, Previews, and Submit button are unchanged) ... */}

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
