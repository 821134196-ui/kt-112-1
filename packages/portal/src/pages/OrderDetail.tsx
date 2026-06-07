import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import dayjs from 'dayjs';
import api from '../api';

interface Payment {
  id: number;
  type: string;
  amount: number;
  method: string;
  transactionId?: string;
  success: boolean;
  createdAt: string;
}

interface OrderDetail {
  id: number;
  bookingId: number;
  totalAmount: number;
  depositAmount: number;
  balanceAmount: number;
  status: string;
  packageName: string;
  booking: { status: string; contractSigned: boolean; notes?: string; questionnaire?: any };
  slot: { date: string; startTime: string; endTime: string };
  payments: Payment[];
}

const statusMap: Record<string, { label: string; color: string }> = {
  awaiting_deposit: { label: '待付定金', color: 'bg-yellow-100 text-yellow-800' },
  deposit_paid: { label: '定金已付', color: 'bg-blue-100 text-blue-800' },
  awaiting_balance: { label: '待付尾款', color: 'bg-orange-100 text-orange-800' },
  paid: { label: '已付清', color: 'bg-green-100 text-green-800' },
  refunded: { label: '已退款', color: 'bg-gray-100 text-gray-800' },
  cancelled: { label: '已取消', color: 'bg-red-100 text-red-800' },
};

const progressSteps = [
  { key: 'booked', label: '下单成功', minStatus: 'pending' },
  { key: 'confirmed', label: '商家已确认', minStatus: 'confirmed' },
  { key: 'in_progress', label: '拍摄进行中', minStatus: 'in_progress' },
  { key: 'completed', label: '已完成', minStatus: 'completed' },
];

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [progress, setProgress] = useState<any>(null);
  const [showPay, setShowPay] = useState<'deposit' | 'balance' | null>(null);
  const [cardNumber, setCardNumber] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [orderRes, progressRes]: any = await Promise.all([
          api.get(`/orders/${id}`),
          api.get(`/portal/progress/${id}`),
        ]);
        setOrder(orderRes.data);
        setProgress(progressRes.data);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, [id]);

  const handlePay = async (type: 'deposit' | 'balance') => {
    if (!cardNumber) return;
    setLoading(true);
    try {
      const res: any = await api.post('/orders/pay', {
        orderId: Number(id),
        type,
        amount: type === 'deposit' ? order!.depositAmount : order!.balanceAmount,
        cardNumber,
      });
      setOrder({ ...order!, status: res.data.order.status });
      setShowPay(null);
      setCardNumber('');
    } catch (err: any) {
      alert(typeof err === 'string' ? err : '支付失败');
    } finally {
      setLoading(false);
    }
  };

  if (!order) return <div className="max-w-5xl mx-auto p-10">加载中...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link to="/orders" className="text-sm text-gray-500 hover:text-brand-600 inline-flex items-center mb-6">
        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        返回订单列表
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">{order.packageName}</h2>
                <p className="text-sm text-gray-500 mt-1">订单号 #{order.id}</p>
              </div>
              <span
                className={`text-sm px-4 py-2 rounded-full ${
                  statusMap[order.status]?.color || 'bg-gray-100 text-gray-800'
                }`}
              >
                {statusMap[order.status]?.label || order.status}
              </span>
            </div>

            {progress && (
              <div className="mb-6">
                <div className="flex items-center justify-between">
                  {progressSteps.map((step, idx) => (
                    <div key={step.key} className="flex items-center flex-1">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            idx <= progress.currentStep
                              ? 'bg-brand-600 text-white'
                              : 'bg-gray-100 text-gray-400'
                          }`}
                        >
                          {idx + 1}
                        </div>
                        <span className={`text-xs mt-2 ${idx <= progress.currentStep ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>
                          {step.label}
                        </span>
                      </div>
                      {idx < progressSteps.length - 1 && (
                        <div
                          className={`flex-1 h-0.5 mx-2 ${
                            idx < progress.currentStep ? 'bg-brand-600' : 'bg-gray-200'
                          }`}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-gray-500 mb-1">拍摄日期</div>
                <div className="font-medium text-gray-900">{order.slot.date}</div>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-gray-500 mb-1">拍摄时间</div>
                <div className="font-medium text-gray-900">
                  {order.slot.startTime} - {order.slot.endTime}
                </div>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-gray-500 mb-1">合同状态</div>
                <div className="font-medium text-gray-900">
                  {order.booking.contractSigned ? '已签署' : '待签署'}
                </div>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-gray-500 mb-1">拍摄状态</div>
                <div className="font-medium text-gray-900">{order.booking.status}</div>
              </div>
            </div>
          </div>

          {order.payments.length > 0 && (
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">支付记录</h3>
              <div className="space-y-3">
                {order.payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <div className="font-medium text-gray-900">
                        {p.type === 'deposit' ? '定金支付' : p.type === 'balance' ? '尾款支付' : '其他'}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {dayjs(p.createdAt).format('YYYY-MM-DD HH:mm')} · {p.transactionId}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-brand-600">¥{p.amount}</div>
                      <div className="text-xs text-green-600">支付成功</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {['completed', 'in_progress'].includes(order.booking.status) && (
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">作品交付</h3>
              <Link
                to={`/gallery/${order.bookingId}`}
                className="flex items-center justify-between p-4 bg-brand-50 rounded-lg hover:bg-brand-100 transition-colors"
              >
                <div>
                  <div className="font-medium text-brand-700">查看云相册</div>
                  <div className="text-xs text-brand-600 mt-1">选片、下载精修照片</div>
                </div>
                <svg className="w-5 h-5 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          )}

          {order.booking.status === 'completed' && (
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">评价服务</h3>
              <Link
                to={`/reviews/${order.bookingId}`}
                className="px-6 py-3 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 transition-colors inline-block"
              >
                去评价
              </Link>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl p-6 shadow-sm sticky top-24">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">费用明细</h3>
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">套餐总价</span>
                <span className="text-gray-900">¥{order.totalAmount}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">定金（30%）</span>
                <span className="text-gray-900">¥{order.depositAmount}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">尾款</span>
                <span className="text-gray-900">¥{order.balanceAmount}</span>
              </div>
              <div className="border-t pt-3 mt-3">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-900">应付总额</span>
                  <span className="text-2xl font-bold text-brand-600">¥{order.totalAmount}</span>
                </div>
              </div>
            </div>

            {order.status === 'awaiting_deposit' && (
              <button
                onClick={() => setShowPay('deposit')}
                className="w-full py-3 bg-brand-600 text-white font-semibold rounded-lg hover:bg-brand-700 transition-colors mb-3"
              >
                支付定金 ¥{order.depositAmount}
              </button>
            )}
            {order.status === 'awaiting_balance' && (
              <button
                onClick={() => setShowPay('balance')}
                className="w-full py-3 bg-brand-600 text-white font-semibold rounded-lg hover:bg-brand-700 transition-colors mb-3"
              >
                支付尾款 ¥{order.balanceAmount}
              </button>
            )}

            {['deposit_paid', 'awaiting_balance', 'paid'].includes(order.status) && (
              <>
                <button
                  onClick={async () => {
                    if (!confirm('确定要申请退款吗？')) return;
                    const res: any = await api.post('/orders/refund', { orderId: Number(id), reason: '客户申请' });
                    alert(`退款申请已提交，预计退款 ¥${res.data.refundAmount}`);
                    setOrder({ ...order!, status: res.data.order.status });
                  }}
                  className="w-full py-2 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                >
                  申请退款
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {showPay && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              {showPay === 'deposit' ? '支付定金' : '支付尾款'}
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              应付金额：<span className="text-2xl font-bold text-brand-600">
                ¥{showPay === 'deposit' ? order.depositAmount : order.balanceAmount}
              </span>
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">银行卡号（沙箱测试）</label>
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder="请输入任意卡号"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowPay(null)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={() => handlePay(showPay)}
                disabled={loading || !cardNumber}
                className="flex-1 py-3 bg-brand-600 text-white font-semibold rounded-lg hover:bg-brand-700 transition-colors disabled:opacity-50"
              >
                {loading ? '处理中...' : '确认支付'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
