import { Calendar, Megaphone } from 'lucide-react';

type FeedFilter = 'all' | 'post' | 'event' | 'announcement';

interface FilterChipsProps {
  activeFilter: FeedFilter;
  onFilterChange: (filter: FeedFilter) => void;
}

const FilterChips = ({ activeFilter, onFilterChange }: FilterChipsProps) => {
  const filterItems: { label: string; value: FeedFilter; icon?: typeof Calendar; showIcon?: boolean }[] = [
    { label: 'All', value: 'all', showIcon: false },
    { label: 'Posts', value: 'post', showIcon: false },
    { label: 'Events', value: 'event', icon: Calendar, showIcon: true },
    { label: 'Announcements', value: 'announcement', icon: Megaphone, showIcon: true },
  ];

  return (
    <div className="flex gap-2 flex-wrap mb-6">
      {filterItems.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            onClick={() => onFilterChange(item.value)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full font-medium text-sm whitespace-nowrap transition-all ${
              activeFilter === item.value
                ? 'bg-blue-900 text-white shadow-md'
                : 'bg-white text-gray-600 border border-gray-300 hover:border-blue-900 hover:text-blue-900'
            }`}
          >
            {item.showIcon && Icon && <Icon className="w-4 h-4" />}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default FilterChips;
