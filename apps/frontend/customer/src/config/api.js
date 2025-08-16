import axios from 'axios'

// nginx 프록시를 사용하는 API 설정
export const api = axios.create({
  baseURL: '/api',  // nginx가 내부적으로 백엔드로 프록시
  withCredentials: false,
  timeout: 30000,  // 타임아웃을 30초로 증가
})

// 요청 인터셉터 추가
api.interceptors.request.use(
  (config) => {
    console.log('API 요청:', config.method?.toUpperCase(), config.url, config.data)
    return config
  },
  (error) => {
    console.error('API 요청 에러:', error)
    return Promise.reject(error)
  }
)

// 응답 인터셉터 추가
api.interceptors.response.use(
  (response) => {
    console.log('API 응답:', response.status, response.config.url, response.data)
    return response
  },
  (error) => {
    console.error('API 응답 에러:', error.response?.status, error.response?.data, error.message)
    return Promise.reject(error)
  }
)

// API 엔드포인트들
export const API_ENDPOINTS = {
  AI_CHAT: '/v1/ai/chat',
  STREAMING: '/v1/streaming/subscribe',  // ✅ 백엔드 매핑에 맞춤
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
        // 'Content-Type': 'multipart/form-data'
      }
    })
  },

  // 주문 위치 설정
  setOrderLocation: (orderId, locationData) => {
    return api.patch(`${API_ENDPOINTS.ORDER_LOCATION}/${orderId}/location`, locationData)
  },

  // 스트리밍 테스트
  testStreaming: () => {
    return api.get(API_ENDPOINTS.STREAMING_TEST)
  },

  // 리뷰 제출
  submitReview: (reviewData) => {
    return api.post(API_ENDPOINTS.REVIEWS, reviewData)
  }
}

// 기존 코드와의 호환성을 위한 export
export const apiClient = api
export const getApiBaseUrl = () => '/api'
export const getApiUrl = (endpoint) => {
  const fullUrl = `${endpoint}`  // /api 제거하여 중복 방지
  console.log('🔍 getApiUrl 호출됨:')
  console.log('🔍 endpoint:', endpoint)
  console.log('🔍 fullUrl:', fullUrl)
  return fullUrl
}

// 함수들을 직접 export (컴포넌트 호환성)
export const { sendAiMessage, uploadFile, setOrderLocation, testStreaming, submitReview } = apiFunctions
