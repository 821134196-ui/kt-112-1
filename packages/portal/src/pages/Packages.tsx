import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

interface Package {
  id: number;
  name: string;
  category: string;
  description: string;
  basePrice: number;
  durationHours: number;
  includedPhotos: number;
  coverImage: string;
  depositRate: number;
}

export default function Packages() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [filter, setFilter] = useState('全部');

  useEffect(() => {
    const load = async () => {
      const res: any = await api.get('/packages');
      setPackages(res.data);
    };
    load();
  }, []);

  const categories = ['全部', ...Array.from(new Set(packages.map((p) => p.category)))];
  const filtered = filter === '全部' ? packages : packages.filter((p) => p.category === filter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">拍摄套餐</h1>
        <p className="text-gray-600">选择适合您的拍摄套餐</p>
      </div>

      <div className="flex flex-wrap gap-3 mb-8">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              filter === cat
                ? 'bg-brand-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((pkg) => (
          <Link
            key={pkg.id}
            to={`/packages/${pkg.id}`}
            className="group bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-lg transition-all"
          >
            <div className="aspect-[4/3] overflow-hidden">
              <img
                src={pkg.coverImage}
                alt={pkg.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs px-3 py-1 bg-brand-50 text-brand-700 rounded-full">
                  {pkg.category}
                </span>
                <span className="text-sm text-gray-500">{pkg.durationHours} 小时</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">{pkg.name}</h3>
              <p className="text-sm text-gray-500 mb-4 line-clamp-2">{pkg.description}</p>
              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div>
                  <span className="text-2xl font-bold text-brand-600">¥{pkg.basePrice}</span>
                  <span className="text-sm text-gray-400 ml-1">起</span>
                </div>
                <span className="text-sm text-brand-600 group-hover:translate-x-1 transition-transform inline-flex items-center">
                  查看详情
                  <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
