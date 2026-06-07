import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

export default function Profile() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">个人中心</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <div className="bg-white rounded-xl p-6 shadow-sm text-center">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="w-24 h-24 rounded-full object-cover mx-auto mb-4" />
            ) : (
              <div className="w-24 h-24 rounded-full bg-brand-100 flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl font-bold text-brand-700">{user.name.charAt(0)}</span>
              </div>
            )}
            <h2 className="text-xl font-semibold text-gray-900">{user.name}</h2>
            <p className="text-sm text-gray-500 mt-1">{user.email}</p>
            <p className="text-xs text-gray-400 mt-1">{user.phone}</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm mt-6 overflow-hidden">
            {[
              { to: '/orders', label: '我的订单', icon: '📋' },
              { to: '/coupons', label: '我的优惠券', icon: '🎫' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center px-6 py-4 hover:bg-gray-50 border-b last:border-b-0 border-gray-100"
              >
                <span className="text-xl mr-3">{item.icon}</span>
                <span className="text-gray-700">{item.label}</span>
                <svg className="w-4 h-4 ml-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            ))}
          </div>
        </div>

        <div className="md:col-span-2">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">账户信息</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="text-sm text-gray-500">姓名</div>
                <div className="col-span-2 text-gray-900">{user.name}</div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-sm text-gray-500">邮箱</div>
                <div className="col-span-2 text-gray-900">{user.email}</div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-sm text-gray-500">手机号</div>
                <div className="col-span-2 text-gray-900">{user.phone}</div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-sm text-gray-500">角色</div>
                <div className="col-span-2">
                  <span className="inline-flex px-2 py-1 text-xs bg-brand-50 text-brand-700 rounded-full">
                    {user.role === 'customer' ? '客户' : user.role === 'photographer' ? '摄影师' : '管理员'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">温馨提示</h3>
            <ul className="text-sm text-gray-600 space-y-2">
              <li>• 预约拍摄请提前至少3天，热门档期请尽早预约</li>
              <li>• 支付定金后锁定档期，拍摄前7天内改期需支付改期费</li>
              <li>• 拍摄完成后3-7个工作日内交付初修照片供选片</li>
              <li>• 选片确认后10-15个工作日内交付精修照片</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
