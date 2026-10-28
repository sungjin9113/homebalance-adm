import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, Volume2, VolumeX, CheckCircle, ExternalLink, ShieldCheck, AlertCircle, Play, Activity } from 'lucide-react';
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
  receivedAt?: string;
  browserInfo?: string;
  windowId?: string;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ inquiries, onSelectInquiry }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [diagnosticLogs, setDiagnosticLogs] = useState<any[]>([]);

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

  // Unique Window ID and Browser Info for Diagnostics
  const windowIdRef = useRef<string>(`WIN-${Math.random().toString(36).substr(2, 6).toUpperCase()}`);
  const browserInfoRef = useRef<string>(
    typeof navigator !== 'undefined' ? (navigator.userAgent.includes('Edg') ? 'Edge' : navigator.userAgent.includes('Chrome') ? 'Chrome' : 'Other') : 'Unknown'
  );

  // Save sound setting
  useEffect(() => {
    localStorage.setItem('hb_sound_enabled', JSON.stringify(soundEnabled));
  }, [soundEnabled]);

  const addDiagnosticLog = useCallback((logData: any) => {
    setDiagnosticLogs(prev => [logData, ...prev.slice(0, 49)]); // keep last 50
  }, []);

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
      console.error('[홈밸런스 실시간 진단] 알림음 재생 실패:', e);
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
      console.log(`[홈밸런스 실시간 진단] 창 ID: ${windowIdRef.current} | 브라우저: ${browserInfoRef.current} | 권한 요청 결과:`, perm);
      if (perm === 'granted') {
        alert('데스크톱 알림 권한이 허용되었습니다.');
      } else if (perm === 'denied') {
        alert('알림 권한이 차단되었습니다.');
      }
    } catch (e) {
      console.error('[홈밸런스 실시간 진단] 권한 요청 오류:', e);
    }
  };

  // Core notification execution function with detailed diagnostics
  const triggerNewInquiryNotification = useCallback((item: Inquiry, isTest = false) => {
    const callbackTime = new Date();
    const timeString = callbackTime.toLocaleTimeString('ko-KR', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 });

    console.log(`[홈밸런스 실시간 진단] ----------------------------------------`);
    console.log(`[홈밸런스 실시간 진단] 창 ID: ${windowIdRef.current} (${browserInfoRef.current})`);
    console.log(`[홈밸런스 실시간 진단] 문서 ID: ${item.id}`);
    console.log(`[홈밸런스 실시간 진단] onSnapshot 콜백 실행 시각: ${timeString}`);
    console.log(`[홈밸런스 실시간 진단] fromCache: ${(item as any).fromCache ?? false}`);
    console.log(`[홈밸런스 실시간 진단] hasPendingWrites: ${(item as any).hasPendingWrites ?? false}`);
    console.log(`[홈밸런스 실시간 진단] 브라우저 알림 권한: ${Notification.permission}`);

    const diagEntry = {
      windowId: windowIdRef.current,
      browser: browserInfoRef.current,
      inqId: item.id,
      customerName: item.customerName || '고객',
      serviceType: item.serviceType || '일반청소',
      receivedAt: timeString,
      fromCache: (item as any).fromCache ?? false,
      hasPendingWrites: (item as any).hasPendingWrites ?? false,
      status: '수신 완료',
    };
    addDiagnosticLog(diagEntry);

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
      receivedAt: timeString,
      browserInfo: browserInfoRef.current,
      windowId: windowIdRef.current,
    };

    setNotifications(prev => [newNotif, ...prev]);

    // Play sound
    playChime();

    // Check permission and trigger Web Desktop Notification
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        const notificationTitle = isTest ? `🔔 [테스트] 홈밸런스 신규 상담 (${windowIdRef.current})` : '🔔 홈밸런스 신규 상담 접수';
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

        console.log(`[홈밸런스 실시간 진단] 브라우저 알림 생성 성공 (창: ${windowIdRef.current})`);
      } catch (e: any) {
        console.error(`[홈밸런스 실시간 진단] 알림 생성 실패:`, e?.message || e);
      }
    }
  }, [playChime, onSelectInquiry, addDiagnosticLog]);

  // Test Notification Handler
  const handleTestNotification = () => {
    const testInquiry: Inquiry = {
      id: `test-${Date.now()}`,
      code: `HB-${Date.now()}`,
      dateStr: '2026. 10. 27. 오전 10:00',
      tag: '신규 문의',
      customerName: '홍길동',
      phone: '010-1234-5678',
      serviceType: '입주청소',
      address: '서울특별시 강남구 테헤란로 123',
      detailedAddress: '101동 1004호',
      spaceSize: '32평',
      balconyCount: '베란다 3개',
      roomInfo: '베란다 3개',
      housingStructure: '아파트',
      desiredDate: '2026-10-25 오전 10:00',
      additionalCare: '줄눈시공, 탄성코트',
      customerMemo: '테스트 알림입니다.',
      status: '대기 중',
      assignedManager: '상담사',
      memo: '',
      createdAt: new Date().toISOString(),
      agreePrivacy: true,
      category: 'residential',
    };

    triggerNewInquiryNotification(testInquiry, true);
  };

  // Check new inquiries and trigger notifications on Firestore inquiries update
  useEffect(() => {
    const fetchTime = new Date().toLocaleTimeString('ko-KR', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 });
    console.log(`[홈밸런스 실시간 진단] 데이터 수신 이벤트 발생 (창 ID: ${windowIdRef.current}, 브라우저: ${browserInfoRef.current}, 시각: ${fetchTime}, 총 건수: ${inquiries?.length || 0})`);

    if (!inquiries || inquiries.length === 0) return;

    if (isInitialLoadRef.current) {
      inquiries.forEach(item => {
        prevInquiriesMapRef.current.set(item.id, item);
      });
      isInitialLoadRef.current = false;
      console.log(`[홈밸런스 실시간 진단] 최초 스냅샷 처리 완료 (창 ID: ${windowIdRef.current}, 기존 문서 수: ${prevInquiriesMapRef.current.size})`);
      return;
    }

    const newItems: Inquiry[] = [];

    inquiries.forEach(item => {
      const existing = prevInquiriesMapRef.current.get(item.id);
      if (!existing) {
        newItems.push(item);
        prevInquiriesMapRef.current.set(item.id, item);
      } else {
        if (existing.status !== item.status || existing.assignedManager !== item.assignedManager) {
          const updateTime = new Date().toLocaleTimeString('ko-KR', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 });
          console.log(`[상담 동기화 진단] 다른 브라우저/창에서 변경 수신 - 문서 ID: ${item.id}, 변경된 상태: ${item.status}, 담당자: ${item.assignedManager}, 수신시각: ${updateTime}`);
        }
        prevInquiriesMapRef.current.set(item.id, item);
      }
    });

    if (newItems.length > 0) {
      console.log(`[홈밸런스 실시간 진단] 신규 문서 감지됨! (창 ID: ${windowIdRef.current}, 건수: ${newItems.length})`);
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
      {/* Realtime Diagnostic Modal Button */}
      <button
        onClick={() => setIsDiagnosticOpen(true)}
        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 shadow-sm"
        title="실시간 수신 진단 패널 열기"
      >
        <Activity className="w-3.5 h-3.5 text-blue-600" />
        <span className="hidden sm:inline">실시간 진단</span>
        <span className="px-1.5 py-0.2 bg-blue-600 text-white rounded-full text-[10px]">{diagnosticLogs.length}</span>
      </button>

      {/* Test Notification Button */}
      <button
        onClick={handleTestNotification}
        className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 shadow-sm"
        title="테스트 알림 발생"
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
        title={soundEnabled ? '알림음 켜짐' : '알림음 꺼짐'}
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
                        새로운 청소 견적 상담이 접수되었습니다. [창: {notif.windowId}]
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

      {/* Realtime Diagnostic Modal */}
      {isDiagnosticOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-400" />
                <span className="font-bold text-sm">홈밸런스 실시간 수신 진단 패널</span>
              </div>
              <button
                onClick={() => setIsDiagnosticOpen(false)}
                className="text-slate-400 hover:text-white text-sm font-bold px-2 py-1"
              >
                ✕
              </button>
            </div>

            <div className="p-6 bg-slate-50 border-b border-slate-200 text-xs space-y-2 text-slate-700">
              <div className="grid grid-cols-2 gap-4">
                <div><span className="font-semibold">현재 창 고유 ID:</span> <span className="font-mono text-blue-600 font-bold">{windowIdRef.current}</span></div>
                <div><span className="font-semibold">현재 브라우저:</span> <span className="font-mono text-purple-600 font-bold">{browserInfoRef.current}</span></div>
                <div><span className="font-semibold">데스크톱 알림 권한:</span> <span className="font-mono font-bold text-emerald-600">{Notification.permission}</span></div>
                <div><span className="font-semibold">수신된 진단 로그 수:</span> <span className="font-mono font-bold">{diagnosticLogs.length}건</span></div>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                * 동일한 컴퓨터에서 여러 브라우저 창(Chrome, Edge 등)을 띄우고 고객 홈페이지에서 문의를 접수할 때 각 창별 수신 시각과 캐시 상태를 비교할 수 있습니다.
              </p>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3 font-mono text-xs">
              {diagnosticLogs.length === 0 ? (
                <div className="py-12 text-center text-slate-400 font-sans">
                  아직 수신된 실시간 진단 기록이 없습니다. 고객 홈페이지에서 문의를 접수해 보세요.
                </div>
              ) : (
                diagnosticLogs.map((log, index) => (
                  <div key={index} className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-1">
                    <div className="flex items-center justify-between text-[11px] border-b border-slate-100 pb-1.5 text-slate-500 font-sans">
                      <span className="font-bold text-slate-800">문서 ID: {log.inqId}</span>
                      <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-mono font-bold">{log.receivedAt}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                      <div>창 ID: <span className="text-slate-900 font-bold">{log.windowId} ({log.browser})</span></div>
                      <div>고객명: <span className="text-slate-900 font-bold">{log.customerName} ({log.serviceType})</span></div>
                      <div>fromCache: <span className={log.fromCache ? 'text-amber-600' : 'text-emerald-600'}>{String(log.fromCache)}</span></div>
                      <div>hasPendingWrites: <span className="text-slate-900">{String(log.hasPendingWrites)}</span></div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="px-6 py-4 bg-white border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setDiagnosticLogs([])}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
              >
                진단 로그 초기화
              </button>
              <button
                onClick={() => setIsDiagnosticOpen(false)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
