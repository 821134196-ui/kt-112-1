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

interface Photographer {
  id: number;
  specialty: string;
  bio: string;
  rating: number;
  user: { name: string; avatarUrl: string };
}

export default function Home() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [photographers, setPhotographers] = useState<Photographer[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [pkgRes, photoRes]: any = await Promise.all([
          api.get('/packages'),
          api.get('/auth/photographers'),
        ]);
        setPackages(pkgRes.data.slice(0, 4));
        setPhotographers(photoRes.data);
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, []);

  return (
    <div>
      <section className="relative h-[600px] bg-gradient-to-br from-gray-900 via-gray-800 to-brand-900 overflow-hidden">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'url(https://images.unsplash.com/photo-1554048612-b6a482bc67e5?w=1920)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center">
          <div className="max-w-2xl">
            <h1 className="text-5xl md:text-6xl font-bold text-white leading-tight mb-6">
              用镜头
              <br />
              <span className="text-brand-400">定格珍贵瞬间</span>
            </h1>
            <p className="text-xl text-gray-300 mb-8">
              专业摄影团队，为您提供人像、婚礼、商业、家庭等全方位摄影服务
            </p>
            <div className="flex space-x-4">
              <Link
                to="/packages"
                className="px-8 py-3 bg-brand-600 text-white font-semibold rounded-lg hover:bg-brand-700 transition-colors"
              >
                浏览套餐
              </Link>
              <a
                href="#photographers"
                className="px-8 py-3 border border-white/30 text-white font-semibold rounded-lg hover:bg-white/10 transition-colors"
              >
                认识摄影师
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">热门拍摄套餐</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              精心设计的拍摄套餐，满足您的各种需求
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {packages.map((pkg) => (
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
                <div className="p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs px-2 py-1 bg-brand-50 text-brand-700 rounded-full">
                      {pkg.category}
                    </span>
                    <span className="text-sm text-gray-500">{pkg.durationHours}小时</span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{pkg.name}</h3>
                  <p className="text-sm text-gray-500 mb-3 line-clamp-2">{pkg.description}</p>
                  <div className="flex items-end justify-between">
                    <div>
                      <span className="text-2xl font-bold text-brand-600">¥{pkg.basePrice}</span>
                      <span className="text-sm text-gray-400 ml-1">起</span>
                    </div>
                    <span className="text-xs text-gray-400">精修{pkg.includedPhotos}张</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <div className="text-center mt-10">
            <Link
              to="/packages"
              className="inline-flex items-center text-brand-600 font-medium hover:text-brand-700"
            >
              查看全部套餐
              <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      <section id="photographers" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">专业摄影师团队</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">平均从业8年以上，经验丰富，技艺精湛</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {photographers.map((p) => (
              <div key={p.id} className="bg-white rounded-xl p-6 shadow-sm">
                <div className="flex items-center mb-4">
                  <img
                    src={p.user.avatarUrl}
                    alt={p.user.name}
                    className="w-16 h-16 rounded-full object-cover mr-4"
                  />
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{p.user.name}</h3>
                    <p className="text-sm text-brand-600">{p.specialty}</p>
                    <div className="flex items-center mt-1">
                      {[...Array(5)].map((_, i) => (
                        <svg
                          key={i}
                          className={`w-4 h-4 ${i < Math.floor(p.rating) ? 'text-yellow-400' : 'text-gray-300'}`}
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      ))}
                      <span className="text-sm text-gray-500 ml-1">{p.rating}</span>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed">{p.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
