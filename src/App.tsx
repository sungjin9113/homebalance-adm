import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, setDoc } from 'firebase/firestore';
import { db, auth } from './firebase';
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
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [firestoreError, setFirestoreError] = useState<'none' | 'permission-denied' | 'empty' | 'error'>('none');

  const formatCreatedAt = (createdAt: any) => {
    if (!createdAt) return '방금 전';
    try {
      const date = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
      if (isNaN(date.getTime())) return String(createdAt);
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const dd = String(date.getDate()).padStart(2, '0');
      const hours = date.getHours();
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? '오후' : '오전';
      const h12 = hours % 12 || 12;
      return `${yyyy}. ${mm}. ${dd}. ${ampm} ${h12}:${minutes}`;
    } catch {
      return String(createdAt);
    }
  };

  useEffect(() => {
    if (!import.meta.env.VITE_FIREBASE_API_KEY) {
      console.log('[Firestore] VITE_FIREBASE_API_KEY not found. Using local initial data.');
      setInquiries(initialInquiries);
      setIsLoading(false);
      setFirestoreError('empty');
      return;
    }

    try {
      const unsubscribe = onSnapshot(collection(db, 'inquiries'), (snapshot) => {
        setIsLoading(false);
        if (!snapshot.empty) {
          const remoteInquiries: Inquiry[] = snapshot.docs.map(docSnap => {
            const data = docSnap.data();
            return {
              id: docSnap.id,
              code: data.code || docSnap.id.slice(0, 15),
              dateStr: formatCreatedAt(data.createdAt || data.dateStr),
              tag: data.tag || '신규',
              status: data.status || '대기 중',
              serviceType: data.serviceType || '입주청소',
              customerName: data.customerName || data.name || '고객',
              phone: data.phone || data.phoneNumber || '010-0000-0000',
              address: data.address || data.region || '주소 미입력',
              assignedManager: data.assignedManager || '상담사',
              desiredDate: data.desiredDate || '미정',
              spaceSize: data.spaceSize || '평수 미입력',
              housingStructure: data.housingStructure || '아파트',
              roomInfo: data.roomInfo || '정보 없음',
              detailedAddress: data.detailedAddress || data.address || '',
              additionalCare: data.additionalCare || '없음',
              memo: data.memo || '',
              weeklyFrequency: data.weeklyFrequency || '',
              category: data.category || 'residential',
            } as Inquiry;
          });
          setInquiries(remoteInquiries);
          setFirestoreError('none');
          console.log(`[Firestore] Successfully loaded ${remoteInquiries.length} inquiries from collection 'inquiries'.`);
        } else {
          setInquiries([]);
          setFirestoreError('empty');
          console.log("[Firestore] Collection 'inquiries' is empty.");
        }
      }, (error) => {
        setIsLoading(false);
        console.error('[Firestore Error Code]:', error.code);
        console.warn('[Firestore] Snapshot error message:', error.message);
        if (error.code === 'permission-denied') {
          setFirestoreError('permission-denied');
        } else {
          setFirestoreError('error');
        }
        // Fallback to initial mock data so dashboard remains fully usable
        setInquiries(initialInquiries);
      });

      return () => unsubscribe();
    } catch (e: any) {
      setIsLoading(false);
      console.warn('[Firestore] Failed to initialize listener:', e?.message);
      setFirestoreError('error');
      setInquiries(initialInquiries);
    }
  }, []);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    localStorage.setItem('homebalance_logged_in', 'true');
    console.log('[Admin Auth]: Logged in successfully. Current Auth User UID:', auth.currentUser?.uid || 'none (custom admin session)');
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
        console.log(`[Firestore] Successfully updated inquiry ${updated.id}`);
      }
    } catch (e: any) {
      console.warn('[Firestore Update Error Code]:', e?.code);
      console.warn('Note: Could not update Firestore doc due to permissions or rules:', e?.message);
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
      {/* Top Header */}
      <Header onGoToUserView={handleGoToUserView} onLogout={handleLogout} />

      {/* Main Layout Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar Navigation */}
        <Sidebar currentTab={currentTab} onTabChange={setCurrentTab} counts={counts} />

        {/* Content Viewport */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <div className="max-w-7xl mx-auto space-y-4">
            {/* Firestore Status Banner */}
            {firestoreError === 'permission-denied' && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center justify-between">
                <span>⚠️ Firestore 접근 권한 오류(permission-denied)가 감지되어 기본 샘플 데이터 모드로 동작 중입니다. 보안 규칙을 확인해주세요.</span>
                <span className="font-mono text-[10px]">Project ID: {import.meta.env.VITE_FIREBASE_PROJECT_ID || 'N/A'}</span>
              </div>
            )}
            {isLoading && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-700 flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <span>Firestore에서 실시간 고객 문의 데이터를 불러오는 중입니다...</span>
              </div>
            )}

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
