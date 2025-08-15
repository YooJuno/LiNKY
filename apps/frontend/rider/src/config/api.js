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
  OCR: '/v1/orders/ocr',
  ORDER_CREATE: '/v1/orders/create',
  FILE_UPLOAD: '/v1/files',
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
        // multipart/form-data 사용 시 Content-Type을 설정하지 않음
        // 브라우저가 자동으로 boundary를 포함한 Content-Type을 설정
      }
    })
  }
}

// 기존 코드와의 호환성을 위한 export
export const apiClient = api
export const getApiBaseUrl = () => '/api'
export const getApiUrl = (endpoint) => `/api${endpoint}`

// 함수들을 직접 export (컴포넌트 호환성)
export const { processOCR, createOrder, uploadFile } = apiFunctions
