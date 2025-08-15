import axios from 'axios'

// API 설정 - https IP 주소 직접 사용
export const api = axios.create({
  baseURL: 'https://218.49.207.198',
  withCredentials: false,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 모든 요청 URL에서 http://218.49.. 를 https로 강제
api.interceptors.request.use((config) => {
  const fix = (u) => u?.replace(/^http:\/\/218.49\.207\.198(?::8080)?/i, 'https://218.49.207.198')
  if (config.baseURL) config.baseURL = fix(config.baseURL)
  if (typeof config.url === 'string') config.url = fix(config.url)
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
    return api.post(API_ENDPOINTS.AI_CHAT, { message })
  },

  // 파일 업로드
  uploadFile: (formData) => {
    return api.post(API_ENDPOINTS.FILE_UPLOAD, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  },

  // 주문 위치 설정
  setOrderLocation: (orderId, locationData) => {
    return api.post(`${API_ENDPOINTS.ORDER_LOCATION}/${orderId}/location`, locationData)
  },

  // 스트리밍 테스트
  testStreaming: () => {
    return api.get(API_ENDPOINTS.STREAMING_TEST)
  },

  // 리뷰 조회
  getReviews: () => {
    return api.get(API_ENDPOINTS.REVIEWS)
  }
}

// 기존 코드와의 호환성을 위한 export
export const apiClient = api
export const getApiBaseUrl = () => 'https://218.49.207.198'
export const getApiUrl = (endpoint) => `https://218.49.207.198${endpoint}`
