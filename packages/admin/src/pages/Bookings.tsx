import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import api from '../api';

interface Booking {
  id: number;
  customerId: number;
  photographerId: number;
  packageId: number;
  slotId: number;
  addonIds: number[];
  status: string;
  totalAmount: number;
  notes?: string;
  questionnaire?: any;
  contractSigned: boolean;
  createdAt: string;
}

const statusMap: Record<string, { label: string; color: string }> = {
  pending: { label: '待确认', color: 'bg-yellow-100 text-yellow-800' },
  confirmed: { label: '已确认', color: 'bg-blue-100 text-blue-800' },
  in_progress: { label: '进行中', color: 'bg-purple-100 text-purple-800' },
  completed: { label: '已完成', color: 'bg-green-100 text-green-800' },
  cancelled: { label: '已取消', color: 'bg-gray-100 text-gray-800' },
};

export default function Bookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res: any = await api.get('/bookings');
        setBookings(res.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);

  const updateStatus = async (id: number, status: string) => {
    try {
      await api.put(`/bookings/${id}/status`, { status });
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
    } catch (e) {
      alert('更新失败');
    }
  };

  const filters = [
    { key: 'all', label: '全部' },
    { key: 'pending', label: '待确认' },
    { key: 'confirmed', label: '已确认' },
    { key: 'in_progress', label: '进行中' },
    { key: 'completed', label: '已完成' },
    { key: 'cancelled', label: '已取消' },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">预约订单</h1>
        <p className="text-gray-500 mt-1">管理所有拍摄预约</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === f.key
                ? 'bg-brand-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-gray-500">加载中...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-gray-500">暂无订单</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filtered.map((booking) => (
              <div key={booking.id} className="p-6 hover:bg-gray-50">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-lg font-semibold text-gray-900">订单 #{booking.id}</span>
                      <span className={`text-xs px-3 py-1 rounded-full ${statusMap[booking.status]?.color}`}>
                        {statusMap[booking.status]?.label}
                      </span>
                      {booking.contractSigned ? (
                        <span className="text-xs px-3 py-1 bg-green-50 text-green-700 rounded-full">合同已签</span>
                      ) : (
                        <span className="text-xs px-3 py-1 bg-red-50 text-red-700 rounded-full">待签合同</span>
                      )}
                    </div>
                    <div className="text-sm text-gray-500">
                      下单于 {dayjs(booking.createdAt).format('YYYY-MM-DD HH:mm')} · 金额 ¥{booking.totalAmount}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {booking.status === 'pending' && (
                      <button
                        onClick={() => updateStatus(booking.id, 'confirmed')}
                        className="px-4 py-2 text-sm bg-brand-600 text-white rounded-lg hover:bg-brand-700"
                      >
                        确认预约
                      </button>
                    )}
                    {booking.status === 'confirmed' && (
                      <button
                        onClick={() => updateStatus(booking.id, 'in_progress')}
                        className="px-4 py-2 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                      >
                        开始拍摄
                      </button>
                    )}
                    {booking.status === 'in_progress' && (
                      <button
                        onClick={() => updateStatus(booking.id, 'completed')}
                        className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
                      >
                        完成拍摄
                      </button>
                    )}
                    {!['completed', 'cancelled'].includes(booking.status) && (
                      <button
                        onClick={() => {
                          if (confirm('确定取消此预约？')) updateStatus(booking.id, 'cancelled');
                        }}
                        className="px-4 py-2 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
                      >
                        取消
                      </button>
                    )}
                  </div>
                </div>
                {booking.notes && (
                  <div className="mt-2 text-sm text-gray-600">备注：{booking.notes}</div>
                )}
                {booking.questionnaire && Object.keys(booking.questionnaire).length > 0 && (
                  <div className="mt-3 p-4 bg-gray-50 rounded-lg">
                    <div className="text-xs text-gray-500 mb-2 font-medium">客户需求问卷：</div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      {Object.entries(booking.questionnaire).map(([key, value]) => (
                        <div key={key}>
                          <span className="text-gray-500">{key}：</span>
                          <span className="text-gray-700">{String(value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
