import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api';

export default function Reviews() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [existingReview, setExistingReview] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res: any = await api.get(`/portal/reviews/${bookingId}`);
        if (res.data) setExistingReview(res.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoaded(true);
      }
    };
    load();
  }, [bookingId]);

  const handleSubmit = async () => {
    if (!content.trim()) {
      alert('请填写评价内容');
      return;
    }
    setLoading(true);
    try {
      await api.post('/portal/reviews', { bookingId: Number(bookingId), rating, content, images: [] });
      alert('评价提交成功！');
      try {
        const couponRes: any = await api.post('/portal/coupons/generate', { bookingId: Number(bookingId) });
        alert(`感谢您的评价！已为您发放复购优惠券：${couponRes.data.code}`);
      } catch (e) {}
      navigate('/orders');
    } catch (err: any) {
      alert(typeof err === 'string' ? err : '提交失败');
    } finally {
      setLoading(false);
    }
  };

  if (!loaded) return <div className="max-w-3xl mx-auto p-10">加载中...</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link to="/orders" className="text-sm text-gray-500 hover:text-brand-600 inline-flex items-center mb-6">
        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        返回订单列表
      </Link>

      <div className="bg-white rounded-xl p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">评价服务</h1>

        {existingReview ? (
          <div>
            <div className="p-6 bg-gray-50 rounded-lg">
              <div className="flex items-center mb-3">
                {[...Array(5)].map((_, i) => (
                  <svg
                    key={i}
                    className={`w-6 h-6 ${i < existingReview.rating ? 'text-yellow-400' : 'text-gray-300'}`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="text-gray-700">{existingReview.content}</p>
              {existingReview.replied && (
                <div className="mt-4 p-4 bg-brand-50 rounded-lg border border-brand-100">
                  <div className="text-sm font-medium text-brand-700 mb-1">商家回复</div>
                  <p className="text-sm text-brand-600">{existingReview.replied}</p>
                </div>
              )}
            </div>
            <p className="text-center text-sm text-gray-500 mt-6">您已评价过此订单</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">评分</label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="focus:outline-none"
                  >
                    <svg
                      className={`w-10 h-10 transition-colors ${
                        star <= rating ? 'text-yellow-400' : 'text-gray-300 hover:text-yellow-200'
                      }`}
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  </button>
                ))}
                <span className="ml-3 text-gray-600">{rating} 星</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">评价内容</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={6}
                placeholder="请分享您的拍摄体验..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none resize-none"
              />
              <p className="text-xs text-gray-400 mt-1">请详细描述您的服务体验，评价后将获得复购优惠券</p>
            </div>

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full py-3 bg-brand-600 text-white font-semibold rounded-lg hover:bg-brand-700 transition-colors disabled:opacity-50"
            >
              {loading ? '提交中...' : '提交评价'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
