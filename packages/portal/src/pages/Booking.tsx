import { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import dayjs from 'dayjs';
import api from '../api';

interface Photographer {
  id: number;
  specialty: string;
  rating: number;
  user: { name: string; avatarUrl: string };
}

interface Slot {
  id: number;
  photographerId: number;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
}

interface Pkg {
  id: number;
  name: string;
  basePrice: number;
  depositRate: number;
  addons: { id: number; name: string; price: number }[];
}

export default function Booking() {
  const { packageId } = useParams();
  const location = useLocation() as any;
  const navigate = useNavigate();
  const [pkg, setPkg] = useState<Pkg | null>(null);
  const [photographers, setPhotographers] = useState<Photographer[]>([]);
  const [selectedPhotographer, setSelectedPhotographer] = useState<number | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [selectedAddons] = useState<number[]>(location.state?.selectedAddons || []);
  const [questionnaire, setQuestionnaire] = useState({
    preferredStyle: '',
    locations: '',
    specialRequirements: '',
    participants: 1,
  });
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentMonth, setCurrentMonth] = useState(dayjs());

  useEffect(() => {
    const load = async () => {
      try {
        const [pkgRes, photoRes]: any = await Promise.all([
          api.get(`/packages/${packageId}`),
          api.get('/auth/photographers'),
        ]);
        setPkg(pkgRes.data);
        setPhotographers(photoRes.data);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, [packageId]);

  useEffect(() => {
    if (selectedPhotographer) {
      const loadSlots = async () => {
        const startDate = currentMonth.startOf('month').format('YYYY-MM-DD');
        const endDate = currentMonth.endOf('month').format('YYYY-MM-DD');
        const res: any = await api.get(
          `/packages/calendar?photographerId=${selectedPhotographer}&startDate=${startDate}&endDate=${endDate}`
        );
        setSlots(res.data);
      };
      loadSlots();
    }
  }, [selectedPhotographer, currentMonth]);

  if (!pkg) return <div className="max-w-7xl mx-auto p-10">加载中...</div>;

  const addonsTotal = pkg.addons.filter((a) => selectedAddons.includes(a.id)).reduce((s, a) => s + a.price, 0);
  const total = pkg.basePrice + addonsTotal;
  const deposit = Math.round(total * pkg.depositRate);

  const daysInMonth = currentMonth.daysInMonth();
  const firstDay = currentMonth.startOf('month').day();
  const calendarDays: (dayjs.Dayjs | null)[] = [];
  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let i = 1; i <= daysInMonth; i++) calendarDays.push(currentMonth.date(i));

  const getSlotsForDate = (date: dayjs.Dayjs) => {
    const dateStr = date.format('YYYY-MM-DD');
    return slots.filter((s) => s.date === dateStr);
  };

  const handleSubmit = async () => {
    if (!selectedPhotographer || !selectedSlot) {
      setError('请选择摄影师和拍摄档期');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res: any = await api.post('/bookings', {
        photographerId: selectedPhotographer,
        packageId: Number(packageId),
        slotId: selectedSlot,
        addonIds: selectedAddons,
        questionnaire,
        notes,
      });
      navigate(`/orders`);
    } catch (err: any) {
      setError(typeof err === 'string' ? err : '预约失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link to={`/packages/${packageId}`} className="text-sm text-gray-500 hover:text-brand-600 inline-flex items-center mb-6">
        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        返回套餐详情
      </Link>

      <h1 className="text-3xl font-bold text-gray-900 mb-8">预约拍摄 - {pkg.name}</h1>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg mb-6">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">选择摄影师</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {photographers.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPhotographer(p.id)}
                  className={`p-4 rounded-xl border-2 text-left transition-all ${
                    selectedPhotographer === p.id
                      ? 'border-brand-500 bg-brand-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center mb-2">
                    <img src={p.user.avatarUrl} alt="" className="w-10 h-10 rounded-full object-cover mr-3" />
                    <div>
                      <div className="font-medium text-gray-900">{p.user.name}</div>
                      <div className="text-xs text-brand-600">{p.specialty}</div>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    <span className="text-sm text-gray-600 ml-1">{p.rating}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">选择拍摄日期</h3>
              {!selectedPhotographer && (
                <span className="text-sm text-gray-400">请先选择摄影师</span>
              )}
            </div>
            {selectedPhotographer && (
              <>
                <div className="flex items-center justify-between mb-4">
                  <button
                    onClick={() => setCurrentMonth((m) => m.subtract(1, 'month'))}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <span className="font-semibold text-gray-900">{currentMonth.format('YYYY年MM月')}</span>
                  <button
                    onClick={() => setCurrentMonth((m) => m.add(1, 'month'))}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-sm mb-2">
                  {['日', '一', '二', '三', '四', '五', '六'].map((d) => (
                    <div key={d} className="py-2 text-gray-500 font-medium">
                      {d}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((day, idx) => {
                    if (!day) return <div key={idx} />;
                    const daySlots = getSlotsForDate(day);
                    const availableSlots = daySlots.filter((s) => s.status === 'available');
                    const isPast = day.isBefore(dayjs(), 'day');
                    return (
                      <div
                        key={idx}
                        className={`aspect-square p-1 rounded-lg text-center ${
                          isPast ? 'text-gray-300' : availableSlots.length > 0 ? 'bg-green-50' : 'bg-gray-50'
                        }`}
                      >
                        <div className="text-sm font-medium">{day.format('D')}</div>
                        {!isPast && availableSlots.length > 0 && (
                          <div className="text-xs text-green-600">{availableSlots.length}档</div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">选择时段</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {slots.map((slot) => {
                      const disabled = slot.status !== 'available';
                      return (
                        <button
                          key={slot.id}
                          onClick={() => !disabled && setSelectedSlot(slot.id)}
                          disabled={disabled}
                          className={`p-3 rounded-lg border text-sm transition-all ${
                            selectedSlot === slot.id
                              ? 'border-brand-500 bg-brand-50 text-brand-700'
                              : disabled
                              ? 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'
                              : 'border-gray-200 hover:border-brand-300'
                          }`}
                        >
                          <div className="font-medium">{slot.date}</div>
                          <div className="text-xs mt-1">
                            {slot.startTime} - {slot.endTime}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">拍摄需求问卷</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">偏好风格</label>
                <input
                  type="text"
                  value={questionnaire.preferredStyle}
                  onChange={(e) => setQuestionnaire({ ...questionnaire, preferredStyle: e.target.value })}
                  placeholder="例如：日系、复古、时尚、自然..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">拍摄地点</label>
                <input
                  type="text"
                  value={questionnaire.locations}
                  onChange={(e) => setQuestionnaire({ ...questionnaire, locations: e.target.value })}
                  placeholder="例如：影棚、外滩、公园..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">参与人数</label>
                <input
                  type="number"
                  min={1}
                  value={questionnaire.participants}
                  onChange={(e) => setQuestionnaire({ ...questionnaire, participants: Number(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">特殊要求</label>
                <textarea
                  value={questionnaire.specialRequirements}
                  onChange={(e) => setQuestionnaire({ ...questionnaire, specialRequirements: e.target.value })}
                  placeholder="请告诉我们您的特殊需求..."
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">备注</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none resize-none"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl p-6 shadow-sm sticky top-24">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">费用明细</h3>
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">{pkg.name}</span>
                <span className="text-gray-900">¥{pkg.basePrice}</span>
              </div>
              {selectedAddons.length > 0 &&
                pkg.addons
                  .filter((a) => selectedAddons.includes(a.id))
                  .map((a) => (
                    <div key={a.id} className="flex justify-between text-sm">
                      <span className="text-gray-600">{a.name}</span>
                      <span className="text-gray-900">+¥{a.price}</span>
                    </div>
                  ))}
              <div className="border-t pt-3 mt-3">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-900">总计</span>
                  <span className="text-2xl font-bold text-brand-600">¥{total}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  预付定金 ¥{deposit}（{Math.round(pkg.depositRate * 100)}%）锁定档期
                </p>
              </div>
            </div>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full py-3 bg-brand-600 text-white font-semibold rounded-lg hover:bg-brand-700 transition-colors disabled:opacity-50"
            >
              {loading ? '提交中...' : '提交预约'}
            </button>
            <p className="text-xs text-gray-400 text-center mt-3">提交后请在订单页面支付定金</p>
          </div>
        </div>
      </div>
    </div>
  );
}
