import React, { useState, useEffect, Suspense } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/ToastContainer';
import { ModernNoticeModal } from './components/ModernNoticeModal';
import { NotificationPrompt } from './components/NotificationPrompt';

import { PageUnavailable } from './components/PageUnavailable';
import { PageLoader } from './components/PageLoader';
import { checkRouteActive } from './config/navigationConfig';

// Eagerly loaded primary landing page
import { HomePage } from './pages/HomePage';

// Lazy loaded secondary & admin pages for optimal performance & tiny initial bundle
const ProfilePage = React.lazy(() => import('./pages/ProfilePage').then(m => ({ default: m.ProfilePage })));
const SchoolMapPage = React.lazy(() => import('./pages/SchoolMapPage').then(m => ({ default: m.SchoolMapPage })));
const SOPPage = React.lazy(() => import('./pages/SOPPage').then(m => ({ default: m.SOPPage })));
const SchoolsPage = React.lazy(() => import('./pages/SchoolsPage').then(m => ({ default: m.SchoolsPage })));
const SchoolDetailPage = React.lazy(() => import('./pages/SchoolDetailPage').then(m => ({ default: m.SchoolDetailPage })));
const NominativePage = React.lazy(() => import('./pages/NominativePage').then(m => ({ default: m.NominativePage })));
const NewsPage = React.lazy(() => import('./pages/NewsPage').then(m => ({ default: m.NewsPage })));
const NewsDetailPage = React.lazy(() => import('./pages/NewsDetailPage').then(m => ({ default: m.NewsDetailPage })));
const AchievementsPage = React.lazy(() => import('./pages/AchievementsPage').then(m => ({ default: m.AchievementsPage })));
const AchievementUploadPage = React.lazy(() => import('./pages/AchievementUploadPage').then(m => ({ default: m.AchievementUploadPage })));
const AnnouncementDetailPage = React.lazy(() => import('./pages/AnnouncementDetailPage').then(m => ({ default: m.AnnouncementDetailPage })));
const OrganizationPage = React.lazy(() => import('./pages/OrganizationPage').then(m => ({ default: m.OrganizationPage })));
const PurnaTugasPage = React.lazy(() => import('./pages/PurnaTugasPage').then(m => ({ default: m.PurnaTugasPage })));
const DownloadsPage = React.lazy(() => import('./pages/DownloadsPage').then(m => ({ default: m.DownloadsPage })));
const DocumentDetailPage = React.lazy(() => import('./pages/DocumentDetailPage').then(m => ({ default: m.DocumentDetailPage })));
const GalleryPage = React.lazy(() => import('./pages/GalleryPage').then(m => ({ default: m.GalleryPage })));
const GalleryDetailPage = React.lazy(() => import('./pages/GalleryDetailPage').then(m => ({ default: m.GalleryDetailPage })));
const VideoDetailPage = React.lazy(() => import('./pages/VideoDetailPage').then(m => ({ default: m.VideoDetailPage })));
const VideoUploadPage = React.lazy(() => import('./pages/VideoUploadPage').then(m => ({ default: m.VideoUploadPage })));
const PhotoUploadPage = React.lazy(() => import('./pages/PhotoUploadPage').then(m => ({ default: m.PhotoUploadPage })));
const ContactPage = React.lazy(() => import('./pages/ContactPage').then(m => ({ default: m.ContactPage })));
const SocialMediaPage = React.lazy(() => import('./pages/SocialMediaPage').then(m => ({ default: m.SocialMediaPage })));
const DataRequestPage = React.lazy(() => import('./pages/DataRequestPage').then(m => ({ default: m.DataRequestPage })));
const WebViewPage = React.lazy(() => import('./pages/WebViewPage').then(m => ({ default: m.WebViewPage })));
const KaryakuPuisiPage = React.lazy(() => import('./pages/KaryakuPuisiPage').then(m => ({ default: m.KaryakuPuisiPage })));
const ServiceRequirementsPage = React.lazy(() => import('./pages/ServiceRequirementsPage').then(m => ({ default: m.ServiceRequirementsPage })));
const ServiceRequirementDetailPage = React.lazy(() => import('./pages/ServiceRequirementDetailPage').then(m => ({ default: m.ServiceRequirementDetailPage })));
const AdminLogin = React.lazy(() => import('./pages/admin/AdminLogin').then(m => ({ default: m.AdminLogin })));
const AdminDashboard = React.lazy(() => import('./pages/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const MaintenancePage = React.lazy(() => import('./pages/MaintenancePage').then(m => ({ default: m.MaintenancePage })));

const WEBVIEW_SERVICES = [
  {
    id: 'karyaku',
    title: 'Karyaku - Korwilcam Purwodadi',
    url: 'https://pustakapwd.blogspot.com/',
    cropTop: 0
  },
  {
    id: 'service-aula',
    title: 'Peminjaman Aula Korwilcam Purwodadi',
    url: 'https://peminjamanaulakorwilpwd.blogspot.com/',
    cropTop: 56
  },
  {
    id: 'service-cuti',
    title: 'Layanan Surat Cuti GTK Online',
    url: 'https://www.cutikorwilpwd.online/',
    cropTop: 0
  },
  {
    id: 'service-survey',
    title: 'Survey Kepuasan Pelayanan Terpadu',
    url: 'https://pelayananterpadupwd.blogspot.com/',
    cropTop: 95
  }
];

const PageLoadingFallback: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center py-20 px-4">
    <PageLoader message="Memuat halaman" />
  </div>
);

const MainContent: React.FC = () => {
  const { 
    activeTab, 
    setActiveTab, 
    isAuthenticated, 
    currentUser,
    selectedNews, 
    selectedAnnouncement, 
    selectedGallery, 
    selectedVideo,
    selectedDocument,
    selectedServiceRequirement,
    selectedSchool,
    menuVisibility,
    maintenanceConfig
  } = useApp();

  const isSuperAdmin = Boolean(
    isAuthenticated && 
    currentUser?.role?.trim().toLowerCase() === 'super admin'
  );

  const [currentHash, setCurrentHash] = useState(() => (typeof window !== 'undefined' ? window.location.hash : ''));
  const [currentPath, setCurrentPath] = useState(() => (typeof window !== 'undefined' ? window.location.pathname : ''));

  useEffect(() => {
    const onLocationChange = () => {
      setCurrentHash(window.location.hash || '');
      setCurrentPath(window.location.pathname || '');
    };
    onLocationChange();
    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);
    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('hashchange', onLocationChange);
    };
  }, [activeTab]);

  // Validasi apakah menu / submenu yang diakses sedang aktif atau dinonaktifkan di CMS
  const routeAvailability = checkRouteActive(
    menuVisibility,
    activeTab,
    currentPath,
    currentHash,
    {
      selectedNews,
      selectedAnnouncement,
      selectedGallery,
      selectedDocument,
      selectedServiceRequirement
    }
  );

  // Shortcut Keyboard Rahasia (Ctrl + Shift + A atau Alt + A)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) ||
        (e.altKey && (e.key === 'a' || e.key === 'A'))
      ) {
        e.preventDefault();
        setActiveTab(isAuthenticated ? 'admin-dashboard' : 'admin-login');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthenticated, setActiveTab]);

  // Melacak webview mana saja yang sudah pernah dimount agar tetap hidup di memori (keep-alive)
  const [visitedWebViews, setVisitedWebViews] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (WEBVIEW_SERVICES.some((s) => s.id === activeTab)) {
      initial[activeTab] = true;
    }
    return initial;
  });

  useEffect(() => {
    if (WEBVIEW_SERVICES.some((s) => s.id === activeTab)) {
      setVisitedWebViews((prev) => (prev[activeTab] ? prev : { ...prev, [activeTab]: true }));
    }
  }, [activeTab]);

  // Admin routing
  if (activeTab === 'admin-login') {
    return (
      <Suspense fallback={<PageLoadingFallback />}>
        <AdminLogin />
      </Suspense>
    );
  }

  if (activeTab === 'admin-dashboard') {
    if (!isAuthenticated) {
      return (
        <Suspense fallback={<PageLoadingFallback />}>
          <AdminLogin />
        </Suspense>
      );
    }
    return (
      <Suspense fallback={<PageLoadingFallback />}>
        <AdminDashboard />
      </Suspense>
    );
  }

  // 3. Mode Maintenance: Jika aktif:
  // - HANYA Super Admin yang berhak melihat & menjelajahi seluruh isi halaman website secara privat
  // - Admin biasa, Penulis, dan seluruh pengunjung publik lainnya TETAP melihat halaman maintenance
  if (maintenanceConfig?.isEnabled && !isSuperAdmin) {
    return (
      <Suspense fallback={<PageLoadingFallback />}>
        {/* Banner Khusus Pengelola Non-SuperAdmin (Admin/Penulis) saat Membuka Halaman Publik dalam Mode Maintenance */}
        {isAuthenticated && (
          <div className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white px-4 py-2.5 flex items-center justify-between text-xs font-bold shadow-xl border-b border-amber-600/40 backdrop-blur-md">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse"></span>
              <span>Mode Maintenance SEDANG AKTIF — Seluruh pengunjung publik, Admin, dan Penulis dialihkan ke halaman pemeliharaan ini.</span>
            </div>
            <button 
              type="button"
              onClick={() => setActiveTab('admin-dashboard')}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer shrink-0"
            >
              ← Kembali ke Panel CMS
            </button>
          </div>
        )}
        <MaintenancePage config={maintenanceConfig} />
        <ToastContainer />
      </Suspense>
    );
  }

  const isWebView = WEBVIEW_SERVICES.some((s) => s.id === activeTab) || activeTab === 'service-permintaan-data';

  // Indikator aktifitas halaman beranda untuk Keep-Alive di memori DOM
  const isHomeActive =
    activeTab === 'home' &&
    !selectedNews &&
    !selectedAnnouncement &&
    !selectedGallery &&
    !selectedVideo &&
    !selectedDocument &&
    !selectedServiceRequirement &&
    !selectedSchool;

  // Public portal routing
  return (
    <div className={`flex flex-col ${isWebView && routeAvailability.isAvailable ? 'h-screen overflow-hidden bg-white' : 'min-h-screen bg-slate-50 text-slate-800'}`}>
      {/* Banner Khusus Super Admin: Mode Maintenance Aktif (Akses Privat Pengembang) */}
      {maintenanceConfig?.isEnabled && isSuperAdmin && (
        <div className="sticky top-0 z-50 bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white px-4 py-2.5 flex flex-wrap items-center justify-between text-xs font-bold shadow-xl border-b border-amber-500/40 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping"></span>
            <span>Mode Maintenance SEDANG AKTIF (Website Ditutup untuk Publik, Admin, & Penulis). Anda dapat menjelajahi dan menguji seluruh halaman web ini secara privat dengan Hak Akses Super Admin.</span>
          </div>
          <button 
            type="button"
            onClick={() => setActiveTab('admin-dashboard')}
            className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer shrink-0 ml-auto"
          >
            ← Kembali ke Panel CMS
          </button>
        </div>
      )}

      {/* Sticky Navbar */}
      <Navbar />

      {/* Main Routed Page Content */}
      <main className={`flex-1 ${isWebView && routeAvailability.isAvailable ? 'w-full h-[calc(100vh-74px)] overflow-hidden flex flex-col' : ''}`}>
        <Suspense fallback={<PageLoadingFallback />}>
          {!routeAvailability.isAvailable ? (
            <PageUnavailable title={routeAvailability.itemTitle} itemId={routeAvailability.itemId} />
          ) : (
            <>
              {/* Halaman Beranda (Keep-Alive: Tetap hidup di DOM tanpa unmount agar foto slideshow tidak proses / reload ulang) */}
              <div className={isHomeActive ? 'block' : 'hidden'}>
                <HomePage />
              </div>

              {/* Halaman Standar (Profil, SOP, Direktori Sekolah, Berita, Unduhan, Galeri, Kontak) & Detail */}
              {selectedNews ? (
                <NewsDetailPage />
              ) : selectedAnnouncement ? (
                <AnnouncementDetailPage />
              ) : selectedVideo && activeTab === 'gallery' ? (
                <VideoDetailPage />
              ) : selectedGallery ? (
                <GalleryDetailPage />
              ) : selectedDocument ? (
                <DocumentDetailPage />
              ) : selectedServiceRequirement ? (
                <ServiceRequirementDetailPage />
              ) : selectedSchool ? (
                <SchoolDetailPage />
              ) : activeTab === 'service-permintaan-data' ? (
                <DataRequestPage />
              ) : !isWebView ? (
                <>
                  {activeTab === 'profile' && <ProfilePage />}
                  {activeTab === 'profile-map' && <SchoolMapPage />}
                  {activeTab === 'sop-pelayanan' && <SOPPage />}
                  {activeTab === 'schools' && <SchoolsPage />}
                  {activeTab === 'karyaku-puisi' && <KaryakuPuisiPage />}
                  {(activeTab === 'nominatif' || activeTab === 'nominative') && <NominativePage />}
                  {activeTab === 'news' && <NewsPage />}
                  {(activeTab === 'achievements' || activeTab === 'prestasi') && <AchievementsPage />}
                  {activeTab === 'achievement-upload' && <AchievementUploadPage />}
                  {activeTab === 'organization' && <OrganizationPage />}
                  {activeTab === 'purna-tugas' && <PurnaTugasPage />}
                  {activeTab === 'service-requirements' && <ServiceRequirementsPage />}
                  {activeTab === 'downloads' && <DownloadsPage />}
                  {activeTab === 'gallery' && <GalleryPage />}
                  {activeTab === 'video-upload' && <VideoUploadPage />}
                  {activeTab === 'photo-upload' && <PhotoUploadPage />}
                  {activeTab === 'contact' && <ContactPage />}
                  {activeTab === 'social-media' && <SocialMediaPage />}
                </>
              ) : null}

              {/* Layanan Terpadu WebViews (Keep-Alive: Tetap hidup di memori DOM tanpa unmount atau reload ulang) */}
              {WEBVIEW_SERVICES.map((service) => {
                const isMounted = visitedWebViews[service.id];
                if (!isMounted) return null;

                const isCurrentActive =
                  activeTab === service.id &&
                  !selectedNews &&
                  !selectedAnnouncement &&
                  !selectedGallery &&
                  !selectedVideo &&
                  !selectedDocument &&
                  !selectedServiceRequirement &&
                  !selectedSchool;

                return (
                  <div
                    key={service.id}
                    className={
                      isCurrentActive
                        ? 'w-full h-full flex-1 flex flex-col relative z-10'
                        : 'invisible absolute inset-0 -z-10 pointer-events-none'
                    }
                    aria-hidden={!isCurrentActive}
                  >
                    <WebViewPage 
                      title={service.title}
                      url={service.url}
                      cropTop={service.cropTop}
                    />
                  </div>
                );
              })}
            </>
          )}
        </Suspense>
      </main>

      {/* Institutional Footer (disembunyikan pada mode webview aktif untuk mencegah double scroll) */}
      {(!isWebView || !routeAvailability.isAvailable) && <Footer />}

      {/* Toast Notification Container */}
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainContent />
      <ModernNoticeModal />
      <NotificationPrompt />
    </AppProvider>
  );
}

export default App;
