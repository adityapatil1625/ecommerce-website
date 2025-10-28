import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@hooks/useAuth';
import { Link } from 'react-router-dom'; // Assuming you use react-router
import {
  Package, // Icon for Products
  Search,
  Plus,
  Edit,
  Trash2,
  Store,
  Eye, // Added for consistency if needed later
  ChevronDown,
  MoreVertical,
} from 'lucide-react';
import { getBusinessesByOwnerId } from '@services/firebase/business';
import { getProductsByUserId, deleteProduct } from '@services/firebase/products'; // Added deleteProduct
import { Product, Business } from '@/types/business';
import {
  BusinessCategory,
  BusinessStatus,
  PricingType,
  getBusinessCategoryLabel,
  
} from '@/types/enums';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

// Helper to get Pricing Type Label (Define if not already in enums.ts)
const getPricingTypeLabel = (type: PricingType | undefined | null): string => {
  if (!type) return 'N/A';
  switch (type) {
    case PricingType.FIXED:
      return 'Fixed';
    case PricingType.STARTING_AT:
      return 'Starting At';
    case PricingType.CONTACT_FOR_PRICE:
      return 'Contact for Price';
    case PricingType.PER_HOUR:
      return 'Per Hour';
    case PricingType.PER_DAY:
      return 'Per Day';
    default:
      return type;
  }
};

const ManageProducts = () => {
  const { user } = useAuth();
  const [userBusinesses, setUserBusinesses] = useState<Business[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);

  const [selectedBusinessId, setSelectedBusinessId] = useState<string>('all'); // 'all' or a specific business ID
  const [searchQuery, setSearchQuery] = useState('');

  const [loadingBusinesses, setLoadingBusinesses] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null); // State for delete loading

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // --- Data Fetching ---

  // 1. Fetch User's Businesses for the dropdown
  useEffect(() => {
    if (!user?.uid) {
      setLoadingBusinesses(false);
      return;
    }
    const fetchBusinesses = async () => {
      setLoadingBusinesses(true);
      try {
        const businesses = await getBusinessesByOwnerId(user.uid);
        const verifiedBusinesses = businesses.filter(
          (b) => b.status === BusinessStatus.VERIFIED
            );
          setUserBusinesses(verifiedBusinesses);
      } catch (error) {
        console.error('Error fetching user businesses:', error);
        toast.error('Failed to load your businesses.');
      } finally {
        setLoadingBusinesses(false);
      }
    };
    fetchBusinesses();
  }, [user]);

  // 2. Fetch All Products for the User
  useEffect(() => {
    if (!user?.uid) {
      setLoadingProducts(false);
      return;
    }
    const fetchProducts = async () => {
      setLoadingProducts(true);
      try {
        const products = await getProductsByUserId(user.uid);
        setAllProducts(products);
      } catch (error) {
        console.error('Error fetching user products:', error);
        toast.error('Failed to load your products.');
      } finally {
        setLoadingProducts(false);
      }
    };
    fetchProducts();
  }, [user]); // Re-fetch if user changes

  // --- Filtering Logic ---
  useEffect(() => {
    let productsToFilter = [...allProducts];
    const query = searchQuery.toLowerCase();

    // 1. Filter by Selected Business
    if (selectedBusinessId !== 'all') {
      productsToFilter = productsToFilter.filter(
        (p) => p.businessId === selectedBusinessId
      );
    }

    // 2. Filter by Search Query (Product Name, Category, Business Name)
    if (query) {
      productsToFilter = productsToFilter.filter((product) => {
        const categoryLabel = getBusinessCategoryLabel(
          product.category as BusinessCategory // Assuming product.category is BusinessCategory enum
        ).toLowerCase();

        return (
          product.name.toLowerCase().includes(query) ||
          categoryLabel.includes(query) ||
          product.businessName.toLowerCase().includes(query)
        );
      });
    }

    setFilteredProducts(productsToFilter);
  }, [allProducts, selectedBusinessId, searchQuery]);


  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setOpenMenuId(null);
      }
    };

    if (openMenuId) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openMenuId]);

  // --- Actions ---
  const handleView = (productId: string) => {
    // Navigate to public product page
    // Example: navigate(`/product/${productId}`);
    toast('View functionality not yet implemented.', { icon: '🚧' });
  }

  const handleEdit = (productId: string) => {
    // Navigate to edit page or open edit modal
    // Example: navigate(`/manage/edit-product/${productId}`);
    toast('Edit functionality not yet implemented.', { icon: '🚧' });
  };

  const handleDelete = async (productId: string) => {
    if (!user?.uid) return;
    // Optional: Add a confirmation dialog here
    if (!window.confirm('Are you sure you want to delete this product? This cannot be undone.')) {
      setOpenMenuId(null); 
      return;
    }

    setDeletingProductId(productId); // Show loading state for the specific product
    setOpenMenuId(null);
    try {
      await deleteProduct(productId, user.uid);
      toast.success('Product deleted successfully!');
      // Refetch products or filter locally
      setAllProducts((prev) => prev.filter((p) => p.id !== productId));
    } catch (error: any) {
      console.error('Error deleting product:', error);
      toast.error(`Failed to delete product: ${error.message}`);
    } finally {
      setDeletingProductId(null);
    }
  };


  // --- Render Functions ---

  const renderProductList = () => {
     const isLoading = loadingBusinesses || loadingProducts;

    if (isLoading) {
      return (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-gray-500 text-sm">Loading products...</p>
          </div>
        </div>
      );
    }

    if (allProducts.length === 0 && !isLoading) {
        return (
          <div className="py-20 text-center">
            <Package className="mx-auto text-gray-400 mb-3" size={48} />
            <p className="text-gray-500 mb-4">You haven't added any products yet.</p>
            <Link
              to="/manage/create-product" // Adjust link as needed
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              <Plus size={18} />
              Add Your First Product
            </Link>
          </div>
        );
      }

    if (filteredProducts.length === 0 && (selectedBusinessId !== 'all' || searchQuery)) {
      return (
        <div className="py-20 text-center">
          <Package className="mx-auto text-gray-400 mb-3" size={48} />
          <p className="text-gray-500">
            No products found matching your filters.
          </p>
        </div>
      );
    }

    const renderActionsMenu = (product: Product) => (
      <div className="relative">
        {deletingProductId === product.id ? (
          <div className="p-2">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-400"></div>
          </div>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setOpenMenuId(openMenuId === product.id ? null : product.id);
            }}
            className="p-2 text-gray-500 hover:text-gray-800 rounded-full hover:bg-gray-100"
          >
            <MoreVertical size={18} />
          </button>
        )}

        {openMenuId === product.id && (
          <div
            ref={menuRef}
            className="absolute right-0 top-full mt-1 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-20"
          >
            <button
              onClick={() => { handleView(product.id); setOpenMenuId(null); }}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              <Eye size={16} /> View
            </button>
            <button
              onClick={() => { handleEdit(product.id); setOpenMenuId(null); }}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              <Edit size={16} /> Edit
            </button>
            <button
              onClick={() => handleDelete(product.id)}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50"
            >
              <Trash2 size={16} /> Delete
            </button>
          </div>
        )}
      </div>
    );

    return (
      <>
        {/* Mobile/Tablet Card View (hidden on md screens and up) */}
        <div className="divide-y divide-gray-200 md:hidden">
          {filteredProducts.map((product) => (
            <div key={product.id} className="p-4 bg-white hover:bg-gray-50">
                <div className="flex items-start gap-3 mb-2">
                     {/* Image Placeholder/Actual Image */}
                      <div className="w-16 h-16 bg-gray-100 rounded-md flex items-center justify-center flex-shrink-0 overflow-hidden">
                       {product.images && product.images.length > 0 ? (
                            <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover"/>
                        ) : (
                             <Package className="text-gray-400" size={24} />
                        )}
                      </div>
                    {/* Product Info */}
                    <div className="flex-1">
                        <span className="font-medium text-gray-900 block">{product.name}</span>
                        <span className="text-sm text-gray-500 block">{product.businessName}</span>
                         <span className="text-xs text-gray-500 block mt-1">
                            {getBusinessCategoryLabel(product.category as BusinessCategory)}
                         </span>
                    </div>
                 </div>

                 {/* Price & Availability */}
                 <div className="text-sm text-gray-700 mb-3">
                    {product.price ? `₹${product.price}` : getPricingTypeLabel(product.pricingType)}
                    {product.pricingType !== PricingType.FIXED && product.price && (
                        <span className="text-xs text-gray-500 ml-1">({getPricingTypeLabel(product.pricingType)})</span>
                    )}
                    <span className={`ml-3 inline-block px-2 py-0.5 rounded text-xs font-medium ${product.isAvailable ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {product.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                 </div>

              {/* Actions */}
              <div className="flex-shrink-0 -mr-2">
                       {renderActionsMenu(product)}
                    </div>
            </div>
          ))}
        </div>

        {/* Desktop Table View (hidden below md screens) */}
        <div className="overflow-x-auto hidden md:block">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Product
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Business
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Availability
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Added
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredProducts.map((product) => (
                <tr
                  key={product.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                       {/* Image Thumbnail */}
                      <div className="w-10 h-10 bg-gray-100 rounded-md flex items-center justify-center flex-shrink-0 overflow-hidden">
                         {product.images && product.images.length > 0 ? (
                           <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover"/>
                        ) : (
                           <Package className="text-gray-400" size={20} />
                        )}
                      </div>
                      <span className="font-medium text-gray-900">{product.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {product.businessName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                     {getBusinessCategoryLabel(product.category as BusinessCategory)}
                  </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                     {product.price ? `₹${product.price}` : getPricingTypeLabel(product.pricingType)}
                      {product.pricingType !== PricingType.FIXED && product.price && (
                        <span className="text-xs text-gray-500 ml-1">({getPricingTypeLabel(product.pricingType)})</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        product.isAvailable
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {product.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {product.createdAt ? formatDistanceToNow(product.createdAt.toDate(), { addSuffix: true }) : 'N/A'}
                    </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                  <div className="flex justify-end">
                       {renderActionsMenu(product)}
                     </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  };


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">My Products</h1>
         {/* Button is part of the filter bar now */}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4 md:space-y-0 md:flex md:items-center md:justify-between gap-4">
        {/* Left Side: Dropdown & Search */}
        <div className="flex-1 flex flex-col md:flex-row gap-4">
            {/* Business Dropdown */}
            <div className="relative flex-shrink-0 w-full md:w-60">
                 <select
                    id="business-filter"
                    value={selectedBusinessId}
                    onChange={(e) => setSelectedBusinessId(e.target.value)}
                    className="w-full pl-3 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white text-sm"
                    disabled={loadingBusinesses || userBusinesses.length === 0}
                 >
                 <option value="all">All My Businesses</option>
                 {userBusinesses.map((business) => (
                    <option key={business.id} value={business.id}>
                        {business.businessName}
                    </option>
                 ))}
                 </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18}/>
            </div>
           {/* Search Input */}
            <div className="relative flex-1">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  size={20}
                />
                <input
                  type="text"
                  placeholder="Search by product, category, business..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>
        </div>

        {/* Right Side: Create Button */}
        <div className="flex-shrink-0">
             <Link
                to="/manage/create-product" // Adjust link as needed
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                <Plus size={18} />
                Create Product
              </Link>
        </div>
      </div>


      {/* Product List Container */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {renderProductList()}
      </div>

       {/* Add Modals for Edit/Delete Confirmation later if needed */}

    </div>
  );
};

export default ManageProducts;
