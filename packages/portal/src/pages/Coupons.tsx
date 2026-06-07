import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import api from '../api';

interface Coupon {
  id: number;
  code: string;
  discountType: string;
  discountValue: number;
  minPurchase: number;
  validFrom: string;
  validUntil: string;
  used: boolean;
}

export default function Coupons() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res: any = await api.get('/portal/coupons/mine');
        setCoupons(res.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="max-w-4xl mx-auto p-10">加载中...</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">我的优惠券</h1>

      {coupons.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl">
          <div className="text-6xl mb-4">🎫</div>
          <p className="text-gray-500">暂无优惠券</p>
          <p className="text-sm text-gray-400 mt-2">完成订单后可获得复购优惠券</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {coupons.map((coupon) => {
            const isExpired = dayjs(coupon.validUntil).isBefore(dayjs());
            const isUsed = coupon.used;
            const disabled = isExpired || isUsed;
            return (
              <div
                key={coupon.id}
                className={`relative rounded-xl overflow-hidden shadow-sm ${
                  disabled ? 'opacity-60' : ''
                }`}
              >
                <div className="flex">
                  <div className="w-32 bg-gradient-to-br from-brand-500 to-brand-700 flex flex-col items-center justify-center text-white p-4">
                    {coupon.discountType === 'percentage' ? (
                      <>
                        <span className="text-4xl font-bold">{coupon.discountValue}</span>
                        <span className="text-sm">%折扣</span>
                      </>
                    ) : (
                      <>
                        <span className="text-sm">¥</span>
                        <span className="text-4xl font-bold">{coupon.discountValue}</span>
                      </>
                    )}
                  </div>
                  <div className="flex-1 bg-white p-4">
                    <div className="flex items-start justify-between">
                      <h3 className="font-semibold text-gray-900">
                        {coupon.minPurchase > 0 ? `满¥${coupon.minPurchase}可用` : '无门槛优惠券'}
                      </h3>
                      {isUsed && (
                        <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded">已使用</span>
                      )}
                      {isExpired && !isUsed && (
                        <span className="text-xs px-2 py-1 bg-red-100 text-red-600 rounded">已过期</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-2">优惠码：{coupon.code}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      有效期：{dayjs(coupon.validFrom).format('YYYY-MM-DD')} ~{' '}
                      {dayjs(coupon.validUntil).format('YYYY-MM-DD')}
                    </p>
                    {!disabled && (
                      <div className="mt-3 text-xs text-brand-600">
                        * 完成订单后可自动获得更多复购优惠券
                      </div>
                    )}
                  </div>
                </div>
                <div className="absolute left-[116px] top-0 bottom-0 w-0.5 border-l-2 border-dashed border-gray-200" />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
