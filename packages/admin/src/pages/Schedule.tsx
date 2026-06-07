import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import api from '../api';

interface ScheduleItem {
  id: number;
  date: string;
  time: string;
  customerName: string;
  packageName: string;
  photographerName: string;
  status: string;
}

const statusMap: Record<string, { label: string; color: string }> = {
  pending: { label: '待确认', color: 'bg-yellow-100 text-yellow-800' },
  confirmed: { label: '已确认', color: 'bg-blue-100 text-blue-800' },
  in_progress: { label: '进行中', color: 'bg-purple-100 text-purple-800' },
  completed: { label: '已完成', color: 'bg-green-100 text-green-800' },
  cancelled: { label: '已取消', color: 'bg-gray-100 text-gray-800' },
};

export default function Schedule() {
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadSchedule = async () => {
    setLoading(true);
    try {
      const res: any = await api.get(`/admin/schedule?date=${date}`);
      setSchedule(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchedule();
  }, [date]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">排期管理</h1>
          <p className="text-gray-500 mt-1">查看和管理拍摄排期</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
          />
          <button
            onClick={() => setDate(dayjs().format('YYYY-MM-DD'))}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            今天
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-gray-500">加载中...</div>
        ) : schedule.length === 0 ? (
          <div className="p-10 text-center">
            <div className="text-4xl mb-3">📅</div>
            <p className="text-gray-500">当日暂无排期</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">时间</th>
                  <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">客户</th>
                  <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">套餐</th>
                  <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">摄影师</th>
                  <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {schedule.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{item.date}</div>
                      <div className="text-sm text-gray-500">{item.time}</div>
                    </td>
                    <td className="px-6 py-4 text-gray-900">{item.customerName}</td>
                    <td className="px-6 py-4 text-gray-900">{item.packageName}</td>
                    <td className="px-6 py-4 text-gray-900">{item.photographerName}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-xs px-3 py-1 rounded-full font-medium ${
                          statusMap[item.status]?.color || 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {statusMap[item.status]?.label || item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
