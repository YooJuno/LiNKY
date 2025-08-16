import axios from 'axios'

// 일반 API 요청을 위한 axios instance
const apiClient = axios.create({
  baseURL: '/api',
  timeout: 1000,
  withCredentials: true, // 쿠키 자동 전송 설정
  headers: {
    'Content-Type': 'application/json',
  }
})

// 요청 인터셉터
apiClient.interceptors.request.use(
  (config) => {
    // 쿠키 기반 인증으로 변경되어 토큰 헤더 제거
    console.log('API 요청:', config.method?.toUpperCase(), config.url)
    return config
  },
  (error) => {
    console.error('API 요청 오류:', error)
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
    console.error('API 응답 오류:', error.response?.status, error.response?.data)
    
    // 401 Unauthorized 처리 (세션 만료)
    if (error.response?.status === 401) {
      console.log('세션 만료 또는 인증 실패')
      // 로그인 페이지로 리다이렉트
      window.location.href = '/'
    }
    
    return Promise.reject(error)
  }
)

export default apiClient 