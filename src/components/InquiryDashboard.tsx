import React, { useState, useMemo, useEffect } from 'react';
import { Inquiry } from '../data/mockInquiries';
import { 
  getRelativeTime, 
  formatKoreanDateTime, 
  formatBalconyText, 
  getSelectedAdditionalServices,
  formatAddressWithDistrict,
  formatContactedAt
} from '../utils/dateUtils';
import { 
  FileSpreadsheet, RefreshCw, Search, Filter, Layers, TrendingUp, 
  Calendar, Clock, UserCheck, CheckCircle2, ChevronDown, ChevronUp, 
  MapPin, Phone, User, Check, AlertCircle, Sparkles as SparklesIcon 
} from 'lucide-react';

interface InquiryDashboardProps {
  inquiries: Inquiry[];
  onUpdateInquiry: (updated: Inquiry) => void;
  type: 'residential' | 'commercial';
  onEditingIdChange?: (id: string | null) => void;
}

export const InquiryDashboard: React.FC<InquiryDashboardProps> = ({ inquiries, onUpdateInquiry, type, onEditingIdChange }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [serviceFilter, setServiceFilter] = useState('전체');
  const [expandedId, setExpandedId] = useState<string | null>('inq-preview-1');

  useEffect(() => {
    onEditingIdChange?.(expandedId);
  }, [expandedId, onEditingIdChange]);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Real-time now state updated every 15s and immediately on tab visibility change
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setNow(new Date());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Temporary local state for editing memos or statuses inside the expanded card
  const [editingMemos, setEditingMemos] = useState<{ [key: string]: string }>({});

  // Filter & Sort logic
  const { baseFiltered, filteredInquiries } = useMemo(() => {
    const base = inquiries.filter(item => {
      const cat = (item as any).category;
      if (cat) {
        return type === 'residential' ? cat === 'residential' : cat === 'commercial';
      }
      const isResidential = item.serviceType.includes('입주청소') || item.serviceType.includes('이사청소') || item.serviceType.includes('거주');
      return type === 'residential' ? isResidential : !isResidential;
    });
    
    const filtered = base.filter(item => {
      const matchSearch = 
        item.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.phone.includes(searchTerm) ||
        item.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.code.toLowerCase().includes(searchTerm.toLowerCase());

      const matchStatus = statusFilter === '전체' || item.status === statusFilter;
      const matchService = serviceFilter === '전체' || item.serviceType.includes(serviceFilter);

      return matchSearch && matchStatus && matchService;
    });
    
    // Sort: 문의 접수 일시(createdAt) 최신순 (내림차순), createdAt이 없는 항목은 하단으로 정렬
    const sorted = [...filtered].sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (timeB !== timeA) {
        if (!timeA) return 1;
        if (!timeB) return -1;
        return timeB - timeA;
      }
      return (b.id || '').localeCompare(a.id || '');
    });

    return { baseFiltered: base, filteredInquiries: sorted };
  }, [inquiries, searchTerm, statusFilter, serviceFilter, type]);

  const totalCount = baseFiltered.length;
  const todayStr = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const thisMonthPrefix = todayStr.slice(0, 8); // e.g., '2026. 10'

  const todayCount = baseFiltered.filter(i => {
    if (!i.createdAt) return false;
    const itemDateStr = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(i.createdAt));
    return itemDateStr === todayStr;
  }).length;

  const thisMonthCount = baseFiltered.filter(i => {
    if (!i.createdAt) return false;
    const itemDateStr = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(i.createdAt));
    return itemDateStr.startsWith(thisMonthPrefix);
  }).length;

  const pendingCount = baseFiltered.filter(i => i.status === '대기 중').length;
  const consultingCount = baseFiltered.filter(i => i.status === '상담 중').length;
  const completedCount = baseFiltered.filter(i => i.status === '상담 완료').length;

  const totalPages = Math.ceil(filteredInquiries.length / itemsPerPage) || 1;
  const paginatedInquiries = filteredInquiries.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleExcelDownload = () => {
    if (filteredInquiries.length === 0) {
      alert('다운로드할 문의 데이터가 없습니다.');
      return;
    }

    let headers: string[] = [];
    let rows: string[][] = [];

    if (type === 'residential') {
      headers = ['문의코드', '접수일시', '고객명', '연락처', '희망날짜', '지역', '공급평수', '베란다', '서비스종류', '진행상태', '담당자', '메모'];
      rows = filteredInquiries.map(i => [
        i.code || '',
        i.dateStr || '',
        i.customerName || '',
        i.phone || '',
        i.desiredDate || '',
        i.address || '',
        i.spaceSize || '',
        i.balconyCount || '',
        i.serviceType || '',
        i.status || '',
        i.assignedManager || '',
        i.memo || '',
      ]);
    } else {
      headers = ['문의코드', '접수일시', '고객사명', '연락처', '지역', '서비스종류', '공간형태', '청소횟수', '진행상태', '담당자', '메모'];
      rows = filteredInquiries.map(i => [
        i.code || '',
        i.dateStr || '',
        i.customerName || '',
        i.phone || '',
        i.address || '',
        i.serviceType || '',
        (i as any).spaceType || (i as any).housingStructure || '',
        (i as any).cleaningFrequency || '',
        i.status || '',
        i.assignedManager || '',
        i.memo || '',
      ]);
    }

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\r\n');

    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `홈밸런스_${type === 'residential' ? '입주이사거주' : '상가사무실'}_문의목록_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveMemo = (inq: Inquiry) => {
    const newMemo = editingMemos[inq.id] !== undefined ? editingMemos[inq.id] : inq.memo;
    onUpdateInquiry({ ...inq, memo: newMemo });
    alert('관리자 상담 메모가 안전하게 저장되었습니다.');
  };

  const handleStatusChange = (inq: Inquiry, newStatus: '대기 중' | '상담 중' | '상담 완료') => {
    onUpdateInquiry({ ...inq, status: newStatus });
  };

  const handleManagerChange = (inq: Inquiry, manager: string) => {
    onUpdateInquiry({ ...inq, assignedManager: manager });
  };

  return (
    <div className="space-y-6">
      {/* Subheader & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{type === 'residential' ? '입주/이사/거주 문의 관리' : '상가/사무실 문의 관리'}</h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExcelDownload}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>엑셀 다운로드</span>
          </button>
          <button
            onClick={() => { setSearchTerm(''); setStatusFilter('전체'); setServiceFilter('전체'); }}
            className="p-2.5 text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
            title="새로고침"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 6 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Card 1 */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">총 접수 문의</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {totalCount} <span className="text-sm font-normal text-slate-500">건</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">이번 달 접수 문의</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {thisMonthCount} <span className="text-sm font-normal text-slate-500">건</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">오늘 접수 문의</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {todayCount} <span className="text-sm font-normal text-slate-500">건</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">대기 중</div>
            <div className="text-2xl font-bold text-amber-600 mt-1 tabular-nums">
              {pendingCount} <span className="text-sm font-normal text-slate-500">건</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* Card 5 */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">상담 중</div>
            <div className="text-2xl font-bold text-blue-600 mt-1 tabular-nums">
              {consultingCount} <span className="text-sm font-normal text-slate-500">건</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Card 6 */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">상담 완료</div>
            <div className="text-2xl font-bold text-emerald-600 mt-1 tabular-nums">
              {completedCount} <span className="text-sm font-normal text-slate-500">건</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="연락처, 아파트명, 주소 또는 이름 검색..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-900 placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2 flex-1 md:flex-initial">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="진행 상태 필터"
              className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="전체">진행 상태: 전체</option>
              <option value="대기 중">대기 중</option>
              <option value="상담 중">상담 중</option>
              <option value="상담 완료">상담 완료</option>
            </select>
          </div>

          <div className="flex items-center gap-2 flex-1 md:flex-initial">
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              aria-label="서비스 종류 필터"
              className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="전체">서비스: 전체</option>
              {type === 'residential' ? (
                <>
                  <option value="입주청소">입주청소</option>
                  <option value="이사청소">이사청소</option>
                  <option value="거주">거주청소</option>
                </>
              ) : (
                <>
                  <option value="일회성 대청소">일회성 대청소</option>
                  <option value="정기청소">정기청소</option>
                </>
              )}
            </select>
          </div>
        </div>
      </div>

      {/* Inquiry List */}
      <div className="space-y-3">
        {paginatedInquiries.length === 0 ? (
          <div className="bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-500">
            <AlertCircle className="w-10 h-10 mx-auto text-slate-400 mb-2" />
            <div className="text-base font-semibold text-slate-800">검색된 문의 내역이 없습니다</div>
            <p className="text-xs text-slate-400 mt-1">검색어나 필터 조건을 변경하여 다시 확인해 주세요.</p>
          </div>
        ) : (
          paginatedInquiries.map((inq) => {
            const isExpanded = expandedId === inq.id;
            const statusColor = 
              inq.status === '상담 완료' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
              inq.status === '상담 중' ? 'bg-blue-50 text-blue-700 border-blue-200' :
              'bg-amber-50 text-amber-700 border-amber-200';

            return (
              <div 
                key={inq.id}
                className={`bg-white rounded-xl border transition-all shadow-sm overflow-hidden ${
                  isExpanded ? 'border-blue-300 ring-2 ring-blue-500/10' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Row Header Bar */}
                <div 
                  onClick={() => setExpandedId(isExpanded ? null : inq.id)}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5 text-xs flex-wrap">
                      <span className="font-mono text-slate-500">{inq.code}</span>
                      <span className="text-slate-300">·</span>
                      {inq.createdAt ? (
                        <span 
                          className="font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded cursor-help border border-blue-100 hover:bg-blue-100 transition-colors" 
                          title={`접수일시: ${formatKoreanDateTime(inq.createdAt)}`}
                        >
                          {getRelativeTime(inq.createdAt, now)}
                        </span>
                      ) : (
                        <span className="text-slate-500">{inq.dateStr}</span>
                      )}
                      {inq.contactedAt && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full text-xs font-medium border border-slate-200 whitespace-nowrap">
                            {formatContactedAt(inq.contactedAt)}
                          </span>
                        </>
                      )}
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusColor}`}>
                        {inq.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold text-slate-900">
                      <span className="flex items-center gap-1.5 text-blue-600">
                        <SparklesIcon className="w-4 h-4" />
                        {inq.serviceType.replace('상가/사무실 청소 - ', '')}
                      </span>
                      <span className="text-slate-300 hidden sm:inline">|</span>
                      <span className="font-bold text-slate-900">{inq.customerName}</span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-slate-600 text-xs sm:text-sm">{inq.phone}</span>
                    </div>

                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{formatAddressWithDistrict(inq.address)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <div className="flex items-center gap-1.5 text-xs bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-medium text-slate-700">{inq.assignedManager}</span>
                    </div>

                    <button 
                      className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                      aria-label={isExpanded ? "접기" : "펼치기"}
                    >
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Details Section */}
                {isExpanded && (
                  <div className="px-4 pb-5 sm:px-6 sm:pb-6 pt-2 border-t border-slate-100 bg-slate-50/50 space-y-5 animate-in fade-in duration-200">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      {/* Left: Detailed Cleaning Info */}
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                            <Layers className="w-4 h-4 text-blue-600" />
                            <span>고객 문의의 상세정보</span>
                          </div>
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-slate-900">{inq.customerName}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">홈밸런스 · {inq.serviceType} · 접수일시: {inq.dateStr}</p>
                        </div>

                        {type === 'commercial' ? (
                          <div className="grid grid-cols-2 gap-4 text-xs">
                            <div>
                              <span className="text-slate-400 block mb-0.5">고객사명</span>
                              <span className="font-semibold text-slate-800 text-sm">{inq.customerName}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block mb-0.5">연락처</span>
                              <span className="font-mono font-semibold text-slate-800 text-sm">{inq.phone}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block mb-0.5">지역</span>
                              <span className="font-semibold text-slate-800 text-sm truncate block" title={formatAddressWithDistrict(inq.address)}>
                                {formatAddressWithDistrict(inq.address)}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block mb-0.5">서비스 종류</span>
                              <span className="font-semibold text-slate-800 text-sm">{inq.serviceType}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block mb-0.5">공간 형태</span>
                              <span className="font-semibold text-slate-800 text-sm">{(inq as any).spaceType || (inq as any).housingStructure || '사무실/상가'}</span>
                            </div>
                            {inq.serviceType.includes('정기청소') && (
                              <div>
                                <span className="text-slate-400 block mb-0.5">청소 투입 횟수</span>
                                <span className="font-semibold text-slate-800 text-sm">{(inq as any).cleaningFrequency || '정기'}</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-4 text-xs">
                            <div>
                              <span className="text-slate-400 block mb-0.5">신청인 성함</span>
                              <span className="font-semibold text-slate-800 text-sm">{inq.customerName}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block mb-0.5">연락처</span>
                              <span className="font-mono font-semibold text-slate-800 text-sm">{inq.phone}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block mb-0.5">희망 날짜</span>
                              <span className="font-semibold text-slate-800 text-sm">{inq.desiredDate}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block mb-0.5">지역</span>
                              <span className="font-semibold text-slate-800 text-sm truncate block" title={formatAddressWithDistrict(inq.address)}>
                                {formatAddressWithDistrict(inq.address)}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block mb-0.5">공급 평수</span>
                              <span className="font-semibold text-slate-800 text-sm">{inq.spaceSize}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block mb-0.5">베란다 개수</span>
                              <span className="font-semibold text-slate-800 text-sm block">
                                {formatBalconyText(inq.balconyCount, inq.roomInfo)}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block mb-0.5">서비스</span>
                              <span className="font-semibold text-slate-800 text-sm">{inq.serviceType}</span>
                            </div>
                          </div>
                        )}

                        {type === 'commercial' ? (
                          ((inq as any).customerMemo || (inq as any).memo || (inq as any).message) && (
                            <div className="pt-2 border-t border-slate-100">
                              <span className="text-slate-400 block mb-1 text-xs">기타 요청사항</span>
                              <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                                {(inq as any).customerMemo || (inq as any).memo || (inq as any).message}
                              </p>
                            </div>
                          )
                        ) : (
                          (() => {
                            const services = getSelectedAdditionalServices(inq);
                            return (
                              <div className="pt-2 border-t border-slate-100">
                                <span className="text-slate-400 block mb-1.5 text-xs">추가 서비스</span>
                                {services.length > 0 ? (
                                  <div className="flex flex-wrap gap-1.5">
                                    {services.map((service) => (
                                      <span
                                        key={service}
                                        className="px-2.5 py-1 rounded-lg text-xs font-semibold border bg-blue-50 text-blue-700 border-blue-200"
                                      >
                                        {service}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-xs font-normal text-slate-400">선택 안 함</span>
                                )}
                              </div>
                            );
                          })()
                        )}

                        <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
                          <span>개인정보 수집 및 이용 동의</span>
                          <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                            <Check className="w-3 h-3 text-emerald-600" />
                            동의
                          </span>
                        </div>
                      </div>

                      {/* Right: Status Update & Manager Assignment */}
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-5">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 pb-3 border-b border-slate-100">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>상담 예약 조율 상태 업데이트</span>
                        </div>

                        {/* Status Toggle Buttons */}
                        <div className="grid grid-cols-3 gap-2">
                          {(['대기 중', '상담 중', '상담 완료'] as const).map((st) => {
                            const isActive = inq.status === st;
                            return (
                              <button
                                key={st}
                                onClick={() => handleStatusChange(inq, st)}
                                className={`py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                                  isActive
                                    ? st === '상담 완료'
                                      ? 'bg-emerald-600 text-white shadow-sm'
                                      : st === '상담 중'
                                      ? 'bg-blue-600 text-white shadow-sm'
                                      : 'bg-amber-600 text-white shadow-sm'
                                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                                }`}
                              >
                                {isActive && <Check className="w-3.5 h-3.5" />}
                                <span>{st}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Manager Selection Dropdown */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-slate-500 block">담당 상담 매니저 배정</label>
                          <select
                            value={inq.assignedManager}
                            onChange={(e) => handleManagerChange(inq, e.target.value)}
                            aria-label="담당 상담 매니저 배정"
                            className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                          >
                            <option value="상담사">상담사</option>
                            <option value="정상훈">정상훈</option>
                            <option value="지호철">지호철</option>
                            <option value="이희주">이희주</option>
                            <option value="박용국">박용국</option>
                            <option value="유수민">유수민</option>
                            <option value="최준영">최준영</option>
                            <option value="강재석">강재석</option>
                            <option value="김화미">김화미</option>
                          </select>
                        </div>


                      </div>
                    </div>

                    {/* Bottom: Admin Memo */}
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                      <div className="text-xs font-bold text-slate-900 flex items-center justify-between">
                        <span>관리자 상담 기록 메모</span>
                        <span className="text-[11px] font-normal text-slate-400">최근 수정: 실시간 반영됨</span>
                      </div>

                      <div className="relative">
                        <textarea
                          rows={3}
                          value={editingMemos[inq.id] !== undefined ? editingMemos[inq.id] : inq.memo}
                          onChange={(e) => setEditingMemos({ ...editingMemos, [inq.id]: e.target.value })}
                          placeholder="전화 상담 진행상황이나 투입 인원 등 특이사항 메모를 입력해 두세요..."
                          className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800 placeholder:text-slate-400 resize-none"
                        />
                      </div>

                      <div className="flex justify-end">
                        <button
                          onClick={() => handleSaveMemo(inq)}
                          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
                        >
                          저장
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs text-slate-500">
          전체 <span className="font-semibold text-slate-800">{filteredInquiries.length}</span>건 중{' '}
          <span className="font-semibold text-slate-800">
            {filteredInquiries.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}-
            {Math.min(currentPage * itemsPerPage, filteredInquiries.length)}
          </span>{' '}
          표시
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent"
          >
            이전
          </button>
          
          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                onClick={() => setCurrentPage(num)}
                className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors ${
                  currentPage === num
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {num}
              </button>
            ))}
          </div>

          <button
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent"
          >
            다음
          </button>

          <select 
            aria-label="페이지당 항목 수 선택"
            className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-700 ml-2"
          >
            <option>10개씩 보기</option>
            <option>20개씩 보기</option>
            <option>50개씩 보기</option>
          </select>
        </div>
      </div>
    </div>
  );
};
