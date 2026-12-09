import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { 
  GraduationCap, 
  Phone, 
  Menu, 
  X, 
  ShieldCheck, 
  BookOpen,
  FileCheck,
  Image as ImageIcon, 
  ChevronDown,
  Share2,
  Briefcase,
  Newspaper,
  Home
} from 'lucide-react';
import { getDataRequestSlug, getDataRequestPath } from '../lib/dataRequestHelper';
import { NAVIGATION_CONFIG, isItemActive, isParentActive } from '../config/navigationConfig';

export const Navbar: React.FC = () => {
  const { 
    activeTab, 
    setActiveTab, 
    news, 
    schools,
    announcements,
    aulaBookings,
    setSelectedAnnouncement,
    isAuthenticated,
    organizations,
    selectedOrganizationSlug,
    setSelectedOrganizationSlug,
    setSelectedServiceRequirement,
    dataRequests,
    menuVisibility
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileOpenSection, setMobileOpenSection] = useState<string | null>(null);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);
  const [newsDropdownOpen, setNewsDropdownOpen] = useState(false);
  const [contactDropdownOpen, setContactDropdownOpen] = useState(false);
  const [karyakuDropdownOpen, setKaryakuDropdownOpen] = useState(false);

  // Dynamic menu visibility checks based on Central Navigation Registry
  const profileConfig = useMemo(() => NAVIGATION_CONFIG.find(i => i.id === 'profile'), []);
  const newsConfig = useMemo(() => NAVIGATION_CONFIG.find(i => i.id === 'news'), []);
  const servicesConfig = useMemo(() => NAVIGATION_CONFIG.find(i => i.id === 'services'), []);
  const contactConfig = useMemo(() => NAVIGATION_CONFIG.find(i => i.id === 'contact'), []);
  const karyakuConfig = useMemo(() => NAVIGATION_CONFIG.find(i => i.id === 'karyaku'), []);

  const isHomeVisible = isItemActive(menuVisibility, 'home');
  const isProfileVisible = profileConfig ? isParentActive(menuVisibility, profileConfig) : true;
  const isSopVisible = isItemActive(menuVisibility, 'sop-pelayanan');
  const isSchoolsVisible = isItemActive(menuVisibility, 'schools');
  const isKaryakuVisible = karyakuConfig ? isParentActive(menuVisibility, karyakuConfig) : true;
  const isNewsVisible = newsConfig ? isParentActive(menuVisibility, newsConfig) : true;
  const isServicesVisible = servicesConfig ? isParentActive(menuVisibility, servicesConfig) : true;
  const isGalleryVisible = isItemActive(menuVisibility, 'gallery');
  const isContactVisible = contactConfig ? isParentActive(menuVisibility, contactConfig) : true;


  const toggleMobileSection = (section: string) => {
    setMobileOpenSection((prev) => (prev === section ? null : section));
  };

  const isProfileTabActive =
    activeTab === 'profile' || activeTab === 'nominatif' || activeTab === 'organization' || activeTab === 'purna-tugas' || activeTab === 'profile-map';
  const isNewsTabActive = activeTab === 'news' || activeTab === 'achievements';
  const isKaryakuTabActive = activeTab === 'karyaku' || activeTab === 'karyaku-puisi';
  const isServicesTabActive = activeTab === 'downloads' || activeTab.startsWith('service-');
  const isContactTabActive = activeTab === 'contact' || activeTab === 'social-media';

  // Gaya tombol menu utama (level atas) pada drawer mobile
  const mobileTopItemClass = (active: boolean) =>
    `w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between gap-2 transition-colors duration-200 cursor-pointer border ${
      active
        ? 'bg-sky-50 text-sky-700 border-sky-200/80 shadow-2xs'
        : 'text-slate-700 hover:bg-slate-50 hover:text-sky-700 border-transparent'
    }`;

  // Gaya tombol submenu pada drawer mobile
  const mobileSubItemClass = (active: boolean) =>
    `w-full text-left px-3 py-2 rounded-lg text-[13.5px] font-medium transition-colors duration-200 cursor-pointer ${
      active
        ? 'bg-sky-50 text-sky-800 font-bold'
        : 'text-sky-700 hover:text-sky-900 hover:bg-slate-50'
    }`;

  // Buka otomatis submenu yang sedang aktif saat drawer mobile dibuka
  useEffect(() => {
    if (!mobileMenuOpen) return;
    if (activeTab === 'profile' || activeTab === 'nominatif' || activeTab === 'organization' || activeTab === 'purna-tugas' || activeTab === 'profile-map') {
      setMobileOpenSection('profile');
    } else if (activeTab === 'karyaku' || activeTab === 'karyaku-puisi') {
      setMobileOpenSection('karyaku');
    } else if (activeTab === 'news' || activeTab === 'achievements') {
      setMobileOpenSection('news');
    } else if (activeTab === 'downloads' || activeTab.startsWith('service-')) {
      setMobileOpenSection('services');
    } else if (activeTab === 'contact' || activeTab === 'social-media') {
      setMobileOpenSection('contact');
    }
  }, [mobileMenuOpen, activeTab]);

  // Kunci scroll halaman belakang saat sidebar mobile sedang terbuka
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Path langsung ke formulir permintaan data aktif pertama dengan slug
  const firstActiveDataReq = (dataRequests || []).find((r) => r.isActive !== false);
  const dataRequestPath = firstActiveDataReq
    ? getDataRequestPath(firstActiveDataReq)
    : '/layanan/permintaan-data';

  // Hover grace period timer refs to prevent accidental dropdown closing
  const servicesTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const profileTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const newsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contactTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const karyakuTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Ref tracking if the dropdown was opened via deliberate touch tap (so mouseleave won't close it)
  const isTouchOpenRef = useRef<boolean>(false);
  const lastToggleTimeRef = useRef<number>(0);

  // ==== Animasi aksen biru (pill) yang bergeser mengikuti menu aktif ====
  const desktopNavRef = useRef<HTMLElement | null>(null);
  const navItemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [navIndicator, setNavIndicator] = useState({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    visible: false,
  });
  const [navIndicatorReady, setNavIndicatorReady] = useState(false);
  const navFirstMeasureRef = useRef(true);

  // Menu yang sedang disorot kursor (desktop): pil biru mengikuti kursor
  const [hoveredNavKey, setHoveredNavKey] = useState<string | null>(null);

  // Menentukan item menu level atas yang sedang aktif (termasuk saat dropdown terbuka)
  const activeNavKey = (() => {
    if (
      profileDropdownOpen ||
      activeTab === 'profile' ||
      activeTab === 'nominatif' ||
      activeTab === 'organization' ||
      activeTab === 'purna-tugas' ||
      activeTab === 'profile-map'
    ) return 'profile';
    if (newsDropdownOpen || activeTab === 'news' || activeTab === 'achievements') return 'news';
    if (servicesDropdownOpen || activeTab === 'downloads' || activeTab.startsWith('service-')) return 'services';
    if (contactDropdownOpen || activeTab === 'contact' || activeTab === 'social-media') return 'contact';
    if (karyakuDropdownOpen || activeTab === 'karyaku' || activeTab === 'karyaku-puisi') return 'karyaku';
    if (activeTab === 'home') return 'home';
    if (activeTab === 'sop-pelayanan') return 'sop';
    if (activeTab === 'schools') return 'schools';
    if (activeTab === 'gallery') return 'gallery';
    return null;
  })();

  // Pil biru mengikuti kursor saat hover; jika kursor keluar navbar, kembali ke menu aktif
  const highlightNavKey = hoveredNavKey ?? activeNavKey;

  // Gaya tombol menu desktop: teks putih saat pil biru berada di atasnya
  const desktopItemClass = (key: string, layout = '') =>
    `relative z-10 ${layout} px-2.5 xl:px-3.5 py-1 rounded-full transition-[color,background-color] duration-200 whitespace-nowrap cursor-pointer ${
      highlightNavKey === key
        ? 'text-white font-bold delay-150'
        : 'text-slate-700 hover:text-[#1b56ce] delay-150'
    }`;

  const handleNavHover = (key: string) => {
    setHoveredNavKey(key);
  };

  const measureNavIndicator = useCallback(() => {
    const nav = desktopNavRef.current;
    const activeEl = highlightNavKey ? navItemRefs.current[highlightNavKey] : null;

    if (!nav || !activeEl) {
      setNavIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const navRect = nav.getBoundingClientRect();
    const elRect = activeEl.getBoundingClientRect();

    setNavIndicator({
      left: elRect.left - navRect.left,
      top: elRect.top - navRect.top,
      width: elRect.width,
      height: elRect.height,
      visible: elRect.width > 0,
    });

    // Aktifkan transisi setelah pengukuran pertama selesai agar tidak ada animasi awal
    if (navFirstMeasureRef.current) {
      navFirstMeasureRef.current = false;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setNavIndicatorReady(true));
      });
    }
  }, [highlightNavKey]);

  useLayoutEffect(() => {
    measureNavIndicator();

    const handleResize = () => measureNavIndicator();
    window.addEventListener('resize', handleResize);

    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) measureNavIndicator();
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
    };
  }, [
    measureNavIndicator,
    isHomeVisible,
    isProfileVisible,
    isSopVisible,
    isSchoolsVisible,
    isKaryakuVisible,
    isNewsVisible,
    isServicesVisible,
    isGalleryVisible,
    isContactVisible,
  ]);

  const clearAllTimeouts = () => {
    if (servicesTimeoutRef.current) {
      clearTimeout(servicesTimeoutRef.current);
      servicesTimeoutRef.current = null;
    }
    if (profileTimeoutRef.current) {
      clearTimeout(profileTimeoutRef.current);
      profileTimeoutRef.current = null;
    }
    if (newsTimeoutRef.current) {
      clearTimeout(newsTimeoutRef.current);
      newsTimeoutRef.current = null;
    }
    if (contactTimeoutRef.current) {
      clearTimeout(contactTimeoutRef.current);
      contactTimeoutRef.current = null;
    }
    if (karyakuTimeoutRef.current) {
      clearTimeout(karyakuTimeoutRef.current);
      karyakuTimeoutRef.current = null;
    }
  };

  const closeAllDropdowns = () => {
    clearAllTimeouts();
    isTouchOpenRef.current = false;
    setProfileDropdownOpen(false);
    setServicesDropdownOpen(false);
    setNewsDropdownOpen(false);
    setContactDropdownOpen(false);
    setKaryakuDropdownOpen(false);
  };

  const toggleDropdown = (
    menu: 'profile' | 'services' | 'news' | 'contact' | 'karyaku',
    e?: React.SyntheticEvent
  ) => {
    if (e) {
      e.stopPropagation();
    }
    const now = Date.now();
    // Debounce duplicate events within 350ms (e.g. touchEnd followed by click)
    if (now - lastToggleTimeRef.current < 350) {
      return;
    }
    lastToggleTimeRef.current = now;

    // Menandai menu dibuka oleh tap layar sentuh agar tidak tertutup otomatis oleh phantom mouseleave
    isTouchOpenRef.current = true;
    clearAllTimeouts();

    if (menu === 'profile') {
      const next = !profileDropdownOpen;
      setProfileDropdownOpen(next);
      setServicesDropdownOpen(false);
      setNewsDropdownOpen(false);
      setContactDropdownOpen(false);
      setKaryakuDropdownOpen(false);
      if (next) {
        try {
          import('../pages/OrganizationPage');
          import('../pages/NominativePage');
        } catch {}
      }
    } else if (menu === 'services') {
      const next = !servicesDropdownOpen;
      setServicesDropdownOpen(next);
      setProfileDropdownOpen(false);
      setNewsDropdownOpen(false);
      setContactDropdownOpen(false);
      setKaryakuDropdownOpen(false);
      if (next && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('preload-webviews'));
      }
    } else if (menu === 'news') {
      const next = !newsDropdownOpen;
      setNewsDropdownOpen(next);
      setProfileDropdownOpen(false);
      setServicesDropdownOpen(false);
      setContactDropdownOpen(false);
      setKaryakuDropdownOpen(false);
      if (next) {
        try {
          import('../pages/NewsPage');
        } catch {}
      }
    } else if (menu === 'contact') {
      const next = !contactDropdownOpen;
      setContactDropdownOpen(next);
      setProfileDropdownOpen(false);
      setServicesDropdownOpen(false);
      setNewsDropdownOpen(false);
      setKaryakuDropdownOpen(false);
      if (next) {
        try {
          import('../pages/ContactPage');
          import('../pages/SocialMediaPage');
        } catch {}
      }
    } else if (menu === 'karyaku') {
      const next = !karyakuDropdownOpen;
      setKaryakuDropdownOpen(next);
      setProfileDropdownOpen(false);
      setServicesDropdownOpen(false);
      setNewsDropdownOpen(false);
      setContactDropdownOpen(false);
      if (next && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('preload-webviews'));
      }
    }
  };

  const handleHeaderLeave = () => {
    // Jika dropdown dibuka oleh sentuhan jari di tablet, jangan tutup karena mouse leave
    if (isTouchOpenRef.current) return;
    closeAllDropdowns();
  };

  const handleServicesEnter = () => {
    if (isTouchOpenRef.current) return;
    clearAllTimeouts();
    setProfileDropdownOpen(false);
    setNewsDropdownOpen(false);
    setContactDropdownOpen(false);
    setKaryakuDropdownOpen(false);
    setServicesDropdownOpen(true);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('preload-webviews'));
    }
  };

  const handleServicesLeave = () => {
    if (isTouchOpenRef.current) return;
    clearAllTimeouts();
    servicesTimeoutRef.current = setTimeout(() => {
      setServicesDropdownOpen(false);
    }, 250);
  };

  const handleProfileEnter = () => {
    if (isTouchOpenRef.current) return;
    clearAllTimeouts();
    setServicesDropdownOpen(false);
    setNewsDropdownOpen(false);
    setContactDropdownOpen(false);
    setKaryakuDropdownOpen(false);
    setProfileDropdownOpen(true);
    try {
      import('../pages/OrganizationPage');
      import('../pages/NominativePage');
    } catch {}
  };

  const handleProfileLeave = () => {
    if (isTouchOpenRef.current) return;
    clearAllTimeouts();
    profileTimeoutRef.current = setTimeout(() => {
      setProfileDropdownOpen(false);
    }, 250);
  };

  const handleNewsEnter = () => {
    if (isTouchOpenRef.current) return;
    clearAllTimeouts();
    setProfileDropdownOpen(false);
    setServicesDropdownOpen(false);
    setContactDropdownOpen(false);
    setKaryakuDropdownOpen(false);
    setNewsDropdownOpen(true);
    try {
      import('../pages/NewsPage');
    } catch {}
  };

  const handleNewsLeave = () => {
    if (isTouchOpenRef.current) return;
    clearAllTimeouts();
    newsTimeoutRef.current = setTimeout(() => {
      setNewsDropdownOpen(false);
    }, 250);
  };

  const handleContactEnter = () => {
    if (isTouchOpenRef.current) return;
    clearAllTimeouts();
    setProfileDropdownOpen(false);
    setServicesDropdownOpen(false);
    setNewsDropdownOpen(false);
    setKaryakuDropdownOpen(false);
    setContactDropdownOpen(true);
    try {
      import('../pages/ContactPage');
      import('../pages/SocialMediaPage');
    } catch {}
  };

  const handleContactLeave = () => {
    if (isTouchOpenRef.current) return;
    clearAllTimeouts();
    contactTimeoutRef.current = setTimeout(() => {
      setContactDropdownOpen(false);
    }, 250);
  };

  const handleKaryakuEnter = () => {
    if (isTouchOpenRef.current) return;
    clearAllTimeouts();
    setProfileDropdownOpen(false);
    setServicesDropdownOpen(false);
    setNewsDropdownOpen(false);
    setContactDropdownOpen(false);
    setKaryakuDropdownOpen(true);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('preload-webviews'));
    }
  };

  const handleKaryakuLeave = () => {
    if (isTouchOpenRef.current) return;
    clearAllTimeouts();
    karyakuTimeoutRef.current = setTimeout(() => {
      setKaryakuDropdownOpen(false);
    }, 250);
  };

  const handleDirectHover = () => {
    if (!isTouchOpenRef.current) {
      closeAllDropdowns();
    }
  };

  // Clean up timeouts on unmount and click outside detection
  const navbarRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (navbarRef.current && !navbarRef.current.contains(event.target as Node)) {
        closeAllDropdowns();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      clearAllTimeouts();
    };
  }, []);

  const handleNavClick = (tab: string, path?: string) => {
    closeAllDropdowns();
    setActiveTab(tab, path);
    setMobileMenuOpen(false);
    setMobileOpenSection(null);

    // Immediate event dispatching for sub-tab and hash synchronization
    if (path && path.includes('#')) {
      window.dispatchEvent(new Event('hashchange'));
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nav-subtab-change', { detail: { path } }));
    }
  };

  return (
    <header ref={navbarRef} onMouseLeave={handleHeaderLeave} className="sticky top-0 z-40 w-full shadow-sm bg-transparent">
      {/* Main Navbar - Putih Kaca (Frosted White Glass) */}
      <div className="bg-white/85 backdrop-blur-md text-slate-800 border-b border-slate-200/70 shadow-sm">
        <div className="w-full px-2 sm:px-3">
          <div className="flex items-center justify-between h-12 sm:h-[50px] py-1 gap-2 xl:gap-4">
            
            {/* Logo and Brand */}
            <div 
              onClick={() => handleNavClick('home', '/beranda')}
              onMouseEnter={handleDirectHover}
              className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group select-none shrink-0"
            >
              <div className="h-8 sm:h-9 w-auto flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-200">
                <img 
                  src="/logo.png" 
                  alt="Logo Kabupaten Grobogan" 
                  className="h-8 sm:h-9 w-auto object-contain drop-shadow-sm"
                />
              </div>
              <div className="flex flex-col justify-center">
                <span className="font-extrabold text-xs sm:text-[14px] tracking-tight text-[#0f295c] leading-tight group-hover:text-[#1b56ce] transition-colors whitespace-nowrap">
                  KORWILCAM PURWODADI
                </span>
                <span className="text-[9px] sm:text-[10px] text-slate-500 font-medium leading-tight whitespace-nowrap">
                  Dinas Pendidikan Kabupaten Grobogan
                </span>
              </div>
            </div>

            {/* Desktop Navigation Links */}
            <nav
              ref={desktopNavRef}
              onMouseLeave={() => setHoveredNavKey(null)}
              className="relative hidden lg:flex items-center gap-0.5 xl:gap-1.5 font-semibold text-[14px] xl:text-[15.5px] text-slate-700 shrink-0"
            >
              {/* Aksen biru yang bergeser halus mengikuti kursor / menu aktif */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute left-0 top-0 z-0 rounded-full bg-gradient-to-r from-[#1b56ce] to-[#2467ea] shadow-md shadow-blue-600/25 ${
                  navIndicatorReady
                    ? 'transition-[transform,width,height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : ''
                } ${navIndicator.visible ? 'opacity-100' : 'opacity-0'}`}
                style={{
                  transform: `translate3d(${navIndicator.left}px, ${navIndicator.top}px, 0)`,
                  width: navIndicator.width,
                  height: navIndicator.height,
                }}
              />

              {isHomeVisible && (
                <button
                  ref={(el) => { navItemRefs.current.home = el; }}
                  onClick={() => handleNavClick('home', '/beranda')}
                  onMouseEnter={() => { handleNavHover('home'); handleDirectHover(); }}
                  className={desktopItemClass('home')}
                >
                  Beranda
                </button>
              )}

              {/* Profil Dropdown */}
              {isProfileVisible && (
                <div 
                  className="relative group"
                  onMouseEnter={handleProfileEnter}
                  onMouseLeave={handleProfileLeave}
                >
                  <button
                    ref={(el) => { navItemRefs.current.profile = el; }}
                    type="button"
                    onClick={(e) => toggleDropdown('profile', e)}
                    onTouchEnd={(e) => toggleDropdown('profile', e)}
                    onMouseEnter={() => handleNavHover('profile')}
                    aria-expanded={profileDropdownOpen}
                    aria-haspopup="true"
                    className={desktopItemClass('profile', 'flex items-center gap-1')}
                  >
                    <span>Profil</span>
                    <ChevronDown className={`w-3.5 h-3.5 xl:w-4 xl:h-4 transition-transform duration-200 ${
                      profileDropdownOpen ? 'rotate-180' : ''
                    }`} />
                  </button>

                  <div className={`absolute left-0 top-full pt-1.5 z-50 transition-all duration-150 ease-out ${
                    profileDropdownOpen
                      ? 'opacity-100 visible pointer-events-auto translate-y-0'
                      : 'opacity-0 invisible pointer-events-none -translate-y-1'
                  }`}>
                    {/* Invisible hover bridge to eliminate gap */}
                    <div className="absolute -top-3 inset-x-0 h-5 bg-transparent" />

                    <div className="relative bg-white/95 rounded-xl shadow-xl border border-slate-200/80 p-1.5 space-y-1 backdrop-blur-md">
                      {isItemActive(menuVisibility, 'profile.welcome') && (
                        <button
                          onClick={() => handleNavClick('profile', '/profil#sambutan')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'profile' && (typeof window !== 'undefined' && window.location.hash !== '#struktur')
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Sambutan & Visi Misi</span>
                        </button>
                      )}

                      {isItemActive(menuVisibility, 'profile.structure') && (
                        <button
                          onClick={() => handleNavClick('profile', '/profil#struktur')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'profile' && (typeof window !== 'undefined' && window.location.hash === '#struktur')
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Struktur Organisasi</span>
                        </button>
                      )}

                      {isItemActive(menuVisibility, 'profile.nominative') && (
                        <button
                          onClick={() => handleNavClick('nominatif', '/profil#nominatif')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'nominatif'
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Nominatif</span>
                        </button>
                      )}

                      {isItemActive(menuVisibility, 'profile.organization') && (
                        <button
                          onClick={() => {
                            setSelectedOrganizationSlug(null);
                            handleNavClick('organization', '/profil#organisasi');
                          }}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'organization'
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Organisasi</span>
                        </button>
                      )}

                      {isItemActive(menuVisibility, 'profile.purna-tugas') && (
                        <button
                          onClick={() => handleNavClick('purna-tugas', '/profil#purna-tugas')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'purna-tugas'
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Purna Tugas</span>
                        </button>
                      )}

                      {isItemActive(menuVisibility, 'profile.map') && (
                        <button
                          onClick={() => handleNavClick('profile-map', '/profil/peta-persebaran')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'profile-map'
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Peta Persebaran</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {isSopVisible && (
                <button
                  ref={(el) => { navItemRefs.current.sop = el; }}
                  onClick={() => handleNavClick('sop-pelayanan', '/sop-pelayanan')}
                  onMouseEnter={() => { handleNavHover('sop'); handleDirectHover(); }}
                  className={desktopItemClass('sop')}
                >
                  SOP
                </button>
              )}

              {isSchoolsVisible && (
                <button
                  ref={(el) => { navItemRefs.current.schools = el; }}
                  onClick={() => handleNavClick('schools', '/sekolah')}
                  onMouseEnter={() => { handleNavHover('schools'); handleDirectHover(); }}
                  className={desktopItemClass('schools')}
                >
                  <span>Sekolah</span>
                </button>
              )}

              {isKaryakuVisible && (
                <div
                  className="relative group"
                  onMouseEnter={handleKaryakuEnter}
                  onMouseLeave={handleKaryakuLeave}
                >
                  <button
                    ref={(el) => { navItemRefs.current.karyaku = el; }}
                    type="button"
                    onClick={(e) => toggleDropdown('karyaku', e)}
                    onTouchEnd={(e) => toggleDropdown('karyaku', e)}
                    onMouseEnter={() => handleNavHover('karyaku')}
                    aria-expanded={karyakuDropdownOpen}
                    aria-haspopup="true"
                    className={desktopItemClass('karyaku', 'flex items-center gap-1')}
                  >
                    <span>Karyaku</span>
                    <ChevronDown className={`w-3.5 h-3.5 xl:w-4 xl:h-4 transition-transform duration-200 ${
                      karyakuDropdownOpen ? 'rotate-180' : ''
                    }`} />
                  </button>

                  <div className={`absolute left-0 top-full pt-1.5 z-50 transition-all duration-150 ease-out ${
                    karyakuDropdownOpen
                      ? 'opacity-100 visible pointer-events-auto translate-y-0'
                      : 'opacity-0 invisible pointer-events-none -translate-y-1'
                  }`}>
                    {/* Invisible hover bridge to eliminate gap */}
                    <div className="absolute -top-3 inset-x-0 h-5 bg-transparent" />

                    <div className="relative bg-white/95 rounded-xl shadow-xl border border-slate-200/80 p-1.5 space-y-1 backdrop-blur-md">
                      {isItemActive(menuVisibility, 'karyaku.books') && (
                        <button
                          onClick={() => handleNavClick('karyaku', '/karyaku')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'karyaku'
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Buku</span>
                        </button>
                      )}

                      {isItemActive(menuVisibility, 'karyaku.poetry') && (
                        <button
                          onClick={() => handleNavClick('karyaku-puisi', '/karyaku/puisi')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'karyaku-puisi'
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Puisi</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Berita Dropdown */}
              {isNewsVisible && (
                <div 
                  className="relative group"
                  onMouseEnter={handleNewsEnter}
                  onMouseLeave={handleNewsLeave}
                >
                  <button
                    ref={(el) => { navItemRefs.current.news = el; }}
                    type="button"
                    onClick={(e) => toggleDropdown('news', e)}
                    onTouchEnd={(e) => toggleDropdown('news', e)}
                    onMouseEnter={() => handleNavHover('news')}
                    aria-expanded={newsDropdownOpen}
                    aria-haspopup="true"
                    className={desktopItemClass('news', 'flex items-center gap-1')}
                  >
                    <span>Berita</span>
                    <ChevronDown className={`w-3.5 h-3.5 xl:w-4 xl:h-4 transition-transform duration-200 ${
                      newsDropdownOpen ? 'rotate-180' : ''
                    }`} />
                  </button>

                  <div className={`absolute left-0 top-full pt-1.5 z-50 transition-all duration-150 ease-out ${
                    newsDropdownOpen
                      ? 'opacity-100 visible pointer-events-auto translate-y-0'
                      : 'opacity-0 invisible pointer-events-none -translate-y-1'
                  }`}>
                    {/* Invisible hover bridge to eliminate gap */}
                    <div className="absolute -top-3 inset-x-0 h-5 bg-transparent" />

                    <div className="bg-white/95 rounded-xl shadow-xl border border-slate-200/80 p-1.5 space-y-1 backdrop-blur-md">
                      {isItemActive(menuVisibility, 'news.latest') && (
                        <button
                          onClick={() => handleNavClick('news', '/berita')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'news' && (typeof window === 'undefined' || (!window.location.pathname.includes('/pengumuman') && !window.location.pathname.includes('/agenda') && !window.location.pathname.includes('/prestasi')))
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Berita Terkini</span>
                        </button>
                      )}

                      {isItemActive(menuVisibility, 'news.announcements') && (
                        <button
                          onClick={() => handleNavClick('news', '/berita/pengumuman')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'news' && typeof window !== 'undefined' && window.location.pathname.includes('/pengumuman')
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Pengumuman & Edaran</span>
                        </button>
                      )}

                      {isItemActive(menuVisibility, 'news.agenda') && (
                        <button
                          onClick={() => handleNavClick('news', '/berita/agenda')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'news' && typeof window !== 'undefined' && window.location.pathname.includes('/agenda')
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Agenda Kegiatan</span>
                        </button>
                      )}

                      {isItemActive(menuVisibility, 'news.achievements') && (
                        <button
                          onClick={() => handleNavClick('achievements', '/berita/prestasi')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'achievements'
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Prestasi Siswa & Guru</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Layanan Dropdown */}
              {isServicesVisible && (
                <div 
                  className="relative group"
                  onMouseEnter={handleServicesEnter}
                  onMouseLeave={handleServicesLeave}
                >
                  <button
                    ref={(el) => { navItemRefs.current.services = el; }}
                    type="button"
                    onClick={(e) => toggleDropdown('services', e)}
                    onTouchEnd={(e) => toggleDropdown('services', e)}
                    onMouseEnter={() => handleNavHover('services')}
                    aria-expanded={servicesDropdownOpen}
                    aria-haspopup="true"
                    className={desktopItemClass('services', 'flex items-center gap-1')}
                  >
                    <span>Layanan</span>
                    <ChevronDown className={`w-3.5 h-3.5 xl:w-4 xl:h-4 transition-transform duration-200 ${
                      servicesDropdownOpen ? 'rotate-180' : ''
                    }`} />
                  </button>

                  <div className={`absolute left-0 top-full pt-1.5 max-w-[calc(100vw-24px)] z-50 transition-all duration-150 ease-out ${
                    servicesDropdownOpen
                      ? 'opacity-100 visible pointer-events-auto translate-y-0'
                      : 'opacity-0 invisible pointer-events-none -translate-y-1'
                  }`}>
                    {/* Invisible hover bridge to eliminate gap */}
                    <div className="absolute -top-3 inset-x-0 h-5 bg-transparent" />

                    <div className="relative bg-white/95 rounded-xl shadow-xl border border-slate-200/80 p-1.5 space-y-1 backdrop-blur-md">
                      {/* 1. Persyaratan Pelayanan */}
                      {isItemActive(menuVisibility, 'services.requirements') && (
                        <button
                          type="button"
                          onClick={() => handleNavClick('service-requirements', '/layanan/persyaratan-pelayanan')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'service-requirements' 
                              ? 'bg-blue-50 text-[#1b56ce] font-bold' 
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Persyaratan Pelayanan</span>
                        </button>
                      )}

                      {/* 1. Unduh Berkas */}
                      {isItemActive(menuVisibility, 'services.downloads') && (
                        <button
                          type="button"
                          onClick={() => handleNavClick('downloads', '/layanan/unduh-berkas')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'downloads' 
                              ? 'bg-blue-50 text-[#1b56ce] font-bold' 
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Unduh Berkas</span>
                        </button>
                      )}

                      {/* 2. Peminjaman Aula */}
                      {isItemActive(menuVisibility, 'services.aula') && (
                        <button
                          type="button"
                          onClick={() => handleNavClick('service-aula', '/layanan/peminjaman-aula')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'service-aula' 
                              ? 'bg-blue-50 text-[#1b56ce] font-bold' 
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Peminjaman Aula</span>
                        </button>
                      )}

                      {/* 3. Surat Cuti */}
                      {isItemActive(menuVisibility, 'services.cuti') && (
                        <button
                          type="button"
                          onClick={() => handleNavClick('service-cuti', '/layanan/surat-cuti')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'service-cuti' 
                              ? 'bg-blue-50 text-[#1b56ce] font-bold' 
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Surat Cuti</span>
                        </button>
                      )}

                      {/* 4. Survey Pelayanan */}
                      {isItemActive(menuVisibility, 'services.survey') && (
                        <button
                          type="button"
                          onClick={() => handleNavClick('service-survey', '/layanan/survey-pelayanan')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'service-survey' 
                              ? 'bg-blue-50 text-[#1b56ce] font-bold' 
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Survey Pelayanan</span>
                        </button>
                      )}

                      {/* 5. Permintaan Data */}
                      {isItemActive(menuVisibility, 'services.data-request') && (
                        <button
                          type="button"
                          onClick={() => handleNavClick('service-permintaan-data', dataRequestPath)}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap cursor-pointer ${
                            activeTab === 'service-permintaan-data' 
                              ? 'bg-blue-50 text-[#1b56ce] font-bold' 
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <span>Permintaan Data</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {isGalleryVisible && (
                <button
                  ref={(el) => { navItemRefs.current.gallery = el; }}
                  onClick={() => handleNavClick('gallery', '/galeri')}
                  onMouseEnter={() => { handleNavHover('gallery'); handleDirectHover(); }}
                  className={desktopItemClass('gallery')}
                >
                  Galeri
                </button>
              )}

              {/* Kontak Dropdown (Kontak & Pengaduan, Sos Med) */}
              {isContactVisible && (
                <div 
                  className="relative group"
                  onMouseEnter={handleContactEnter}
                  onMouseLeave={handleContactLeave}
                >
                  <button
                    ref={(el) => { navItemRefs.current.contact = el; }}
                    type="button"
                    onClick={(e) => toggleDropdown('contact', e)}
                    onTouchEnd={(e) => toggleDropdown('contact', e)}
                    onMouseEnter={() => handleNavHover('contact')}
                    aria-expanded={contactDropdownOpen}
                    aria-haspopup="true"
                    className={desktopItemClass('contact', 'flex items-center gap-1')}
                  >
                    <span>Kontak</span>
                    <ChevronDown className={`w-3.5 h-3.5 xl:w-4 xl:h-4 transition-transform duration-200 ${
                      contactDropdownOpen ? 'rotate-180' : ''
                    }`} />
                  </button>

                  <div className={`absolute right-0 top-full pt-1.5 z-50 transition-all duration-150 ease-out ${
                    contactDropdownOpen
                      ? 'opacity-100 visible pointer-events-auto translate-y-0'
                      : 'opacity-0 invisible pointer-events-none -translate-y-1'
                  }`}>
                    {/* Invisible hover bridge to eliminate gap */}
                    <div className="absolute -top-3 inset-x-0 h-5 bg-transparent" />

                    <div className="relative bg-white/95 rounded-xl shadow-xl border border-slate-200/80 p-1.5 space-y-1 backdrop-blur-md min-w-[190px]">
                      {isItemActive(menuVisibility, 'contact.office') && (
                        <button
                          onClick={() => handleNavClick('contact', '/kontak')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap flex items-center gap-2.5 cursor-pointer ${
                            activeTab === 'contact'
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <Phone className="w-4 h-4 text-[#1b56ce]" />
                          <span>Kontak & Pengaduan</span>
                        </button>
                      )}

                      {isItemActive(menuVisibility, 'contact.social') && (
                        <button
                          onClick={() => handleNavClick('social-media', '/media-sosial')}
                          className={`w-full text-left px-3.5 py-2 text-[14px] rounded-lg transition-colors font-semibold whitespace-nowrap flex items-center gap-2.5 cursor-pointer ${
                            activeTab === 'social-media'
                              ? 'bg-blue-50 text-[#1b56ce] font-bold'
                              : 'text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/70'
                          }`}
                        >
                          <Share2 className="w-4 h-4 text-[#1b56ce]" />
                          <span>Sos Med</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </nav>

            {/* Mobile menu button */}
            <div className="flex lg:hidden items-center gap-2">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-1.5 rounded-lg text-slate-700 hover:text-[#1b56ce] hover:bg-blue-50/80 focus:outline-none transition-colors"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>

          </div>
        </div>
      </div>

      {/* Mobile Drawer Overlay & Sidebar (Sesuai Desain Gambar 2: Off-canvas White Sidebar dari Kanan) */}
      {mobileMenuOpen && (
        <div className="lg:hidden">
          {/* 1. Backdrop Gelap Semi-Transparan */}
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 transition-opacity duration-300 animate-in fade-in"
            aria-hidden="true"
          />

          {/* 2. White Sidebar Panel (Slide-in dari Kanan) */}
          <div className="fixed top-0 bottom-0 right-0 z-50 w-[300px] sm:w-[340px] max-w-[85vw] bg-white shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out animate-in slide-in-from-right">
            {/* Header Sidebar: Judul "Menu Navigasi" & Tombol Tutup (X) */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-800 tracking-tight">
                Menu Navigasi
              </h2>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 -mr-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors focus:outline-none cursor-pointer"
                aria-label="Tutup menu navigasi"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {/* ===== MENU MOBILE: 9 MENU UTAMA (SAMAKAN DENGAN DESKTOP) ===== */}
              <div className="space-y-1">
                {/* 1. Beranda */}
                {isHomeVisible && (
                  <button
                    type="button"
                    onClick={() => handleNavClick('home', '/beranda')}
                    className={mobileTopItemClass(activeTab === 'home')}
                  >
                    <span className="flex items-center gap-2.5">
                      <Home className={`w-4 h-4 ${activeTab === 'home' ? 'text-sky-600' : 'text-slate-400'}`} />
                      <span>Beranda</span>
                    </span>
                  </button>
                )}

                {/* 2. Profil (accordion) */}
                {isProfileVisible && (
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleMobileSection('profile')}
                      aria-expanded={mobileOpenSection === 'profile'}
                      aria-controls="mobile-submenu-profile"
                      className={mobileTopItemClass(isProfileTabActive || mobileOpenSection === 'profile')}
                    >
                      <span className="flex items-center gap-2.5">
                        <ShieldCheck className={`w-4 h-4 ${isProfileTabActive ? 'text-sky-600' : 'text-slate-400'}`} />
                        <span>Profil</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          mobileOpenSection === 'profile' ? 'rotate-180 text-sky-600' : 'text-slate-400'
                        }`}
                      />
                    </button>

                    <div
                      id="mobile-submenu-profile"
                      aria-hidden={mobileOpenSection !== 'profile'}
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        mobileOpenSection === 'profile' ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div
                          className={`ml-4 mt-1 space-y-0.5 border-l-2 border-sky-100 pl-3 pr-1 pb-1 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            mobileOpenSection === 'profile' ? 'translate-y-0' : '-translate-y-1'
                          }`}
                        >
                          {isItemActive(menuVisibility, 'profile.welcome') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('profile', '/profil#sambutan')}
                              className={mobileSubItemClass(activeTab === 'profile' && (typeof window === 'undefined' || window.location.hash !== '#struktur'))}
                            >
                              Sambutan & Visi Misi
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'profile.structure') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('profile', '/profil#struktur')}
                              className={mobileSubItemClass(activeTab === 'profile' && typeof window !== 'undefined' && window.location.hash === '#struktur')}
                            >
                              Struktur Organisasi
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'profile.nominative') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('nominatif', '/profil#nominatif')}
                              className={mobileSubItemClass(activeTab === 'nominatif')}
                            >
                              Nominatif Guru & Tendik
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'profile.organization') && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedOrganizationSlug(null);
                                handleNavClick('organization', '/profil#organisasi');
                              }}
                              className={mobileSubItemClass(activeTab === 'organization')}
                            >
                              Organisasi Mitra & Profesi
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'profile.purna-tugas') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('purna-tugas', '/profil#purna-tugas')}
                              className={mobileSubItemClass(activeTab === 'purna-tugas')}
                            >
                              Purna Tugas
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'profile.map') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('profile-map', '/profil/peta-persebaran')}
                              className={mobileSubItemClass(activeTab === 'profile-map')}
                            >
                              <span>Peta Persebaran</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. SOP */}
                {isSopVisible && (
                  <button
                    type="button"
                    onClick={() => handleNavClick('sop-pelayanan', '/sop-pelayanan')}
                    className={mobileTopItemClass(activeTab === 'sop-pelayanan')}
                  >
                    <span className="flex items-center gap-2.5">
                      <FileCheck className={`w-4 h-4 ${activeTab === 'sop-pelayanan' ? 'text-sky-600' : 'text-slate-400'}`} />
                      <span>SOP</span>
                    </span>
                  </button>
                )}

                {/* 4. Sekolah */}
                {isSchoolsVisible && (
                  <button
                    type="button"
                    onClick={() => handleNavClick('schools', '/sekolah')}
                    className={mobileTopItemClass(activeTab === 'schools')}
                  >
                    <span className="flex items-center gap-2.5">
                      <GraduationCap className={`w-4 h-4 ${activeTab === 'schools' ? 'text-sky-600' : 'text-slate-400'}`} />
                      <span>Sekolah</span>
                    </span>
                  </button>
                )}

                {/* 5. Karyaku (accordion) */}
                {isKaryakuVisible && (
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleMobileSection('karyaku')}
                      aria-expanded={mobileOpenSection === 'karyaku'}
                      aria-controls="mobile-submenu-karyaku"
                      className={mobileTopItemClass(isKaryakuTabActive || mobileOpenSection === 'karyaku')}
                    >
                      <span className="flex items-center gap-2.5">
                        <BookOpen className={`w-4 h-4 ${isKaryakuTabActive ? 'text-sky-600' : 'text-slate-400'}`} />
                        <span>Karyaku</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          mobileOpenSection === 'karyaku' ? 'rotate-180 text-sky-600' : 'text-slate-400'
                        }`}
                      />
                    </button>

                    <div
                      id="mobile-submenu-karyaku"
                      aria-hidden={mobileOpenSection !== 'karyaku'}
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        mobileOpenSection === 'karyaku' ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div
                          className={`ml-4 mt-1 space-y-0.5 border-l-2 border-sky-100 pl-3 pr-1 pb-1 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            mobileOpenSection === 'karyaku' ? 'translate-y-0' : '-translate-y-1'
                          }`}
                        >
                          {isItemActive(menuVisibility, 'karyaku.books') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('karyaku', '/karyaku')}
                              className={mobileSubItemClass(activeTab === 'karyaku')}
                            >
                              Buku
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'karyaku.poetry') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('karyaku-puisi', '/karyaku/puisi')}
                              className={mobileSubItemClass(activeTab === 'karyaku-puisi')}
                            >
                              Puisi
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. Berita (accordion) */}
                {isNewsVisible && (
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleMobileSection('news')}
                      aria-expanded={mobileOpenSection === 'news'}
                      aria-controls="mobile-submenu-news"
                      className={mobileTopItemClass(isNewsTabActive || mobileOpenSection === 'news')}
                    >
                      <span className="flex items-center gap-2.5">
                        <Newspaper className={`w-4 h-4 ${isNewsTabActive ? 'text-sky-600' : 'text-slate-400'}`} />
                        <span>Berita</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          mobileOpenSection === 'news' ? 'rotate-180 text-sky-600' : 'text-slate-400'
                        }`}
                      />
                    </button>

                    <div
                      id="mobile-submenu-news"
                      aria-hidden={mobileOpenSection !== 'news'}
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        mobileOpenSection === 'news' ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div
                          className={`ml-4 mt-1 space-y-0.5 border-l-2 border-sky-100 pl-3 pr-1 pb-1 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            mobileOpenSection === 'news' ? 'translate-y-0' : '-translate-y-1'
                          }`}
                        >
                          {isItemActive(menuVisibility, 'news.latest') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('news', '/berita')}
                              className={mobileSubItemClass(activeTab === 'news' && (typeof window === 'undefined' || (!window.location.pathname.includes('/pengumuman') && !window.location.pathname.includes('/agenda') && !window.location.pathname.includes('/prestasi'))))}
                            >
                              Berita Terkini
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'news.announcements') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('news', '/berita/pengumuman')}
                              className={mobileSubItemClass(activeTab === 'news' && typeof window !== 'undefined' && window.location.pathname.includes('/pengumuman'))}
                            >
                              Pengumuman & Edaran
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'news.agenda') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('news', '/berita/agenda')}
                              className={mobileSubItemClass(activeTab === 'news' && typeof window !== 'undefined' && window.location.pathname.includes('/agenda'))}
                            >
                              Agenda Kegiatan
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'news.achievements') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('achievements', '/berita/prestasi')}
                              className={mobileSubItemClass(activeTab === 'achievements')}
                            >
                              Prestasi Siswa & Guru
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 7. Layanan (accordion) */}
                {isServicesVisible && (
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleMobileSection('services')}
                      aria-expanded={mobileOpenSection === 'services'}
                      aria-controls="mobile-submenu-services"
                      className={mobileTopItemClass(isServicesTabActive || mobileOpenSection === 'services')}
                    >
                      <span className="flex items-center gap-2.5">
                        <Briefcase className={`w-4 h-4 ${isServicesTabActive ? 'text-sky-600' : 'text-slate-400'}`} />
                        <span>Layanan</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          mobileOpenSection === 'services' ? 'rotate-180 text-sky-600' : 'text-slate-400'
                        }`}
                      />
                    </button>

                    <div
                      id="mobile-submenu-services"
                      aria-hidden={mobileOpenSection !== 'services'}
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        mobileOpenSection === 'services' ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div
                          className={`ml-4 mt-1 space-y-0.5 border-l-2 border-sky-100 pl-3 pr-1 pb-1 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            mobileOpenSection === 'services' ? 'translate-y-0' : '-translate-y-1'
                          }`}
                        >
                          {isItemActive(menuVisibility, 'services.requirements') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('service-requirements', '/layanan/persyaratan-pelayanan')}
                              className={mobileSubItemClass(activeTab === 'service-requirements')}
                            >
                              Persyaratan Pelayanan
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'services.downloads') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('downloads', '/layanan/unduh-berkas')}
                              className={mobileSubItemClass(activeTab === 'downloads')}
                            >
                              Unduh Berkas & Dokumen
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'services.aula') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('service-aula', '/layanan/peminjaman-aula')}
                              className={mobileSubItemClass(activeTab === 'service-aula')}
                            >
                              Peminjaman Aula
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'services.cuti') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('service-cuti', '/layanan/surat-cuti')}
                              className={mobileSubItemClass(activeTab === 'service-cuti')}
                            >
                              Surat Cuti ASN
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'services.survey') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('service-survey', '/layanan/survey-pelayanan')}
                              className={mobileSubItemClass(activeTab === 'service-survey')}
                            >
                              Survey Pelayanan
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'services.data-request') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('service-permintaan-data', dataRequestPath)}
                              className={mobileSubItemClass(activeTab === 'service-permintaan-data')}
                            >
                              Permintaan Data
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 8. Galeri */}
                {isGalleryVisible && (
                  <button
                    type="button"
                    onClick={() => handleNavClick('gallery', '/galeri')}
                    className={mobileTopItemClass(activeTab === 'gallery')}
                  >
                    <span className="flex items-center gap-2.5">
                      <ImageIcon className={`w-4 h-4 ${activeTab === 'gallery' ? 'text-sky-600' : 'text-slate-400'}`} />
                      <span>Galeri</span>
                    </span>
                  </button>
                )}

                {/* 9. Kontak (accordion) */}
                {isContactVisible && (
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleMobileSection('contact')}
                      aria-expanded={mobileOpenSection === 'contact'}
                      aria-controls="mobile-submenu-contact"
                      className={mobileTopItemClass(isContactTabActive || mobileOpenSection === 'contact')}
                    >
                      <span className="flex items-center gap-2.5">
                        <Phone className={`w-4 h-4 ${isContactTabActive ? 'text-sky-600' : 'text-slate-400'}`} />
                        <span>Kontak</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          mobileOpenSection === 'contact' ? 'rotate-180 text-sky-600' : 'text-slate-400'
                        }`}
                      />
                    </button>

                    <div
                      id="mobile-submenu-contact"
                      aria-hidden={mobileOpenSection !== 'contact'}
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        mobileOpenSection === 'contact' ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div
                          className={`ml-4 mt-1 space-y-0.5 border-l-2 border-sky-100 pl-3 pr-1 pb-1 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            mobileOpenSection === 'contact' ? 'translate-y-0' : '-translate-y-1'
                          }`}
                        >
                          {isItemActive(menuVisibility, 'contact.office') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('contact', '/kontak')}
                              className={mobileSubItemClass(activeTab === 'contact')}
                            >
                              Kontak & Pengaduan
                            </button>
                          )}
                          {isItemActive(menuVisibility, 'contact.social') && (
                            <button
                              type="button"
                              onClick={() => handleNavClick('social-media', '/media-sosial')}
                              className={mobileSubItemClass(activeTab === 'social-media')}
                            >
                              Media Sosial Resmi
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
