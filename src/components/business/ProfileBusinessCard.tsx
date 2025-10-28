import React from 'react';
import { Business } from '@/types/business';
import { getBusinessCategoryLabel, getBusinessStatusColor } from '@/types/enums';
import { Store, MapPin, Phone, MessageSquare, Fingerprint } from 'lucide-react';

interface ProfileBusinessCardProps {
  business: Business;
  onClick: () => void;
}

export const ProfileBusinessCard: React.FC<ProfileBusinessCardProps> = ({ business, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="block w-full text-left bg-white rounded-lg border border-gray-300 shadow overflow-hidden group hover:shadow-lg hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 transition-all duration-200"
    >
      <div className="p-4 sm:p-5">
        {/* --- Top Row (Icon, Name/Cats, Status) --- */}
        <div className="flex items-start justify-between gap-3 mb-3">
          {/* Left: Icon */}
          <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
            <Store className="text-blue-700" size={20} />
          </div>

          {/* Middle: Name & Categories */}
          <div className="flex-1 min-w-0">
            {/* Business Name */}
            <h4 className="font-bold text-gray-800 text-base sm:text-lg group-hover:text-blue-700 transition-colors truncate">
              {business.businessName}
            </h4>
            {/* Categories */}
            <div className="mt-1 flex flex-wrap gap-1.5">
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
               {business.approvedCategories.length === 0 && business.pendingCategories.length === 0 && (
                  <span className="text-gray-400 text-[10px] sm:text-xs italic">No categories</span>
              )}
            </div>
          </div>

          {/* Right: Status Badge */}
          <span className={`mt-1 flex-shrink-0 px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold capitalize ${getBusinessStatusColor(business.status)}`}
          >
            {business.status.replace('_', ' ')}
          </span>
        </div>
        {/* --- End Top Row --- */}

        {/* --- Address --- */}
        {/* Removed p-2, border, rounded-md, bg-gray-50 */}
        <div className="flex items-start gap-2 mb-2 text-xs sm:text-sm text-gray-600">
          <MapPin className="w-4 h-4 mt-0.5 text-gray-400 flex-shrink-0" />
          <p>
            {business.address.street}, {business.address.area}, {business.address.city}, {business.address.state} - {business.address.pincode}
          </p>
        </div>

        {/* --- Contact Info (Stacked) --- */}
        {/* Removed p-2, border, rounded-md, bg-gray-50 */}
        <div className="space-y-1.5 mb-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 text-gray-700">
            <Phone className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
            <span>{business.contact.phone}</span>
          </div>
          <div className="flex items-center gap-2 text-gray-700">
            <MessageSquare className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
            <span>{business.contact.whatsapp} (WhatsApp)</span>
          </div>
        </div>

        {/* --- Aadhar --- */}
        {/* Removed p-2, border, rounded-md, bg-gray-50 */}
        <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-700">
            <Fingerprint className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
            <span>Aadhar: {business.ownerAadhar.number}</span>
        </div>

      </div>

      {/* --- Footer Link --- */}
      <div className="bg-gray-50 group-hover:bg-blue-50 transition-colors px-4 sm:px-5 py-2 text-center border-t border-gray-200">
        <span className="text-blue-600 group-hover:text-blue-800 font-semibold text-xs sm:text-sm transition-colors">
          Manage Business
        </span>
      </div>
    </button>
  );
};