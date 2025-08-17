<template>
    <div class="robot-status-page">
      <!-- 헤더 -->
      <div class="page-header">
        <h1 class="page-title">Robot Status</h1>
        <div class="header-actions">
          <button class="refresh-btn" @click="fetchRobotList" :disabled="isLoading">
            <v-icon>mdi-refresh</v-icon>
            새로고침
          </button>
        </div>
      </div>



      <!-- 로딩 상태 -->
      <div v-if="isLoading" class="loading-container">
        <div class="loading-spinner"></div>
        <p class="loading-text">로봇 정보를 불러오는 중...</p>
      </div>

      <!-- 에러 상태 -->
      <div v-else-if="error" class="error-container">
        <div class="error-icon">
          <v-icon>mdi-alert-circle</v-icon>
        </div>
        <h3 class="error-title">연결 오류</h3>
        <p class="error-message">{{ error }}</p>
        <div class="error-actions">
          <button class="retry-btn" @click="fetchRobotList">
            <v-icon>mdi-refresh</v-icon>
            다시 시도
          </button>
        </div>
      </div>

      <!-- 메인 컨텐츠 -->
      <div v-else class="main-content">

         <!-- 3D 뷰포트 -->
        <div class="viewport-container">
          <div class="viewport">
            <!-- 3D 자동차 모델 -->
            <div class="car-model">
              <div class="car-body">
                <div class="car-spoiler"></div>
                <div class="car-wheels">
                  <div class="wheel front-left"></div>
                  <div class="wheel front-right"></div>
                  <div class="wheel back-left"></div>
                  <div class="wheel back-right"></div>
                </div>
              </div>
            </div>
            
            <!-- 조명 효과 -->
            <div class="spotlight top-left"></div>
            <div class="spotlight bottom-right"></div>
            
            <!-- 빨간 점들 -->
            <div class="red-dot dot-1"></div>
            <div class="red-dot dot-2"></div>
            <div class="red-dot dot-3"></div>
          </div>
        </div>


        <!-- 로봇 목록 -->
        <div class="robot-list-container">
          <div class="robot-list-header">
            <h2 class="robot-list-title">로봇 상태 목록</h2>
            <div class="robot-stats">
              <span class="stat-item">
                <span class="stat-label">전체:</span>
                <span class="stat-value">{{ robotList.length }}대</span>
              </span>
              <span class="stat-item">
                <span class="stat-label">주행중:</span>
                <span class="stat-value working">{{ workingCount }}대</span>
              </span>
              <span class="stat-item">
                <span class="stat-label">대기중:</span>
                <span class="stat-value waiting">{{ waitingCount }}대</span>
              </span>
              <span class="stat-item">
                <span class="stat-label">오프라인:</span>
                <span class="stat-value offline">{{ offlineCount }}대</span>
              </span>
            </div>
          </div>

          <div class="robot-grid">
            <div 
              v-for="robot in robotList" 
              :key="robot.id" 
              class="robot-card"
              :class="getRobotCardClass(robot)"
            >
              <div class="robot-header">
                <div class="robot-code">{{ robot.code }}</div>
                <div class="robot-status" :class="getStatusClass(robot.status)">
                  {{ robot.statusDisplayName }}
                </div>
              </div>
              
              <div class="robot-details">
                <div class="detail-item">
                  <span class="detail-label">상태:</span>
                  <span class="detail-value">{{ robot.statusDisplayName }}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">충전시간:</span>
                  <span class="detail-value">{{ robot.lastChargeTime }}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">위치:</span>
                  <span class="detail-value">{{ robot.locationDisplay }}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">연결상태:</span>
                  <span class="detail-value" :class="robot.online ? 'online' : 'offline'">
                    {{ robot.online ? '온라인' : '오프라인' }}
                  </span>
                </div>
              </div>

              
            </div>
          </div>
        </div>

       
  
        
      </div>
  
      <!-- 하단 버튼 -->
      
    </div>
  </template>
  
  <script setup>
  import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
  import { getRobotList } from '../../api/examples'
  import { useSettingsStore } from '../../stores/settingsStore'

  // 설정 스토어
  const settingsStore = useSettingsStore()

  // Reactive data
  const robotList = ref([])
  const isLoading = ref(false)
  const error = ref(null)
  let robotStatusInterval = null

  // 확장된 섹션 관리
  const expandedSections = ref({
    controls: false,
    info: false
  })
  
  // Computed properties
  const workingCount = computed(() => 
    robotList.value.filter(robot => robot.status === 'WORKING').length
  )
  
  const waitingCount = computed(() => 
    robotList.value.filter(robot => robot.status === 'WAITING').length
  )
  
  const offlineCount = computed(() => 
    robotList.value.filter(robot => !robot.online).length
  )

  const fetchRobotList = async () => {
    isLoading.value = true
    error.value = null
    
    try {
      const response = await getRobotList()
      console.log('로봇 상태 API 요청 - 설정된 interval:', settingsStore.settings.robotStatusRefreshInterval || '기본값')
      
      if (response.result === 'success' && response.data) {
        robotList.value = response.data
        console.log('로봇 목록 조회 성공:', robotList.value)
      } else if (response.result === 'error') {
        // API에서 반환된 에러 처리
        error.value = response.error?.message || '로봇 목록을 불러올 수 없습니다.'
        console.error('API 에러:', response.error)
      } else {
        error.value = '로봇 목록을 불러올 수 없습니다.'
      }
    } catch (err) {
      console.error('로봇 목록 조회 오류:', err)
      error.value = err.message || '로봇 목록 조회에 실패했습니다.'
    } finally {
      isLoading.value = false
    }
  }

  // 로봇 상태 자동 새로고침 시작
  const startRobotStatusRefresh = () => {
    const interval = settingsStore.settings.robotStatusRefreshInterval || 30000 // 기본 30초
    console.log('로봇 상태 자동 새로고침 시작 - interval:', interval + 'ms')
    
    robotStatusInterval = setInterval(() => {
      console.log('로봇 상태 자동 새로고침 실행')
      fetchRobotList()
    }, interval)
  }

  // 로봇 상태 자동 새로고침 중지
  const stopRobotStatusRefresh = () => {
    if (robotStatusInterval) {
      clearInterval(robotStatusInterval)
      robotStatusInterval = null
      console.log('로봇 상태 자동 새로고침 중지')
    }
  }

  // 헬퍼 메서드들
  const getRobotCardClass = (robot) => {
    return {
      'working': robot.status === 'WORKING',
      'waiting': robot.status === 'WAITING',
      'offline': !robot.online
    }
  }

  const getStatusClass = (status) => {
    return {
      'status-working': status === 'WORKING',
      'status-waiting': status === 'WAITING'
    }
  }

  


  const controls = ref({
    showroom: true,
    rotate: true,
    color: '#3a57e8',
    intensity: 75
  })
  
  // Methods
  const toggleSection = (section) => {
    expandedSections.value[section] = !expandedSections.value[section]
  }
  
  const toggleRotate = () => {
    controls.value.rotate = !controls.value.rotate
  }
  
  const randomPosition = () => {
    console.log('Random Position clicked')
    // 랜덤 위치 로직
  }
  
  const randomColor = () => {
    const colors = ['#ff4757', '#3a57e8', '#13c572', '#f59e0b', '#ec4899']
    controls.value.color = colors[Math.floor(Math.random() * colors.length)]
  }
  
  const reset = () => {
    controls.value = {
      showroom: true,
      rotate: true,
      color: '#3a57e8',
      intensity: 75
    }
  }

  onMounted(() => {
    fetchRobotList()
    if (settingsStore.settings.robotStatusAutoRefresh) {
      startRobotStatusRefresh()
    }
  })

  onUnmounted(() => {
    stopRobotStatusRefresh()
  })

  // 설정 변경 감지
  watch(() => settingsStore.settings.robotStatusRefreshInterval, (newInterval) => {
    console.log('로봇 상태 새로고침 interval 변경됨:', newInterval)
    stopRobotStatusRefresh()
    if (settingsStore.settings.robotStatusAutoRefresh) {
      startRobotStatusRefresh()
    }
  })

  watch(() => settingsStore.settings.robotStatusAutoRefresh, (enabled) => {
    console.log('로봇 상태 자동 새로고침 설정 변경:', enabled)
    if (enabled) {
      startRobotStatusRefresh()
    } else {
      stopRobotStatusRefresh()
    }
  })
  </script>
  
  <style scoped>
  .robot-status-page {
    
    height: 100%;
    background-color: #081028;
    color: #ffffff;
    display: flex;
    flex-direction: column;
  }
  
  /* 헤더 */
  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    padding: 20px;
    background-color: #1a1f2e;
    border-radius: 12px;
  }
  
  .page-title {
    font-size: 24px;
    font-weight: bold;
    margin: 0;
    color: #ffffff;
  }

  .header-actions {
    display: flex;
    gap: 12px;
  }

  .refresh-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    background: linear-gradient(135deg, #3a57e8, #5c7cfa);
    color: white;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-size: 14px;
    transition: all 0.3s ease;
  }

  .refresh-btn:hover:not(:disabled) {
    background: linear-gradient(135deg, #4a67f8, #6c8cfa);
    transform: translateY(-2px);
  }

  .refresh-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  /* 로딩 상태 */
  .loading-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 400px;
    gap: 20px;
  }

  .loading-spinner {
    width: 40px;
    height: 40px;
    border: 4px solid #2a2f3e;
    border-top: 4px solid #3a57e8;
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }

  .loading-text {
    color: #8a92a6;
    font-size: 16px;
  }

  /* 에러 상태 */
  .error-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 400px;
    gap: 20px;
    text-align: center;
  }

  .error-icon {
    font-size: 48px;
    color: #ff6b6b;
  }

  .error-title {
    font-size: 24px;
    color: #ffffff;
    margin: 0;
  }

  .error-message {
    color: #8a92a6;
    font-size: 16px;
    margin: 0;
  }

  .error-actions {
    display: flex;
    gap: 12px;
    margin-top: 20px;
  }

  .retry-btn, .demo-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 20px;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-size: 14px;
    transition: all 0.3s ease;
  }

  .retry-btn {
    background: linear-gradient(135deg, #3a57e8, #5c7cfa);
    color: white;
  }

  .retry-btn:hover {
    background: linear-gradient(135deg, #4a67f8, #6c8cfa);
    transform: translateY(-2px);
  }

  .demo-btn {
    background: #2a2f3e;
    color: #b6bace;
    border: 2px solid #3a57e8;
  }

  .demo-btn:hover {
    background: #3a57e8;
    color: white;
    transform: translateY(-2px);
  }
  
  /* 메인 컨텐츠 */
  .main-content {
    display: flex;
    flex: 1;
    gap: 20px;
    margin-bottom: 20px;
  }

  /* 로봇 목록 */
  .robot-list-container {
    flex: 0.67;
    background-color: #1a1f2e;
    border-radius: 12px;
    padding: 20px;
    
  }

  .robot-list-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    padding-bottom: 16px;
    border-bottom: 1px solid #2a2f3e;
  }

  .robot-list-title {
    font-size: 20px;
    font-weight: bold;
    color: #ffffff;
    margin: 0;
  }

  .robot-stats {
    display: flex;
    gap: 16px;
  }

  .stat-item {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 14px;
  }

  .stat-label {
    color: #8a92a6;
  }

  .stat-value {
    font-weight: bold;
    color: #ffffff;
  }

  .stat-value.working {
    color: #ffffff;
  }

  .stat-value.waiting {
    color: #ffffff;
  }

  .stat-value.offline {
    color: #ffffff;
  }

  .robot-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 16px;
  }

  .robot-card {
    background-color: #222738;
    border-radius: 12px;
    padding: 16px;
    border: 2px solid transparent;
    transition: all 0.3s ease;
  }

  .robot-card.working {
    border-color: #13c572;
  }

  .robot-card.waiting {
    border-color: #f59e0b;
  }

  .robot-card.offline {
    border-color: #ff6b6b;
  }

  .robot-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  }

  .robot-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }

  .robot-code {
    font-size: 18px;
    font-weight: bold;
    color: #ffffff;
  }

  .robot-status {
    padding: 4px 12px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: bold;
  }

  .status-working {
    background-color: #13c572;
    color: white;
  }

  .status-waiting {
    background-color: #f59e0b;
    color: white;
  }

  .robot-details {
    margin-bottom: 16px;
  }

  .detail-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    font-size: 14px;
  }

  .detail-label {
    color: #8a92a6 !important;
    text-shadow: 0 0 1px rgba(138, 146, 166, 0.3);
  }

  .detail-value {
    color: #ffffff !important;
    font-weight: 500;
    text-shadow: 0 0 1px rgba(255, 255, 255, 0.3);
  }

  .detail-value.online {
    color: #ffffff;
  }

  .detail-value.offline {
    color: #ffffff;
  }

  .detail-value.movement-unknown {
    color: #8a92a6;
  }

  .detail-value.movement-offline {
    color: #ff6b6b;
  }

  .robot-actions {
    display: flex;
    gap: 8px;
  }

  .action-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 12px;
    transition: all 0.3s ease;
  }

  .view-btn {
    background-color: #3a57e8;
    color: white;
  }

  .view-btn:hover {
    background-color: #4a67f8;
  }

  .control-btn {
    background-color: #2a2f3e;
    color: #b6bace;
    border: 1px solid #3a57e8;
  }

  .control-btn:hover {
    background-color: #3a57e8;
    color: white;
  }

  /* 반응형 디자인 */
  @media (max-width: 1200px) {
    .main-content {
      flex-direction: column;
    }

    .robot-grid {
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    }
  }

  @media (max-width: 768px) {
    .page-header {
      flex-direction: column;
      gap: 16px;
      align-items: flex-start;
    }

    .robot-list-header {
      flex-direction: column;
      gap: 12px;
      align-items: flex-start;
    }

    .robot-stats {
      flex-wrap: wrap;
      gap: 8px;
    }

    .robot-grid {
      grid-template-columns: 1fr;
    }

    .error-actions {
      flex-direction: column;
      width: 100%;
    }

    .retry-btn, .demo-btn {
      width: 100%;
      justify-content: center;
    }
  }

  @media (max-width: 480px) {
    .robot-card {
      padding: 12px;
    }

    .robot-actions {
      flex-direction: column;
    }

    .action-btn {
      width: 100%;
      justify-content: center;
    }
  }
  
  /* 3D 뷰포트 */
  .viewport-container {
    flex: 1;
    background-color: #1a1f2e;
    border-radius: 12px;
    overflow: hidden;
  }
  
  .viewport {
    width: 100%;
    height: 100%;
    min-height: 500px;
    background-color: #0f141f;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  /* 자동차 모델 */
  .car-model {
    position: relative;
    width: 200px;
    height: 100px;
  }
  
  .car-body {
    width: 100%;
    height: 60px;
    background: linear-gradient(135deg, #8b5cf6, #a78bfa);
    border-radius: 20px 20px 8px 8px;
    position: relative;
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.3);
  }
  
  .car-spoiler {
    position: absolute;
    top: -8px;
    right: 20px;
    width: 40px;
    height: 8px;
    background-color: #6366f1;
    border-radius: 4px;
  }
  
  .car-wheels {
    position: absolute;
    bottom: -15px;
    width: 100%;
    display: flex;
    justify-content: space-between;
  }
  
  .wheel {
    width: 20px;
    height: 20px;
    background-color: #374151;
    border-radius: 50%;
    border: 2px solid #1f2937;
  }
  
  /* 조명 효과 */
  .spotlight {
    position: absolute;
    width: 100px;
    height: 100px;
    background: radial-gradient(circle, rgba(255, 255, 0, 0.3) 0%, transparent 70%);
    border-radius: 50%;
  }
  
  .spotlight.top-left {
    top: 20px;
    left: 20px;
  }
  
  .spotlight.bottom-right {
    bottom: 20px;
    right: 20px;
  }
  
  /* 빨간 점들 */
  .red-dot {
    position: absolute;
    width: 8px;
    height: 8px;
    background-color: #ff4757;
    border-radius: 50%;
  }
  
  .dot-1 {
    top: 30px;
    left: 50%;
    transform: translateX(-50%);
  }
  
  .dot-2 {
    top: 50%;
    right: 40px;
    transform: translateY(-50%);
  }
  
  .dot-3 {
    bottom: 60px;
    right: 60px;
  }
  
  /* 컨트롤 패널 */
  .control-panel {
    width: 300px;
    background-color: #222738;
    border-radius: 12px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  
  .control-section {
    border-bottom: 1px solid #2a2f3e;
    padding-bottom: 12px;
  }
  
  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    cursor: pointer;
    padding: 8px 0;
    transition: color 0.3s ease;
  }
  
  .section-header:hover {
    color: #3a57e8;
  }
  
  .section-title {
    font-weight: 600;
    font-size: 14px;
  }
  
  .toggle-icon {
    font-size: 12px;
    transition: transform 0.3s ease;
  }
  
  .toggle-icon.expanded {
    transform: rotate(90deg);
  }
  
  .section-content {
    padding-top: 12px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  
  /* 컨트롤 아이템들 */
  .control-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4px 0;
  }
  
  .control-text {
    font-size: 12px;
    color: #b6bace;
  }
  
  .control-checkbox {
    width: 16px;
    height: 16px;
    accent-color: #3a57e8;
  }
  
  /* 토글 스위치 */
  .toggle-switch {
    width: 40px;
    height: 20px;
    background-color: #374151;
    border-radius: 10px;
    position: relative;
    cursor: pointer;
    transition: background-color 0.3s ease;
  }
  
  .toggle-switch:hover {
    background-color: #4b5563;
  }
  
  .toggle-slider {
    width: 16px;
    height: 16px;
    background-color: #ffffff;
    border-radius: 50%;
    position: absolute;
    top: 2px;
    left: 2px;
    transition: transform 0.3s ease;
  }
  
  .toggle-slider.active {
    transform: translateX(20px);
  }
  
  /* 컬러 피커 */
  .color-picker {
    width: 30px;
    height: 20px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  
  /* 강도 슬라이더 */
  .intensity-slider {
    width: 100px;
    height: 4px;
    background-color: #374151;
    border-radius: 2px;
    outline: none;
    cursor: pointer;
  }
  
  .intensity-slider::-webkit-slider-thumb {
    appearance: none;
    width: 16px;
    height: 16px;
    background-color: #3a57e8;
    border-radius: 50%;
    cursor: pointer;
  }
  
  /* 컨트롤 버튼들 */
  .control-buttons {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 8px;
  }
  
  .control-btn {
    padding: 6px 12px;
    background-color: #374151;
    border: none;
    border-radius: 4px;
    color: #ffffff;
    font-size: 11px;
    cursor: pointer;
    transition: background-color 0.3s ease;
  }
  
  .control-btn:hover {
    background-color: #3a57e8;
  }
  
  /* 하단 컨트롤 */
  .bottom-controls {
    display: flex;
    justify-content: center;
  }
  
  .close-btn {
    padding: 8px 16px;
    background-color: #374151;
    border: none;
    border-radius: 6px;
    color: #ffffff;
    font-size: 12px;
    cursor: pointer;
    transition: background-color 0.3s ease;
  }
  
  .close-btn:hover {
    background-color: #4b5563;
  }
  
  /* 반응형 디자인 */
  @media (max-width: 768px) {
    .main-content {
      flex-direction: column;
    }
    
    .control-panel {
      width: 100%;
    }
    
    .viewport {
      min-height: 300px;
    }
    
    .car-model {
      width: 150px;
      height: 75px;
    }
  }
  
  @media (max-width: 480px) {
    .robot-status-page {
      padding: 10px;
    }
    
    .page-title {
      font-size: 20px;
    }
    
    .control-panel {
      padding: 15px;
    }
    
    .car-model {
      width: 120px;
      height: 60px;
    }
  }
  </style>