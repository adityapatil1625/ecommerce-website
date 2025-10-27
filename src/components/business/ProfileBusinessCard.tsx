import React from 'react'; // Needed for React.FC
import { Business} from '@/types/business';
import {  getBusinessCategoryLabel, getBusinessStatusColor } from '@/types/enums';
import { Store } from 'lucide-react';

interface ProfileBusinessCardProps {
    business: Business;
    onClick: () => void;
  }
  
  export const ProfileBusinessCard: React.FC<ProfileBusinessCardProps> = ({ business, onClick }) => {
    return (
      <button
      onClick={onClick}
      className="relative block w-full text-left bg-white rounded-lg border border-gray-300 shadow overflow-hidden group hover:shadow-lg hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 transition-all duration-200"
    >
      <div className="p-4 sm:p-5">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <Store className="text-blue-700" size={20} />
          </div>
          <h4 className="font-bold text-gray-800 text-base sm:text-lg group-hover:text-blue-700 transition-colors truncate">
            {business.businessName}
          </h4>
        </div>
        <p className="text-xs sm:text-sm text-gray-600 mb-1 line-clamp-1">
          {business.address.street}, {business.address.area}
        </p>
        <p className="text-xs sm:text-sm text-gray-500 line-clamp-1">
          {business.address.city}, {business.address.state} - {business.address.pincode}
        </p>

        {/* Status Badge - Top Right */}
        <span className={`absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold capitalize ${getBusinessStatusColor(business.status)}`}
        >
          {business.status.replace('_', ' ')}
        </span>

        {/* Categories */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {business.approvedCategories.map(cat => (
             <span key={cat} className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-[10px] sm:text-xs font-medium">
               {getBusinessCategoryLabel(cat)}
             </span>
          ))}
          {business.pendingCategories.map(cat => (
             <span key={cat.id} className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded text-[10px] sm:text-xs font-medium">
               {getBusinessCategoryLabel(cat.category)} (Pending)
             </span>
          ))}
        </div>
      </div>

      {/* Footer link
      <div className="bg-gray-100 group-hover:bg-blue-50 transition-colors px-4 sm:px-5 py-2 text-center border-t border-gray-200">
        <span className="text-blue-600 group-hover:text-blue-800 font-semibold text-xs sm:text-sm transition-colors">
          Go to Dashboard &rarr;
        </span>
      </div> */}
    </button>
    );
  };