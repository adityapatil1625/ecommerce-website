import React from "react";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  icon: LucideIcon;
  iconColor: string;
  iconBgColor: string;
  value: number | string;
  valueColor?: string;
  label: string;
  labelColor?: string;
}

/**
 * Reusable StatCard component following AdminDashboard pattern
 * Icon and Number displayed in flex layout with label below
 */
const StatCard: React.FC<StatCardProps> = ({
  icon: Icon,
  iconColor,
  iconBgColor,
  value,
  valueColor = "text-gray-900",
  label,
  labelColor = "text-gray-600",
}) => {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
      <div className="flex items-center justify-between mb-2">
        <div
          className={`w-8 h-8 ${iconBgColor} rounded-lg flex items-center justify-center flex-shrink-0`}
        >
          <Icon className={`w-4 h-4 ${iconColor}`} />
        </div>
        <p className={`text-3xl font-bold ${valueColor}`}>{value}</p>
      </div>
      <p className={`text-xs ${labelColor}`}>{label}</p>
    </div>
  );
};

export default StatCard;
