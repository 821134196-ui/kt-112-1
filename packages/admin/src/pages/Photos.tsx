import { useEffect, useState } from 'react';
import api from '../api';

interface Photo {
  id: number;
  customerId: number;
  bookingId: number;
  url: string;
  approved: boolean;
  tags: string[];
}

export default function Photos() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'approved' | 'pending'>('all');
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [retouchStatus, setRetouchStatus] = useState<'pending' | 'selected' | 'retouching' | 'done'>('pending');
  const [retouchNotes, setRetouchNotes] = useState('');

  const loadPhotos = async () => {
    setLoading(true);
    try {
      let url = '/admin/photos';
      if (filter === 'approved') url += '?approved=true';
      else if (filter === 'pending') url += '?approved=false';
      const res: any = await api.get(url);
      setPhotos(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPhotos();
  }, [filter]);

  const approvePhoto = async (id: number) => {
    try {
      await api.put(`/admin/photos/${id}/approve`);
      setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, approved: true } : p)));
    } catch (e) {
      alert('操作失败');
    }
  };

  const loadPhotoDetail = async (photo: Photo) => {
    setSelectedPhoto(photo);
    try {
      const res: any = await api.get(`/delivery/photos/${photo.id}`);
      setRetouchStatus(res.data.retouchStatus);
      setRetouchNotes(res.data.retouchNotes || '');
    } catch (e) {
      console.error(e);
    }
  };

  const updateRetouch = async () => {
    if (!selectedPhoto) return;
    try {
      await api.put(`/delivery/photos/${selectedPhoto.id}/retouch`, {
        retouchStatus,
        retouchNotes,
      });
      alert('精修状态已更新');
      setSelectedPhoto(null);
      loadPhotos();
    } catch (e) {
      alert('更新失败');
    }
  };

  const filteredPhotos =
    filter === 'all'
      ? photos
      : filter === 'approved'
      ? photos.filter((p) => p.approved)
      : photos.filter((p) => !p.approved);

  const filters: { key: typeof filter; label: string }[] = [
    { key: 'all', label: '全部' },
    { key: 'pending', label: '待处理' },
    { key: 'approved', label: '已完成' },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">客片管理</h1>
          <p className="text-gray-500 mt-1">管理所有客户照片和精修进度</p>
        </div>
      </div>

      <div className="flex gap-2 mb-6">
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

      {loading ? (
        <div className="flex items-center justify-center h-96">加载中...</div>
      ) : filteredPhotos.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl">
          <div className="text-4xl mb-3">🖼️</div>
          <p className="text-gray-500">暂无照片</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {filteredPhotos.map((photo) => (
            <div
              key={photo.id}
              onClick={() => loadPhotoDetail(photo)}
              className="group relative rounded-lg overflow-hidden bg-gray-100 cursor-pointer"
            >
              <img
                src={photo.url}
                alt=""
                className="w-full aspect-square object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="absolute bottom-2 left-2 right-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        photo.approved ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {photo.approved ? '已完成' : '待处理'}
                    </span>
                    <span className="text-xs text-white/80">#{photo.bookingId}</span>
                  </div>
                </div>
              </div>
              {photo.approved && (
                <div className="absolute top-2 right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {selectedPhoto && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <img src={selectedPhoto.url} alt="" className="w-full max-h-96 object-contain bg-gray-900" />
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">照片 #{selectedPhoto.id}</h3>
                <button
                  onClick={() => setSelectedPhoto(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">精修状态</label>
                  <select
                    value={retouchStatus}
                    onChange={(e) => setRetouchStatus(e.target.value as any)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                  >
                    <option value="pending">待选片</option>
                    <option value="selected">已选中</option>
                    <option value="retouching">精修中</option>
                    <option value="done">已完成</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    onClick={() => approvePhoto(selectedPhoto.id)}
                    disabled={selectedPhoto.approved}
                    className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {selectedPhoto.approved ? '已通过审核' : '审核通过'}
                  </button>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">精修备注</label>
                <textarea
                  value={retouchNotes}
                  onChange={(e) => setRetouchNotes(e.target.value)}
                  rows={3}
                  placeholder="精修要求、注意事项..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none resize-none"
                />
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setSelectedPhoto(null)}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  onClick={updateRetouch}
                  className="px-6 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700"
                >
                  保存
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
