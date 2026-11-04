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

const KNOWN_DISTRICTS: { [key: string]: string } = {
  // 서울특별시 (25개 구)
  '강남': '강남구', '강동': '강동구', '강북': '강북구', '강서': '강서구',
  '관악': '관악구', '광진': '광진구', '구로': '구로구', '금천': '금천구',
  '노원': '노원구', '도봉': '도봉구', '동대문': '동대문구', '동작': '동작구',
  '마포': '마포구', '서대문': '서대문구', '서초': '서초구', '성동': '성동구',
  '성북': '성북구', '송파': '송파구', '양천': '양천구', '영등포': '영등포구',
  '용산': '용산구', '은평': '은평구', '종로': '종로구', '중랑': '중랑구',

  // 부산광역시
  '해운대': '해운대구', '수영': '수영구', '동래': '동래구', '부산진': '부산진구',
  '연제': '연제구', '금정': '금정구', '사상': '사상구', '사하': '사하구',
  '영도': '영도구',

  // 대구광역시
  '수성': '수성구', '달서': '달서구', '달성': '달성군', '군위': '군위군',

  // 인천광역시
  '연수': '연수구', '남동': '남동구', '부평': '부평구', '계양': '계양구',
  '미추홀': '미추홀구', '강화': '강화군', '옹진': '옹진군',

  // 광주광역시
  '광산': '광산구',

  // 대전광역시
  '유성': '유성구', '대덕': '대덕구',

  // 울산광역시
  '울주': '울주군',

  // 경기도 시/구
  '분당': '분당구', '수정': '수정구', '중원': '중원구',
  '일산동': '일산동구', '일산서': '일산서구', '덕양': '덕양구',
  '수지': '수지구', '기흥': '기흥구', '처인': '처인구',
  '팔달': '팔달구', '영통': '영통구', '장안': '장안구', '권선': '권선구',
  '동안': '동안구', '만안': '만안구', '상록': '상록구', '단원': '단원구',
  '원미': '원미구', '소사': '소사구', '오정': '오정구',

  // 충북 청주시
  '상당': '상당구', '서원': '서원구', '흥덕': '흥덕구', '청원': '청원구',

  // 충남 천안시
  '동남': '동남구', '서북': '서북구',

  // 전북 전주시
  '완산': '완산구', '덕진': '덕진구',

  // 경남 창원시
  '의창': '의창구', '성산': '성산구', '마산합포': '마산합포구',
  '마산회원': '마산회원구', '진해': '진해구',
};

export const formatAddressWithDistrict = (address: any): string => {
  if (!address) return '주소 미입력';
  const str = String(address).trim();
  if (!str) return '주소 미입력';

  const parts = str.split(/\s+/);
  const updatedParts = parts.map((part) => {
    if (KNOWN_DISTRICTS[part]) {
      return KNOWN_DISTRICTS[part];
    }
    return part;
  });

  return updatedParts.join(' ');
};

export const formatContactedAt = (isoString: string | undefined): string => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return '';

  const formatter = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const findPart = (t: string) => parts.find(p => p.type === t)?.value || '';

  const yy = findPart('year');
  const mm = findPart('month').padStart(2, '0');
  const dd = findPart('day').padStart(2, '0');
  const hh = findPart('hour').padStart(2, '0');
  const min = findPart('minute').padStart(2, '0');

  return `☎ ${yy}.${mm}.${dd}.${hh}:${min}`;
};

