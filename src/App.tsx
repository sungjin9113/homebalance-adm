import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { Sidebar, DashboardTab } from './components/Sidebar';
import { InquiryDashboard } from './components/InquiryDashboard';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { Login } from './components/Login';
import { Inquiry } from './data/mockInquiries';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null); // null means checking session
  const [currentTab, setCurrentTab] = useState<DashboardTab>('inquiries');
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeEditingId, setActiveEditingId] = useState<string | null>(null);

  const isFetchingRef = useRef<boolean>(false);
  const hasFetchedOnceRef = useRef<boolean>(false);
  const wsRef = useRef<WebSocket | null>(null);

  // Verify session on mount / page refresh
  useEffect(() => {
    let isMounted = true;
    async function checkSession() {
      try {
        const res = await fetch('/api/verify', { credentials: 'include' });
        if (res.ok) {
          const text = await res.text();
          const data = text ? JSON.parse(text) : {};
          if (isMounted) setIsLoggedIn(data.authenticated);
        } else {
          if (isMounted) setIsLoggedIn(false);
        }
      } catch {
        if (isMounted) setIsLoggedIn(false);
      }
    }
    checkSession();
    return () => { isMounted = false; };
  }, []);

  const fetchInquiries = useCallback(async (isBackground = false) => {
    if (isFetchingRef.current) return;
    if (isBackground && document.hidden) return;

    isFetchingRef.current = true;
    if (!isBackground) setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/inquiries', { credentials: 'include' });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `서버 오류 (${res.status})`);
      }
      const data = await res.json();
      if (Array.isArray(data)) {
        setInquiries(prev => {
          if (!isBackground) return data;
          return data.map(newItem => {
            if (newItem.id === activeEditingId) {
              const existing = prev.find(p => p.id === newItem.id);
              return existing || newItem;
            }
            return newItem;
          });
        });
      } else {
        throw new Error('데이터 형식이 올바르지 않습니다.');
      }
    } catch (e: any) {
      console.error('Failed to fetch inquiries:', e);
      setErrorMsg(e.message || '데이터를 불러오는 중 오류가 발생했습니다.');
    } finally {
      isFetchingRef.current = false;
      if (!isBackground) setIsLoading(false);
    }
  }, [activeEditingId]);

  // WebSocket real-time connection setup with auto-reconnect & resync
  useEffect(() => {
    if (isLoggedIn !== true) return;

    if (!hasFetchedOnceRef.current) {
      hasFetchedOnceRef.current = true;
      fetchInquiries(false);
    }

    let reconnectAttempts = 0;
    let reconnectTimer: any = null;
    let isCancelled = false;

    const connectWebSocket = async () => {
      const baseUrl = (import.meta as any).env?.VITE_REALTIME_WS_URL;
      if (!baseUrl) {
        console.log('[Realtime] VITE_REALTIME_WS_URL not configured. Real-time push disabled.');
        return;
      }

      try {
        const ticketRes = await fetch('/api/ws-ticket', { credentials: 'include' });
        if (ticketRes.status === 401) {
          console.warn('[Realtime] Unauthorized to get WS ticket. Stopping reconnects.');
          return;
        }
        if (!ticketRes.ok) {
          throw new Error('Failed to fetch WS ticket');
        }
        const ticketData = await ticketRes.json();
        const ticket = ticketData.ticket;
        if (!ticket || isCancelled) return;

        const separator = baseUrl.includes('?') ? '&' : '?';
        const wsUrl = `${baseUrl}${separator}ticket=${encodeURIComponent(ticket)}`;

        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          console.log('[Realtime] WebSocket connected successfully');
          reconnectAttempts = 0;
          fetchInquiries(true);
        };

        ws.onmessage = async (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'NEW_INQUIRY' && data.id) {
              const res = await fetch(`/api/inquiries?id=${data.id}`, { credentials: 'include' });
              if (res.ok) {
                const newInq = await res.json();
                setInquiries(prev => {
                  if (prev.some(item => item.id === newInq.id)) return prev;
                  return [newInq, ...prev];
                });
              }
            } else if (data.type === 'INQUIRY_UPDATED' && data.id) {
              const res = await fetch(`/api/inquiries?id=${data.id}`, { credentials: 'include' });
              if (res.ok) {
                const updatedInq = await res.json();
                setInquiries(prev => prev.map(item => {
                  if (item.id === updatedInq.id) {
                    const isEditing = item.id === activeEditingId;
                    return {
                      ...item,
                      ...updatedInq,
                      memo: isEditing ? item.memo : updatedInq.memo,
                    };
                  }
                  return item;
                }));
              }
            }
          } catch (err) {
            console.error('[Realtime] Failed to process message:', err);
          }
        };

        ws.onclose = () => {
          if (isCancelled) return;
          reconnectAttempts++;
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
          console.log(`[Realtime] WebSocket disconnected. Reconnecting in ${delay / 1000}s (attempt ${reconnectAttempts})...`);
          reconnectTimer = setTimeout(connectWebSocket, delay);
        };

        ws.onerror = (err) => {
          console.error('[Realtime] WebSocket error:', err);
          ws.close();
        };
      } catch (e) {
        if (isCancelled) return;
        reconnectAttempts++;
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
        reconnectTimer = setTimeout(connectWebSocket, delay);
      }
    };

    connectWebSocket();

    return () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [isLoggedIn, fetchInquiries]);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
  };

  const handleUpdateInquiry = async (updated: Inquiry) => {
    const previousInquiries = [...inquiries];
    setInquiries(inquiries.map(item => item.id === updated.id ? updated : item));

    try {
      const res = await fetch('/api/inquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          id: updated.id,
          status: updated.status,
          assignedManager: updated.assignedManager,
          memo: updated.memo,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || '저장 실패');
      }
    } catch (e: any) {
      console.error('Update failed:', e);
      alert(`변경 사항 저장 중 오류가 발생했습니다: ${e.message || '다시 시도해주세요.'}`);
      setInquiries(previousInquiries);
    }
  };

  const handleGoToUserView = () => {
    alert('홈밸런스 사용자 견적 신청 메인 페이지로 이동합니다.');
  };

  const handleLogout = async () => {
    if (window.confirm('관리자 계정에서 로그아웃하시겠습니까?')) {
      try {
        await fetch('/api/logout', {
          method: 'POST',
          credentials: 'include',
        });
      } catch (e) {
        console.error('Logout error:', e);
      }
      setIsLoggedIn(false);
      hasFetchedOnceRef.current = false;
      alert('로그아웃되었습니다.');
    }
  };

  const counts = {
    inquiries: inquiries.filter(i => {
      const isRes = (i as any).category === 'residential' || i.serviceType.includes('입주청소') || i.serviceType.includes('이사청소') || i.serviceType.includes('거주');
      return isRes && i.status !== '상담 완료';
    }).length,
    commercial: inquiries.filter(i => {
      const isCom = (i as any).category === 'commercial' || i.serviceType.includes('상가') || i.serviceType.includes('사무실') || i.serviceType.includes('정기청소');
      return isCom && i.status !== '상담 완료';
    }).length,
  };

  // Show loading while checking server session
  if (isLoggedIn === null) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-white">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-300">세션 확인 중...</p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const handleSelectInquiry = (inqId: string) => {
    setCurrentTab('inquiries');
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-900 antialiased selection:bg-blue-600 selection:text-white">
      <Header 
        onGoToUserView={handleGoToUserView} 
        onLogout={handleLogout} 
        inquiries={inquiries} 
        onSelectInquiry={handleSelectInquiry} 
      />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar currentTab={currentTab} onTabChange={setCurrentTab} counts={counts} />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <div className="max-w-7xl mx-auto space-y-4">
            {errorMsg && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center justify-between shadow-sm">
                <span>⚠️ 데이터 조회 오류: {errorMsg}</span>
                <button
                  onClick={() => fetchInquiries(false)}
                  className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-semibold transition-colors"
                >
                  재시도
                </button>
              </div>
            )}
            {isLoading && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-700 flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <span>실시간 데이터를 불러오는 중입니다...</span>
              </div>
            )}
            {!isLoading && (
              <>
                {currentTab === 'inquiries' && (
                  <InquiryDashboard 
                    type="residential" 
                    inquiries={inquiries} 
                    onUpdateInquiry={handleUpdateInquiry} 
                    onEditingIdChange={setActiveEditingId}
                  />
                )}
                {currentTab === 'commercial' && (
                  <InquiryDashboard 
                    type="commercial" 
                    inquiries={inquiries} 
                    onUpdateInquiry={handleUpdateInquiry} 
                    onEditingIdChange={setActiveEditingId}
                  />
                )}
                {currentTab === 'analytics' && <AnalyticsDashboard inquiries={inquiries} />}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
