export const getRelativeTime = (isoString: string | undefined, now: Date = new Date()): string => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return '';

  const diffMs = now.getTime() - date.getTime();
  // Slightly in the future due to server/client clock difference
  if (diffMs < 0) {
    return '방금 전';
  }

  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return '방금 전';
  if (diffMins < 60) return `${diffMins}분 전`;
  if (diffHours < 24) return `${diffHours}시간 전`;
  if (diffDays < 7) return `${diffDays}일 전`;

  // 7일 이상: YYYY-MM-DD in Asia/Seoul
  const formatter = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(date);
  const yyyy = parts.find(p => p.type === 'year')?.value || '';
  const mm = parts.find(p => p.type === 'month')?.value || '';
  const dd = parts.find(p => p.type === 'day')?.value || '';
  return `${yyyy}-${mm}-${dd}`;
};

export const formatKoreanDateTime = (isoString: string | undefined): string => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return '';

  const formatter = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const findPart = (t: string) => parts.find(p => p.type === t)?.value || '';

  const yyyy = findPart('year');
  const mm = findPart('month');
  const dd = findPart('day');
  const hh = findPart('hour');
  const min = findPart('minute');
  const ss = findPart('second');

  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
};

export const formatFullDate = formatKoreanDateTime;

export const formatBalconyText = (val: any, fallbackVal?: any): string => {
  const target = val !== undefined && val !== null && val !== '' ? val : fallbackVal;
  if (target === undefined || target === null || target === '') return '정보 없음';
  const str = String(target).trim();
  if (str === '0' || str === '0개' || str === '없음' || str === '베란다 없음' || str === '베란다 0개') {
    return '베란다 없음';
  }
  if (str.includes('베란다')) {
    const segment = str.split(/[\/,·]/).find(s => s.includes('베란다')) || str;
    const match = segment.match(/\d+/);
    return match ? `베란다 ${match[0]}개` : segment.replace(/개개+/g, '개').trim();
  }
  const match = str.match(/\d+/);
  if (match) {
    return `베란다 ${match[0]}개`;
  }
  return str;
};

export const getSelectedAdditionalServices = (inq: any): string[] => {
  if (!inq) return [];
  const rawList: any[] = [];
  if (Array.isArray(inq.additionalServices)) {
    rawList.push(...inq.additionalServices);
  } else if (typeof inq.additionalServices === 'string') {
    rawList.push(...inq.additionalServices.split(','));
  }
  if (typeof inq.additionalCare === 'string') {
    rawList.push(...inq.additionalCare.split(','));
  }

  const selected: string[] = [];
  for (const item of rawList) {
    if (!item) continue;
    const str = String(item).trim();
    if (['false', '미선택', '선택 안 함', '없음', '신청 안 함'].includes(str)) continue;

    if (str.includes('줄눈')) {
      if (!selected.includes('줄눈시공')) selected.push('줄눈시공');
    }
    if (str.includes('탄성코트') || str.includes('탄성')) {
      if (!selected.includes('탄성코트')) selected.push('탄성코트');
    }
  }
  return selected;
};
