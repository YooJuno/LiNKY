import axios from 'axios'

// 관리자 전용 API 요청을 위한 axios instance
const adminClient = axios.create({
  baseURL: '/api/admin',
  withCredentials: true, // 쿠키 자동 전송 설정
  timeout: 1500,
  headers: {
    'Content-Type': 'application/json',
    // 헤더 작성 예시:
    // 'X-Admin-Role': 'super_admin',
    // 'X-Request-ID': 'unique-request-id',
    // 'X-Client-Version': '1.0.0'
  }
})

// 요청 인터셉터
adminClient.interceptors.request.use(
  (config) => {
    // 쿠키 기반 인증으로 변경되어 세션 헤더 제거
    // 쿠키는 자동으로 전송되므로 수동 헤더 설정 불필요
    
    // 관리자 권한 헤더 추가 (필요시)
    config.headers['X-Admin-Role'] = 'admin'
    
    return config
  },
  (error) => {
    console.error('Admin API 요청 오류:', error)
    return Promise.reject(error)
  }
)

// 응답 인터셉터
adminClient.interceptors.response.use(
  (response) => {
    // console.log('Admin API 응답:', response.status, response.config.url)
    return response
  },
  (error) => {
    // 상세한 에러 디버깅 정보 추가
    console.group('🔴 Admin API Error Debug')
    console.error('❌ Error Type:', error.name)
    console.error('❌ Error Message:', error.message)
    console.error('❌ Error Stack:', error.stack)
    
    // HTTP 응답 정보
    if (error.response) {
      console.error('📡 HTTP Status:', error.response.status)
      console.error('📡 HTTP Status Text:', error.response.statusText)
      console.error('📡 Response URL:', error.response.config?.url)
      console.error('📡 Response Method:', error.response.config?.method?.toUpperCase())
      console.error('📡 Response Headers:', error.response.headers)
      console.error('📡 Response Data:', error.response.data)
    }
    
    // 요청 정보
    if (error.request) {
      console.error('📤 Request Info:', {
        url: error.request.url,
        method: error.request.method,
        headers: error.request.headers,
        timeout: error.request.timeout
      })
    }
    
    // 네트워크 에러 정보
    if (error.code) {
      console.error('🌐 Network Error Code:', error.code)
    }
    
    // 타임아웃 정보
    if (error.code === 'ECONNABORTED') {
      console.error('⏰ Request Timeout - 요청이 시간 초과되었습니다')
    }
    
    // CORS 에러 정보
    if (error.message.includes('CORS')) {
      console.error('🚫 CORS Error - Cross-Origin 요청이 차단되었습니다')
    }
    
    // 쿠키 관련 에러
    if (error.message.includes('cookie') || error.message.includes('session')) {
      console.error('🍪 Cookie/Session Error - 인증 관련 문제가 발생했습니다')
    }
    
    console.groupEnd()
    
    // 에러 타입별 처리
    if (error.response?.status === 401) {
      console.warn('🔐 401 Unauthorized - 로그인이 필요합니다')
      
      // 세션 정보 삭제
      import('../api/sessionUtils.js').then(({ clearSession }) => {
        clearSession()
        console.log('🧹 세션 정보를 삭제했습니다')
      })
      
      // 현재 경로가 로그인 페이지가 아닐 때만 리다이렉트
      const currentPath = window.location.pathname
      if (!currentPath.includes('/Login') && !currentPath.includes('/login')) {
        console.log('🔄 로그인 페이지로 리다이렉트합니다...')
        // 라우터를 통한 리다이렉트 대신 window.location 사용
        window.location.href = '/admin/Login'
      }
    } else if (error.response?.status === 403) {
      console.warn('🚫 403 Forbidden - 접근 권한이 없습니다')
    } else if (error.response?.status === 404) {
      console.warn('🔍 404 Not Found - 요청한 리소스를 찾을 수 없습니다')
      
      // 404 페이지로 리다이렉트
      const currentPath = window.location.pathname
      if (!currentPath.includes('/404') && !currentPath.includes('/not-found')) {
        console.log('🔄 404 페이지로 리다이렉트합니다...')
        window.location.href = '/admin/404'
      }
    } else if (error.response?.status >= 500) {
      console.warn('💥 Server Error - 서버 내부 오류가 발생했습니다')
    }
    
    return Promise.reject(error)
  }
)

export default adminClient 