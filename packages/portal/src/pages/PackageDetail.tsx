import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';

interface Addon {
  id: number;
  name: string;
  description: string;
  price: number;
}

interface PackageDetailData {
  id: number;
  name: string;
  category: string;
  description: string;
  basePrice: number;
  durationHours: number;
  includedPhotos: number;
  coverImage: string;
  sampleImages: string[];
  depositRate: number;
  addons: Addon[];
}

export default function PackageDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [pkg, setPkg] = useState<PackageDetailData | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<number[]>([]);

  useEffect(() => {
    const load = async () => {
      const res: any = await api.get(`/packages/${id}`);
      setPkg(res.data);
    };
    load();
  }, [id]);

  if (!pkg) return <div className="max-w-7xl mx-auto p-10">加载中...</div>;

  const toggleAddon = (addonId: number) => {
    setSelectedAddons((prev) =>
      prev.includes(addonId) ? prev.filter((i) => i !== addonId) : [...prev, addonId]
    );
  };

  const addonsTotal = pkg.addons
    .filter((a) => selectedAddons.includes(a.id))
    .reduce((sum, a) => sum + a.price, 0);
  const total = pkg.basePrice + addonsTotal;
  const deposit = Math.round(total * pkg.depositRate);

  const handleBook = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    navigate(`/booking/${pkg.id}`, { state: { selectedAddons } });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link to="/packages" className="text-sm text-gray-500 hover:text-brand-600 inline-flex items-center mb-6">
        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        返回套餐列表
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2">
          <div className="rounded-xl overflow-hidden mb-6">
            <img src={pkg.coverImage} alt={pkg.name} className="w-full aspect-[16/9] object-cover" />
          </div>

          {pkg.sampleImages.length > 0 && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">样片展示</h3>
              <div className="grid grid-cols-3 gap-3">
                {pkg.sampleImages.map((img, idx) => (
                  <img key={idx} src={img} alt="" className="w-full aspect-square object-cover rounded-lg" />
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xs px-3 py-1 bg-brand-50 text-brand-700 rounded-full">
                {pkg.category}
              </span>
              <span className="text-xs px-3 py-1 bg-gray-100 text-gray-700 rounded-full">
                {pkg.durationHours} 小时
              </span>
              <span className="text-xs px-3 py-1 bg-gray-100 text-gray-700 rounded-full">
                精修 {pkg.includedPhotos} 张
              </span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">{pkg.name}</h1>
            <p className="text-gray-600 leading-relaxed whitespace-pre-line">{pkg.description}</p>
          </div>

          {pkg.addons.length > 0 && (
            <div className="bg-white rounded-xl p-6 shadow-sm mt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">可选加购项</h3>
              <div className="space-y-3">
                {pkg.addons.map((addon) => (
                  <label
                    key={addon.id}
                    className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedAddons.includes(addon.id)
                        ? 'border-brand-500 bg-brand-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedAddons.includes(addon.id)}
                      onChange={() => toggleAddon(addon.id)}
                      className="w-4 h-4 text-brand-600 rounded"
                    />
                    <div className="ml-3 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-900">{addon.name}</span>
                        <span className="text-brand-600 font-semibold">+¥{addon.price}</span>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">{addon.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl p-6 shadow-sm sticky top-24">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">价格明细</h3>
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">套餐基础价</span>
                <span className="text-gray-900">¥{pkg.basePrice}</span>
              </div>
              {selectedAddons.length > 0 &&
                pkg.addons
                  .filter((a) => selectedAddons.includes(a.id))
                  .map((a) => (
                    <div key={a.id} className="flex justify-between text-sm">
                      <span className="text-gray-600">{a.name}</span>
                      <span className="text-gray-900">+¥{a.price}</span>
                    </div>
                  ))}
              <div className="border-t pt-3 mt-3">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-900">总计</span>
                  <span className="text-2xl font-bold text-brand-600">¥{total}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  需预付定金 ¥{deposit}（{Math.round(pkg.depositRate * 100)}%）
                </p>
              </div>
            </div>
            <button
              onClick={handleBook}
              className="w-full py-3 bg-brand-600 text-white font-semibold rounded-lg hover:bg-brand-700 transition-colors"
            >
              {user ? '立即预约' : '登录后预约'}
            </button>
            <p className="text-xs text-gray-400 text-center mt-3">支付定金后锁定档期</p>
          </div>
        </div>
      </div>
    </div>
  );
}
