import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { Header } from './components/Header';
import { Sidebar, DashboardTab } from './components/Sidebar';
import { InquiryDashboard } from './components/InquiryDashboard';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { Login } from './components/Login';
import { initialInquiries, Inquiry } from './data/mockInquiries';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('homebalance_logged_in') === 'true';
  });
  const [currentTab, setCurrentTab] = useState<DashboardTab>('inquiries');
  const [inquiries, setInquiries] = useState<Inquiry[]>(initialInquiries);

  useEffect(() => {
    if (!import.meta.env.VITE_FIREBASE_API_KEY) {
      return;
    }
    try {
      const unsubscribe = onSnapshot(collection(db, 'inquiries'), (snapshot) => {
        if (!snapshot.empty) {
          const remoteInquiries: Inquiry[] = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as Inquiry));
          setInquiries(remoteInquiries);
        } else {
          // Seed initial data if collection is empty
          initialInquiries.forEach(async (item) => {
            try {
              await setDoc(doc(db, 'inquiries', item.id), item);
            } catch (err) {
              // Ignore permission errors on seed
            }
          });
        }
      }, (error) => {
        console.warn('Firestore permissions or connection note:', error.message);
        // Fallback to local mock data on permission error
        setInquiries(initialInquiries);
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Failed to initialize Firestore listener:', e);
      setInquiries(initialInquiries);
    }
  }, []);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    localStorage.setItem('homebalance_logged_in', 'true');
  };

  const handleUpdateInquiry = async (updated: Inquiry) => {
    setInquiries(inquiries.map(item => item.id === updated.id ? updated : item));
    try {
      if (import.meta.env.VITE_FIREBASE_API_KEY) {
        const docRef = doc(db, 'inquiries', updated.id);
        await updateDoc(docRef, {
          status: updated.status,
          assignedManager: updated.assignedManager,
          memo: updated.memo,
        });
      }
    } catch (e) {
      console.warn('Note: Could not update Firestore doc due to permissions or rules:', e);
    }
  };

  const handleGoToUserView = () => {
    alert('홈밸런스 사용자 견적 신청 메인 페이지로 이동합니다. (현재 관리자 대시보드 모드)');
  };

  const handleLogout = () => {
    if (window.confirm('관리자 계정에서 로그아웃하시겠습니까?')) {
      setIsLoggedIn(false);
      localStorage.removeItem('homebalance_logged_in');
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
    return <Login onLoginSuccess={handleLoginSuccess} />;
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
