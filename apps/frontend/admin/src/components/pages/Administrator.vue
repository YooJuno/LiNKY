<template>
  <div class="dashboard-content">
      <!-- 카드 그리드 -->
      <div class="cards-container">
        <!-- 상단 카드들 -->
        <div class="top-cards">
          <!-- Robot Status 카드 -->
          <div class="card robot-status-card">
            <div class="card-header">
              <button class="card-title-btn robot-status-btn" @click="goToRobotStatus">Robot Status</button>
            </div>
            <div class="card-content">
              <div class="robot-status-container">
                <!-- 로봇 통계 -->
                <div class="robot-stats">
                  <div class="stat-item">
                    <span class="stat-label">전체:</span>
                    <span class="stat-value">{{ robotList.length }}대</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-label">주행중:</span>
                    <span class="stat-value working">{{ workingCount }}대</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-label">대기중:</span>
                    <span class="stat-value waiting">{{ waitingCount }}대</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-label">오프라인:</span>
                    <span class="stat-value offline">{{ offlineCount }}대</span>
                  </div>
                </div>
                
                <!-- 로봇 목록 -->
                <div class="robot-list">
                  <div 
                    v-for="robot in robotList.slice(0, 3)" 
                    :key="robot.id" 
                    class="robot-item"
                    :class="getRobotItemClass(robot)"
                  >
                    <div class="robot-info">
                      <div class="robot-code">{{ robot.code }}</div>
                      <div class="robot-status" :class="getStatusClass(robot.status)">
                        {{ robot.statusDisplayName }}
                      </div>
                    </div>
                    <div class="robot-details">
                      <div class="detail-row">
                        <span class="detail-label">위치:</span>
                        <span class="detail-value">{{ robot.locationDisplay }}</span>
                      </div>
                      <div class="detail-row">
                        <span class="detail-label">연결:</span>
                        <span class="detail-value" :class="robot.online ? 'online' : 'offline'">
                          {{ robot.online ? '온라인' : '오프라인' }}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  
                  
                  <!-- 로봇이 없을 때 -->
                  <div v-if="robotList.length === 0" class="no-robots">
                    <span>로봇 정보가 없습니다.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
  
          <!-- Log 카드 -->
          <div class="card log-card">
            <div class="card-header">
              <button class="card-title-btn log-btn" @click="goToLog">Log</button>
            </div>
            <div class="card-content">
              <div class="log-table">
                <div class="log-header">
                  <span class="log-col">order</span>
                  <span class="log-col">date</span>
                  <span class="log-col">status</span>
                </div>
                <div class="log-rows-container">
                  <div class="log-row" v-for="(log, index) in recentLogs" :key="index">
                    <span class="log-order">{{ log.order }}</span>
                    <span class="log-date">{{ formatLogDate(log.date) }}</span>
                    <span class="log-status" :class="log.status.toLowerCase()">{{ log.status }}</span>
                  </div>
                  <div v-if="recentLogs.length === 0" class="no-logs">
                    <span>로그 데이터가 없습니다.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
  
        <!-- 중앙 카드들 -->
        <div class="middle-cards">
          <!-- Likes 카드 -->
          <div class="card likes-card">
            <div class="card-header">
              <button class="card-title-btn likes-btn" @click="goToLikes">Likes</button>
              <div class="dropdown">
                
              </div>
            </div>
            <div class="card-content">
              <div class="likes-layout">
                <!-- 왼쪽: 도넛 차트 -->
                <div class="donut-section">
                  <div class="donut-chart">
                    <div class="chart-outer"></div>
                    <div class="chart-inner"></div>
                  </div>
                  <div class="chart-legend">
                    <div class="legend-item">
                      <div class="legend-color blue"></div>
                      <span>만족</span>
                    </div>
                    <div class="legend-item">
                      <div class="legend-color light-blue"></div>
                      <span>불만족</span>
                    </div>
                  </div>
                </div>
                
                <!-- 오른쪽: 리뷰 정보 -->
                <div class="reviews-section">
                  <!-- 평균 별점 표시 -->
                  <div class="rating-summary">
                    <div class="star-rating">
                      <v-icon class="star">mdi-star</v-icon>
                      <span class="rating-value">4.1</span>
                    </div>
                    <div class="rating-text">평균 별점</div>
                  </div>
                  
                  <!-- 최근 리뷰 미리보기 -->
                  <div class="reviews-preview">
                    <div class="preview-header">
                      <h4>최근 리뷰</h4>
                      <span class="review-count">총 15개</span>
                    </div>
                    <div class="preview-list">
                      <div class="preview-item">
                        <div class="preview-rating">
                          <v-icon class="star small">mdi-star</v-icon>
                          <span>5</span>
                        </div>
                        <div class="preview-content">정말 혁신적인 서비스네요! 배달도 빠르고...</div>
                      </div>
                      <div class="preview-item">
                        <div class="preview-rating">
                          <v-icon class="star small">mdi-star</v-icon>
                          <span>3</span>
                        </div>
                        <div class="preview-content">배달은 됐지만 로봇이 약간 소음이...</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
  
          <!-- Chat 카드 -->
          <ChatCard @open-chat="openChatModal" />
        </div>
  
        <!-- 하단 카드들 -->
        <div class="bottom-cards">
          <!-- Dashboard 카드 -->
          <div class="card dashboard-card">
            <div class="card-header">
              <button class="card-title-btn dashboard-btn" @click="goToDashboardDetail">Dashboard</button>
              <div class="dropdown">
                
               
              </div>
            </div>
            <div class="card-content">
              <div class="chart-container">
                <BarChart 
                  :data="chartData"
                  :categories="chartCategories"
                  :colors="chartColors"
                  :yAxisMax="160"
                  :yAxisStep="40"
                  height="250"
                />
              </div>
            </div>
          </div>
  
          <!-- Robot Position 카드 -->
          <div class="card position-card">
            <div class="card-header">
              <button class="card-title-btn position-btn" @click="goToRobotPosition">Robot Position</button>
            </div>
            <div class="card-content">
              <div class="map-container">
                <div class="map">
                  <div class="map-location">GS칼텍스</div>
                  <div class="map-location">홈플러스</div>
                  <div class="map-location">광산세무서</div>
                  <div class="map-location">수완중흥S클래스</div>
                  <div class="map-location">운남주공</div>
                  <div class="map-location">금구초등학교</div>
                  <div class="map-location">대반초등학교</div>
                  <div class="map-location">운남고등학교</div>
                  <div class="robot-marker"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Chat Modal -->
      <ChatModal 
        :isVisible="isModalVisible"
        :orderNumber="selectedOrderNumber"
        @close="closeChatModal"
      />
    </div>
  </template>
  
  <script setup>
  import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import BarChart from '../chart/BarChart.vue'
import ChatModal from '../modal/ChatModal.vue'
import ChatCard from '../parts/ChatCard.vue'
import { getLogs, getRobotList } from '../../api/examples'
import { useSettingsStore } from '../../stores/settingsStore'
  const router = useRouter()
const settingsStore = useSettingsStore()

// Reactive data
const chartData = ref([65, 85, 120, 95, 140, 110, 90])
const chartCategories = ref(['M', 'T', 'W', 'T', 'F', 'S', 'S'])
const chartColors = ref(['#1e40af'])
const isModalVisible = ref(false)
const selectedOrderNumber = ref('')
const recentLogs = ref([])
const isLoadingLogs = ref(false)

// 로봇 관련 데이터
const robotList = ref([])
const isLoadingRobots = ref(false)
  

  // Methods
  const openChatModal = (chatRoom) => {
    // chatRoom 객체에서 orderCode 또는 orderNumber 추출
    let orderNumber
    if (typeof chatRoom === 'string') {
      orderNumber = chatRoom
    } else {
      // API 응답에서 orderCode가 있으면 사용, 없으면 orderNumber 사용
      orderNumber = chatRoom.orderCode || chatRoom.orderNumber
    }
    selectedOrderNumber.value = orderNumber
    isModalVisible.value = true
  }
  
  const closeChatModal = () => {
    isModalVisible.value = false
    selectedOrderNumber.value = ''
  }
  
  const goToDashboardDetail = () => {
    // Dashboard 상세페이지로 이동
    router.push('/dashboard-detail')
  }
  
  const goToLikes = () => {
    // Likes 페이지로 이동
    router.push('/likes')
  }
  
  const goToLog = () => {
    // Log 페이지로 이동
    router.push('/log')
  }
  
  const goToRobotStatus = () => {
    // Robot Status 페이지로 이동
    router.push('/robot-status')
  }
  
  const goToRobotPosition = () => {
  // Robot Position 페이지로 이동
  router.push('/robot-position')
}

// 로봇 관련 computed properties
const workingCount = computed(() => 
  robotList.value.filter(robot => robot.status === 'WORKING').length
)

const waitingCount = computed(() => 
  robotList.value.filter(robot => robot.status === 'WAITING').length
)

const offlineCount = computed(() => 
  robotList.value.filter(robot => !robot.online).length
)

// 로봇 관련 헬퍼 메서드들
const getRobotItemClass = (robot) => {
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

// 로봇 목록 가져오기
const fetchRobotList = async () => {
  try {
    isLoadingRobots.value = true
    const response = await getRobotList()
    
    if (response.result === 'success' && response.data) {
      robotList.value = response.data
      console.log('로봇 목록 조회 성공:', robotList.value)
    } else if (response.result === 'error') {
      console.error('로봇 목록 API 에러:', response.error)
      // 테스트용 더미 데이터 추가
      robotList.value = [
        { id: 1, code: 'ROBOT_001', status: 'WORKING', statusDisplayName: '주행중', locationDisplay: '37.529100, 126.935700', online: true },
        { id: 2, code: 'ROBOT_002', status: 'WORKING', statusDisplayName: '주행중', locationDisplay: '위치 정보 없음', online: false },
        { id: 3, code: 'ROBOT_003', status: 'WAITING', statusDisplayName: '대기중', locationDisplay: '위치 정보 없음', online: false },
        { id: 4, code: 'ROBOT_004', status: 'WAITING', statusDisplayName: '대기중', locationDisplay: '37.520000, 126.920000', online: true },
        { id: 5, code: 'ROBOT_005', status: 'WORKING', statusDisplayName: '주행중', locationDisplay: '37.540000, 126.940000', online: true },
        { id: 6, code: 'ROBOT_006', status: 'WAITING', statusDisplayName: '대기중', locationDisplay: '위치 정보 없음', online: false },
        { id: 7, code: 'ROBOT_007', status: 'WORKING', statusDisplayName: '주행중', locationDisplay: '37.530000, 126.930000', online: true }
      ]
    } else {
      robotList.value = []
    }
  } catch (err) {
    console.error('로봇 목록 조회 오류:', err)
    robotList.value = []
  } finally {
    isLoadingRobots.value = false
  }
}

// 10초마다 자동으로 로그 데이터를 가져오는 인터벌
let logInterval = null

// 로그 데이터 가져오기
const fetchRecentLogs = async () => {
  try {
    isLoadingLogs.value = true
    const result = await getLogs()
    
    if (result.result === 'success' && result.data) {
      // 최근 5개의 로그만 표시
      const logs = result.data.slice(0, 5).map(log => {
        // state에 따라 date 설정
        let dateValue = ''
        if (log.state === 'DELIVERED') {
          dateValue = log.endTime || ''
        } else if (log.state === 'DELIVERING') {
          dateValue = log.startTime || ''
        } else {
          dateValue = log.startTime || log.endTime || ''
        }
        
        return {
          order: log.orderCode || '',
          date: dateValue,
          status: log.state || ''
        }
      })
      
      recentLogs.value = logs
    }
  } catch (error) {
    console.error('로그 데이터 조회 실패:', error)
    recentLogs.value = []
  } finally {
    isLoadingLogs.value = false
  }
}

// 로그 날짜 포맷팅
const formatLogDate = (dateString) => {
  if (!dateString) return 'N/A'
  
  try {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / (1000 * 60))
    
    if (diffMins < 1) return '방금 전'
    if (diffMins < 60) return `${diffMins}분 전`
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}시간 전`
    
    return date.toLocaleDateString('ko-KR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch (error) {
    return 'N/A'
  }
}

// 자동 새로고침 시작 함수
const startAutoRefresh = () => {
  if (logInterval) {
    clearInterval(logInterval)
  }
  
  if (settingsStore.settings.logAutoRefresh) {
    logInterval = setInterval(() => {
      console.log(`🔄 ${settingsStore.settings.logRefreshInterval / 1000}초마다 로그 데이터 자동 업데이트...`)
      fetchRecentLogs()
      fetchRobotList()
    }, settingsStore.settings.logRefreshInterval)
  }
}

// 자동 새로고침 중지 함수
const stopAutoRefresh = () => {
  if (logInterval) {
    clearInterval(logInterval)
    logInterval = null
  }
}

// 설정 변경 감지
watch(() => settingsStore.settings.logAutoRefresh, (newValue) => {
  if (newValue) {
    startAutoRefresh()
  } else {
    stopAutoRefresh()
  }
})

watch(() => settingsStore.settings.logRefreshInterval, (newValue) => {
  if (settingsStore.settings.logAutoRefresh) {
    startAutoRefresh()
  }
})

// 컴포넌트 마운트 시 로그 데이터 조회 및 자동 업데이트 시작
onMounted(() => {
  fetchRecentLogs()
  fetchRobotList()
  startAutoRefresh()
})

// 컴포넌트 언마운트 시 인터벌 정리
onUnmounted(() => {
  stopAutoRefresh()
  console.log('🧹 로그 자동 업데이트 인터벌 정리 완료')
})

  
  </script>
  
  <style scoped>
  .dashboard-content {
    width: 100%;
    min-height: 100%;
    padding-top: 20px;
    overflow-y: auto; /* 세로 스크롤 허용 */
  }

  /* 전체 페이지 스크롤바 스타일링 */
  .dashboard-content::-webkit-scrollbar {
    width: 8px;
  }

  .dashboard-content::-webkit-scrollbar-track {
    background: #1a1f2e;
    border-radius: 4px;
  }

  .dashboard-content::-webkit-scrollbar-thumb {
    background: #4a4f5e;
    border-radius: 4px;
  }

  .dashboard-content::-webkit-scrollbar-thumb:hover {
    background: #5a5f6e;
  }
  
  .cards-container {
    display: flex;
    flex-direction: column;
    gap: 20px;
    min-height: 100%;
  }
  
  .top-cards, .middle-cards, .bottom-cards {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
  }
  
  .card {
    background-color: #222738;
    border-radius: 12px;
    padding: 24px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    min-height: 320px; /* 최소 높이로 변경 */
    display: flex;
    flex-direction: column;
  }
  
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    flex-shrink: 0;
  }

  .card-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  
  .card-title-btn {
    background: none;
    border: none;
    color: #d3d3d3;
    font-size: 18px;
    font-weight: bold;
    cursor: pointer;
    padding: 8px 16px;
    border-radius: 8px;
    transition: all 0.3s ease;
    position: relative;
    overflow: hidden;
  }
  
  .card-title-btn::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.1), transparent);
    transition: left 0.5s;
  }
  
  .card-title-btn:hover::before {
    left: 100%;
  }
  
  .card-title-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  }
  
  .card-title-btn:active {
    transform: translateY(0);
  }
  
  /* 각 카드별 버튼 색상 */
  .robot-status-btn {
    background: linear-gradient(135deg, #3a57e8, #5c6ca5);
    color: white;
  }
  
  .robot-status-btn:hover {
    background: linear-gradient(135deg, #4a67f8, #6c7cb5);
  }
  
  .log-btn {
    background: linear-gradient(135deg, #13c572, #10b981);
    color: white;
  }
  
  .log-btn:hover {
    background: linear-gradient(135deg, #14d582, #11ca91);
  }
  
  .likes-btn {
    background: linear-gradient(135deg, #ec4899, #f472b6);
    color: white;
  }
  
  .likes-btn:hover {
    background: linear-gradient(135deg, #f55aa9, #f582c6);
  }
  
  .chat-btn {
    background: linear-gradient(135deg, #8b5cf6, #a78bfa);
    color: white;
  }
  
  .chat-btn:hover {
    background: linear-gradient(135deg, #9b6c06, #b78bfa);
  }
  
  .dashboard-btn {
    background: linear-gradient(135deg, #06b6d4, #22d3ee);
    color: white;
  }
  
  .dashboard-btn:hover {
    background: linear-gradient(135deg, #16c6e4, #32e3fe);
  }
  
  .position-btn {
    background: linear-gradient(135deg, #f59e0b, #fbbf24);
    color: white;
  }
  
  .position-btn:hover {
    background: linear-gradient(135deg, #05ae1b, #fccf34);
  }
  
  .dropdown {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #8a92a6;
    cursor: pointer;
  }
  

  
  /* Robot Status 카드 스타일 */
  .robot-status-container {
    display: flex;
    flex-direction: column;
    gap: 16px;
    height: 100%;
    overflow: hidden; /* 스크롤을 위한 설정 */
  }
  
  .robot-stats {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    padding: 12px;
    background-color: #2a2f3e;
    border-radius: 8px;
  }
  
  .stat-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
  }
  
  .stat-label {
    color: #8a92a6;
  }
  
  .stat-value {
    font-weight: bold;
    color: #ffffff;
  }
  
  .stat-value.working {
    color: #13c572;
  }
  
  .stat-value.waiting {
    color: #f59e0b;
  }
  
  .stat-value.offline {
    color: #ff6b6b;
  }
  
  .robot-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex: 1;
    overflow-y: auto;
    padding-right: 4px; /* 스크롤바 공간 확보 */
    max-height: 200px; /* 최대 높이 제한으로 스크롤 강제 */
  }
  
  /* 스크롤바 스타일링 */
  .robot-list::-webkit-scrollbar {
    width: 6px;
  }
  
  .robot-list::-webkit-scrollbar-track {
    background: #2a2f3e;
    border-radius: 3px;
  }
  
  .robot-list::-webkit-scrollbar-thumb {
    background: #4a4f5e;
    border-radius: 3px;
  }
  
  .robot-list::-webkit-scrollbar-thumb:hover {
    background: #5a5f6e;
  }
  
  .robot-item {
    padding: 10px;
    background-color: #2a2f3e;
    border-radius: 6px;
    border: 1px solid transparent;
    transition: all 0.3s ease;
  }
  
  .robot-item.working {
    border-color: #13c572;
  }
  
  .robot-item.waiting {
    border-color: #f59e0b;
  }
  
  .robot-item.offline {
    border-color: #ff6b6b;
  }
  
  .robot-item:hover {
    background-color: #3a3f4e;
    transform: translateY(-1px);
  }
  
  .robot-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;
  }
  
  .robot-code {
    font-weight: bold;
    color: #ffffff;
    font-size: 14px;
  }
  
  .robot-status {
    padding: 2px 8px;
    border-radius: 12px;
    font-size: 10px;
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
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  
  .detail-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11px;
  }
  
  .detail-label {
    color: #8a92a6;
  }
  
  .detail-value {
    color: #ffffff;
  }
  
  .detail-value.online {
    color: #13c572;
  }
  
  .detail-value.offline {
    color: #ff6b6b;
  }
  
  .more-robots {
    text-align: center;
    padding: 8px;
    color: #8a92a6;
    font-size: 12px;
    background-color: #2a2f3e;
    border-radius: 6px;
  }
  
  .no-robots {
    text-align: center;
    padding: 20px;
    color: #8a92a6;
    font-size: 14px;
  }
  
  .log-table {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden; /* 스크롤을 위한 설정 */
  }
  
  .log-header {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 12px;
    padding: 8px 0;
    border-bottom: 1px solid #2a2f3e;
    font-weight: bold;
    font-size: 14px;
    flex-shrink: 0; /* 헤더 고정 */
  }

  .log-rows-container {
    flex: 1;
    overflow-y: auto;
    padding-right: 4px; /* 스크롤바 공간 확보 */
    max-height: 200px; /* 최대 높이 제한으로 스크롤 강제 */
  }

  .log-row {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 12px;
    padding: 8px 0;
    border-radius: 6px;
    align-items: center;
    font-size: 14px;
  }

  .log-row:hover {
    background-color: #2a2f3e;
  }

  .log-order {
    font-weight: 500;
    color: #3a57e8;
  }

  .log-date {
    color: #8a92a6;
    font-size: 13px;
  }

  .log-status {
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 500;
    width: fit-content;
  }

  .log-status.delivered {
    background-color: #13c572;
    color: white;
  }

  .log-status.delivering {
    background-color: #3a57e8;
    color: white;
  }

  .log-status.error {
    background-color: #ff4757;
    color: white;
  }

  .no-logs {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 20px;
    color: #8a92a6;
    font-size: 14px;
  }

  /* 로그 테이블 스크롤바 스타일링 */
  .log-rows-container::-webkit-scrollbar {
    width: 6px;
  }

  .log-rows-container::-webkit-scrollbar-track {
    background: #2a2f3e;
    border-radius: 3px;
  }

  .log-rows-container::-webkit-scrollbar-thumb {
    background: #4a4f5e;
    border-radius: 3px;
  }

  .log-rows-container::-webkit-scrollbar-thumb:hover {
    background: #5a5f6e;
  }
  

  
  .chart-container {
    display: flex;
    align-items: center;
    gap: 30px;
    padding: 20px 0;
    flex: 1;
    min-height: 0;
  }
  
  .donut-chart {
    position: relative;
    width: 120px;
    height: 120px;
  }
  
  .chart-outer {
    width: 120px;
    height: 120px;
    border-radius: 50%;
    border: 8px solid #3a57e8;
    border-top-color: transparent;
    transform: rotate(-45deg);
  }
  
  .chart-inner {
    position: absolute;
    top: 20px;
    left: 20px;
    width: 80px;
    height: 80px;
    border-radius: 50%;
    border: 6px solid #8a92a6;
    border-top-color: transparent;
    transform: rotate(-45deg);
  }
  
  .chart-legend {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  
  .legend-item {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 500;
  }
  
  .legend-color {
    width: 12px;
    height: 12px;
    border-radius: 50%;
  }
  
  .legend-color.blue {
    background-color: #3a57e8;
  }
  
  .legend-color.light-blue {
    background-color: #5c6ca5;
  }
  
  /* Likes 카드 스타일 */
  .likes-layout {
    display: flex;
    gap: 20px;
    height: 100%;
  }
  
  .donut-section {
    display: flex;
    align-items: center;
    gap: 20px;
    flex: 1;
  }
  
  .reviews-section {
    display: flex;
    flex-direction: column;
    flex: 1;
    gap: 16px;
  }
  
  .rating-summary {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 12px;
    background-color: #2a2f3e;
    border-radius: 8px;
  }
  
  .star-rating {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
  }
  
  .star {
    font-size: 24px;
    color: #ffd700;
  }
  
  .star.small {
    font-size: 16px;
  }
  
  .rating-value {
    font-size: 20px;
    font-weight: 600;
    color: #ffd700;
  }
  
  .rating-text {
    font-size: 12px;
    color: #8a92a6;
  }
  
  .reviews-preview {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  
  .preview-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }
  
  .preview-header h4 {
    font-size: 14px;
    font-weight: 600;
    color: #ffffff;
    margin: 0;
  }
  
  .review-count {
    font-size: 12px;
    color: #8a92a6;
  }
  
  .preview-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex: 1;
    overflow-y: auto;
    padding-right: 4px; /* 스크롤바 공간 확보 */
  }

  /* 리뷰 미리보기 스크롤바 스타일링 */
  .preview-list::-webkit-scrollbar {
    width: 6px;
  }

  .preview-list::-webkit-scrollbar-track {
    background: #2a2f3e;
    border-radius: 3px;
  }

  .preview-list::-webkit-scrollbar-thumb {
    background: #4a4f5e;
    border-radius: 3px;
  }

  .preview-list::-webkit-scrollbar-thumb:hover {
    background: #5a5f6e;
  }
  
  .preview-item {
    background-color: #2a2f3e;
    border-radius: 6px;
    padding: 8px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .preview-rating {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }
  
  .preview-rating span {
    font-size: 12px;
    font-weight: 600;
    color: #ffd700;
  }
  
  .preview-content {
    font-size: 12px;
    color: #8a92a6;
    line-height: 1.3;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
  }
  
  /* BarChart 컴포넌트 스타일링 */
  .chart-container {
    height: 100%;
    width: 100%;
    display: flex;
    flex-direction: column;
  }
  
  .map-container {
    position: relative;
    height: 100%;
    background-color: #2a2f3e;
    border-radius: 8px;
    padding: 16px;
  }
  
  .map {
    position: relative;
    height: 100%;
    background-color: #1a1f2e;
    border-radius: 6px;
  }
  
  .map-location {
    position: absolute;
    font-size: 12px;
    color: #8a92a6;
    padding: 4px 8px;
    background-color: #222738;
    border-radius: 4px;
  }
  
  .robot-container {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding-top: 12px;
  }
  
  .map-location:nth-child(1) { top: 10%; left: 20%; }
  .map-location:nth-child(2) { top: 20%; left: 60%; }
  .map-location:nth-child(3) { top: 40%; left: 10%; }
  .map-location:nth-child(4) { top: 50%; left: 70%; }
  .map-location:nth-child(5) { top: 60%; left: 30%; }
  .map-location:nth-child(6) { top: 70%; left: 80%; }
  .map-location:nth-child(7) { top: 80%; left: 15%; }
  .map-location:nth-child(8) { top: 90%; left: 50%; }
  
  .robot-marker {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 12px;
    height: 12px;
    background-color: #ff4757;
    border-radius: 50%;
    transform: translate(-50%, -50%);
  }
  
  /* 반응형 디자인 */
  @media (max-width: 1200px) {
    .top-cards, .middle-cards, .bottom-cards {
      grid-template-columns: 1fr;
    }
    
    .card-title-btn {
      font-size: 16px;
      padding: 6px 12px;
    }
    
    .likes-layout {
      flex-direction: column;
      gap: 16px;
    }
    
    .donut-section {
      justify-content: center;
    }
  }
  
  @media (max-width: 768px) {
    .top-cards, .middle-cards, .bottom-cards {
      grid-template-columns: 1fr;
    }
    
    .card-title-btn {
      font-size: 14px;
      padding: 4px 8px;
    }
    
    .card-header {
      flex-direction: column;
      gap: 8px;
      align-items: flex-start;
    }
  }
  
  @media (max-width: 480px) {
    .card-title-btn {
      font-size: 12px;
      padding: 3px 6px;
    }
    
    .card {
      padding: 16px;
      min-height: 240px;
    }
  }
  </style>