// 쿠키 기반 세션 관리 유틸리티 함수들

// 쿠키 설정 함수
const setCookie = (name, value, days = 7) => {
  const expires = new Date()
  expires.setTime(expires.getTime() + (days * 24 * 60 * 60 * 1000))
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Strict`
}

// 쿠키 가져오기 함수
const getCookie = (name) => {
  const nameEQ = name + "="
  const ca = document.cookie.split(';')
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i]
    while (c.charAt(0) === ' ') c = c.substring(1, c.length)
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length)
  }
  return null
}

// 쿠키 삭제 함수
const deleteCookie = (name) => {
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`
}

// 세션 상태 확인 (쿠키 기반)
export const isLoggedIn = () => {
  // 쿠키에서 세션 정보 확인
  const adminEmail = getCookie('adminEmail')
  const adminSession = getCookie('adminSession')
  return adminSession === 'true' && adminEmail
}

// 현재 로그인된 사용자 이메일 가져오기
export const getCurrentUser = () => {
  return getCookie('adminEmail')
}

// 세션 정보 저장 (쿠키 기반)
export const setSession = (email, rememberMe = false) => {
  // 쿠키에 세션 정보 저장
  const days = rememberMe ? 30 : 1 // Remember me 체크 시 30일, 아니면 1일
  setCookie('adminEmail', email, days)
  setCookie('adminSession', 'true', days)
}

// 세션 정보 삭제
export const clearSession = () => {
  // 쿠키에서 세션 정보 삭제
  deleteCookie('adminEmail')
  deleteCookie('adminSession')
  deleteCookie('adminSessionExpiry')
}

// 세션 만료 시간 설정 (선택사항)
export const setSessionExpiry = (minutes = 30) => {
  const expiryTime = new Date().getTime() + (minutes * 60 * 1000)
  setCookie('adminSessionExpiry', expiryTime.toString(), 1)
}

// 세션 만료 확인
export const isSessionExpired = () => {
  const expiryTime = getCookie('adminSessionExpiry')
  if (!expiryTime) return false
  
  const currentTime = new Date().getTime()
  const isExpired = currentTime > parseInt(expiryTime)
  
  if (isExpired) {
    clearSession()
    return true
  }
  
  return false
}

// 세션 갱신
export const refreshSession = () => {
  const email = getCurrentUser()
  if (email) {
    setSession(email, true) // Remember me로 갱신
    setSessionExpiry(480) // 8시간으로 갱신
  }
} 