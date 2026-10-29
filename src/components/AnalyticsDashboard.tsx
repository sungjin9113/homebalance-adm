import React, { useState, useMemo } from 'react';
import { BarChart3, TrendingUp, Layers, Building2, Calendar, MapPin, Filter, FileSpreadsheet } from 'lucide-react';
import { Inquiry } from '../data/mockInquiries';

interface AnalyticsDashboardProps {
  inquiries: Inquiry[];
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ inquiries }) => {
  const currentYear = new Date().getFullYear();
  const currentMonthNum = new Date().getMonth() + 1;
  const [selectedYear, setSelectedYear] = useState<string>(String(currentYear));
  const [selectedMonth, setSelectedMonth] = useState<string>(`${currentMonthNum}월`);
  const [businessType, setBusinessType] = useState<string>('전체');
  const [serviceCategory, setServiceCategory] = useState<string>('전체');
  const [selectedSido, setSelectedSido] = useState<string>('전국');
  const [showAllRegions, setShowAllRegions] = useState<boolean>(false);
  const [showAllDays, setShowAllDays] = useState<boolean>(false);

  // Available years from inquiries or default current/past years
  const availableYears = useMemo(() => {
    const yearsSet = new Set<string>();
    yearsSet.add(String(currentYear));
    yearsSet.add('2026');
    yearsSet.add('2027');
    inquiries.forEach(i => {
      if (i.createdAt) {
        const d = new Date(i.createdAt);
        const y = d.getFullYear();
        if (!isNaN(y)) yearsSet.add(String(y));
      }
    });
    return Array.from(yearsSet).sort((a, b) => Number(b) - Number(a));
  }, [inquiries, currentYear]);

  // Helper to determine business type (residential vs commercial)
  const getBusinessType = (item: any) => {
    const cat = item.category;
    if (cat) {
      return cat === 'commercial' ? 'commercial' : 'residential';
    }
    const st = item.serviceType || '';
    const isResidential = st.includes('입주청소') || st.includes('이사청소') || st.includes('거주');
    return isResidential ? 'residential' : 'commercial';
  };

  // Filter inquiries based on year, month, businessType, serviceCategory
  const { filteredInquiries, unverifiedDateInquiries } = useMemo(() => {
    const filtered: Inquiry[] = [];
    const unverified: Inquiry[] = [];

    inquiries.forEach(item => {
      const d = item.createdAt ? new Date(item.createdAt) : null;
      
      if (!d || isNaN(d.getTime())) {
        unverified.push(item);
        return;
      }

      // Year filter (Korea timezone year without locale suffix like '년')
      const itemYear = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric' }).format(d);
      if (itemYear !== selectedYear) return;

      // Month filter
      if (selectedMonth !== '전체') {
        const itemMonth = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', month: 'numeric' }).format(d);
        if (itemMonth !== selectedMonth.replace('월', '').trim()) return;
      }

      // Business Type filter
      const bType = getBusinessType(item);
      if (businessType === 'residential' && bType !== 'residential') return;
      if (businessType === 'commercial' && bType !== 'commercial') return;

      // Service Category filter
      if (serviceCategory !== '전체') {
        const st = item.serviceType || '';
        if (serviceCategory === '입주청소' && !st.includes('입주청소')) return;
        if (serviceCategory === '이사청소' && !st.includes('이사청소')) return;
        if (serviceCategory === '거주청소' && !st.includes('거주청소')) return;
        if (serviceCategory === '정기청소' && !st.includes('정기청소')) return;
        if (serviceCategory === '일회성 대청소' && !st.includes('일회성 대청소')) return;
      }

      filtered.push(item);
    });
    
    return { filteredInquiries: filtered, unverifiedDateInquiries: unverified };
  }, [inquiries, selectedYear, selectedMonth, businessType, serviceCategory]);

  // Summary counts
  const totalCount = filteredInquiries.length + unverifiedDateInquiries.length;
  const residentialCount = filteredInquiries.filter(i => getBusinessType(i) === 'residential').length + unverifiedDateInquiries.filter(i => getBusinessType(i) === 'residential').length;
  const commercialCount = filteredInquiries.filter(i => getBusinessType(i) === 'commercial').length + unverifiedDateInquiries.filter(i => getBusinessType(i) === 'commercial').length;

  const resRatio = totalCount > 0 ? Math.round((residentialCount / totalCount) * 100) : 0;
  const comRatio = totalCount > 0 ? Math.round((commercialCount / totalCount) * 100) : 0;

  // Service breakdown counts
  const serviceCounts = useMemo(() => {
    let moveIn = 0, moveOut = 0, liveIn = 0, regular = 0, oneTime = 0;
    filteredInquiries.forEach(i => {
      const st = i.serviceType || '';
      if (st.includes('입주청소')) moveIn++;
      else if (st.includes('이사청소')) moveOut++;
      else if (st.includes('거주청소')) liveIn++;
      else if (st.includes('정기청소')) regular++;
      else if (st.includes('일회성 대청소')) oneTime++;
      else {
        if (getBusinessType(i) === 'commercial') regular++;
        else moveIn++;
      }
    });
    return { moveIn, moveOut, liveIn, regular, oneTime };
  }, [filteredInquiries]);

  // Monthly breakdown for Grouped Bar Chart (honoring selectedYear and businessType)
  const monthlyData = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => ({
      monthNum: i + 1,
      monthName: `${i + 1}월`,
      moveIn: 0,
      moveOut: 0,
      liveIn: 0,
      regular: 0,
      oneTime: 0,
      total: 0,
      residentialTotal: 0,
      commercialTotal: 0,
    }));

    inquiries.forEach(i => {
      if (!i.createdAt) return;
      const d = new Date(i.createdAt);
      if (isNaN(d.getTime())) return;

      const itemYear = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric' }).format(d);
      if (itemYear !== selectedYear) return;

      const bType = getBusinessType(i);
      if (businessType === 'residential' && bType !== 'residential') return;
      if (businessType === 'commercial' && bType !== 'commercial') return;

      const mStr = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', month: 'numeric' }).format(d);
      const mIdx = Number(mStr) - 1;
      if (mIdx >= 0 && mIdx < 12) {
        const row = months[mIdx];
        row.total++;
        if (bType === 'residential') row.residentialTotal++;
        else row.commercialTotal++;

        const st = i.serviceType || '';
        if (st.includes('입주청소')) row.moveIn++;
        else if (st.includes('이사청소')) row.moveOut++;
        else if (st.includes('거주청소')) row.liveIn++;
        else if (st.includes('정기청소')) row.regular++;
        else if (st.includes('일회성 대청소')) row.oneTime++;
        else {
          if (bType === 'commercial') row.regular++;
          else row.moveIn++;
        }
      }
    });
    return months;
  }, [inquiries, selectedYear, businessType]);

  const maxMonthlyCount = Math.max(...monthlyData.map(m => Math.max(m.residentialTotal, m.commercialTotal)), 1);

  // Daily breakdown for selected year & month
  const dailyData = useMemo(() => {
    const yearNum = Number(selectedYear);
    const monthNum = selectedMonth === '전체' ? 1 : Number(selectedMonth.replace('월', '').trim());
    const daysCount = selectedMonth === '전체' ? 31 : new Date(yearNum, monthNum, 0).getDate();

    const days = Array.from({ length: daysCount }, (_, i) => {
      const dayNum = i + 1;
      const dateStr = `${yearNum}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      return {
        dayNum,
        dateStr,
        residential: 0,
        commercial: 0,
        total: 0,
      };
    });

    filteredInquiries.forEach(i => {
      if (!i.createdAt) return;
      const d = new Date(i.createdAt);
      if (isNaN(d.getTime())) return;

      const itemYear = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric' }).format(d);
      const itemMonth = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', month: 'numeric' }).format(d);
      const itemDay = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', day: 'numeric' }).format(d);

      if (itemYear !== selectedYear) return;
      if (selectedMonth !== '전체' && itemMonth !== String(monthNum)) return;

      const dayIdx = Number(itemDay) - 1;
      if (dayIdx >= 0 && dayIdx < days.length) {
        const row = days[dayIdx];
        row.total++;
        const bType = getBusinessType(i);
        if (bType === 'residential') row.residential++;
        else row.commercial++;
      }
    });

    return days;
  }, [filteredInquiries, selectedYear, selectedMonth]);

  const maxDailyTotal = Math.max(...dailyData.map(d => d.total), 1);
  const displayedDays = showAllDays ? dailyData : dailyData.slice(0, 15);

  // Address normalization helper
  const normalizeSido = (sidoRaw: string) => {
    if (!sidoRaw) return '지역 미분류';
    if (sidoRaw.includes('서울')) return '서울특별시';
    if (sidoRaw.includes('경기')) return '경기도';
    if (sidoRaw.includes('인천')) return '인천광역시';
    if (sidoRaw.includes('부산')) return '부산광역시';
    if (sidoRaw.includes('대구')) return '대구광역시';
    if (sidoRaw.includes('대전')) return '대전광역시';
    if (sidoRaw.includes('광주')) return '광주광역시';
    if (sidoRaw.includes('울산')) return '울산광역시';
    if (sidoRaw.includes('세종')) return '세종특별자치시';
    if (sidoRaw.includes('강원')) return '강원특별자치도';
    if (sidoRaw.includes('충북') || sidoRaw.includes('충청북도')) return '충청북도';
    if (sidoRaw.includes('충남') || sidoRaw.includes('충청남도')) return '충청남도';
    if (sidoRaw.includes('전북') || sidoRaw.includes('전라북도')) return '전라북도';
    if (sidoRaw.includes('전남') || sidoRaw.includes('전라남도')) return '전라남도';
    if (sidoRaw.includes('경북') || sidoRaw.includes('경상북도')) return '경상북도';
    if (sidoRaw.includes('경남') || sidoRaw.includes('경상남도')) return '경상남도';
    if (sidoRaw.includes('제주')) return '제주특별자치도';
    return sidoRaw;
  };

  // Available Sido list
  const availableSidoList = useMemo(() => {
    const sidos = new Set<string>();
    inquiries.forEach(i => {
      const addr = i.address || '';
      const firstToken = addr.split(' ')[0];
      if (firstToken) {
        sidos.add(normalizeSido(firstToken));
      }
    });
    return ['전국', ...Array.from(sidos)];
  }, [inquiries]);

  // Region breakdown (Sido vs Sigungu based on selectedSido)
  const regionStats = useMemo(() => {
    const map = new Map<string, number>();

    filteredInquiries.forEach(i => {
      const addr = i.address || '';
      const tokens = addr.trim().split(/\s+/);
      const rawSido = tokens[0] || '';
      const sido = normalizeSido(rawSido);

      if (selectedSido === '전국') {
        const key = sido || '지역 미분류';
        map.set(key, (map.get(key) || 0) + 1);
      } else {
        if (sido !== selectedSido) return;
        const sigungu = tokens[1] || '기타';
        map.set(sigungu, (map.get(sigungu) || 0) + 1);
      }
    });

    const list = Array.from(map.entries()).map(([name, count]) => ({
      name,
      count,
      ratio: totalCount > 0 ? Math.round((count / totalCount) * 100) : 0,
    }));

    list.sort((a, b) => b.count - a.count);
    return list;
  }, [filteredInquiries, selectedSido, totalCount]);

  const displayedRegions = showAllRegions ? regionStats : regionStats.slice(0, 10);
  const maxRegionCount = Math.max(...regionStats.map(r => r.count), 1);

  // Excel download handler for Analytics Report
  const handleExcelDownload = () => {
    const headers = ['구분', '항목', '건수', '비율(%) / 상세내용'];
    const rows: string[][] = [];

    rows.push(['전체 요약', '전체 문의 건수', String(totalCount), '100%']);
    rows.push(['전체 요약', '입주/이사/거주청소 (주거용)', String(residentialCount), `${resRatio}%`]);
    rows.push(['전체 요약', '상가/사무실청소 (상업용)', String(commercialCount), `${comRatio}%`]);

    rows.push(['청소 서비스별', '입주청소', String(serviceCounts.moveIn), `${totalCount > 0 ? Math.round((serviceCounts.moveIn / totalCount) * 100) : 0}%`]);
    rows.push(['청소 서비스별', '이사청소', String(serviceCounts.moveOut), `${totalCount > 0 ? Math.round((serviceCounts.moveOut / totalCount) * 100) : 0}%`]);
    rows.push(['청소 서비스별', '거주청소', String(serviceCounts.liveIn), `${totalCount > 0 ? Math.round((serviceCounts.liveIn / totalCount) * 100) : 0}%`]);
    rows.push(['청소 서비스별', '정기청소', String(serviceCounts.regular), `${totalCount > 0 ? Math.round((serviceCounts.regular / totalCount) * 100) : 0}%`]);
    rows.push(['청소 서비스별', '일회성 대청소', String(serviceCounts.oneTime), `${totalCount > 0 ? Math.round((serviceCounts.oneTime / totalCount) * 100) : 0}%`]);

    monthlyData.forEach(m => {
      rows.push([`${selectedYear}년 월별 통계`, m.monthName, String(m.total), `주거:${m.residentialTotal}건, 상가:${m.commercialTotal}건`]);
    });

    dailyData.forEach(d => {
      rows.push([`${selectedYear}년 ${selectedMonth} 일별 통계`, d.dateStr, String(d.total), `주거:${d.residential}건, 상가:${d.commercial}건`]);
    });

    regionStats.forEach(r => {
      rows.push([`지역별 통계 (${selectedSido})`, r.name, String(r.count), `${r.ratio}%`]);
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\r\n');

    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `홈밸런스_통계분석보고서_${selectedYear}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0 mt-0.5">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">통계 분석 대시보드</h1>
            <p className="text-sm text-slate-500 mt-0.5">고객 문의 데이터를 사업별, 서비스별, 일별/월별, 지역별로 심층 분석합니다.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExcelDownload}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>통계 엑셀 다운로드</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-700 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-blue-600" /> 연도:
          </span>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            {availableYears.map(y => (
              <option key={y} value={y}>{y}년</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-700">월:</span>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="전체">전체 월</option>
            {Array.from({ length: 12 }, (_, i) => `${i + 1}월`).map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-700 flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-indigo-600" /> 사업 구분:
          </span>
          <select
            value={businessType}
            onChange={(e) => {
              setBusinessType(e.target.value);
              setServiceCategory('전체');
            }}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="전체">전체 사업</option>
            <option value="residential">입주/이사/거주청소</option>
            <option value="commercial">상가/사무실청소</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-700 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-emerald-600" /> 서비스 구분:
          </span>
          <select
            value={serviceCategory}
            onChange={(e) => setServiceCategory(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="전체">전체 서비스</option>
            {(businessType === '전체' || businessType === 'residential') && (
              <>
                <option value="입주청소">입주청소</option>
                <option value="이사청소">이사청소</option>
                <option value="거주청소">거주청소</option>
              </>
            )}
            {(businessType === '전체' || businessType === 'commercial') && (
              <>
                <option value="정기청소">정기청소</option>
                <option value="일회성 대청소">일회성 대청소</option>
              </>
            )}
          </select>
        </div>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">전체 문의 건수</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {totalCount} <span className="text-sm font-normal text-slate-500">건</span>
              {unverifiedDateInquiries.length > 0 && (
                <span className="text-[10px] text-amber-600 block">
                  (날짜 미확인: {unverifiedDateInquiries.length}건)
                </span>
              )}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">입주/이사/거주청소 문의</div>
            <div className="text-2xl font-bold text-blue-600 mt-1 tabular-nums">
              {residentialCount} <span className="text-sm font-normal text-slate-500">건 ({resRatio}%)</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">상가/사무실청소 문의</div>
            <div className="text-2xl font-bold text-purple-600 mt-1 tabular-nums">
              {commercialCount} <span className="text-sm font-normal text-slate-500">건 ({comRatio}%)</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Service Breakdown & Grouped Monthly Bar Chart Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Service Breakdown */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900">청소 서비스별 문의 건수 및 비중</h3>
          <div className="space-y-3 pt-2">
            {[
              { label: '입주청소', count: serviceCounts.moveIn, color: 'bg-blue-600' },
              { label: '이사청소', count: serviceCounts.moveOut, color: 'bg-indigo-600' },
              { label: '거주청소', count: serviceCounts.liveIn, color: 'bg-sky-500' },
              { label: '정기청소', count: serviceCounts.regular, color: 'bg-purple-600' },
              { label: '일회성 대청소', count: serviceCounts.oneTime, color: 'bg-fuchsia-500' },
            ].map(srv => {
              const ratio = totalCount > 0 ? Math.round((srv.count / totalCount) * 100) : 0;
              return (
                <div key={srv.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-700">{srv.label}</span>
                    <span className="text-slate-900 font-bold">{srv.count}건 ({ratio}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div className={`${srv.color} h-full rounded-full transition-all duration-500`} style={{ width: `${ratio}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Grouped Monthly Bar Chart */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">{selectedYear}년 월별 주거용 / 상가용 그룹형 추이</h3>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-blue-600 inline-block"/> 주거용</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-purple-600 inline-block"/> 상가용</span>
            </div>
          </div>

          <div className="h-64 flex items-end gap-2 pt-6 pb-2 px-2 bg-slate-50 rounded-xl border border-slate-100 justify-between overflow-x-auto">
            {monthlyData.map((m) => {
              const resHeight = Math.round((m.residentialTotal / maxMonthlyCount) * 100);
              const comHeight = Math.round((m.commercialTotal / maxMonthlyCount) * 100);
              return (
                <div key={m.monthNum} className="flex-1 min-w-[32px] flex flex-col items-center gap-1 h-full justify-end group relative">
                  <div className="absolute -top-8 bg-slate-900 text-white text-[10px] px-2 py-0.5 rounded shadow opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                    {m.monthName} | 주거: {m.residentialTotal}건, 상가: {m.commercialTotal}건
                  </div>
                  <div className="w-full flex items-end justify-center gap-0.5 h-full">
                    {/* Residential Bar */}
                    <div className="w-3 bg-blue-600 rounded-t hover:bg-blue-700 transition-all" style={{ height: `${Math.max(resHeight, m.residentialTotal > 0 ? 6 : 2)}%` }} title={`주거용: ${m.residentialTotal}건`} />
                    {/* Commercial Bar */}
                    <div className="w-3 bg-purple-600 rounded-t hover:bg-purple-700 transition-all" style={{ height: `${Math.max(comHeight, m.commercialTotal > 0 ? 6 : 2)}%` }} title={`상가용: ${m.commercialTotal}건`} />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-600 mt-1 whitespace-nowrap">{m.monthName}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Daily Inquiry Analysis Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" /> 일별 문의량 분석 ({selectedYear}년 {selectedMonth})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">고객 문의 접수일(createdAt) 기준 일별 주거용 및 상업용 문의량 추이입니다.</p>
          </div>
          <div className="text-xs text-slate-500 font-medium">
            총 집계 일수: <span className="font-bold text-slate-800">{dailyData.length}일</span>
          </div>
        </div>

        {/* Daily Bar Chart */}
        <div className="h-60 flex items-end gap-1.5 pt-8 pb-2 px-3 bg-slate-50 rounded-xl border border-slate-100 overflow-x-auto justify-between">
          {dailyData.map((d) => {
            const barHeight = Math.round((d.total / maxDailyTotal) * 100);
            return (
              <div key={d.dateStr} className="flex-1 min-w-[24px] flex flex-col items-center gap-1 h-full justify-end group relative">
                <div className="absolute -top-10 bg-slate-900 text-white text-[10px] px-2 py-1 rounded shadow opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                  {d.dateStr} | 주거: {d.residential}건, 상가: {d.commercial}건 (총 {d.total}건)
                </div>
                <div className="w-full max-w-[20px] bg-blue-600 rounded-t hover:bg-blue-700 transition-all flex flex-col justify-end" style={{ height: `${Math.max(barHeight, d.total > 0 ? 8 : 3)}%` }}>
                  {d.total > 0 && <span className="text-[9px] text-white text-center transform -rotate-90 origin-center">{d.total}</span>}
                </div>
                <span className="text-[10px] font-medium text-slate-500 mt-1 whitespace-nowrap">{d.dayNum}일</span>
              </div>
            );
          })}
        </div>

        {/* Daily Detailed Table */}
        <div className="space-y-3 pt-2">
          <h4 className="text-sm font-bold text-slate-800">일별 상세 문의 내역 테이블</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <th className="p-3">날짜</th>
                  <th className="p-3 text-center">주거용 문의 (입주/이사/거주)</th>
                  <th className="p-3 text-center">상업용 문의 (상가/사무실)</th>
                  <th className="p-3 text-right">전체 합계</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                {displayedDays.map(d => (
                  <tr key={d.dateStr} className="hover:bg-slate-50/60">
                    <td className="p-3 font-bold text-slate-900">{d.dateStr}</td>
                    <td className="p-3 text-center tabular-nums text-blue-600 font-semibold">{d.residential}건</td>
                    <td className="p-3 text-center tabular-nums text-purple-600 font-semibold">{d.commercial}건</td>
                    <td className="p-3 text-right tabular-nums font-bold text-slate-900">{d.total}건</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {dailyData.length > 15 && (
            <div className="pt-2 text-center">
              <button
                onClick={() => setShowAllDays(!showAllDays)}
                className="px-4 py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
              >
                {showAllDays ? '상위 15일만 보기' : `전체 날짜 보기 (${dailyData.length}일)`}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Monthly Detailed Statistics Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
        <h3 className="text-base font-bold text-slate-900">{selectedYear}년 월별 상세 통계 테이블</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <th className="p-3">월</th>
                <th className="p-3 text-center">입주청소</th>
                <th className="p-3 text-center">이사청소</th>
                <th className="p-3 text-center">거주청소</th>
                <th className="p-3 text-center">정기청소</th>
                <th className="p-3 text-center">일회성 대청소</th>
                <th className="p-3 text-right">전체 합계</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
              {monthlyData.map(m => (
                <tr key={m.monthNum} className="hover:bg-slate-50/60">
                  <td className="p-3 font-bold text-slate-900">{m.monthName}</td>
                  <td className="p-3 text-center tabular-nums">{m.moveIn}</td>
                  <td className="p-3 text-center tabular-nums">{m.moveOut}</td>
                  <td className="p-3 text-center tabular-nums">{m.liveIn}</td>
                  <td className="p-3 text-center tabular-nums text-purple-700 font-semibold">{m.regular}</td>
                  <td className="p-3 text-center tabular-nums text-fuchsia-700 font-semibold">{m.oneTime}</td>
                  <td className="p-3 text-right tabular-nums font-bold text-blue-600">{m.total}건</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Region Analysis Section with Sido / Sigungu breakdown */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-600" /> 
            {selectedSido === '전국' ? '전국 시·도별 문의 건수 및 순위 분석' : `${selectedSido} 시·군·구별 문의 건수 및 순위 분석`}
          </h3>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-slate-700">시·도 선택:</span>
            <select
              value={selectedSido}
              onChange={(e) => setSelectedSido(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {availableSidoList.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto pt-2">
          {regionStats.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              해당 조건에 일치하는 지역 데이터가 없습니다.
            </div>
          ) : (
            <div className="space-y-3">
              {displayedRegions.map((reg, idx) => {
                const barWidth = Math.round((reg.count / maxRegionCount) * 100);
                return (
                  <div key={reg.name} className="p-3 bg-slate-50/60 rounded-xl border border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-slate-900">{reg.name}</span>
                      </div>
                      <span className="font-bold text-slate-800 tabular-nums">
                        {reg.count}건 <span className="text-slate-400 font-normal">({reg.ratio}%)</span>
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className="bg-blue-600 h-full rounded-full transition-all duration-500" style={{ width: `${barWidth}%` }} />
                    </div>
                  </div>
                );
              })}

              {regionStats.length > 10 && (
                <div className="pt-2 text-center">
                  <button
                    onClick={() => setShowAllRegions(!showAllRegions)}
                    className="px-4 py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                  >
                    {showAllRegions ? '상위 10개만 보기' : `전체 지역 보기 (${regionStats.length}개)`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
