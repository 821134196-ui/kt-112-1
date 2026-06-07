import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';

interface Photo {
  id: number;
  url: string;
  thumbnailUrl: string;
  fileName: string;
  rawUrl?: string;
  selected: boolean;
  retouchStatus: string;
}

interface Gallery {
  id: number;
  name: string;
  watermarkEnabled: boolean;
  rawDownloadEnabled: boolean;
}

export default function Gallery() {
  const { bookingId } = useParams();
  const [gallery, setGallery] = useState<Gallery | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [progress, setProgress] = useState<any>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [galleryRes, progressRes]: any = await Promise.all([
          api.get(`/delivery/gallery/${bookingId}`),
          api.get(`/delivery/progress/${bookingId}`),
        ]);
        setGallery(galleryRes.data.gallery);
        setPhotos(galleryRes.data.photos);
        setProgress(progressRes.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [bookingId]);

  const toggleSelect = async (photo: Photo) => {
    try {
      const res: any = await api.put(`/delivery/photos/${photo.id}/select`, {
        selected: !photo.selected,
      });
      setPhotos((prev) =>
        prev.map((p) => (p.id === photo.id ? { ...p, selected: res.data.selected, retouchStatus: res.data.retouchStatus } : p))
      );
    } catch (e) {
      console.error(e);
    }
  };

  const retouchLabel: Record<string, { label: string; color: string }> = {
    pending: { label: '待选片', color: 'bg-gray-100 text-gray-600' },
    selected: { label: '已选中', color: 'bg-blue-100 text-blue-700' },
    retouching: { label: '精修中', color: 'bg-yellow-100 text-yellow-700' },
    done: { label: '已完成', color: 'bg-green-100 text-green-700' },
  };

  if (loading) return <div className="max-w-7xl mx-auto p-10">加载中...</div>;
  if (!gallery) return <div className="max-w-7xl mx-auto p-10">相册不存在</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{gallery.name}</h1>
          <p className="text-gray-500 mt-2">共 {photos.length} 张照片</p>
        </div>
        <div className="flex gap-4">
          {gallery.watermarkEnabled && (
            <span className="text-xs px-3 py-1 bg-blue-100 text-blue-700 rounded-full">已启用水印</span>
          )}
          {gallery.rawDownloadEnabled && (
            <span className="text-xs px-3 py-1 bg-green-100 text-green-700 rounded-full">可下载原片</span>
          )}
        </div>
      </div>

      {progress && (
        <div className="bg-white rounded-xl p-6 shadow-sm mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">精修进度</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">{progress.totalSelected}</div>
              <div className="text-sm text-gray-500">已选中</div>
            </div>
            <div className="p-4 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-700">{progress.pending}</div>
              <div className="text-sm text-yellow-600">待精修</div>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-700">{progress.inProgress}</div>
              <div className="text-sm text-blue-600">精修中</div>
            </div>
            <div className="p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-700">{progress.completed}</div>
              <div className="text-sm text-green-600">已完成</div>
            </div>
          </div>
          {progress.totalSelected > 0 && (
            <div className="mt-4">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>整体进度</span>
                <span>{Math.round((progress.completed / progress.totalSelected) * 100)}%</span>
              </div>
              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-600 rounded-full transition-all"
                  style={{ width: `${(progress.completed / progress.totalSelected) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {photos.map((photo) => (
          <div
            key={photo.id}
            className="group relative rounded-lg overflow-hidden cursor-pointer bg-gray-100"
            onClick={() => setSelectedPhoto(photo)}
          >
            <img
              src={photo.thumbnailUrl}
              alt={photo.fileName}
              className="w-full aspect-square object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="absolute bottom-2 left-2 right-2">
                <div className="flex items-center justify-between">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${retouchLabel[photo.retouchStatus]?.color}`}>
                    {retouchLabel[photo.retouchStatus]?.label}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelect(photo);
                    }}
                    className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      photo.selected ? 'bg-brand-600 text-white' : 'bg-white/80 text-gray-600'
                    }`}
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
            {photo.selected && (
              <div className="absolute top-2 right-2 w-6 h-6 bg-brand-600 rounded-full flex items-center justify-center">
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

      {selectedPhoto && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <div className="max-w-5xl w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-3">
                <span className={`text-xs px-3 py-1 rounded-full ${retouchLabel[selectedPhoto.retouchStatus]?.color}`}>
                  {retouchLabel[selectedPhoto.retouchStatus]?.label}
                </span>
                <span className="text-white/70 text-sm">{selectedPhoto.fileName}</span>
              </div>
              <button
                onClick={() => setSelectedPhoto(null)}
                className="text-white/70 hover:text-white"
              >
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <img src={selectedPhoto.url} alt="" className="w-full max-h-[70vh] object-contain rounded-lg" />
            <div className="flex justify-between items-center mt-4">
              <button
                onClick={() => toggleSelect(selectedPhoto)}
                className={`px-6 py-2 rounded-lg font-medium ${
                  selectedPhoto.selected
                    ? 'bg-brand-600 text-white'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {selectedPhoto.selected ? '取消选中' : '选中精修'}
              </button>
              <div className="flex gap-3">
                {selectedPhoto.retouchStatus === 'done' && (
                  <a
                    href={selectedPhoto.url}
                    download
                    className="px-6 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20"
                  >
                    下载精修版
                  </a>
                )}
                {gallery.rawDownloadEnabled && selectedPhoto.rawUrl && (
                  <a
                    href={selectedPhoto.rawUrl}
                    download
                    className="px-6 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700"
                  >
                    下载原片
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
