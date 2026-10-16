import React, { useState } from 'react';
import { Header } from './components/Header';
import { Sidebar, DashboardTab } from './components/Sidebar';
import { InquiryDashboard } from './components/InquiryDashboard';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { Login } from './components/Login';
import { initialInquiries, Inquiry } from './data/mockInquiries';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [currentTab, setCurrentTab] = useState<DashboardTab>('inquiries');
  const [inquiries, setInquiries] = useState<Inquiry[]>(initialInquiries);

  const handleUpdateInquiry = (updated: Inquiry) => {
    setInquiries(inquiries.map(item => item.id === updated.id ? updated : item));
  };

  const handleGoToUserView = () => {
    alert('홈밸런스 사용자 견적 신청 메인 페이지로 이동합니다. (현재 관리자 대시보드 모드)');
  };

  const handleLogout = () => {
    if (window.confirm('관리자 계정에서 로그아웃하시겠습니까?')) {
      setIsLoggedIn(false);
      alert('로그아웃되었습니다.');
    }
  };

  const counts = {
    inquiries: inquiries.filter(i => 
      (i.serviceType.includes('입주청소') || i.serviceType.includes('이사청소') || i.serviceType.includes('거주')) && 
      i.dateStr.includes('10. 13') && 
      i.status !== '상담 완료'
    ).length,
    commercial: inquiries.filter(i => 
      (!i.serviceType.includes('입주청소') && !i.serviceType.includes('이사청소') && !i.serviceType.includes('거주')) && 
      i.dateStr.includes('10. 13') && 
      i.status !== '상담 완료'
    ).length,
  };

  if (!isLoggedIn) {
    return <Login onLoginSuccess={() => setIsLoggedIn(true)} />;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-900 antialiased selection:bg-blue-600 selection:text-white">
      {/* Top Header */}
      <Header onGoToUserView={handleGoToUserView} onLogout={handleLogout} />

      {/* Main Layout Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar Navigation */}
        <Sidebar currentTab={currentTab} onTabChange={setCurrentTab} counts={counts} />

        {/* Content Viewport */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {currentTab === 'inquiries' && (
              <InquiryDashboard type="residential" inquiries={inquiries} onUpdateInquiry={handleUpdateInquiry} />
            )}
            {currentTab === 'commercial' && (
              <InquiryDashboard type="commercial" inquiries={inquiries} onUpdateInquiry={handleUpdateInquiry} />
            )}
            {currentTab === 'analytics' && <AnalyticsDashboard />}
          </div>
        </main>
      </div>
    </div>
  );
}
