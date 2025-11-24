import { TrendingUp } from 'lucide-react';

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
}

interface CategorySidebarProps {
  categories: Category[];
  selectedCategory: string | null;
  onSelectCategory: (categoryId: string | null) => void;
}

export function CategorySidebar({ categories, selectedCategory, onSelectCategory }: CategorySidebarProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sticky top-24">
      <h3 className="font-bold text-gray-900 mb-4 flex items-center space-x-2">
        <TrendingUp className="w-5 h-5" />
        <span>討論區分類</span>
      </h3>

      <div className="space-y-1">
        <button
          onClick={() => onSelectCategory(null)}
          className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
            selectedCategory === null
              ? 'bg-blue-50 text-blue-700 font-semibold'
              : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          全部文章
        </button>

        {categories.map((category) => (
          <button
            key={category.id}
            onClick={() => onSelectCategory(category.id)}
            className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
              selectedCategory === category.id
                ? 'bg-blue-50 text-blue-700 font-semibold'
                : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            <div className="font-medium">{category.name}</div>
            <div className="text-xs text-gray-500 mt-1">{category.description}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
