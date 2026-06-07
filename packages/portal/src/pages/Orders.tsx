import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import api from '../api';

interface Order {
  id: number;
  bookingId: number;
  totalAmount: number;
  depositAmount: number;
  balanceAmount: number;
  status: string;
  packageName: string;
  slot: { date: string; startTime: string; endTime: string };
  createdAt: string;
}

const statusMap: Record<string, { label: string; color: string }> = {
  awaiting_deposit: { label: '待付定金', color: 'bg-yellow-100 text-yellow-800' },
  deposit_paid: { label: '定金已付', color: 'bg-blue-100 text-blue-800' },
  awaiting_balance: { label: '待付尾款', color: 'bg-orange-100 text-orange-800' },
  paid: { label: '已付清', color: 'bg-green-100 text-green-800' },
  refunded: { label: '已退款', color: 'bg-gray-100 text-gray-800' },
  cancelled: { label: '已取消', color: 'bg-red-100 text-red-800' },
};

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res: any = await api.get('/orders/mine');
        setOrders(res.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="max-w-5xl mx-auto p-10">加载中...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">我的订单</h1>

      {orders.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl">
          <div className="text-gray-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-gray-500 mb-6">暂无订单</p>
          <Link
            to="/packages"
            className="px-6 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition-colors"
          >
            浏览套餐
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{order.packageName}</h3>
                    <span
                      className={`text-xs px-3 py-1 rounded-full ${
                        statusMap[order.status]?.color || 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {statusMap[order.status]?.label || order.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">
                    订单号：#{order.id} · 下单于 {dayjs(order.createdAt).format('YYYY-MM-DD HH:mm')}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-brand-600">¥{order.totalAmount}</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-gray-100">
                <div className="flex items-center gap-6 text-sm text-gray-600">
                  <div className="flex items-center">
                    <svg className="w-4 h-4 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {order.slot.date}
                  </div>
                  <div className="flex items-center">
                    <svg className="w-4 h-4 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {order.slot.startTime} - {order.slot.endTime}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Link
                    to={`/orders/${order.id}`}
                    className="px-4 py-2 text-sm font-medium text-brand-600 border border-brand-600 rounded-lg hover:bg-brand-50 transition-colors"
                  >
                    查看详情
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
