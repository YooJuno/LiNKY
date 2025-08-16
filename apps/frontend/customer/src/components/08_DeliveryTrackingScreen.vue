<template>
  <div class="delivery-tracking-container">
    <!-- 지도 섹션 -->
    <div v-if="!showStreaming" class="map-section">
      <div id="delivery-map" class="map-container"></div>
      
      <!-- 지도 위에 떠있는 실시간 스트리밍 버튼 -->
      <div class="floating-streaming-button">
        <button @click="toggleStreaming" class="streaming-button-floating">
          <img src="../assets/streaming.png" alt="streaming" class="streaming-icon-floating" />
          <span class="streaming-text-floating">{{ showStreaming ? '지도로 돌아가기' : '실시간 스트리밍' }}</span>
        </button>
      </div>
    </div>

    <!-- 스트리밍 섹션 -->
    <div v-if="showStreaming" class="streaming-section">
      <!-- 지도 위에 떠있는 실시간 스트리밍 버튼 (스트리밍 화면에서도 표시) -->
      <div class="floating-streaming-button">
        <button @click="toggleStreaming" class="streaming-button-floating">
          <img src="../assets/streaming.png" alt="streaming" class="streaming-icon-floating" />
          <span class="streaming-text-floating">지도로 돌아가기</span>
        </button>
      </div>
      
      <!-- 스트리밍 컨테이너 -->
      <div class="streaming-container">
        <!-- 스트리밍 화면 (기본 표시) -->
        <div class="streaming-display">
          <div class="streaming-image-container">
            <img 
              v-if="currentImage" 
              :src="currentImage" 
              alt="로봇 스트리밍" 
              class="streaming-image"
              @load="handleImageLoad"
              @error="handleImageError"
            />
            <div v-else class="no-image-placeholder">
              <span class="no-image-icon">📷</span>
              <p class="no-image-text">스트리밍 대기 중...</p>
            </div>
          </div>
        </div>
        
        <!-- 로딩 상태 (필요시에만) -->
        <div v-if="isLoading" class="loading-overlay">
          <div class="loading-spinner"></div>
          <p class="loading-text">SSE 연결 시도 중...</p>
        </div>
        
        <!-- 에러 상태 (필요시에만) -->
        <div v-if="error" class="error-overlay">
          <div class="error-icon">⚠️</div>
          <p class="error-text">{{ error }}</p>
          <div class="error-actions">
            <button @click="retryConnection" class="retry-button" v-if="robotId && robotId !== ''">다시 시도</button>
            <button @click="goBackToMap" class="back-button">지도로 돌아가기</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 배달 상태 카드 -->
    <div class="delivery-status-card">
      <!-- 상태 텍스트 -->
      <div class="status-text">
        <div class="status-left">
          <span class="lingki-name">LiNKY</span>
          <span class="status-message">가 가고있어요!</span>
        </div>
        <div class="time-remaining">
          <div class="time-label">남은 시간</div>
          <div class="time-value">{{ remainingSeconds }}초</div>
        </div>
      </div>
      

    
      <!-- 로봇 마스코트 -->
      <div class="robot-mascot">
        <img 
          :src="homerobotImage" 
          alt="homerobot" 
          class="robot-image" 
          :style="{ transform: `translateX(${robotMoveDistance}px)` }"
        />
      </div>
      
      <!-- 타임라인 컨테이너 -->
      <div class="timeline-container">
        <!-- 타임라인 라인 -->
        <div class="timeline-line">
          <div class="timeline-progress"></div>
        </div>
        
        <!-- 타임라인 마커 -->
        <div class="timeline-markers">
          <div class="timeline-marker completed">
            <div class="marker-dot"></div>
            <div class="marker-label">픽업완료</div>
          </div>
          
          <div 
            class="timeline-marker current moving-marker"
            :style="{ transform: `translateX(${robotMoveDistance}px)` }"
          >
            <div class="marker-dot"></div>
            <div class="marker-label">배달 중</div>
          </div>
          
          <div class="timeline-marker pending">
            <div class="marker-dot"></div>
            <div class="marker-label">배달완료</div>
          </div>
        </div>
      </div>
    </div>
   
    <!-- 배달 완료 모달 -->
    <DeliveryCompleteModal 
      v-if="showDeliveryCompleteModal" 
      @close="showDeliveryCompleteModal = false"
      @show-compartment="goToFoodCompartment"
    />
  </div>
</template>

<script setup>
import { onMounted, ref, onUnmounted, computed, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import DeliveryCompleteModal from './09_DeliveryCompleteModal.vue'
import { api, testStreaming } from '../config/api'

const appStore = useAppStore()
const { 
  goToFoodCompartment, 
  startLocationSSE, 
  stopLocationSSE 
} = appStore
const showDeliveryCompleteModal = ref(false)

// 스트리밍 관련 상태
const showStreaming = ref(false)
const isLoading = ref(false)
const error = ref(null)
const isConnected = ref(false)
const currentImage = ref(null)
const lastUpdateTime = ref('연결 대기 중...')
const eventSource = ref(null) // 통합 SSE (스트리밍 + 위치 정보)
const robotMarker = ref(null) // 로봇 마커
// robotPosition은 useAppStore에서 가져옴 (07_LocationSettingScreen에서 SSE로 받은 위치 정보)
const pickupOverlay = ref(null) // 픽업존 오버레이
const isPickupZoneSet = ref(false) // 픽업존이 설정되었는지 여부

// 로봇 이미지 import
import homerobotImage from '../assets/homerobot.png'

// API 기본 URL (프록시 설정 활용)
const API_BASE_URL = '' // 상대 경로 사용하여 프록시 활용

// 남은 시간/진행바 설정 (백엔드 SSE 위치 데이터로부터 시작)
const totalCountdownSeconds = 600 // 10분 (600초)
const remainingSeconds = ref(0)  // 0으로 시작 (백엔드 데이터 대기)
const isCountdownStarted = ref(false)  // 카운트다운 시작 여부
const initialProgressPercent = 51
const progressPercent = computed(() => {
  if (!isCountdownStarted.value) return initialProgressPercent  // 시작 전에는 초기값
  
  const elapsed = totalCountdownSeconds - remainingSeconds.value
  const ratio = Math.max(0, Math.min(1, elapsed / totalCountdownSeconds))
  // 0.8%씩 더 천천히 올라가도록 계산
  const slowRatio = ratio * 0.8
  return initialProgressPercent + (97 - initialProgressPercent) * slowRatio
})
const progressWidth = computed(() => `${progressPercent.value}%`)

// 로봇 마스코트 이동 거리 계산 (타임라인 너비에 맞춰 이동)
const robotMoveDistance = computed(() => {
  if (!isCountdownStarted.value) return 0  // 시작 전에는 0
  
  const timelineWidth = 100 // 타임라인 컨테이너의 대략적인 너비 (px)
  const elapsed = totalCountdownSeconds - remainingSeconds.value
  const ratio = Math.max(0, Math.min(1, elapsed / totalCountdownSeconds))
  // 정상 속도로 51% → 100% 이동 (보라색 바와 별개)
  const normalProgress = initialProgressPercent + (100 - initialProgressPercent) * ratio
  const moveRatio = (normalProgress - initialProgressPercent) / (100 - initialProgressPercent)
  return moveRatio * timelineWidth
})

let countdownIntervalId = null

const startDeliveryCountdown = () => {
  // 초기화
  remainingSeconds.value = totalCountdownSeconds
  if (countdownIntervalId) {
    clearInterval(countdownIntervalId)
    countdownIntervalId = null
  }
  countdownIntervalId = setInterval(() => {
    if (remainingSeconds.value > 0) {
      remainingSeconds.value -= 1
    }
    if (remainingSeconds.value <= 0) {
      clearInterval(countdownIntervalId)
      countdownIntervalId = null
      // 배달 완료 모달 표시
      showDeliveryCompleteModal.value = true
    }
  }, 1000)
}

// SSE에서 첫 번째 위치 데이터를 받았을 때 카운트다운 시작
const startCountdownFromSSE = () => {
  if (!isCountdownStarted.value) {
    isCountdownStarted.value = true
    remainingSeconds.value = totalCountdownSeconds
    startDeliveryCountdown()
    console.log('백엔드 위치 데이터로부터 카운트다운 시작!')
  }
}

// 스트리밍 토글
const toggleStreaming = () => {
  if (showStreaming.value) {
    // 스트리밍 중지하고 지도로 돌아가기
    stopStreaming()
    showStreaming.value = false
    
    // 지도로 돌아갈 때 지도 다시 초기화
    setTimeout(() => {
      initDeliveryMap()
    }, 100)
  } else {
    // 스트리밍 화면으로 이동 (robotId 체크 제거)
    showStreaming.value = true
    
    // robotId가 있으면 스트리밍 시작, 없으면 연결 시도만
    if (appStore.robotId && appStore.robotId !== '') {
      startStreaming()
    } else {
      console.warn('⚠️ robotId가 설정되지 않음. 스트리밍 화면만 표시합니다.')
      // 로딩 상태 해제하고 에러 메시지 표시
      isLoading.value = false
      error.value = '로봇 ID가 설정되지 않았습니다.\n\n' +
                   'URL에 robotId 파라미터를 추가해주세요:\n' +
                   '예시: ?robotId=5&sectionNum=3&orderCode=ABC123\n\n' +
                   '이전 화면에서 사진 촬영이 완료되지 않았을 수 있습니다.'
    }
  }
}

// 백엔드 서버 연결 상태 확인
const checkBackendConnection = async () => {
  try {
    // 간단한 연결 테스트 (health 엔드포인트가 없을 수 있으므로)
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 3000)
    
    const response = await testStreaming()
    
    clearTimeout(timeoutId)
    return true // 연결 시도가 성공하면 true
  } catch (error) {
    if (error.name === 'AbortError') {
      console.error('백엔드 서버 연결 타임아웃')
    } else {
      console.error('백엔드 서버 연결 확인 실패:', error)
    }
    return false
  }
}



// 로봇 마커 업데이트 - 테스트용 주석처리
const updateRobotMarker = () => {
  console.log('🔍 updateRobotMarker 함수 시작')
  console.log('🔍 window.deliveryMap:', !!window.deliveryMap)
  console.log('🔍 robotPosition:', appStore.robotPosition)
  console.log('🔍 robotPosition.latitude:', appStore.robotPosition?.latitude)
  console.log('🔍 robotPosition.longitude:', appStore.robotPosition?.longitude)
  
  if (!window.deliveryMap || !appStore.robotPosition.latitude || !appStore.robotPosition.longitude) {
    console.log('📍 updateRobotMarker: 지도 또는 로봇 위치 정보 부족')
    console.log('📍 window.deliveryMap:', !!window.deliveryMap)
    console.log('📍 robotPosition:', appStore.robotPosition)
    return
  }
  
  try {
    console.log('📍 updateRobotMarker 시작, useAppStore robotPosition:', appStore.robotPosition)
    
    const newPosition = new window.kakao.maps.LatLng(
      appStore.robotPosition.latitude,
      appStore.robotPosition.longitude
    )
    console.log('🔍 새 위치 객체 생성:', newPosition)
    console.log('🔍 새 위치 위도:', newPosition.getLat())
    console.log('🔍 새 위치 경도:', newPosition.getLng())
    
    // 로봇 마커가 없으면 새로 생성, 있으면 위치만 업데이트
    if (!robotMarker.value) {
      console.log('🔍 새 로봇 마커 생성')
      robotMarker.value = new window.kakao.maps.Marker({
        position: newPosition,
        map: window.deliveryMap,
        title: 'LiNKY 로봇',
        image: new window.kakao.maps.MarkerImage(
          homerobotImage,
          new window.kakao.maps.Size(40, 40)
        )
      })
    } else {
      console.log('🔍 기존 로봇 마커 위치 업데이트')
      robotMarker.value.setPosition(newPosition) // 부드러운 이동
    }
    
    console.log('✅ 로봇 마커 업데이트 완료:', appStore.robotPosition)
    console.log('✅ 새 마커 객체:', robotMarker.value)
    
    // 첫 번째 위치를 받았을 때 픽업존 설정
    if (!isPickupZoneSet.value) {
      createPickupZone(appStore.robotPosition.latitude, appStore.robotPosition.longitude)
      isPickupZoneSet.value = true
      console.log('✅ 픽업존 위치 설정 완료:', appStore.robotPosition)
    }
    
  } catch (error) {
    console.error('❌ 로봇 마커 업데이트 실패:', error)
    console.error('❌ 에러 상세:', error.message)
    console.error('❌ 에러 스택:', error.stack)
  }
}

// 픽업존 생성 함수
const createPickupZone = (lat, lng) => {
  if (!window.deliveryMap) {
    return
  }
  
  try {
    // 기존 픽업존이 있으면 제거
    if (pickupOverlay.value) {
      pickupOverlay.value.setMap(null)
    }
    
    const pickupPosition = new window.kakao.maps.LatLng(lat, lng)
    
    // 픽업존 마커 HTML 생성
    const pickupMarkerContent = `
      <div style="position: relative; display: inline-block;">
        <div style="
          width: 24px;
          height: 24px;
          position: relative;
          z-index: 2;
          filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
        ">
          <img src="${window.location.origin}/customer/image/pickup.png" alt="픽업존" style="width: 100%; height: 100%; object-fit: contain;" />
        </div>
        <!-- 픽업존 텍스트 -->
        <div style="
          position: absolute;
          top: 28px;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(0, 0, 0, 0.8);
          color: white;
          padding: 3px 6px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 600;
          white-space: nowrap;
          z-index: 3;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        ">
          픽업존
        </div>
      </div>
    `
    
    // 픽업존 커스텀 오버레이 생성
    pickupOverlay.value = new window.kakao.maps.CustomOverlay({
      position: pickupPosition,
      content: pickupMarkerContent,
      map: window.deliveryMap,
      yAnchor: 0
    })
    
    console.log('픽업존 생성 완료:', { latitude: lat, longitude: lng })
    
  } catch (error) {
    console.error('픽업존 생성 실패:', error)
  }
}

// 위치 추적 중지 (로봇 마커, 픽업존 제거)
const stopLocationTracking = () => {
  // 로봇 마커 제거
  if (robotMarker.value) {
    robotMarker.value.setMap(null)
    robotMarker.value = null
  }
  
  // 픽업존 제거
  if (pickupOverlay.value) {
    pickupOverlay.value.setMap(null)
    pickupOverlay.value = null
  }
  
  // 픽업존 설정 상태 초기화
  isPickupZoneSet.value = false
  
  console.log('📍 위치 추적 중지됨 (마커 및 픽업존 제거)')
}

// 위치 추적은 이제 통합 SSE 스트림에서 처리됩니다

// 스트리밍 전용 SSE 시작 (위치 정보는 수신하지 않음)
const startStreaming = async () => {
  try {
    isLoading.value = true
    error.value = null
    
    // 스트리밍 시작 전에 기존 위치 SSE 중지
    console.log('📍 스트리밍 시작 전에 기존 위치 SSE 중지')
    stopLocationSSE()
    
    // 스트리밍 전용 SSE 연결 생성 (위치 정보는 수신하지 않음)
    const sseUrl = `${API_BASE_URL}/api/v1/streaming/subscribe/${appStore.robotId}`
    console.log('🚀 스트리밍 전용 SSE 연결 시작:', sseUrl)
    eventSource.value = new EventSource(sseUrl)
    
    // 연결 타임아웃 설정 (10초 후 연결 실패로 처리)
    const connectionTimeout = setTimeout(() => {
      if (eventSource.value && eventSource.value.readyState === EventSource.CONNECTING) {
        console.error('스트리밍 SSE 연결 타임아웃')
        eventSource.value.close()
        error.value = '스트리밍 SSE 연결 타임아웃. 백엔드 서버를 확인해주세요.'
        isLoading.value = false
        isConnected.value = false
      }
    }, 10000)
    
    // 연결 성공 시 타임아웃 해제
    eventSource.value.onopen = () => {
      clearTimeout(connectionTimeout)
      console.log('스트리밍 SSE 연결 성공')
      isConnected.value = true
      isLoading.value = false
      error.value = null
      
      // SSE 연결 성공 시 10분 카운트다운 시작
      if (!isCountdownStarted.value) {
        startCountdownFromSSE()
        console.log('✅ 스트리밍 SSE 연결 성공으로 카운트다운 시작!')
      }
    }

    // SSE 메시지 수신
    eventSource.value.onmessage = (event) => {
      console.log('📨 SSE 기본 메시지 수신:', event.data)
      // 기본 메시지 처리 (필요시에만)
    }

    // 모든 이벤트 수신 (디버깅용)
    eventSource.value.addEventListener('message', (event) => {
      console.log('📨 SSE message 이벤트 수신:', event.data)
    })
    
    // 모든 이벤트 타입 로깅 (디버깅용)
    eventSource.value.addEventListener('open', (event) => {
      console.log('🔓 SSE open 이벤트:', event.type)
    })
    
    eventSource.value.addEventListener('error', (event) => {
      console.log('❌ SSE error 이벤트:', event.type)
    })
    
    // 모든 이벤트 리스너 등록 (디버깅용)
    console.log('🔍 모든 SSE 이벤트 리스너 등록 완료')
    console.log('🔍 현재 등록된 이벤트 타입: robotStreamingImage, message, open, error')

    eventSource.value.addEventListener('robotLocation', (event) => {
      try {
        console.log('🔍 robotLocation 이벤트 수신:', event.data)
        const data = JSON.parse(event.data)
        console.log('🔍 robotLocation 이벤트 데이터:', data)
        appStore.robotPosition = {
          latitude: data.latitude,
          longitude: data.longitude
        }
      }
      catch(err) {
        console.error('❌ robotStreamingImage 이벤트 수신 실패:', err.message)
        console.error('❌ 에러 상세:', err)
        console.error('❌ 에러 스택:', err.stack)
        error.value = '메시지 처리에 실패했습니다: ' + err.message
        isLoading.value = false
      } 
    })

    
    // robotStreamingImage 이벤트 수신 (실시간 스트리밍)
    eventSource.value.addEventListener('robotStreamingImage', (event) => {
      try {
        console.log('🖼️ robotStreamingImage 이벤트 수신됨!')
        console.log('🖼️ 이벤트 타입:', event.type)
        console.log('🖼️ 이벤트 데이터 길이:', event.data.length)
        console.log('🖼️ 이벤트 데이터 시작 부분:', event.data.substring(0, 100))
        console.log('🖼️ 이벤트 데이터 끝 부분:', event.data.substring(Math.max(0, event.data.length - 100)))
        
        // Base64 이미지 데이터 처리 (image/jpg;base64, 형식)
        if (event.data.startsWith('image/jpg;base64,') || event.data.startsWith('image/jpeg;base64,')) {
          console.log('✅ Base64 이미지 데이터 감지됨!')
          console.log('✅ 이미지 헤더:', event.data.substring(0, event.data.indexOf(',') + 1))
          
          // Base64 데이터 추출 (헤더 제거)
          const base64Data = event.data.replace(/^image\/[^;]+;base64,/, '')
          console.log('✅ Base64 데이터 길이:', base64Data.length)
          console.log('✅ Base64 데이터 시작 부분:', base64Data.substring(0, 50))
          
          try {
            // Base64 디코딩
            const byteCharacters = atob(base64Data)
            console.log('✅ Base64 디코딩 성공, 바이트 수:', byteCharacters.length)
            
            const byteNumbers = new Array(byteCharacters.length)
            for (let i = 0; i < byteCharacters.length; i++) {
              byteNumbers[i] = byteCharacters.charCodeAt(i)
            }
            const byteArray = new Uint8Array(byteNumbers)
            
            // JPEG Blob 생성
            const blob = new Blob([byteArray], { type: 'image/jpeg' })
            console.log('✅ Blob 생성 성공, 크기:', blob.size, '바이트')
            
            // 이전 이미지 URL 해제
            if (currentImage.value) {
              URL.revokeObjectURL(currentImage.value)
              console.log('🔄 이전 이미지 URL 해제됨')
            }
            
            // 새 이미지 URL 생성
            const imageUrl = URL.createObjectURL(blob)
            console.log('✅ 새 이미지 URL 생성됨:', imageUrl)
            
            // 이미지 설정
            currentImage.value = imageUrl
            console.log('✅ currentImage 설정 완료')
            
            // 상태 업데이트
            lastUpdateTime.value = new Date().toLocaleTimeString('ko-KR')
            isConnected.value = true
            isLoading.value = false
            error.value = null
            console.log('✅ 상태 업데이트 완료')
            
            // 첫 번째 이미지를 받았을 때만 카운트다운 시작 (한 번만)
            if (!isCountdownStarted.value) {
              startCountdownFromSSE()
              console.log('✅ 스트리밍 이미지 수신으로 카운트다운 시작!')
            }
            
          } catch (decodeError) {
            console.error('❌ 이미지 디코딩 실패:', decodeError.message)
            console.error('❌ 디코딩 에러 상세:', decodeError)
            error.value = '이미지 디코딩에 실패했습니다: ' + decodeError.message
            isLoading.value = false
          }
          return
        }
        
        // Base64 이미지 데이터 직접 처리 (JSON이 아닌 경우)
        if (event.data.startsWith('/9j/') || event.data.startsWith('iVBORw0KGgo') || event.data.length > 1000) {
          console.log('✅ Base64 이미지 데이터 직접 감지됨!')
          console.log('✅ 데이터 길이:', event.data.length)
          
          try {
            // Base64 디코딩
            const byteCharacters = atob(event.data)
            console.log('✅ Base64 디코딩 성공, 바이트 수:', byteCharacters.length)
            
            const byteNumbers = new Array(byteCharacters.length)
            for (let i = 0; i < byteCharacters.length; i++) {
              byteNumbers[i] = byteCharacters.charCodeAt(i)
            }
            const byteArray = new Uint8Array(byteNumbers)
            
            // JPEG Blob 생성
            const blob = new Blob([byteArray], { type: 'image/jpeg' })
            console.log('✅ Blob 생성 성공, 크기:', blob.size, '바이트')
            
            // 이전 이미지 URL 해제
            if (currentImage.value) {
              URL.revokeObjectURL(currentImage.value)
              console.log('🔄 이전 이미지 URL 해제됨')
            }
            
            // 새 이미지 URL 생성
            const imageUrl = URL.createObjectURL(blob)
            console.log('✅ 새 이미지 URL 생성됨:', imageUrl)
            
            // 이미지 설정
            currentImage.value = imageUrl
            console.log('✅ currentImage 설정 완료')
            
            // 상태 업데이트
            lastUpdateTime.value = new Date().toLocaleTimeString('ko-KR')
            isConnected.value = true
            isLoading.value = false
            error.value = null
            console.log('✅ 상태 업데이트 완료')
            
            // 첫 번째 이미지를 받았을 때만 카운트다운 시작 (한 번만)
            if (!isCountdownStarted.value) {
              startCountdownFromSSE()
              console.log('✅ 스트리밍 이미지 수신으로 카운트다운 시작!')
            }
            
          } catch (decodeError) {
            console.error('❌ 이미지 디코딩 실패:', decodeError.message)
            console.error('❌ 디코딩 에러 상세:', decodeError)
            error.value = '이미지 디코딩에 실패했습니다: ' + decodeError.message
            isLoading.value = false
          }
          return
        }
        
        // JSON 파싱 시도 (기존 로직)
        console.log('🔄 JSON 파싱 시도...')
        let data
        try {
          data = JSON.parse(event.data)
          console.log('✅ JSON 파싱 성공:', data)
        } catch (parseError) {
          console.log('⚠️ JSON 파싱 실패, 일반 텍스트로 처리:', parseError.message)
          // 일반 텍스트인 경우 기본 처리
          data = { type: 'text', content: event.data }
        }
        
        if (data.type === 'image') {
          console.log('✅ JSON에서 image 타입 감지됨')
          // Base64 이미지 데이터를 Blob으로 변환
          const byteCharacters = atob(data.image)
          const byteNumbers = new Array(byteCharacters.length)
          for (let i = 0; i < byteNumbers.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i)
          }
          const byteArray = new Uint8Array(byteNumbers)
          
          const blob = new Blob([byteArray], { type: 'image/jpeg' })
          const imageUrl = URL.createObjectURL(blob)

          // 이전 이미지 URL 해제
          if (currentImage.value) {
            URL.revokeObjectURL(currentImage.value)
          }

          currentImage.value = imageUrl
          
          lastUpdateTime.value = new Date().toLocaleTimeString('ko-KR')
          isConnected.value = true
        }
      } catch (err) {
        console.error('❌ robotStreamingImage 메시지 처리 실패:', err.message)
        console.error('❌ 에러 상세:', err)
        console.error('❌ 에러 스택:', err.stack)
        error.value = '메시지 처리에 실패했습니다: ' + err.message
        isLoading.value = false
      }
    })

    // robotLocation 이벤트 수신은 LocationSettingScreen에서 처리됩니다
    // 여기서는 스트리밍 이미지만 처리

    
    // SSE 연결 에러
    eventSource.value.onerror = (error) => {
      clearTimeout(connectionTimeout)
      console.error('❌ 스트리밍 SSE 연결 에러 발생!')
      console.error('❌ 에러 객체:', error)
      console.error('❌ EventSource 상태:', eventSource.value?.readyState)
      console.error('❌ EventSource URL:', eventSource.value?.url)
      isConnected.value = false
      isLoading.value = false
      error.value = '스트리밍 SSE 연결에 실패했습니다.'
    }
    
  } catch (err) {
    console.error('스트리밍 시작 실패:', err.message)
    error.value = '스트리밍을 시작할 수 없습니다: ' + err.message
    isLoading.value = false
  }
}

// 스트리밍 중지
const stopStreaming = () => {
  if (eventSource.value) {
    eventSource.value.close()
    eventSource.value = null
  }
  isConnected.value = false
}



// 연결 재시도
const retryConnection = () => {
  error.value = null
  startStreaming()
}

// 지도로 돌아가기
const goBackToMap = () => {
  showStreaming.value = false
  // 스트리밍 중지
  stopStreaming()
  // 위치 추적 중지
  stopLocationTracking()
}

// 이미지 로드 성공 핸들러
const handleImageLoad = () => {
  console.log('🖼️ 이미지 로드 완료:', currentImage.value)
}

// 이미지 로드 실패 핸들러
const handleImageError = (event) => {
  console.error('❌ 이미지 로드 실패:', event.target.src)
  error.value = '이미지를 불러올 수 없습니다.'
  isLoading.value = false
  isConnected.value = false
}

// 카카오맵 초기화 함수
const initDeliveryMap = () => {
  console.log('카카오맵 초기화 시작')
  
  if (!window.kakao || !window.kakao.maps) {
    console.error('카카오맵 API가 로드되지 않음')
    return
  }
  
  const container = document.getElementById('delivery-map')
  if (!container) {
    console.error('지도 컨테이너를 찾을 수 없음')
    return
  }
  
  // useAppStore에서 저장된 위치 정보 사용
  const deliveryLat = appStore.deliveryLocation?.latitude || 37.5665
  const deliveryLng = appStore.deliveryLocation?.longitude || 126.9780
  
  console.log('지도 중심 설정:', deliveryLat, deliveryLng)
  
  try {
    const options = {
      center: new window.kakao.maps.LatLng(deliveryLat, deliveryLng),
      level: 2
    }
    
    const map = new window.kakao.maps.Map(container, options)
    
    // 지도 인스턴스를 전역 변수에 저장 (위치 추적에서 사용)
    window.deliveryMap = map
    
    // 목적지 마커 (사용자가 설정한 위치)
    const destPosition = new window.kakao.maps.LatLng(deliveryLat, deliveryLng)
    
    // 커스텀 마커 HTML 생성 (사용자 사진 포함)
    const userImage = appStore.capturedImage || ''
    console.log('배달 지도에서 사용자 이미지:', userImage ? '있음' : '없음')
    const markerContent = `
      <div style="position: relative; display: inline-block;">
        <div style="
          width: 28px;
          height: 28px;
          border-radius: 50%;
          border: 2px solid white;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
          overflow: hidden;
          background: #7C3AED;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2;
        ">
          ${userImage ? 
            `<img src="${userImage}" alt="사용자" style="width: 100%; height: 100%; object-fit: cover;" />` : 
            '<span style="font-size: 12px; color: white;">👤</span>'
          }
        </div>
        <!-- 만날 위치 텍스트 -->
        <div style="
          position: absolute;
          top: 32px;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(0, 0, 0, 0.8);
          color: white;
          padding: 3px 6px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 600;
          white-space: nowrap;
          z-index: 3;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        ">
          만날 위치
        </div>
      </div>
    `
    
    // 커스텀 오버레이로 마커 표시
    const customOverlay = new window.kakao.maps.CustomOverlay({
      position: destPosition,
      content: markerContent,
      map: map,
      yAnchor: 0
    })
    
    // 픽업존은 백엔드에서 첫 번째 위치를 받았을 때 동적으로 생성됨
    console.log('픽업존은 로봇의 첫 번째 위치에서 자동 생성됩니다.')
    
    // 지도 로드 완료 후 컨테이너 스타일 조정
    setTimeout(() => {
      container.style.background = 'transparent'
    }, 100)
    
    console.log('배달 지도 초기화 완료')
    
    // 지도 초기화 완료 후, useAppStore에 로봇 위치가 있으면 마커 표시
    if (appStore.robotPosition && appStore.robotPosition.latitude && appStore.robotPosition.longitude) {
      console.log('🎯 지도 초기화 완료 후 로봇 마커 표시 시도')
      setTimeout(() => {
        updateRobotMarker()
        console.log('✅ 지도 초기화 완료 후 로봇 마커 표시 완료')
      }, 200)
    } else {
      console.log('📍 지도 초기화 완료, 아직 로봇 위치 정보 없음')
    }
    
    // 배달 시작 (타임라인 시작) - startDelivery 함수가 정의되지 않아 주석 처리
    // startDelivery()
    
  } catch (error) {
    console.error('배달 지도 초기화 실패:', error)
  }
}

// 카카오맵 API 로드 확인 후 초기화
const checkAndInitMap = () => {
  if (window.kakao && window.kakao.maps) {
    console.log('카카오맵 API 사용 가능')
    initDeliveryMap()
  } else {
    console.log('카카오맵 API 로드 대기 중...')
    setTimeout(checkAndInitMap, 500)
  }
}

onMounted(() => {
  // robotId가 없으면 경고
  if (!appStore.robotId || appStore.robotId === '') {
    console.warn('robotId가 설정되지 않음. URL에 ?robotId=숫자 파라미터를 추가해주세요.')
  }
  
  // 카카오맵 API 로드 확인 후 초기화
  checkAndInitMap()
  
  // 위치 추적은 이제 통합 SSE 스트림에서 처리됩니다
  console.log('🔍 onMounted에서 robotId 확인...')
  console.log('🔍 robotId:', appStore.robotId)
  
  // useAppStore에서 로봇 위치 정보 확인
  console.log('🔍 useAppStore robotPosition 확인:', appStore.robotPosition)
  
  // 07_LocationSettingScreen에서 받은 로봇 위치가 있으면 마커 표시
  if (appStore.robotPosition && appStore.robotPosition.latitude && appStore.robotPosition.longitude) {
    console.log('✅ 07_LocationSettingScreen에서 받은 로봇 위치 정보 발견!')
    console.log('✅ 위도:', appStore.robotPosition.latitude, '경도:', appStore.robotPosition.longitude)
    
    // 지도 초기화 완료 후 로봇 마커 표시
    setTimeout(() => {
      if (window.deliveryMap) {
        updateRobotMarker()
        console.log('✅ onMounted에서 로봇 마커 표시 완료')
      } else {
        console.log('📍 지도가 아직 초기화되지 않음, checkAndInitMap 완료 후 마커 표시 예정')
      }
    }, 1000)
  } else {
    console.log('📍 아직 로봇 위치 정보가 없음 (위치 동의 버튼 클릭 후 SSE 연결 대기 중)')
  }
  
  // 07_LocationSettingScreen에서 시작한 SSE 상태 확인
  console.log('🔍 locationEventSource 상태 확인:', appStore.locationEventSource)
  console.log('🔍 locationEventSource readyState:', appStore.locationEventSource?.readyState)
  
  if (appStore.locationEventSource) {
    console.log('✅ 07_LocationSettingScreen에서 시작한 SSE가 연결되어 있음')
    console.log('✅ robotLocation 이벤트 리스너는 이미 등록되어 있음 (07_LocationSettingScreen에서)')
  } else {
    console.log('📍 07_LocationSettingScreen에서 SSE가 아직 시작되지 않음')
    console.log('📍 locationEventSource가 null입니다. SSE 연결을 확인해주세요.')
    
    // 위치 SSE 안전망: 없으면 여기서 시작
    if (appStore.robotId) {
      console.log('🛡️ SSE 안전망: 08에서 위치 SSE 재연결 시도')
      startLocationSSE(appStore.robotId)
    } else {
      console.log('⚠️ robotId가 없어서 SSE 안전망 실행 불가')
    }
  }
  
  // robotPosition 변경 감시 (07_LocationSettingScreen에서 SSE로 받은 위치 정보)
  watch(() => appStore.robotPosition, (newPosition, oldPosition) => {
    console.log('🔍 robotPosition watch 트리거됨')
    console.log('🔍 newPosition:', newPosition)
    console.log('🔍 oldPosition:', oldPosition)
    console.log('🔍 newPosition.latitude:', newPosition?.latitude)
    console.log('🔍 newPosition.longitude:', newPosition?.longitude)
    
    if (newPosition && newPosition.latitude && newPosition.longitude) {
      console.log('🎯 robotPosition 변경 감지됨!')
      console.log('🎯 이전 위치:', oldPosition)
      console.log('🎯 새로운 위치:', newPosition)
      console.log('🔍 window.deliveryMap 존재 여부:', !!window.deliveryMap)
      
      // 지도에 로봇 마커 업데이트
      if (window.deliveryMap) {
        console.log('🎯 updateRobotMarker 함수 호출 시도')
        updateRobotMarker()
        console.log('✅ 로봇 마커 업데이트 완료')
        
        // 첫 번째 위치를 받았을 때 픽업존 설정
        if (!isPickupZoneSet.value) {
          console.log('🎯 createPickupZone 함수 호출 시도')
          createPickupZone(newPosition.latitude, newPosition.longitude)
          isPickupZoneSet.value = true
          console.log('✅ 픽업존 위치 설정 완료:', newPosition)
        }
      } else {
        console.log('📍 지도가 아직 초기화되지 않음, 나중에 마커 표시 예정')
      }
    } else {
      console.log('⚠️ robotPosition이 유효하지 않음')
      console.log('⚠️ newPosition:', newPosition)
      console.log('⚠️ latitude:', newPosition?.latitude)
      console.log('⚠️ longitude:', newPosition?.longitude)
    }
  }, { deep: true })

  // 백엔드 SSE 위치 데이터로부터 카운트다운 시작 (자동 시작 안함)
  // startDeliveryCountdown()

  // 5초 후 자동으로 배달완료 모달 표시
  // setTimeout(() => {
  //   console.log('배달 완료 모달 표시')
  //   showDeliveryCompleteModal.value = true
  // }, 5000)
})

// 컴포넌트 언마운트 시 정리
onUnmounted(() => {
  stopStreaming()
  stopLocationTracking()
  if (countdownIntervalId) {
    clearInterval(countdownIntervalId)
    countdownIntervalId = null
  }
  if (currentImage.value) {
    URL.revokeObjectURL(currentImage.value)
  }
})
</script>

<style scoped>
.delivery-tracking-container {
  width: 100%;
  height: 100vh;
  height: 100dvh;
  background: #F9FAFB;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
}

/* 지도 섹션 */
.map-section {
  flex: 1;
  position: relative;
  background: #F3F4F6;
  overflow: visible;
  min-height: 400px;
}

.map-container {
  width: 100%;
  height: 100%;
  background: #E5E7EB;
}

/* 지도 위에 떠있는 실시간 스트리밍 버튼 */
.floating-streaming-button {
  position: absolute;
  top: 20px;
  left: 20px;
  z-index: 1000;
  pointer-events: auto;
}

/* 테스트용 위치 추적 버튼 */
.streaming-button-floating {
  background: rgba(124, 58, 237, 0.95);
  color: white;
  padding: 12px 20px;
  border-radius: 25px;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
}

.streaming-button-floating {
  background: rgba(124, 58, 237, 0.95);
  color: white;
  padding: 12px 20px;
  border-radius: 25px;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  transition: all 0.3s ease;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  min-width: 140px;
  justify-content: center;
}

.streaming-button-floating:hover {
  background: rgba(109, 40, 217, 0.95);
  transform: translateY(-2px);
  box-shadow: 0 6px 25px rgba(0, 0, 0, 0.4);
}

.streaming-icon-floating {
  width: 18px;
  height: 18px;
  object-fit: contain;
}

.streaming-text-floating {
  font-size: 14px;
  white-space: nowrap;
}

/* 스트리밍 섹션 */
.streaming-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #000;
  height: 100vh;
  width: 100vw;
  position: relative;
}

.streaming-container {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #1a1a1a 0%, #000 100%);
  padding: 0;
  overflow: hidden;
  position: relative;
  width: 100%;
  height: 100%;
}

.streaming-image-container {
  width: 100%;
  height: calc(100vh - 200px);
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  padding: 20px;
  box-sizing: border-box;
}

.streaming-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: #000;
  max-width: 100%;
  max-height: 100%;
  object-position: center;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 15px;
  padding: 30px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.loading-spinner {
  border: 4px solid #f3f3f3;
  border-top: 4px solid #7C3AED;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-text {
  font-size: 16px;
  color: #6B7280;
  font-weight: 500;
}

.error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 15px;
  padding: 30px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.error-icon {
  font-size: 40px;
  color: #EF4444;
}

.error-text {
  font-size: 16px;
  color: #6B7280;
  font-weight: 500;
  text-align: center;
}

.error-actions {
  display: flex;
  gap: 10px;
}

.retry-button,
.back-button {
  background: #7C3AED;
  color: white;
  padding: 10px 20px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  transition: background-color 0.3s ease;
}

.retry-button:hover,
.back-button:hover {
  background: #6D28D9;
}

.back-button {
  background: #6B7280;
}

.back-button:hover {
  background: #4B5563;
}

.streaming-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 0;
  background: transparent;
  border-radius: 0;
  box-shadow: none;
  width: 100%;
  height: 100%;
}

.loading-overlay,
.error-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  z-index: 10;
  backdrop-filter: blur(10px);
}

.loading-overlay {
  background: rgba(0, 0, 0, 0.9);
}

.error-overlay {
  background: rgba(0, 0, 0, 0.9);
}

.streaming-image:not([src]) {
  opacity: 0;
}

.streaming-image[src] {
  opacity: 1;
}

.no-image-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #6B7280;
  font-size: 16px;
}

.no-image-icon {
  font-size: 40px;
}

.streaming-info {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  margin-top: 20px;
  width: 100%;
  max-width: 800px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  color: #4B5563;
  padding: 8px 0;
  border-bottom: 1px solid #E5E7EB;
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  font-weight: 500;
  opacity: 0.8;
}

.info-value {
  font-weight: 600;
  color: #1F2937;
}

.info-value.connected {
  color: #10B981;
}

/* 배달 상태 카드 */
.delivery-status-card {
  background: white;
  border-radius: 16px 16px 0 0;
  padding: 24px 32px;
  box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.1);
  flex-shrink: 0;
  margin-top: -30px;
  position: relative;
  z-index: 10;
  min-height: 180px;
}

/* 스트리밍 화면에서만 배달 상태 카드 위치 조정 */
.delivery-tracking-container .streaming-section .delivery-status-card {
  position: absolute !important;
  bottom: 0 !important;
  left: 0 !important;
  right: 0 !important;
  transform: translateY(-100px) !important;
}

/* 상태 텍스트 */
.status-text {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24px;
  position: relative;
  margin-top: 20px;
}

.status-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.lingki-name {
  font-size: 30px;
  font-weight: 700;
  color: #7C3AED;
}

.status-message {
  font-size: 22px;
  font-weight: 600;
  color: #1F2937;
}

.time-remaining {
  position: absolute;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  background: #7C3AED;
  padding: 8px 12px;
  border-radius: 8px;
  color: white;
  text-align: center;
  min-width: 60px;
}

.time-label {
  font-size: 10px;
  font-weight: 500;
  opacity: 0.9;
  margin-bottom: 2px;
}

.time-value {
  font-size: 14px;
  font-weight: 700;
}

/* 배달 정보 섹션 */
.delivery-info-section {
  margin-top: 20px;
  padding: 16px 0;
  border-top: 1px solid #E5E7EB;
  border-bottom: 1px solid #E5E7EB;
}

.delivery-info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 12px;
  justify-items: center;
}

.delivery-info-item {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #4B5563;
  font-size: 14px;
  font-weight: 500;
}

.info-icon {
  font-size: 20px;
}

.info-content {
  display: flex;
  flex-direction: column;
}

.info-label {
  font-size: 10px;
  opacity: 0.7;
  margin-bottom: 2px;
}

.info-value {
  font-size: 14px;
  font-weight: 600;
  color: #1F2937;
}

/* 실시간 스트리밍 버튼 */
.streaming-button-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.streaming-button {
  background: #7C3AED;
  color: white;
  padding: 12px 24px;
  border-radius: 12px;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(124, 58, 237, 0.2);
  transition: background-color 0.3s ease;
}

.streaming-button:hover {
  background: #6D28D9;
}

.streaming-icon {
  font-size: 20px;
}

.streaming-text {
  font-size: 16px;
}

/* 로봇 마스코트 */
.robot-mascot {
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
  margin-top: 20px;
  transform: translateY(20px);
}

.robot-image {
  width: 60px;
  height: 60px;
  object-fit: contain;
  transition: transform 0.3s ease;
}

/* 타임라인 컨테이너 */
.timeline-container {
  position: relative;
  padding: 0 20px;
}

.timeline-line {
  position: relative;
  height: 2px;
  background: #E5E7EB;
  margin: 20px 0;
  transform: translateY(17px);
}

.timeline-progress {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  background: #7C3AED;
  width: v-bind(progressWidth);
  transition: width 0.1s ease;
}

.timeline-markers {
  display: flex;
  justify-content: space-between;
  position: relative;
  margin-top: -10px;
}

.timeline-marker {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.marker-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid #E5E7EB;
  background: white;
  z-index: 2;
}

.timeline-marker.completed .marker-dot {
  background: #7C3AED;
  border-color: #7C3AED;
}

.timeline-marker.current .marker-dot {
  background: #7C3AED;
  border-color: #7C3AED;
  animation: pulse 2s infinite;
}

.moving-marker {
  transition: transform 0.05s ease;
}

@keyframes pulse {
  0% {
    box-shadow: 0 0 0 0 rgba(124, 58, 237, 0.7);
  }
  70% {
    box-shadow: 0 0 0 10px rgba(124, 58, 237, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(124, 58, 237, 0);
  }
}

.marker-label {
  font-size: 12px;
  font-weight: 600;
  color: #6B7280;
  text-align: center;
}

.timeline-marker.completed .marker-label {
  color: #7C3AED;
}

.timeline-marker.current .marker-label {
  color: #7C3AED;
}

/* 모바일 반응형 */
@media (max-width: 480px) {
  .delivery-status-card {
    padding: 20px 24px;
    margin-top: -40px;
    min-height: 160px;
  }
  
  .lingki-name {
    font-size: 26px;
  }
  
  .status-message {
    font-size: 20px;
  }
  
  .time-remaining {
    padding: 10px 10px;
    min-width: 45px;
  }
  
  .time-label {
    font-size: 9px;
  }
  
  .time-value {
    font-size: 12px;
  }
  
  .robot-image {
    width: 50px;
    height: 50px;
  }
  
  .marker-label {
    font-size: 11px;
  }
  
  .delivery-info-section {
    margin-top: 16px;
    padding: 12px 0;
  }
  
  .delivery-info-grid {
    gap: 8px;
  }
  
  .delivery-info-item {
    font-size: 12px;
  }
  
  .info-icon {
    font-size: 18px;
  }
  
  .info-label {
    font-size: 9px;
  }
  
  .info-value {
    font-size: 12px;
  }
  
  /* 모바일에서 지도 위 스트리밍 버튼 */
  .floating-streaming-button {
    top: 15px;
    left: 15px;
  }
  
  .streaming-button-floating {
    padding: 10px 16px;
    font-size: 12px;
  }
  
  .streaming-icon-floating {
    font-size: 16px;
  }
  
  .streaming-text-floating {
    font-size: 12px;
  }
  
  /* 모바일에서 스트리밍 섹션 */
  .streaming-header {
    padding: 16px 20px;
  }
  
  .streaming-title {
    font-size: 20px;
  }
  
  .robot-icon {
    font-size: 24px;
  }
  
  .back-to-map-button {
    padding: 6px 10px;
    font-size: 12px;
  }
  
  .back-icon {
    font-size: 16px;
  }
  
  .back-text {
    font-size: 12px;
  }
  
  .streaming-container {
    padding: 16px;
  }
  
  .streaming-image-container {
    max-width: 100%;
  }
  
  .loading-container,
  .error-container,
  .streaming-display {
    padding: 20px;
  }
  
  .loading-spinner {
    width: 32px;
    height: 32px;
  }
  
  .loading-text,
  .error-text {
    font-size: 14px;
  }
  
  .error-icon,
  .no-image-icon {
    font-size: 32px;
  }
  
  .retry-button,
  .back-button {
    padding: 8px 16px;
    font-size: 12px;
  }
}

.no-image-text {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
}

.debug-info {
  margin: 5px 0 0 0;
  font-size: 12px;
  color: #9CA3AF;
  font-family: monospace;
}
</style>