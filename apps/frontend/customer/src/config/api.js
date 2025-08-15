import axios from 'axios'

// API 설정 - http IP 주소 직접 사용
export const apiClient = axios.create({
  baseURL: 'http://218.49.207.198',
  withCredentials: false,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 모든 요청 URL에서 https://218.49.. 를 http로 강제
apiClient.interceptors.request.use((config) => {
  const fix = (u) => u?.replace(/^https:\/\/218\.49\.207\.198(?::8080)?/i, 'http://218.49.207.198')
  if (config.baseURL) config.baseURL = fix(config.baseURL)
  if (typeof config.url === 'string') config.url = fix(config.url)
  
  // 추가: 최종 URL도 강제로 HTTP로 변환
  if (config.url && config.url.startsWith('https://218.49.207.198')) {
    config.url = config.url.replace('https://', 'http://')
  }
  
  // 디버깅: 실제 요청 URL 로그
  console.log('인터셉터 적용 후 URL:', config.url)
  console.log('인터셉터 적용 후 baseURL:', config.baseURL)
  
  return config
})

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

// API 함수들
export const apiFunctions = {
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

  // 리뷰 조회
  getReviews: () => {
    return apiClient.get(API_ENDPOINTS.REVIEWS)
  }
}

// 기존 코드와의 호환성을 위한 export
export const getApiBaseUrl = () => 'http://218.49.207.198'
export const getApiUrl = (endpoint) => `http://218.49.207.198${endpoint}`
