import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { Sidebar, DashboardTab } from './components/Sidebar';
import { InquiryDashboard } from './components/InquiryDashboard';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { Login } from './components/Login';
import { Inquiry } from './data/mockInquiries';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('homebalance_logged_in') === 'true';
  });
  const [currentTab, setCurrentTab] = useState<DashboardTab>('inquiries');
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchInquiries = useCallback(async () => {
    try {
      const response = await fetch('/api/inquiries');
      if (response.status === 401) {
        setIsLoggedIn(false);
        return;
      }
      const data = await response.json();
      setInquiries(data);
      setIsLoading(false);
    } catch (e) {
      console.error('Failed to fetch inquiries:', e);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      fetchInquiries();
      const interval = setInterval(fetchInquiries, 30000); // 30초마다 갱신
      return () => clearInterval(interval);
    } else {
      setIsLoading(false);
    }
  }, [isLoggedIn, fetchInquiries]);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    localStorage.setItem('homebalance_logged_in', 'true');
    fetchInquiries();
  };

  const handleUpdateInquiry = async (updated: Inquiry) => {
    setInquiries(inquiries.map(item => item.id === updated.id ? updated : item));
    try {
      await fetch('/api/inquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: updated.id,
          status: updated.status,
          assignedManager: updated.assignedManager,
          memo: updated.memo,
        }),
      });
    } catch (e) {
      console.error('Failed to update inquiry:', e);
    }
  };

  const handleGoToUserView = () => {
    alert('홈밸런스 사용자 견적 신청 메인 페이지로 이동합니다.');
  };

  const handleLogout = async () => {
    if (window.confirm('관리자 계정에서 로그아웃하시겠습니까?')) {
      // 서버 세션 무효화 API 호출이 필요하다면 여기서 수행
      setIsLoggedIn(false);
      localStorage.removeItem('homebalance_logged_in');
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

  if (!isLoggedIn) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-900 antialiased selection:bg-blue-600 selection:text-white">
      <Header onGoToUserView={handleGoToUserView} onLogout={handleLogout} />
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
                {currentTab === 'analytics' && <AnalyticsDashboard />}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
