import React, { useState, useEffect, useCallback } from 'react';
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

  const fetchInquiries = useCallback(async () => {
    const fetchStart = performance.now();
    try {
      const response = await fetch('/api/inquiries', { 
        credentials: 'include',
        headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', 'Pragma': 'no-cache' }
      });
      if (response.status === 401) {
        setIsLoggedIn(false);
        return;
      }
      const text = await response.text();
      const data = text ? JSON.parse(text) : [];
      const fetchEnd = performance.now();

      if (Array.isArray(data)) {
        console.log(`[Edge 실시간 진단] 데이터 수신 완료 - 소요시간: ${(fetchEnd - fetchStart).toFixed(2)}ms, 건수: ${data.length}`);
        setInquiries(data);
      }
      setIsLoading(false);
    } catch (e) {
      console.error('[Edge 실시간 진단] 데이터 수신 오류:', e);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoggedIn === true) {
      fetchInquiries();
      const interval = setInterval(fetchInquiries, 1000); // 1초마다 초고속 동기화
      return () => clearInterval(interval);
    } else if (isLoggedIn === false) {
      setIsLoading(false);
    }
  }, [isLoggedIn, fetchInquiries]);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    setIsLoading(true);
    fetchInquiries();
  };

  const handleUpdateInquiry = async (updated: Inquiry) => {
    const startTime = performance.now();
    const timeStr = new Date().toLocaleTimeString('ko-KR', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 });
    
    console.log(`[상담 동기화 진단] 상태/담당자 변경 요청 - 문서 ID: ${updated.id}, 상태: ${updated.status}, 담당자: ${updated.assignedManager}, 요청시각: ${timeStr}`);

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

      if (res.ok) {
        const endTime = performance.now();
        console.log(`[상담 동기화 진단] Firestore 저장 완료 - 문서 ID: ${updated.id}, 소요시간: ${(endTime - startTime).toFixed(2)}ms`);
      } else {
        console.error(`[상담 동기화 진단] Firestore 저장 실패 - 문서 ID: ${updated.id}`);
      }
    } catch (e) {
      console.error('[상담 동기화 진단] 저장 중 오류 발생:', e);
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
    // We can also trigger expansion if needed or just switch tab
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
            {isLoading && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-700 flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <span>실시간 데이터를 불러오는 중입니다...</span>
              </div>
            )}
            {!isLoading && (
              <>
                {currentTab === 'inquiries' && (
                  <InquiryDashboard type="residential" inquiries={inquiries} onUpdateInquiry={handleUpdateInquiry} />
                )}
                {currentTab === 'commercial' && (
                  <InquiryDashboard type="commercial" inquiries={inquiries} onUpdateInquiry={handleUpdateInquiry} />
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
