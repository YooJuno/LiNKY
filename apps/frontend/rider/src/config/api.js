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
  const fix = (u) => u?.replace(/^http:\/\/218\.49\.207\.198(?::8080)?/i, 'https://218.49.207.198')
  if (config.baseURL) config.baseURL = fix(config.baseURL)
  if (typeof config.url === 'string') config.url = fix(config.url)
  
  // 추가: 최종 URL도 강제로 HTTPS로 변환
  if (config.url && config.url.startsWith('http://218.49.207.198')) {
    config.url = config.url.replace('http://', 'https://')
  }
  
  // 디버깅: 실제 요청 URL 로그
  console.log('인터셉터 적용 후 URL:', config.url)
  console.log('인터셉터 적용 후 baseURL:', config.baseURL)
  
  return config
})

// API 엔드포인트들
export const API_ENDPOINTS = {
  OCR: '/api/v1/orders/ocr',
  ORDER_CREATE: '/api/v1/orders/create',
  FILE_UPLOAD: '/api/v1/files',
  // 필요한 다른 엔드포인트들 추가
}

// API 함수들
export const apiFunctions = {
  // OCR 처리
  processOCR: (imageData) => {
    return api.post(API_ENDPOINTS.OCR, { image: imageData })
  },

  // 주문 생성
  createOrder: (orderData) => {
    return api.post(API_ENDPOINTS.ORDER_CREATE, orderData)
  },

  // 파일 업로드
  uploadFile: (formData) => {
    return api.post(API_ENDPOINTS.FILE_UPLOAD, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  }
}

// 기존 코드와의 호환성을 위한 export
export const apiClient = api
export const getApiBaseUrl = () => 'https://218.49.207.198'
export const getApiUrl = (endpoint) => `https://218.49.207.198${endpoint}`
