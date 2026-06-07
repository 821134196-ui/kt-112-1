import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { path: '/', label: '首页' },
    { path: '/packages', label: '拍摄套餐' },
    { path: '/orders', label: '我的订单', protected: true },
    { path: '/coupons', label: '优惠券', protected: true },
    { path: '/profile', label: '个人中心', protected: true },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-brand-500 to-brand-700 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">光</span>
              </div>
              <span className="text-xl font-semibold text-gray-900">光影视界</span>
            </Link>

            <nav className="hidden md:flex items-center space-x-8">
              {navItems.map((item) => {
                if (item.protected && !user) return null;
                const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`text-sm font-medium transition-colors ${
                      isActive ? 'text-brand-600' : 'text-gray-600 hover:text-brand-600'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center space-x-4">
              {user ? (
                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-2">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-medium">
                        {user.name.charAt(0)}
                      </div>
                    )}
                    <span className="text-sm text-gray-700 hidden sm:inline">{user.name}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="text-sm text-gray-500 hover:text-brand-600 transition-colors"
                  >
                    退出
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <Link to="/login" className="text-sm text-gray-600 hover:text-brand-600 transition-colors">
                    登录
                  </Link>
                  <Link
                    to="/register"
                    className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition-colors"
                  >
                    注册
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-gray-900 text-gray-300 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-brand-500 to-brand-700 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">光</span>
                </div>
                <span className="text-xl font-semibold text-white">光影视界</span>
              </div>
              <p className="text-sm text-gray-400">专业摄影服务，记录每一个珍贵瞬间</p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">服务项目</h4>
              <ul className="space-y-2 text-sm">
                <li>人像写真</li>
                <li>婚礼跟拍</li>
                <li>商业摄影</li>
                <li>家庭合影</li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">联系我们</h4>
              <ul className="space-y-2 text-sm">
                <li>电话：400-888-8888</li>
                <li>邮箱：hello@studio.com</li>
                <li>地址：上海市静安区南京西路100号</li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">营业时间</h4>
              <ul className="space-y-2 text-sm">
                <li>周一至周五：9:00 - 20:00</li>
                <li>周六日：10:00 - 18:00</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm text-gray-500">
            © 2024 光影视界摄影工作室. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
