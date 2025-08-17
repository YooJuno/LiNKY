import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'

export const useSettingsStore = defineStore('settings', () => {
  // 설정 데이터 - 실제 컴포넌트들의 현재 동작을 반영
  const settings = reactive({
    // 자동 새로고침 (Log.vue, Administrator.vue)
    logAutoRefresh: true,
    logRefreshInterval: 10000, // 10초 (현재 하드코딩된 값)
    robotStatusAutoRefresh: true,
    robotStatusRefreshInterval: 10000,
    
    // 스트리밍 (RobotPosition.vue)
    autoStreaming: true,
    showConnectionStatus: true,
    autoReconnect: true,
    maxReconnectAttempts: 5,
    
    // 위치 추적 (RobotPosition.vue)
    robotLocationTracking: true,
    locationUpdateInterval: 5000, // 5초 (현재 하드코딩된 값)
    autoLoadKakaoMap: true,
    
    // 시스템
    detailedErrorLogging: false,
    apiAutoRetry: true,
    maxApiRetryCount: 3,
    sessionTimeout: 30
  })

  // 설정 업데이트 함수들
  const updateLogAutoRefresh = (enabled, interval = null) => {
    settings.logAutoRefresh = enabled
    if (interval !== null) {
      settings.logRefreshInterval = interval
    }
    console.log('로그 자동 새로고침 설정 업데이트:', { enabled, interval: settings.logRefreshInterval })
  }

  const updateLogRefreshInterval = (interval) => {
    settings.logRefreshInterval = interval
    console.log('로그 새로고침 간격 업데이트:', interval)
  }

  const updateRobotStatusAutoRefresh = (enabled, interval = null) => {
    settings.robotStatusAutoRefresh = enabled
    if (interval !== null) {
      settings.robotStatusRefreshInterval = interval
    }
    console.log('로봇 상태 자동 새로고침 설정 업데이트:', { enabled, interval: settings.robotStatusRefreshInterval })
  }

  const updateRobotStatusRefreshInterval = (interval) => {
    settings.robotStatusRefreshInterval = interval
    console.log('로봇 상태 새로고침 간격 업데이트:', interval)
  }

  const updateAutoStreaming = (enabled) => {
    settings.autoStreaming = enabled
    console.log('스트리밍 자동 연결 설정 업데이트:', enabled)
  }

  const updateShowConnectionStatus = (enabled) => {
    settings.showConnectionStatus = enabled
    console.log('연결 상태 표시 설정 업데이트:', enabled)
  }

  const updateAutoReconnect = (enabled, maxAttempts = null) => {
    settings.autoReconnect = enabled
    if (maxAttempts !== null) {
      settings.maxReconnectAttempts = maxAttempts
    }
    console.log('자동 재연결 설정 업데이트:', { enabled, maxAttempts: settings.maxReconnectAttempts })
  }

  const updateMaxReconnectAttempts = (maxAttempts) => {
    settings.maxReconnectAttempts = maxAttempts
    console.log('재연결 시도 횟수 업데이트:', maxAttempts)
  }

  const updateRobotLocationTracking = (enabled, interval = null) => {
    settings.robotLocationTracking = enabled
    if (interval !== null) {
      settings.locationUpdateInterval = interval
    }
    console.log('로봇 위치 추적 설정 업데이트:', { enabled, interval: settings.locationUpdateInterval })
  }

  const updateLocationUpdateInterval = (interval) => {
    settings.locationUpdateInterval = interval
    console.log('위치 업데이트 간격 업데이트:', interval)
  }

  const updateAutoLoadKakaoMap = (enabled) => {
    settings.autoLoadKakaoMap = enabled
    console.log('카카오맵 자동 로드 설정 업데이트:', enabled)
  }

  const updateDetailedErrorLogging = (enabled) => {
    settings.detailedErrorLogging = enabled
    console.log('에러 로깅 설정 업데이트:', enabled)
  }

  const updateApiAutoRetry = (enabled, maxCount = null) => {
    settings.apiAutoRetry = enabled
    if (maxCount !== null) {
      settings.maxApiRetryCount = maxCount
    }
    console.log('API 재시도 설정 업데이트:', { enabled, maxCount: settings.maxApiRetryCount })
  }

  const updateMaxApiRetryCount = (maxCount) => {
    settings.maxApiRetryCount = maxCount
    console.log('API 재시도 횟수 업데이트:', maxCount)
  }

  const updateSessionTimeout = (timeout) => {
    settings.sessionTimeout = timeout
    console.log('세션 타임아웃 업데이트:', timeout)
  }

  // 모든 설정을 한번에 업데이트
  const updateAllSettings = (newSettings) => {
    Object.assign(settings, newSettings)
    console.log('모든 설정 업데이트:', settings)
  }

  // 설정 초기화
  const resetSettings = () => {
    Object.assign(settings, {
      logAutoRefresh: true,
      logRefreshInterval: 10000,
      robotStatusAutoRefresh: true,
      robotStatusRefreshInterval: 10000,
      autoStreaming: true,
      showConnectionStatus: true,
      autoReconnect: true,
      maxReconnectAttempts: 5,
      robotLocationTracking: true,
      locationUpdateInterval: 5000,
      autoLoadKakaoMap: true,
      detailedErrorLogging: false,
      apiAutoRetry: true,
      maxApiRetryCount: 3,
      sessionTimeout: 30
    })
    console.log('설정 초기화됨')
  }

  return {
    // 상태
    settings,
    
    // 액션
    updateLogAutoRefresh,
    updateLogRefreshInterval,
    updateRobotStatusAutoRefresh,
    updateRobotStatusRefreshInterval,
    updateAutoStreaming,
    updateShowConnectionStatus,
    updateAutoReconnect,
    updateMaxReconnectAttempts,
    updateRobotLocationTracking,
    updateLocationUpdateInterval,
    updateAutoLoadKakaoMap,
    updateDetailedErrorLogging,
    updateApiAutoRetry,
    updateMaxApiRetryCount,
    updateSessionTimeout,
    updateAllSettings,
    resetSettings
  }
})
