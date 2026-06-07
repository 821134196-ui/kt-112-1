import { useEffect, useState } from 'react';
import api from '../api';

interface SalesReport {
  period: string;
  totalRevenue: number;
  totalBookings: number;
  averageOrderValue: number;
  byPackage: { name: string; count: number; revenue: number }[];
  byPhotographer: { name: string; count: number; revenue: number }[];
}

export default function Reports() {
  const [period, setPeriod] = useState<'week' | 'month'>('month');
  const [report, setReport] = useState<SalesReport | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = async () => {
    setLoading(true);
    try {
      const res: any = await api.get(`/admin/reports/sales?period=${period}`);
      setReport(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [period]);

  if (loading || !report) {
    return <div className="flex items-center justify-center h-96">加载中...</div>;
  }

  const maxPkgRevenue = Math.max(...report.byPackage.map((p) => p.revenue), 1);
  const maxPhotoRevenue = Math.max(...report.byPhotographer.map((p) => p.revenue), 1);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">销售报表</h1>
          <p className="text-gray-500 mt-1">工作室销售数据分析</p>
        </div>
        <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setPeriod('week')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              period === 'week' ? 'bg-white text-brand-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            近一周
          </button>
          <button
            onClick={() => setPeriod('month')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              period === 'month' ? 'bg-white text-brand-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            近一月
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-brand-500 to-brand-700 rounded-xl p-6 text-white">
          <p className="text-sm text-brand-100">总营收</p>
          <p className="text-3xl font-bold mt-2">¥{Math.round(report.totalRevenue).toLocaleString()}</p>
          <p className="text-xs text-brand-200 mt-2">{period === 'week' ? '近7天' : '近30天'}</p>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500">订单总数</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{report.totalBookings}</p>
          <p className="text-xs text-gray-400 mt-2">笔有效订单</p>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500">客单价</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">
            ¥{Math.round(report.averageOrderValue).toLocaleString()}
          </p>
          <p className="text-xs text-gray-400 mt-2">平均每单金额</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">按套餐分析</h3>
          {report.byPackage.length === 0 ? (
            <p className="text-center text-gray-500 py-10">暂无数据</p>
          ) : (
            <div className="space-y-4">
              {report.byPackage.map((pkg, idx) => (
                <div key={idx}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">{pkg.name}</span>
                    <span className="text-sm text-gray-500">
                      ¥{Math.round(pkg.revenue).toLocaleString()} · {pkg.count}单
                    </span>
                  </div>
                  <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-brand-400 to-brand-600 rounded-full transition-all"
                      style={{ width: `${(pkg.revenue / maxPkgRevenue) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">按摄影师分析</h3>
          {report.byPhotographer.length === 0 ? (
            <p className="text-center text-gray-500 py-10">暂无数据</p>
          ) : (
            <div className="space-y-4">
              {report.byPhotographer.map((p, idx) => (
                <div key={idx}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">{p.name}</span>
                    <span className="text-sm text-gray-500">
                      ¥{Math.round(p.revenue).toLocaleString()} · {p.count}单
                    </span>
                  </div>
                  <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-400 to-purple-600 rounded-full transition-all"
                      style={{ width: `${(p.revenue / maxPhotoRevenue) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
