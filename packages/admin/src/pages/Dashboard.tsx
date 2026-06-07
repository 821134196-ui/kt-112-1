import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

interface Stats {
  totalUsers: number;
  totalPhotographers: number;
  totalBookings: number;
  completedBookings: number;
  totalRevenue: number;
  pendingReviews: number;
  totalPhotos: number;
  pendingPhotos: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res: any = await api.get('/admin/stats');
        setStats(res.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading || !stats) {
    return <div className="flex items-center justify-center h-96">加载中...</div>;
  }

  const statCards = [
    { label: '客户总数', value: stats.totalUsers, icon: '👥', color: 'bg-blue-50 text-blue-600' },
    { label: '摄影师数', value: stats.totalPhotographers, icon: '📸', color: 'bg-purple-50 text-purple-600' },
    { label: '总预约数', value: stats.totalBookings, icon: '📋', color: 'bg-green-50 text-green-600' },
    { label: '已完成', value: stats.completedBookings, icon: '✅', color: 'bg-emerald-50 text-emerald-600' },
    { label: '总收入', value: `¥${Math.round(stats.totalRevenue).toLocaleString()}`, icon: '💰', color: 'bg-yellow-50 text-yellow-600' },
    { label: '照片总数', value: stats.totalPhotos, icon: '🖼️', color: 'bg-pink-50 text-pink-600' },
    { label: '待精修', value: stats.pendingPhotos, icon: '⏳', color: 'bg-orange-50 text-orange-600' },
    { label: '待回复评价', value: stats.pendingReviews, icon: '💬', color: 'bg-red-50 text-red-600' },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">数据概览</h1>
        <p className="text-gray-500 mt-1">工作室运营核心指标</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card, idx) => (
          <div key={idx} className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{card.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${card.color} bg-opacity-50`}>
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">快捷操作</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { to: '/schedule', label: '排期管理', icon: '📅' },
              { to: '/bookings', label: '预约订单', icon: '📋' },
              { to: '/photos', label: '客片管理', icon: '🖼️' },
              { to: '/reports', label: '销售报表', icon: '📈' },
            ].map((item) => (
              <Link
              key={item.to}
              to={item.to}
              className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors flex items-center"
            >
              <span className="text-2xl mr-3">{item.icon}</span>
              <span className="text-gray-700 font-medium">{item.label}</span>
            </Link>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">系统提示</h3>
          <ul className="space-y-3">
            <li className="flex items-start p-3 bg-yellow-50 rounded-lg">
              <span className="text-lg mr-3">⏰</span>
              <div>
                <p className="text-sm text-gray-700">有 {stats.pendingPhotos} 张照片等待精修</p>
                <p className="text-xs text-gray-500">请及时处理以保证交付时效</p>
              </div>
            </li>
            <li className="flex items-start p-3 bg-blue-50 rounded-lg">
              <span className="text-lg mr-3">💬</span>
              <div>
                <p className="text-sm text-gray-700">有 {stats.pendingReviews} 条客户评价待回复</p>
                <p className="text-xs text-gray-500">及时回复有助于提升口碑</p>
              </div>
            </li>
            <li className="flex items-start p-3 bg-green-50 rounded-lg">
              <span className="text-lg mr-3">📊</span>
              <div>
                <p className="text-sm text-gray-700">本月已完成 {stats.completedBookings} 单</p>
                <p className="text-xs text-gray-500">较上月增长良好</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
