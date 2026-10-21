import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, Volume2, VolumeX, CheckCircle, ExternalLink, ShieldCheck, AlertCircle, Play } from 'lucide-react';
import { Inquiry } from '../data/mockInquiries';

interface NotificationCenterProps {
  inquiries: Inquiry[];
  onSelectInquiry: (inquiryId: string) => void;
}

export interface NotificationItem {
  id: string;
  inqId: string;
  customerName: string;
  serviceType: string;
  createdAt: string;
  timeStr: string;
  isRead: boolean;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ inquiries, onSelectInquiry }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('hb_sound_enabled');
    return saved !== null ? JSON.parse(saved) : true;
  });
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  );
  const [permissionBannerDismissed, setPermissionBannerDismissed] = useState(false);

  const prevInquiriesMapRef = useRef<Map<string, Inquiry>>(new Map());
  const isInitialLoadRef = useRef<boolean>(true);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Save sound setting
  useEffect(() => {
    localStorage.setItem('hb_sound_enabled', JSON.stringify(soundEnabled));
  }, [soundEnabled]);

  // Play synthetic short clear chime using Web Audio API
  const playChime = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtx();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.setValueAtTime(880, now + 0.1); // A5

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.5);
    } catch (e) {
      console.error('[알림 진단] 알림음 재생 실패:', e);
    }
  }, [soundEnabled]);

  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) {
      alert('이 브라우저는 데스크톱 알림을 지원하지 않습니다.');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      console.log('[알림 진단] 브라우저 알림 권한:', perm);
      if (perm === 'granted') {
        alert('데스크톱 알림 권한이 허용되었습니다. 이제 신규 접수 시 알림이 전송됩니다.');
      } else if (perm === 'denied') {
        alert('알림 권한이 차단되었습니다. 브라우저 설정에서 알림 권한을 허용해 주세요.');
      }
    } catch (e) {
      console.error('[알림 진단] 권한 요청 오류:', e);
    }
  };

  // Core notification execution function
  const triggerNewInquiryNotification = useCallback((item: Inquiry, isTest = false) => {
    console.log('[알림 진단] 신규 문의 감지 / 테스트 실행, 문서 ID:', item.id);

    const koreanTimeFormatter = new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const createdAtDate = item.createdAt ? new Date(item.createdAt) : new Date();
    const timeStr = koreanTimeFormatter.format(createdAtDate);

    // Add to Notification Center state
    const newNotif: NotificationItem = {
      id: `notif-${item.id}-${Date.now()}`,
      inqId: item.id,
      customerName: item.customerName || '고객',
      serviceType: item.serviceType || '일반청소',
      createdAt: item.createdAt || new Date().toISOString(),
      timeStr,
      isRead: false,
    };

    setNotifications(prev => [newNotif, ...prev]);

    // Play sound
    playChime();

    // Check permission and trigger Web Desktop Notification
    console.log('[알림 진단] 브라우저 알림 권한:', Notification.permission);
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        console.log('[알림 진단] Notification API 호출');
        const notificationTitle = isTest ? '🔔 [테스트] 홈밸런스 신규 상담 접수' : '🔔 홈밸런스 신규 상담 접수';
        const notificationBody = `새로운 청소 상담이 접수되었습니다.\n고객명: ${item.customerName || '고객'}\n서비스: ${item.serviceType || '일반청소'}\n접수시간: ${timeStr}`;

        const notification = new Notification(notificationTitle, {
          body: notificationBody,
          icon: '/favicon.ico',
          requireInteraction: true,
        } as any);

        notification.onclick = () => {
          window.focus();
          onSelectInquiry(item.id);
          notification.close();
        };

        console.log('[알림 진단] 브라우저 알림 생성 성공');
      } catch (e: any) {
        console.error('[알림 진단] 알림 생성 실패: 오류 메시지', e?.message || e);
      }
    } else {
      console.warn('[알림 진단] 알림 생성 실패: 권한이 granted가 아님 (현재:', Notification.permission, ')');
    }
  }, [playChime, onSelectInquiry]);

  // Test Notification Handler
  const handleTestNotification = () => {
    const testInquiry: Inquiry = {
      id: `test-${Date.now()}`,
      code: `HB-${Date.now()}`,
      customerName: '홍길동',
      phone: '010-1234-5678',
      serviceType: '입주청소',
      address: '서울특별시 강남구 테헤란로 123',
      detailedAddress: '101동 1004호',
      spaceSize: '32평',
      balconyCount: '베란다 3개',
      desiredDate: '2026-10-25 오전 10:00',
      additionalCare: '줄눈시공, 탄성코트',
      customerMemo: '테스트 알림입니다.',
      status: '대기 중',
      assignedManager: '상담사',
      createdAt: new Date().toISOString(),
      agreePrivacy: true,
    };

    triggerNewInquiryNotification(testInquiry, true);
  };

  // Check new inquiries and trigger notifications on Firestore inquiries update
  useEffect(() => {
    console.log('[알림 진단] Firestore 실시간 데이터 수신, 총 건수:', inquiries?.length || 0);
    if (!inquiries || inquiries.length === 0) return;

    if (isInitialLoadRef.current) {
      // Initialize existing IDs without triggering notifications
      inquiries.forEach(item => {
        prevInquiriesMapRef.current.set(item.id, item);
      });
      isInitialLoadRef.current = false;
      console.log('[알림 진단] 최초 스냅샷 처리 완료, 기존 문서 수:', prevInquiriesMapRef.current.size);
      return;
    }

    const newItems: Inquiry[] = [];

    inquiries.forEach(item => {
      const existing = prevInquiriesMapRef.current.get(item.id);
      if (!existing) {
        // Completely new document added to Firestore
        newItems.push(item);
        prevInquiriesMapRef.current.set(item.id, item);
      } else {
        // Update existing document (status/manager changes etc.) -> Do NOT trigger notification
        prevInquiriesMapRef.current.set(item.id, item);
      }
    });

    if (newItems.length > 0) {
      console.log('[알림 진단] 새로운 문서 감지됨, 건수:', newItems.length);
      newItems.forEach(item => {
        triggerNewInquiryNotification(item, false);
      });
    }
  }, [inquiries, triggerNewInquiryNotification]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const handleNotificationClick = (notif: NotificationItem) => {
    setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, isRead: true } : n));
    onSelectInquiry(notif.inqId);
    setIsOpen(false);
  };

  return (
    <div className="relative flex items-center gap-2.5">
      {/* Test Notification Button */}
      <button
        onClick={handleTestNotification}
        className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 shadow-sm"
        title="테스트 알림 발생 (클릭 시 바탕화면 알림 테스트)"
      >
        <Play className="w-3.5 h-3.5 fill-blue-600" />
        <span>알림 테스트</span>
      </button>

      {/* Browser Notification Permission Banner / Button if not granted */}
      {notificationPermission !== 'granted' && !permissionBannerDismissed && (
        <div className="hidden md:flex items-center gap-2 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-lg text-xs text-blue-800">
          <AlertCircle className="w-4 h-4 text-blue-600 shrink-0" />
          <span>실시간 알림을 받으려면 권한을 허용해 주세요.</span>
          <button
            onClick={requestNotificationPermission}
            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded text-[11px] transition-colors"
          >
            알림 활성화
          </button>
          <button
            onClick={() => setPermissionBannerDismissed(true)}
            className="text-blue-400 hover:text-blue-600 text-[11px] ml-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Sound Toggle Button */}
      <button
        onClick={() => setSoundEnabled(!soundEnabled)}
        className={`p-2 rounded-lg border text-xs font-medium transition-colors flex items-center gap-1.5 ${
          soundEnabled 
            ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100' 
            : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
        }`}
        title={soundEnabled ? '알림음 켜짐 (클릭하여 끄기)' : '알림음 꺼짐 (클릭하여 켜기)'}
      >
        {soundEnabled ? <Volume2 className="w-4 h-4 text-slate-600" /> : <VolumeX className="w-4 h-4 text-amber-600" />}
        <span className="hidden sm:inline">{soundEnabled ? '알림음 켜짐' : '알림음 꺼짐'}</span>
      </button>

      {/* Bell Notification Icon */}
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-700 transition-colors"
          title="알림 센터"
          aria-label="알림 센터"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm animate-pulse">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* Dropdown Notification Panel */}
        {isOpen && (
          <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-slate-900">신규 상담 알림 센터</span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold rounded-full">
                    읽지 않음 {unreadCount}건
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-[11px] text-blue-600 hover:underline font-medium"
                  >
                    모두 읽음
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-slate-400 hover:text-slate-600 text-xs font-semibold px-1.5 py-0.5"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {notifications.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  아직 수신된 신규 알림이 없습니다.
                </div>
              ) : (
                notifications.map(notif => (
                  <div
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`p-3.5 hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 ${
                      !notif.isRead ? 'bg-blue-50/40' : 'bg-white'
                    }`}
                  >
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${!notif.isRead ? 'bg-blue-600' : 'bg-transparent'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs text-slate-900 truncate">
                          {notif.customerName} 고객님 ({notif.serviceType})
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">{notif.timeStr} 접수</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        새로운 청소 견적 상담이 접수되었습니다. 클릭하여 상세 내용을 확인하세요.
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {notificationPermission !== 'granted' && (
              <div className="p-3 bg-amber-50 border-t border-amber-100 flex items-center justify-between text-xs">
                <span className="text-amber-800 text-[11px]">브라우저 바탕화면 알림 권한 필요</span>
                <button
                  onClick={requestNotificationPermission}
                  className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded font-semibold text-[11px] transition-colors shadow-sm"
                >
                  권한 허용
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
