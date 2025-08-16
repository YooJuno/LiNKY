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
  REVIEWS: '/v1/reviews',
  // 필요한 다른 엔드포인트들 추가
}

// 스트리밍 SSE 전용 함수 추가 (다른 API와 같은 패턴)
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

  // 리뷰 제출
  submitReview: (reviewData) => {
    return api.post(API_ENDPOINTS.REVIEWS, reviewData)
  },

  // 스트리밍 연결 테스트 (다른 API와 같은 패턴)
  testStreamingConnection: (robotId) => {
    return api.get(`${API_ENDPOINTS.STREAMING}/${robotId}`)
  },

  // 스트리밍 SSE URL 생성 (EventSource용)
  getStreamingUrl: (robotId) => {
    return `/api${API_ENDPOINTS.STREAMING}/${robotId}`
  }
}

// 기존 코드와의 호환성을 위한 export
export const apiClient = api
export const getApiBaseUrl = () => '/api'

// 함수들을 직접 export (컴포넌트 호환성)
export const { sendAiMessage, uploadFile, setOrderLocation, submitReview, testStreamingConnection, getStreamingUrl } = apiFunctions

// getApiUrl 함수를 다른 API들과 일관성 있게 수정
export const getApiUrl = (endpoint) => {
  // 다른 API들과 같은 패턴으로 /api 자동 추가
  const fullUrl = `/api${endpoint}`
  console.log('🔍 getApiUrl 호출됨:')
  console.log('🔍 endpoint:', endpoint)
  console.log('🔍 fullUrl:', fullUrl)
  return fullUrl
}
