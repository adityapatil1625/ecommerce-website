import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HiCheck, HiXMark, HiEye } from 'react-icons/hi2';
import { Listing, ListingStatus } from '@/types/marketplace';
import { getListingsByStatus, approveListing, rejectListing } from '@services/firebase/firestore';
import StatusBadge from '@components/admin/common/StatusBadge';
import toast from 'react-hot-toast';

const MarketplaceReview = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<ListingStatus>(
    (searchParams.get('status') as ListingStatus) || 'pending'
  );

  const filters: { label: string; value: ListingStatus }[] = [
    { label: 'Pending', value: 'pending' },
    { label: 'Approved', value: 'approved' },
    { label: 'Rejected', value: 'rejected' },
    { label: 'Sold', value: 'sold' },
  ];

  useEffect(() => {
    fetchListings();
  }, [activeFilter]);

  const fetchListings = async () => {
    setLoading(true);
    try {
      const data = await getListingsByStatus(activeFilter);
      setListings(data);
    } catch (error) {
      console.error('Error fetching listings:', error);
      toast.error('Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (status: ListingStatus) => {
    setActiveFilter(status);
    setSearchParams({ status });
  };

  const handleApprove = async (listingId: string) => {
    try {
      await approveListing(listingId);
      toast.success('Listing approved successfully');
      fetchListings();
    } catch (error) {
      console.error('Error approving listing:', error);
      toast.error('Failed to approve listing');
    }
  };

  const handleReject = async (listingId: string) => {
    if (!confirm('Are you sure you want to reject this listing?')) return;

    try {
      await rejectListing(listingId);
      toast.success('Listing rejected');
      fetchListings();
    } catch (error) {
      console.error('Error rejecting listing:', error);
      toast.error('Failed to reject listing');
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatPrice = (price: number | null) => {
    if (price === null) return 'Contact for price';
    return `₹${price.toLocaleString('en-IN')}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Marketplace Review</h1>
          <p className="text-gray-600 mt-1">Review and moderate marketplace listings</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-lg border border-gray-200 p-1 inline-flex gap-1">
        {filters.map((filter) => (
          <button
            key={filter.value}
            onClick={() => handleFilterChange(filter.value)}
            className={
              activeFilter === filter.value
                ? 'px-4 py-2 rounded-md text-sm font-medium transition-colors bg-blue-900 text-white hover:bg-blue-800 hover:text-white'
                : 'px-4 py-2 rounded-md text-sm font-medium transition-colors text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            }
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Listings Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading listings...</p>
          </div>
        ) : listings.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No {activeFilter} listings found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Listing
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Seller
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Price
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Created
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {listings.map((listing) => (
                  <tr key={listing.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="max-w-md">
                        <p className="font-medium text-gray-900 mb-1">{listing.title}</p>
                        <p className="text-sm text-gray-600 line-clamp-2">{listing.description}</p>
                        {listing.images && listing.images.length > 0 && (
                          <p className="text-xs text-gray-500 mt-1">📷 {listing.images.length} image(s)</p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{listing.sellerName}</p>
                        <p className="text-xs text-gray-500">{listing.sellerVillage}</p>
                        <p className="text-xs text-gray-500">{listing.sellerPhone}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 capitalize">
                        {listing.category.replace('-', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                      {formatPrice(listing.price)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(listing.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge status={listing.status} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex items-center gap-2">
                        {listing.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApprove(listing.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                              title="Approve"
                            >
                              <HiCheck className="text-lg" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleReject(listing.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                              title="Reject"
                            >
                              <HiXMark className="text-lg" />
                              Reject
                            </button>
                          </>
                        )}
                        <button
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
                          title="View Details"
                        >
                          <HiEye className="text-lg" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default MarketplaceReview;
