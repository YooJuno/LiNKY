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
                <!-- 왼쪽: 가로 막대 그래프 -->
                <div class="chart-section">
                  <div class="chart-container">
                    <RatingChart 
                      :data="ratingChartData"
                      :categories="ratingChartCategories"
                      :colors="ratingChartColors"
                      height="200"
                    />
                  </div>
                </div>
                
                <!-- 오른쪽: 리뷰 정보 -->
                <div class="reviews-section">
                  <!-- 평균 별점 표시 -->
                  <div class="rating-summary">
                    <div class="star-rating">
                      <v-icon class="star">mdi-star</v-icon>
                      <span class="rating-value">{{ averageRating.toFixed(1) }}</span>
                    </div>
                    <div class="rating-text">평균 별점</div>
                  </div>
                  
                  <!-- 최근 리뷰 미리보기 -->
                  <div class="reviews-preview">
                    <div class="preview-header">
                      <h4>최근 리뷰</h4>
                      <span class="review-count">총 {{ reviews.length }}개</span>
                    </div>
                    <div class="preview-list">
                      <div v-if="reviews.length === 0" class="no-reviews">
                        <span>리뷰 데이터가 없습니다.</span>
                      </div>
                      <div v-else v-for="review in recentReviews" :key="review.id" class="preview-item">
                        <div class="preview-rating">
                          <v-icon v-for="i in 5" :key="i" class="star small" :class="{ filled: i <= review.rating }">
                            mdi-star
                          </v-icon>
                          <span>{{ review.rating }}</span>
                        </div>
                        <div class="preview-content">{{ review.content }}</div>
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
                <div id="admin-map" class="admin-kakao-map"></div>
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
import RatingChart from '../chart/RatingChart.vue'
import ChatModal from '../modal/ChatModal.vue'
import ChatCard from '../parts/ChatCard.vue'
import { getLogs, getRobotList, getReviews, getReviewRating } from '../../api/examples'
import { useSettingsStore } from '../../stores/settingsStore'
  const router = useRouter()

const settingsStore = useSettingsStore()
  // Reactive data
const chartData = ref([])
const chartCategories = ref(['M', 'T', 'W', 'T', 'F', 'S', 'S'])
const chartColors = ref(['#1e40af'])
const isModalVisible = ref(false)
const selectedOrderNumber = ref('')
const recentLogs = ref([])
const isLoadingLogs = ref(false)

// 로봇 관련 데이터
const robotList = ref([])
const isLoadingRobots = ref(false)

// 리뷰 관련 데이터
const reviews = ref([])
const isLoadingReviews = ref(false)
const ratingData = ref({})
const isLoadingRating = ref(false)

// 임시 테스트 데이터 (API 응답이 없을 때 사용)
const testReviews = [
  { id: 1, rating: 5, content: '정말 만족스러운 서비스였습니다!' },
  { id: 2, rating: 4, content: '좋은 경험이었어요.' },
  { id: 3, rating: 5, content: '빠르고 정확한 배송이었습니다.' }
]

const testRatingData = {
  ratingDistribution: {
    oneStar: 2,
    twoStar: 1,
    threeStar: 3,
    fourStar: 8,
    fiveStar: 15
  }
}

// 카카오맵 관련
const adminMap = ref(null)
  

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

// 리뷰 관련 computed properties
const averageRating = computed(() => {
  console.log('averageRating computed 실행:', ratingData.value, reviews.value)
  
  // 실제 API 응답에서 평균 별점 가져오기
  if (ratingData.value?.averageRating !== undefined) {
    console.log('API에서 평균 별점 가져옴:', ratingData.value.averageRating)
    return ratingData.value.averageRating
  }
  
  // 리뷰 목록에서 계산 (fallback)
  if (reviews.value.length === 0) {
    console.log('리뷰가 없음, 기본값 반환')
    return 4.2 // 테스트용 기본값
  }
  
  const totalRating = reviews.value.reduce((sum, review) => {
    // 다양한 rating 필드명 처리
    const rating = review.rating || review.score || review.star || review.stars || 0
    console.log('리뷰:', review, 'rating:', rating)
    return sum + (rating || 0)
  }, 0)
  
  const result = totalRating / reviews.value.length
  console.log('평균 별점 계산 결과:', result)
  return result
})

const recentReviews = computed(() => {
  return reviews.value.slice(0, 3) // 최근 3개 리뷰만 표시
})

const ratingChartData = computed(() => {
  console.log('ratingChartData computed 실행:', ratingData.value)
  
  // 실제 API 응답 구조 처리
  if (ratingData.value?.ratingRangeCounts) {
    // 실제 API 응답 구조: ratingRangeCounts
    const counts = ratingData.value.ratingRangeCounts
    console.log('ratingRangeCounts:', counts)
    
    const result = [
      counts['1점'] || 0,
      counts['2점'] || 0,
      counts['3점'] || 0,
      counts['4점'] || 0,
      counts['5점'] || 0
    ]
    
    console.log('ratingChartData 결과 (ratingRangeCounts):', result)
    return result
  }
  
  // 기존 구조들도 유지 (하위 호환성)
  let distribution = null
  
  if (ratingData.value?.ratingDistribution) {
    // 구조 1: ratingDistribution 객체
    distribution = ratingData.value.ratingDistribution
  } else if (ratingData.value?.oneStar !== undefined) {
    // 구조 2: 직접 ratingData에 별점 데이터가 있는 경우
    distribution = ratingData.value
  } else if (ratingData.value?.data?.ratingDistribution) {
    // 구조 3: data.ratingDistribution
    distribution = ratingData.value.data.ratingDistribution
  } else if (ratingData.value?.data) {
    // 구조 4: data에 직접 별점 데이터가 있는 경우
    distribution = ratingData.value.data
  }
  
  if (!distribution) {
    console.log('별점 분포 데이터를 찾을 수 없음, 기본값 반환')
    return [5, 3, 2, 8, 12] // 테스트용 기본 데이터
  }
  
  console.log('찾은 distribution:', distribution)
  
  // 다양한 필드명 처리
  const result = [
    distribution.oneStar || distribution['1star'] || distribution['1'] || 0,
    distribution.twoStar || distribution['2star'] || distribution['2'] || 0,
    distribution.threeStar || distribution['3star'] || distribution['3'] || 0,
    distribution.fourStar || distribution['4star'] || distribution['4'] || 0,
    distribution.fiveStar || distribution['5star'] || distribution['5'] || 0
  ]
  
  console.log('ratingChartData 결과:', result)
  return result
})

const ratingChartCategories = computed(() => ['1점', '2점', '3점', '4점', '5점'])

const ratingChartColors = computed(() => ['#ff6b6b', '#ffa726', '#ffd54f', '#66bb6a', '#42a5f5'])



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
      robotList.value = []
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

// 리뷰 목록 가져오기
const fetchReviews = async () => {
  try {
    console.log('fetchReviews 시작')
    isLoadingReviews.value = true
    const response = await getReviews()
    console.log('getReviews API 응답:', response)
    
    if (response.result === 'success' && response.data) {
      reviews.value = response.data
      console.log('리뷰 목록 조회 성공:', reviews.value)
    } else if (response.result === 'error') {
      console.error('리뷰 목록 API 에러:', response.error)
      reviews.value = []
    } else {
      console.log('리뷰 목록 API 응답 구조가 예상과 다름:', response)
      console.log('테스트 데이터 사용')
      reviews.value = testReviews
    }
  } catch (err) {
    console.error('리뷰 목록 조회 오류:', err)
    console.log('테스트 데이터 사용')
    reviews.value = testReviews
  } finally {
    isLoadingReviews.value = false
  }
}

// 별점 통계 가져오기
const fetchRatingData = async () => {
  try {
    console.log('fetchRatingData 시작')
    isLoadingRating.value = true
    const response = await getReviewRating()
    console.log('getReviewRating API 응답:', response)
    
    if (response.result === 'success' && response.data) {
      ratingData.value = response.data
      console.log('별점 통계 조회 성공:', ratingData.value)
    } else if (response.result === 'error') {
      console.error('별점 통계 API 에러:', response.error)
      ratingData.value = {}
    } else {
      console.log('별점 통계 API 응답 구조가 예상과 다름:', response)
      console.log('테스트 데이터 사용')
      ratingData.value = testRatingData
    }
  } catch (err) {
    console.error('별점 통계 조회 오류:', err)
    console.log('테스트 데이터 사용')
    ratingData.value = testRatingData
  } finally {
    isLoadingRating.value = false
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
      console.log(`🔄 ${settingsStore.settings.logRefreshInterval / 1000}초마다 데이터 자동 업데이트...`)
      fetchRecentLogs()
      fetchRobotList()
      fetchReviews()
      fetchRatingData()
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

// 카카오맵 초기화
const initAdminKakaoMap = () => {
  if (!settingsStore.settings.autoLoadKakaoMap) {
    console.log('카카오맵 자동 로드가 비활성화되어 있습니다.')
    return
  }
  
  if (window.kakao && window.kakao.maps) {
    const container = document.getElementById('admin-map')
    if (!container) {
      console.log('카카오맵 컨테이너를 찾을 수 없습니다.')
      return
    }
    
    const options = {
      center: new window.kakao.maps.LatLng(37.5565, 126.972), // 서울 시청 근처
      level: 3
    }
    
    adminMap.value = new window.kakao.maps.Map(container, options)
    console.log('관리자 페이지 카카오맵 초기화 완료')
  }
}

// 카카오맵 스크립트 로드
const loadAdminKakaoMapScript = () => {
  if (document.querySelector('script[src*="kakao"]')) {
    // 이미 로드된 경우
    initAdminKakaoMap()
    return
  }
  
  const script = document.createElement('script')
  script.src = `//dapi.kakao.com/v2/maps/sdk.js?appkey=da17381f8255309ebdec1286b22aa97f&autoload=false`
  script.onload = () => {
    window.kakao.maps.load(() => {
      initAdminKakaoMap()
    })
  }
  document.head.appendChild(script)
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

// 컴포넌트 마운트 시 데이터 조회 및 자동 업데이트 시작
onMounted(() => {
  fetchRecentLogs()
  fetchRobotList()
  fetchReviews()
  fetchRatingData()
  startAutoRefresh()
  
  // 카카오맵 로드
  if (settingsStore.settings.autoLoadKakaoMap) {
    loadAdminKakaoMapScript()
  }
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
  
  .no-reviews {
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
  
  .chart-section {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 200px;
    border: 1px solid #2a2f3e;
    border-radius: 8px;
    padding: 10px;
    background-color: #1a1f2e;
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
    color: #8a92a6;
  }
  
  .star.small {
    font-size: 12px;
    color: #8a92a6;
  }
  
  .star.filled {
    color: #ffd700;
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
  
  .admin-kakao-map {
    width: 100%;
    height: 100%;
    border-radius: 6px;
    background-color: #1a1f2e;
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
    
    .chart-section {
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