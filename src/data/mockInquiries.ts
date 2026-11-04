export interface Inquiry {
  id: string;
  code: string;
  dateStr: string;
  tag: string;
  status: '대기 중' | '상담 중' | '상담 완료';
  serviceType: string;
  customerName: string;
  phone: string;
  address: string;
  assignedManager: string;
  desiredDate: string;
  spaceSize: string;
  housingStructure: string;
  roomInfo: string;
  detailedAddress: string;
  additionalCare: string;
  memo: string;
  weeklyFrequency?: string;
  category: 'residential' | 'commercial';
  createdAt?: string;
  contactedAt?: string;
  [key: string]: any; // Allow arbitrary fields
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
    id: 'inq-preview-1',
    code: 'HB-20261019-001',
    createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15분 전
    dateStr: '2026. 10. 19. 오전 10:15',
    tag: '신규 문의',
    status: '대기 중',
    serviceType: '입주청소',
    customerName: '홍길동',
    phone: '010-1234-5678',
    desiredDate: '2026-10-25',
    address: '서울특별시 강남구',
    detailedAddress: '테헤란로 152 101동 1204호',
    spaceSize: '34평',
    balconyCount: '베란다 3개',
    roomInfo: '베란다 3개',
    housingStructure: '아파트',
    additionalServices: ['줄눈시공', '탄성코트'],
    additionalCare: '줄눈시공, 탄성코트',
    customerMemo: '욕실 줄눈시공과 베란다 탄성코트 꼼꼼한 시공 부탁드립니다.',
    assignedManager: '상담사',
    memo: '',
    agreePrivacy: true,
    category: 'residential',
  },
  {
    id: 'inq-preview-2',
    code: 'HB-20261019-002',
    createdAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(), // 42분 전
    dateStr: '2026. 10. 19. 오전 09:48',
    tag: '신규 문의',
    status: '상담 중',
    serviceType: '이사청소',
    customerName: '김민지',
    phone: '010-9876-5432',
    desiredDate: '2026-10-28',
    address: '경기도 성남시 분당구',
    detailedAddress: '정자동 정자일로 21',
    spaceSize: '25평',
    balconyCount: '베란다 2개',
    roomInfo: '베란다 2개',
    housingStructure: '빌라/다세대',
    additionalServices: ['줄눈시공'],
    additionalCare: '줄눈시공',
    customerMemo: '주방 가스레인지 기름때와 욕실 물때 집중 케어 부탁드립니다.',
    assignedManager: '정상훈',
    memo: '1차 유선 상담 완료. 10월 28일 오전 8시 30분 작업팀 도착 예정',
    agreePrivacy: true,
    category: 'residential',
  },
  {
    id: 'inq-preview-3',
    code: 'HB-20261018-003',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 25).toISOString(), // 1일 전
    dateStr: '2026. 10. 18. 오후 02:10',
    tag: '일반 문의',
    status: '상담 완료',
    serviceType: '거주청소',
    customerName: '이영수',
    phone: '010-5555-1212',
    desiredDate: '2026-11-02',
    address: '인천광역시 연수구 송도동',
    detailedAddress: '컨벤시아대로 42',
    spaceSize: '18평',
    balconyCount: '베란다 없음',
    roomInfo: '베란다 없음',
    housingStructure: '오피스텔',
    additionalServices: [],
    additionalCare: '없음',
    customerMemo: '거주 중 상태에서 방 2곳 바닥 스팀 청소 및 창틀 청소 희망',
    assignedManager: '김화미',
    memo: '상담 완료 및 예약금 입금 확인. 최준영 팀장 배정 완료',
    agreePrivacy: true,
    category: 'residential',
  },
  {
    id: 'inq-preview-4',
    code: 'HB-20261019-004',
    createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(), // 5분 전
    dateStr: '2026. 10. 19. 오전 10:25',
    tag: '신규 문의',
    status: '대기 중',
    serviceType: '상가/사무실 청소 - 정기청소',
    customerName: '(주)넥스트랩 (담당자: 박지훈)',
    phone: '010-4321-8765',
    desiredDate: '2026-11-01',
    address: '서울특별시 서초구 강남대로 301',
    detailedAddress: '5층 오피스',
    spaceSize: '55평',
    balconyCount: '베란다 없음',
    roomInfo: '오피스 1실, 회의실 2실, 탕비실',
    housingStructure: '사무실/오피스',
    weeklyFrequency: '주 3회 (월/수/금)',
    additionalServices: [],
    additionalCare: '없음',
    customerMemo: '주 3회 야간 정기 청소(오후 8시 이후) 견적서 요청드립니다.',
    assignedManager: '상담사',
    memo: '',
    agreePrivacy: true,
    category: 'commercial',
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
