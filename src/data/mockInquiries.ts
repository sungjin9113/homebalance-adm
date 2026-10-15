export interface Inquiry {
  id: string;
  code: string; // e.g., "Fg9JUvUpKaorRAqKZOA"
  dateStr: string; // e.g., "2026. 09. 03. 오전 09:12"
  tag: string; // e.g., "오래된"
  status: '대기 중' | '상담 중' | '상담 완료';
  serviceType: string; // e.g., "입주/이사 청소 (26평형)"
  customerName: string;
  phone: string;
  address: string;
  assignedManager: string;
  // Detail info
  desiredDate: string;
  spaceSize: string;
  housingStructure: string;
  roomInfo: string;
  detailedAddress: string;
  additionalCare: string;
  memo: string;
  weeklyFrequency?: string; // e.g., "주 2회"
}

export interface Partner {
  id: string;
  name: string;
  region: string;
  phone: string;
  rating: number;
  completedJobs: number;
  status: '활동중' | '휴식중' | '심사중';
  joinedDate: string;
}

export interface Review {
  id: string;
  customerName: string;
  service: string;
  rating: number;
  content: string;
  date: string;
  partnerName: string;
  status: '게시중' | '숨김처리';
}

export const initialInquiries: Inquiry[] = [
  {
    id: '1',
    code: 'Fg9JUvUpKaorRAqKZOA',
    dateStr: '2026. 09. 03. 오전 09:12',
    tag: '오래된',
    status: '상담 완료',
    serviceType: '입주/이사 청소 (26평형)',
    customerName: '박경희',
    phone: '010-2203-1303',
    address: '충청남도 논산시',
    assignedManager: '이희주',
    desiredDate: '2026-09-22',
    spaceSize: '26평형',
    housingStructure: '아파트 (단층)',
    roomInfo: '베란다 2',
    detailedAddress: '충청남도 논산시',
    additionalCare: '줄눈 시공',
    memo: '전화 상담 진행상황이나 투입 인원 등 특이사항 메모를 입력해 두세요...',
  },
  {
    id: '2',
    code: 'ns2hqUgMAuCCoc93hTTAg',
    dateStr: '2026. 08. 31. 오전 02:32',
    tag: '오래된',
    status: '상담 완료',
    serviceType: '입주/이사 청소 (34평형)',
    customerName: '최민선',
    phone: '010-5627-8696',
    address: '서울특별시 성동구',
    assignedManager: '김화미',
    desiredDate: '2026-09-10 (오후 2시)',
    spaceSize: '34평형',
    housingStructure: '아파트 (단층)',
    roomInfo: '베란다 1',
    detailedAddress: '서울특별시 성동구',
    additionalCare: '피톤치드 케어',
    memo: '고객님이 주말 오전 시간 선호하심.',
  },
  {
    id: '3',
    code: '1QVaABjaXs8JNasc1Ovy',
    dateStr: '2026. 08. 31. 오전 02:00',
    tag: '오래된',
    status: '상담 완료',
    serviceType: '거주 청소 (9평형)',
    customerName: '정세빈',
    phone: '010-4174-9590',
    address: '인천광역시 중구',
    assignedManager: '최준영',
    desiredDate: '2026-09-05 (오전 10시)',
    spaceSize: '9평형',
    housingStructure: '오피스텔',
    roomInfo: '베란다 없음',
    detailedAddress: '인천광역시 중구',
    additionalCare: '가전청소 (에어컨)',
    memo: '*부재 문발 - 문앞 보관 요청',
  },
  {
    id: '4',
    code: 'RyQFUJfsWoBaYOWZNUHO',
    dateStr: '2026. 08. 31. 오전 10:02',
    tag: '오래된',
    status: '상담 완료',
    serviceType: '입주/이사 청소 (16평형)',
    customerName: '송상훈',
    phone: '010-4388-9417',
    address: '대전광역시 서구',
    assignedManager: '이희주',
    desiredDate: '2026-09-15 (오전 9시)',
    spaceSize: '16평형',
    housingStructure: '아파트',
    roomInfo: '베란다 1',
    detailedAddress: '대전광역시 서구',
    additionalCare: '없음',
    memo: '관리사무소 키 수령 예정.',
  },
  {
    id: '5',
    code: 'NY05WTzGVDR4L3qBrJF7',
    dateStr: '2026. 08. 31. 오전 07:47',
    tag: '오래된',
    status: '상담 완료',
    serviceType: '입주/이사 청소 (32평형)',
    customerName: '이승언',
    phone: '010-8682-9422',
    address: '대구광역시 수성구',
    assignedManager: '최준영',
    desiredDate: '2026-09-18 (오후 1시)',
    spaceSize: '32평형',
    housingStructure: '아파트',
    roomInfo: '베란다 2',
    detailedAddress: '대구광역시 수성구',
    additionalCare: '마루코팅',
    memo: '입주 전 인테리어 공사 후 청소.',
  },
  {
    id: '6',
    code: 'T1KLwDXnlTGoVcgsmPRhX',
    dateStr: '2026. 08. 31. 오전 05:47',
    tag: '오래된',
    status: '상담 완료',
    serviceType: '입주/이사 청소 (7.8평형)',
    customerName: '김재원',
    phone: '010-6536-3391',
    address: '서울특별시 송파구',
    assignedManager: '최준영',
    desiredDate: '2026-09-02 (오전 11시)',
    spaceSize: '7.8평형',
    housingStructure: '원룸',
    roomInfo: '베란다 없음',
    detailedAddress: '서울특별시 송파구',
    additionalCare: '없음',
    memo: '원룸 퇴실 청소 건.',
  },
  {
    id: '7',
    code: '8Vb1nA3iT7TMyei6EwAN',
    dateStr: '2026. 08. 31. 오전 03:53',
    tag: '오래된',
    status: '상담 완료',
    serviceType: '입주/이사 청소 (5.5평형)',
    customerName: '박디메',
    phone: '010-4926-4077',
    address: '서울특별시 중랑구',
    assignedManager: '최준영',
    desiredDate: '2026-09-04 (오전 9시)',
    spaceSize: '5.5평형',
    housingStructure: '원룸/오피스텔',
    roomInfo: '베란다 없음',
    detailedAddress: '서울특별시 중랑구',
    additionalCare: '세탁기 분해청소',
    memo: '반려동물 사육 이력 있음. 피톤치드 필수.',
  },
  {
    id: '8',
    code: '2yQJOB5Z1twsfQ5FDbQo',
    dateStr: '2026. 08. 30. 오후 11:40',
    tag: '오래된',
    status: '상담 완료',
    serviceType: '입주/이사 청소 (26평형)',
    customerName: '이현화',
    phone: '010-9356-9647',
    address: '대구광역시 달서구',
    assignedManager: '지호철',
    desiredDate: '2026-09-12 (오전 10시)',
    spaceSize: '26평형',
    housingStructure: '빌라',
    roomInfo: '베란다 1',
    detailedAddress: '대구광역시 달서구',
    additionalCare: '줄눈 시공',
    memo: '*부재 문발 보관',
  },
  {
    id: '9',
    code: 'H3q6oCtnUYFkGoU61j7g',
    dateStr: '2026. 08. 30. 오후 11:31',
    tag: '오래된',
    status: '상담 완료',
    serviceType: '입주/이사 청소 (24평형)',
    customerName: '김고원',
    phone: '010-9885-2271',
    address: '경기도 화성시',
    assignedManager: '지호철',
    desiredDate: '2026-09-20 (오전 9시)',
    spaceSize: '24평형',
    housingStructure: '아파트',
    roomInfo: '베란다 2',
    detailedAddress: '경기도 화성시',
    additionalCare: '새집증후군',
    memo: '*부재 문발',
  },
  {
    id: '10',
    code: 'fmeGnDFxdabAbAtkpCTST',
    dateStr: '2026. 08. 30. 오후 04:02',
    tag: '오래된',
    status: '상담 완료',
    serviceType: '거주 청소 (24평형)',
    customerName: '채준',
    phone: '010-3474-5118',
    address: '충청북도 제천시',
    assignedManager: '김화미',
    desiredDate: '2026-09-08 (오후 2시)',
    spaceSize: '24평형',
    housingStructure: '아파트',
    roomInfo: '베란다 1',
    detailedAddress: '충청북도 제천시',
    additionalCare: '없음',
    memo: '고객 거주 중 청소. 짐이 다소 많음.',
  },
  {
    id: '11',
    code: 'k9Lp9qXzW12Asdf89Mlo',
    dateStr: '2026. 10. 12. 오후 02:15',
    tag: '신규',
    status: '대기 중',
    serviceType: '입주/이사 청소 (34평형)',
    customerName: '김민지',
    phone: '010-1234-5678',
    address: '서울시 강남구',
    assignedManager: '상담사',
    desiredDate: '2026-10-15 (오전 10시)',
    spaceSize: '34평형',
    housingStructure: '아파트 (단층)',
    roomInfo: '베란다 2',
    detailedAddress: '서울시 강남구',
    additionalCare: '줄눈 시공 및 피톤치드',
    memo: '신규 접수된 문의입니다. 빠른 연락 필요.',
  },
  {
    id: '12',
    code: 'm8Kp2wLq918Vcxz77IoP',
    dateStr: '2026. 10. 12. 오후 01:30',
    tag: '신규',
    status: '상담 중',
    serviceType: '상가/사무실 청소 - 정기청소',
    customerName: '(주)미래테크',
    phone: '010-9876-5432',
    address: '경기도 성남시 분당구',
    assignedManager: '이희주',
    desiredDate: '2026-10-16 (오후 3시)',
    spaceSize: '50평형',
    housingStructure: '사무실',
    roomInfo: '베란다 없음',
    detailedAddress: '경기도 성남시 분당구',
    additionalCare: '바닥 왁스 코팅',
    memo: '현재 담당 매니저가 전화 상담 조율 중입니다.',
    weeklyFrequency: '주 3회',
  },
  {
    id: '13',
    code: 'x9Lk2pLm182Vcxz88Qwe',
    dateStr: '2026. 10. 13. 오전 10:15',
    tag: '신규',
    status: '대기 중',
    serviceType: '상가/사무실 청소 - 일회성 대청소',
    customerName: '청담 헤어샵',
    phone: '010-3344-5566',
    address: '서울특별시 강남구 청담동',
    assignedManager: '상담사',
    desiredDate: '2026-10-18 (오전 11시)',
    spaceSize: '40평형',
    housingStructure: '상가',
    roomInfo: '베란다 없음',
    detailedAddress: '서울특별시 강남구 청담동',
    additionalCare: '없음',
    memo: '인테리어 공사 직후 대청소 요청 건입니다.',
  },
  {
    id: '14',
    code: 'z2Mn4qKx919Asdf99Zxc',
    dateStr: '2026. 10. 13. 오후 04:40',
    tag: '신규',
    status: '상담 완료',
    serviceType: '상가/사무실 청소 - 정기청소',
    customerName: '연세소아과의원',
    phone: '010-7788-9900',
    address: '부산광역시 해운대구 우동',
    assignedManager: '정상훈',
    desiredDate: '2026-10-20 (오후 2시)',
    spaceSize: '80평형',
    housingStructure: '병원',
    roomInfo: '베란다 없음',
    detailedAddress: '부산광역시 해운대구 우동',
    additionalCare: '없음',
    memo: '매주 병원 위생 관리 정기청소 계약 완료.',
    weeklyFrequency: '주 2회',
  },
];

export const mockPartners: Partner[] = [
  { id: 'p1', name: '이희주', region: '서울/경기 북부', phone: '010-1111-2222', rating: 4.95, completedJobs: 142, status: '활동중', joinedDate: '2024-03-12' },
  { id: 'p2', name: '최영', region: '서울/경기 남부', phone: '010-2222-3333', rating: 4.92, completedJobs: 128, status: '활동중', joinedDate: '2024-05-20' },
  { id: 'p3', name: '김화미', region: '인천/부천', phone: '010-3333-4444', rating: 4.88, completedJobs: 95, status: '활동중', joinedDate: '2024-08-10' },
  { id: 'p4', name: '지호철', region: '대구/경북', phone: '010-4444-5555', rating: 4.97, completedJobs: 180, status: '활동중', joinedDate: '2023-11-05' },
  { id: 'p5', name: '한소희', region: '부산/경남', phone: '010-5555-6666', rating: 4.85, completedJobs: 64, status: '휴식중', joinedDate: '2025-01-15' },
];

export const mockReviews: Review[] = [
  { id: 'r1', customerName: '박경희', service: '입주/이사 청소 (26평형)', rating: 5, content: '구석구석 찌든 때까지 너무 깔끔하게 청소해주셔서 이사할 때 기분이 너무 좋았습니다. 팀장님 친절하시고 최고예요!', date: '2026-09-25', partnerName: '이희주', status: '게시중' },
  { id: 'r2', customerName: '최민선', service: '입주/이사 청소 (34평형)', rating: 5, content: '줄눈 시공이랑 피톤치드까지 완벽하게 마무리해주셨어요. 다음에도 온다클린 이용할게요.', date: '2026-09-12', partnerName: '김화미', status: '게시중' },
  { id: 'r3', customerName: '정세빈', service: '거주 청소 (9평형)', rating: 4, content: '혼자 하기 힘들었던 화장실과 주방 기름때가 말끔해졌습니다.', date: '2026-09-08', partnerName: '최준영', status: '게시중' },
  { id: 'r4', customerName: '이승언', service: '입주/이사 청소 (32평형)', rating: 5, content: '시간 약속도 정확히 지켜주시고 검수 과정도 꼼꼼히 설명해주셔서 신뢰가 갔습니다.', date: '2026-09-20', partnerName: '최준영', status: '게시중' },
];
