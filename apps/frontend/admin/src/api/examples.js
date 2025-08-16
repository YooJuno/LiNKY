import apiClient from './apiconfig.js'
import adminClient from './admin.js'
import axios from 'axios'

// ===== 일반 API 사용 예시 =====

// 로그인
export const login = async (email, password) => {
  try {
    const response = await apiClient.post('/admin/login', {
      email,
      password
    })
    return response.data
  } catch (error) {
    throw error
  }
}


// 로그아웃
export const logout = async () => {
  try {
    const response = await apiClient.post('/admin/logout')
    
    // 쿠키 기반 세션 관리이므로 localStorage/sessionStorage 정리 불필요
    // 세션 쿠키는 서버에서 Set-Cookie로 만료 처리됨
    
    return response.data
  } catch (error) {
    // 에러가 발생해도 세션 정보는 서버에서 처리됨
    throw error
  }
}

// ===== 관리자 API 사용 예시 =====

// 일일 주문 수 조회
export const getDailyOrderCount = async (date) => {
  try {
    const response = await adminClient.get(`/orders/count/daily?date=${date}`)
    return response.data
  } catch (error) {
    throw error
  }
}

// 주간 주문 수 조회
export const getWeeklyOrderCount = async (startDate) => {
  try {
    const response = await adminClient.get(`/orders/count/weekly?startDate=${startDate}`)
    return response.data
  } catch (error) {
    throw error
  }
}

// 월간 주문 수 조회
export const getMonthlyOrderCount = async (year, month) => {
  try {
    const response = await adminClient.get(`/orders/count/monthly?year=${year}&month=${month}`)
    return response.data
  } catch (error) {
    throw error
  }
}

// 시간별 주문 통계
export const getHourlyOrderStats = async (date) => {
  try {
    const response = await adminClient.get(`/orders/statistics/hourly?date=${date}`)
    return response.data
  } catch (error) {
    // 네트워크 에러나 타임아웃 에러인 경우에만 에러를 던지고,
    // 서버 에러(404, 500 등)는 컴포넌트에서 처리할 수 있도록 에러 객체를 반환
    if (error.code === 'ECONNABORTED' || error.code === 'NETWORK_ERROR') {
      throw new Error('네트워크 연결에 실패했습니다. 잠시 후 다시 시도해주세요.')
    }
    
    // 서버 에러의 경우 에러 정보를 포함한 객체 반환
    return {
      result: 'error',
      error: {
        message: error.response?.data?.message || '데이터를 불러올 수 없습니다.',
        status: error.response?.status,
        code: error.code
      }
    }
  }
}
// 일별 주문 합
export const getDailyOrderSum = async (startDate) => {
  try {
    const response = await adminClient.get(`/orders/count/daily?startDate=${startDate}`)
    return response.data
  } catch (error) {
    throw error
  }
  }

// 주간 주문 통계
export const getWeeklyOrderStats = async (startDate) => {
  try {
    const response = await adminClient.get(`/orders/statistics/weekly?startDate=${startDate}`)
    return response.data
  } catch (error) {
    // 네트워크 에러나 타임아웃 에러인 경우에만 에러를 던지고,
    // 서버 에러(404, 500 등)는 컴포넌트에서 처리할 수 있도록 에러 객체를 반환
    if (error.code === 'ECONNABORTED' || error.code === 'NETWORK_ERROR') {
      throw new Error('네트워크 연결에 실패했습니다. 잠시 후 다시 시도해주세요.')
    }
    
    // 서버 에러의 경우 에러 정보를 포함한 객체 반환
    return {
      result: 'error',
      error: {
        message: error.response?.data?.message || '데이터를 불러올 수 없습니다.',
        status: error.response?.status,
        code: error.code
      }
    }
  }
}
//주간 주문 합
export const getWeeklyOrderSum = async (startDate) => {
  try {
    const response = await adminClient.get(`/orders/count/weekly?startDate=${startDate}`)
    return response.data
  } catch (error) {
    throw error
  }
}

// 기간별 주문 수 조회
export const getPeriodOrderCount = async (startDate, endDate) => {
  try {
    const response = await adminClient.get(`/orders/count/period?startDate=${startDate}&endDate=${endDate}`)
    return response.data
  } catch (error) {
    throw error
  }
}

// 채팅방 목록 조회
export const getChatRooms = async () => {
  try {
    const response = await apiClient.get('v1/inquiries/rooms/summary')
    return response.data
  } catch (error) {
    throw error
  }
}



// 로봇 목록 조회
export const getRobots = async () => {
  try {
    const response = await adminClient.get('/robots')
    return response.data
  } catch (error) {
    throw error
  }
}

// 특정 로봇 조회
export const getRobot = async (robotId) => {
  try {
    const response = await adminClient.get(`/robots/${robotId}`)
    return response.data
  } catch (error) {
    throw error
  }
}

// 위치 정보가 포함된 로봇 목록
export const getRobotsWithLocation = async () => {
  try {
    const response = await adminClient.get('/robots/with-location')
    return response.data
  } catch (error) {
    throw error
  }
}

// 전체 로봇 위치 조회
export const getAllRobotsLocation = async () => {
  try {
    // 임시로 일반 axios 사용
    const response = await axios.get('/api/v1/robots/location/current')
    return response.data
  } catch (error) {
    throw error
  }
}

export const getRobotList = async () => {
  try {
    const response = await adminClient.get('/robots/location/monitor')
    return response.data
  } catch (error) {
    // 네트워크 에러나 타임아웃 에러인 경우에만 에러를 던지고,
    // 서버 에러(404, 500 등)는 컴포넌트에서 처리할 수 있도록 에러 객체를 반환
    if (error.code === 'ECONNABORTED' || error.code === 'NETWORK_ERROR') {
      throw new Error('네트워크 연결에 실패했습니다. 잠시 후 다시 시도해주세요.')
    }
    
    // 서버 에러의 경우 에러 정보를 포함한 객체 반환
    return {
      result: 'error',
      error: {
        message: error.response?.data?.message || '로봇 목록을 불러올 수 없습니다.',
        status: error.response?.status,
        code: error.code
      }
    }
  }
}

// 특정 로봇 위치 조회
export const getRobotLocation = async (robotId) => {
  try {
    // 임시로 일반 axios 사용
    const response = await apiClient.get(`/v1/robots/${robotId}/location/current`)
    return response.data
  } catch (error) {
    throw error
  }
}

// 리뷰 목록 조회
export const getReviews = async () => {
  try {
    const response = await adminClient.get('/reviews')
    return response.data
  } catch (error) {
    // 네트워크 에러나 타임아웃 에러인 경우에만 에러를 던지고,
    // 서버 에러(404, 500 등)는 컴포넌트에서 처리할 수 있도록 에러 객체를 반환
    if (error.code === 'ECONNABORTED' || error.code === 'NETWORK_ERROR') {
      throw new Error('네트워크 연결에 실패했습니다. 잠시 후 다시 시도해주세요.')
    }
    
    // 서버 에러의 경우 에러 정보를 포함한 객체 반환
    return {
      result: 'error',
      error: {
        message: error.response?.data?.message || '리뷰 목록을 불러올 수 없습니다.',
        status: error.response?.status,
        code: error.code
      }
    }
  }
}

// 특정 리뷰 조회
export const getReview = async (reviewId) => {
  try {
    const response = await adminClient.get(`/reviews/${reviewId}`)
    return response.data
  } catch (error) {
    // 네트워크 에러나 타임아웃 에러인 경우에만 에러를 던지고,
    // 서버 에러(404, 500 등)는 컴포넌트에서 처리할 수 있도록 에러 객체를 반환
    if (error.code === 'ECONNABORTED' || error.code === 'NETWORK_ERROR') {
      throw new Error('네트워크 연결에 실패했습니다. 잠시 후 다시 시도해주세요.')
    }
    
    // 서버 에러의 경우 에러 정보를 포함한 객체 반환
    return {
      result: 'error',
      error: {
        message: error.response?.data?.message || '리뷰 상세를 불러올 수 없습니다.',
        status: error.response?.status,
        code: error.code
      }
    }
  }
}

// 리뷰 평점 통계
export const getReviewRating = async () => {
  try {
    const response = await adminClient.get('/reviews/rating')
    return response.data
  } catch (error) {
    // 네트워크 에러나 타임아웃 에러인 경우에만 에러를 던지고,
    // 서버 에러(404, 500 등)는 컴포넌트에서 처리할 수 있도록 에러 객체를 반환
    if (error.code === 'ECONNABORTED' || error.code === 'NETWORK_ERROR') {
      throw new Error('네트워크 연결에 실패했습니다. 잠시 후 다시 시도해주세요.')
    }
    
    // 서버 에러의 경우 에러 정보를 포함한 객체 반환
    return {
      result: 'error',
      error: {
        message: error.response?.data?.message || '별점 데이터를 불러올 수 없습니다.',
        status: error.response?.status,
        code: error.code
      }
    }
  }
}

// 스트림 관련
export const getStream = async () => {
  try {
    const response = await adminClient.get('/stream')
    return response.data
  } catch (error) {
    throw error
  }
}

// 로그 조회
export const getLogs = async () => {
  try {
    const response = await adminClient.get('/logs')
    return response.data
  } catch (error) {
    throw error
  }
}


