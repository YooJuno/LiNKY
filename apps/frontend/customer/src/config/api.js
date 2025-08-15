import axios from 'axios'

// API 설정 파일 - IP 주소 직접 사용
const API_CONFIG = {
  // 개발 환경
  development: {
    baseURL: 'http://218.49.207.198:8080'
  },
  // 프로덕션 환경 - IP 주소 직접 사용
  production: {
    baseURL: 'http://218.49.207.198:8080'
  }
}

// 현재 환경에 따른 API 기본 URL 반환
export const getApiBaseUrl = () => {
  // 환경 변수로 우선 설정, 없으면 기본값 사용
  const envBaseUrl = import.meta.env.VITE_API_BASE_URL
  if (envBaseUrl) {
    console.log('환경 변수에서 API URL 사용:', envBaseUrl)
    return envBaseUrl
  }
  
  const env = import.meta.env.MODE || 'development'
  const baseUrl = API_CONFIG[env]?.baseURL || API_CONFIG.development.baseURL
  console.log('설정 파일에서 API URL 사용:', baseUrl)
  return baseUrl
}

// API 엔드포인트들
export const API_ENDPOINTS = {
  AI_CHAT: '/api/v1/ai/chat',
  STREAMING: '/api/v1/streaming/subscribe',
  FILE_UPLOAD: '/api/v1/files',
  ORDER_LOCATION: '/api/v1/orders',
  STREAMING_TEST: '/api/v1/streaming/subscribe/test',
  REVIEWS: '/api/v1/reviews',
  // 필요한 다른 엔드포인트들 추가
}

// axios 인스턴스 생성
export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 요청 인터셉터
apiClient.interceptors.request.use(
  (config) => {
    console.log('API 요청:', config.method?.toUpperCase(), config.url)
    return config
  },
  (error) => {
    console.error('API 요청 에러:', error)
    return Promise.reject(error)
  }
)

// 응답 인터셉터
apiClient.interceptors.response.use(
  (response) => {
    console.log('API 응답:', response.status, response.config.url)
    return response
  },
  (error) => {
    console.error('API 응답 에러:', error.response?.status, error.config?.url, error.message)
    return Promise.reject(error)
  }
)

// 전체 API URL 생성 함수 (fetch용)
export const getApiUrl = (endpoint) => {
  return `${getApiBaseUrl()}${endpoint}`
}

// API 함수들
export const api = {
  // AI 채팅
  sendAiMessage: (message) => {
    return apiClient.post(API_ENDPOINTS.AI_CHAT, { message })
  },

  // 파일 업로드
  uploadFile: (formData) => {
    return apiClient.post(API_ENDPOINTS.FILE_UPLOAD, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  },

  // 주문 위치 설정
  setOrderLocation: (orderId, locationData) => {
    return apiClient.post(`${API_ENDPOINTS.ORDER_LOCATION}/${orderId}/location`, locationData)
  },

  // 스트리밍 테스트
  testStreaming: () => {
    return apiClient.get(API_ENDPOINTS.STREAMING_TEST)
  },

  // 리뷰 제출
  submitReview: (reviewData) => {
    return apiClient.post(API_ENDPOINTS.REVIEWS, reviewData)
  }
}
