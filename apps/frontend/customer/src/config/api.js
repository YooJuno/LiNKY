import axios from 'axios'

// nginx 프록시를 사용하는 API 설정
export const api = axios.create({
  baseURL: '/api',  // nginx가 내부적으로 백엔드로 프록시
  withCredentials: false,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// API 엔드포인트들
export const API_ENDPOINTS = {
  AI_CHAT: '/v1/ai/chat',
  STREAMING: '/v1/streaming/subscribe',
  FILE_UPLOAD: '/v1/files',
  ORDER_LOCATION: '/v1/orders',
  STREAMING_TEST: '/v1/streaming/subscribe/test',
  REVIEWS: '/v1/reviews',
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
export const getApiBaseUrl = () => '/api'
export const getApiUrl = (endpoint) => `/api${endpoint}`
