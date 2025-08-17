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

const appStore = useAppStore()
const { 
  goToFoodCompartment
} = appStore
const showDeliveryCompleteModal = ref(false)

// 스트리밍 관련 상태
const showStreaming = ref(false)
const isLoading = ref(false)
const error = ref(null)
const isConnected = ref(false)
const currentImage = ref(null)
const lastUpdateTime = ref('연결 대기 중...')
const eventSource = ref(null) // 단일 SSE 연결
const robotMarker = ref(null) // 로봇 마커
const pickupOverlay = ref(null) // 픽업존 오버레이
const isPickupZoneSet = ref(false) // 픽업존이 설정되었는지 여부

// 로봇 이미지 import
import homerobotImage from '../assets/homerobot.png'

// API 기본 URL 제거 - customer의 다른 API와 동일하게 상대 경로 사용

// 남은 시간/진행바 설정 (백엔드 SSE 위치 데이터로부터 시작)
const totalCountdownSeconds = 30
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
    // 스트리밍 화면으로 이동
    showStreaming.value = true
    
    // robotId가 있으면 스트리밍 시작
    if (appStore.robotId && appStore.robotId !== '') {
      startStreaming()
    } else {
      console.warn('⚠️ robotId가 설정되지 않음. 스트리밍 화면만 표시합니다.')
      isLoading.value = false
      error.value = '로봇 ID가 설정되지 않았습니다.\n\n' +
                   'URL에 robotId 파라미터를 추가해주세요:\n' +
                   '예시: ?robotId=5&sectionNum=3&orderCode=ABC123\n\n' +
                   '이전 화면에서 사진 촬영이 완료되지 않았을 수 있습니다.'
    }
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



// admin과 동일한 방식: 단일 SSE 연결 사용

// 연결 상태 모니터링 변수들
let connectionCheckInterval = null
let lastDataReceivedTime = null
const connectionTimeout = 30000 // 30초 동안 데이터가 없으면 연결 문제로 간주

// 단일 SSE 연결 시작
const startStreamingConnection = () => {
  try {
    console.log(`🚀 로봇 ${appStore.robotId} SSE 연결 시작...`)
    
    // 기존 연결이 있으면 닫기
    if (eventSource.value) {
      eventSource.value.close()
    }
    
    // 기존 연결 체크 인터벌 정리
    if (connectionCheckInterval) {
      clearInterval(connectionCheckInterval)
    }
    
    // 단일 SSE 연결 생성 (customer의 다른 API와 동일한 방식)
    const streamingUrl = `/api/v1/streaming/subscribe/${appStore.robotId}`
    console.log('🔗 SSE 연결 URL:', streamingUrl)
    eventSource.value = new EventSource(streamingUrl)
    
    // 연결 성공
    eventSource.value.onopen = (event) => {
      console.log(`✅ 로봇 ${appStore.robotId} SSE 연결 성공`)
      isConnected.value = true
      isLoading.value = false
      error.value = null
      lastDataReceivedTime = Date.now()
      
      // 연결 상태 지속 모니터링 시작
      startConnectionMonitoring()
      
      // SSE 연결 성공 시 카운트다운 시작
      if (!isCountdownStarted.value) {
        startCountdownFromSSE()
        console.log('✅ SSE 연결 성공으로 카운트다운 시작!')
      }
    }
    
    // robotLocation 이벤트 수신
    eventSource.value.addEventListener('robotLocation', (event) => {
      try {
        console.log(`📍 로봇 ${appStore.robotId} 위치 데이터 수신:`, event.data)
        lastDataReceivedTime = Date.now() // 데이터 수신 시간 업데이트
        
        const locationData = JSON.parse(event.data)
        if (locationData.latitude && locationData.longitude) {
          appStore.robotPosition = {
            latitude: locationData.latitude,
            longitude: locationData.longitude
          }
          
          // 지도에 로봇 마커 업데이트
          if (window.deliveryMap) {
            updateRobotMarker()
          }
          
          // 첫 번째 위치를 받았을 때만 카운트다운 시작
          if (!isCountdownStarted.value) {
            startCountdownFromSSE()
            console.log('✅ 위치 데이터 수신으로 카운트다운 시작!')
          }
        }
      } catch (error) {
        console.error(`❌ 로봇 ${appStore.robotId} 위치 데이터 처리 실패:`, error)
      }
    })

    // robotStreamingImage 이벤트 수신
    eventSource.value.addEventListener('robotStreamingImage', (event) => {
      lastDataReceivedTime = Date.now() // 데이터 수신 시간 업데이트
      handleRobotStreamingImage(event)
    })

    // 일반 메시지 수신
    eventSource.value.onmessage = (event) => {
      console.log(`📨 로봇 ${appStore.robotId} 일반 메시지 수신:`, event.data)
      lastDataReceivedTime = Date.now() // 데이터 수신 시간 업데이트
    }
    
    // 에러 처리 및 상세 로깅
    eventSource.value.onerror = (event) => {
      const errorDetails = {
        timestamp: new Date().toISOString(),
        robotId: appStore.robotId,
        eventType: event.type,
        readyState: eventSource.value?.readyState,
        url: eventSource.value?.url,
        error: event
      }
      
      console.error(`💥 로봇 ${appStore.robotId} SSE 연결 오류 상세:`, errorDetails)
      
      // readyState에 따른 상세 에러 메시지
      let errorMessage = 'SSE 연결에 실패했습니다.'
      if (eventSource.value) {
        switch (eventSource.value.readyState) {
          case EventSource.CONNECTING:
            errorMessage = 'SSE 연결 시도 중...'
            break
          case EventSource.OPEN:
            errorMessage = 'SSE 연결이 열려있지만 데이터 수신 실패'
            break
          case EventSource.CLOSED:
            errorMessage = 'SSE 연결이 닫혀있음'
            break
          default:
            errorMessage = 'SSE 연결 상태 불명확'
        }
      }
      
      console.error(`🔍 SSE 연결 상태: ${errorMessage}`)
      console.error(`🔍 readyState: ${eventSource.value?.readyState}`)
      console.error(`🔍 URL: ${eventSource.value?.url}`)
      
      isConnected.value = false
      isLoading.value = false
      error.value = errorMessage
      
      // 연결 상태 모니터링 중지
      if (connectionCheckInterval) {
        clearInterval(connectionCheckInterval)
      }
    }
    
  } catch (error) {
    console.error(`❌ 로봇 ${appStore.robotId} SSE 연결 시작 실패:`, error)
    console.error(`🔍 에러 상세:`, {
      message: error.message,
      stack: error.stack,
      robotId: appStore.robotId,
      timestamp: new Date().toISOString()
    })
    isLoading.value = false
    error.value = '스트리밍을 시작할 수 없습니다: ' + error.message
  }
}

// 연결 상태 지속 모니터링
const startConnectionMonitoring = () => {
  connectionCheckInterval = setInterval(() => {
    if (!eventSource.value || eventSource.value.readyState === EventSource.CLOSED) {
      console.warn(`⚠️ 로봇 ${appStore.robotId} SSE 연결이 닫혀있음`)
      return
    }
    
    const now = Date.now()
    const timeSinceLastData = lastDataReceivedTime ? now - lastDataReceivedTime : 0
    
    // 30초 동안 데이터가 없으면 경고
    if (timeSinceLastData > connectionTimeout) {
      console.warn(`⚠️ 로봇 ${appStore.robotId} SSE 연결은 열려있지만 ${Math.round(timeSinceLastData/1000)}초 동안 데이터 수신 없음`)
      console.warn(`🔍 마지막 데이터 수신: ${lastDataReceivedTime ? new Date(lastDataReceivedTime).toLocaleTimeString() : '없음'}`)
      console.warn(`🔍 현재 시간: ${new Date().toLocaleTimeString()}`)
      console.warn(`🔍 연결 상태: ${eventSource.value.readyState === EventSource.OPEN ? 'OPEN' : 'CLOSED'}`)
    }
    
    // 연결 상태 로깅
    console.log(`🔍 로봇 ${appStore.robotId} SSE 연결 상태:`, {
      readyState: eventSource.value.readyState,
      isConnected: isConnected.value,
      timeSinceLastData: Math.round(timeSinceLastData/1000) + '초',
      lastDataReceived: lastDataReceivedTime ? new Date(lastDataReceivedTime).toLocaleTimeString() : '없음'
    })
  }, 10000) // 10초마다 체크
}



// 스트리밍 시작 (admin과 동일한 방식: 단일 SSE 연결)
const startStreaming = async () => {
  try {
    isLoading.value = true
    error.value = null
    
    // 단일 SSE 연결 시작 (admin과 동일)
    startStreamingConnection()
    
  } catch (err) {
    console.error('스트리밍 시작 실패:', err.message)
    error.value = '스트리밍을 시작할 수 없습니다: ' + err.message
    isLoading.value = false
  }
}

// robotStreamingImage 이벤트 핸들러 (공통 함수)
const handleRobotStreamingImage = (event) => {
  try {
    console.log('🖼️ robotStreamingImage 이벤트 수신됨!')
    console.log('🖼️ 이벤트 타입:', event.type)
    console.log('🖼️ 이벤트 데이터 길이:', event.data.length)
    
    // Base64 이미지 데이터 처리 (image/jpg;base64, 형식)
    if (event.data.startsWith('image/jpg;base64,') || event.data.startsWith('image/jpeg;base64,')) {
      console.log('✅ Base64 이미지 데이터 감지됨!')
      
      // Base64 데이터 추출 (헤더 제거)
      const base64Data = event.data.replace(/^image\/[^;]+;base64,/, '')
      
      try {
        // Base64 디코딩
        const byteCharacters = atob(base64Data)          // base64 → 문자열
        const bytes = new Uint8Array(byteCharacters.length)
        for (let i = 0; i < byteCharacters.length; i++) {
          bytes[i] = byteCharacters.charCodeAt(i)        // ✅ 문자열.charCodeAt(i)
        }
        const blob = new Blob([bytes], { type: 'image/jpeg' })
        
        // 이전 이미지 URL 해제
        if (currentImage.value) {
          URL.revokeObjectURL(currentImage.value)
        }
        
        // 새 이미지 URL 생성
        const imageUrl = URL.createObjectURL(blob)
        currentImage.value = imageUrl
        
        // 상태 업데이트
        lastUpdateTime.value = new Date().toLocaleTimeString('ko-KR')
        isConnected.value = true
        isLoading.value = false
        error.value = null
        
        // 첫 번째 이미지를 받았을 때만 카운트다운 시작
        if (!isCountdownStarted.value) {
          startCountdownFromSSE()
          console.log('✅ 스트리밍 이미지 수신으로 카운트다운 시작!')
        }
        
      } catch (decodeError) {
        console.error('❌ 이미지 디코딩 실패:', decodeError.message)
        error.value = '이미지 디코딩에 실패했습니다: ' + decodeError.message
        isLoading.value = false
      }
      return
    }
    
    // Base64 이미지 데이터 직접 처리
    if (event.data.startsWith('/9j/') || event.data.startsWith('iVBORw0KGgo') || event.data.length > 1000) {
      console.log('✅ Base64 이미지 데이터 직접 감지됨!')
      
      try {
        const byteCharacters = atob(event.data)          // base64 → 문자열
        const bytes = new Uint8Array(byteCharacters.length)
        for (let i = 0; i < byteCharacters.length; i++) {
          bytes[i] = byteCharacters.charCodeAt(i)        // ✅ 문자열.charCodeAt(i)
        }
        const blob = new Blob([bytes], { type: 'image/jpeg' })
        
        if (currentImage.value) {
          URL.revokeObjectURL(currentImage.value)
        }
        
        const imageUrl = URL.createObjectURL(blob)
        currentImage.value = imageUrl
        
        lastUpdateTime.value = new Date().toLocaleTimeString('ko-KR')
        isConnected.value = true
        isLoading.value = false
        error.value = null
        
        if (!isCountdownStarted.value) {
          startCountdownFromSSE()
          console.log('✅ 스트리밍 이미지 수신으로 카운트다운 시작!')
        }
        
      } catch (decodeError) {
        console.error('❌ 이미지 디코딩 실패:', decodeError.message)
        error.value = '이미지 디코딩에 실패했습니다: ' + decodeError.message
        isLoading.value = false
      }
      return
    }
    
    // JSON 파싱 시도
    try {
      const data = JSON.parse(event.data)
      if (data.type === 'image') {
        const byteCharacters = atob(data.image)          // base64 → 문자열
        const bytes = new Uint8Array(byteCharacters.length)
        for (let i = 0; i < byteCharacters.length; i++) {
          bytes[i] = byteCharacters.charCodeAt(i)        // ✅ 문자열.charCodeAt(i)
        }
        const blob = new Blob([bytes], { type: 'image/jpeg' })
        const imageUrl = URL.createObjectURL(blob)

        if (currentImage.value) {
          URL.revokeObjectURL(currentImage.value)
        }

        currentImage.value = imageUrl
        lastUpdateTime.value = new Date().toLocaleTimeString('ko-KR')
        isConnected.value = true
      }
    } catch (parseError) {
      console.log('⚠️ JSON 파싱 실패, 일반 텍스트로 처리:', parseError.message)
    }
    
  } catch (err) {
    console.error('❌ robotStreamingImage 메시지 처리 실패:', err.message)
    error.value = '메시지 처리에 실패했습니다: ' + err.message
    isLoading.value = false
  }
}

// 스트리밍 중지 (admin과 동일한 방식: 단일 SSE 연결)
const stopStreaming = () => {
  // 단일 SSE 연결 중지
  if (eventSource.value) {
    eventSource.value.close()
    eventSource.value = null
  }
  
  // 연결 상태 모니터링 중지
  if (connectionCheckInterval) {
    clearInterval(connectionCheckInterval)
    connectionCheckInterval = null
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
      console.log('🎯 지도 초기화 완료, 아직 로봇 위치 정보 없음')
    }
    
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
  
  // robotPosition 변경 감시 (SSE로 받은 위치 정보)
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
  
  // 컴포넌트 마운트 시 자동으로 SSE 연결 시작 (admin과 동일한 방식)
  if (appStore.robotId && appStore.robotId !== null && appStore.robotId !== '') {
    console.log('🚀 컴포넌트 마운트 시 자동으로 SSE 연결 시작')
    startStreaming()
  } else {
    console.log('⚠️ robotId가 없어서 SSE 연결을 시작할 수 없습니다.')
    console.log('🔍 robotId 값:', appStore.robotId)
    console.log('🔍 robotId 타입:', typeof appStore.robotId)
  }
})

// 컴포넌트 언마운트 시 정리
onUnmounted(() => {
  stopStreaming()
  if (countdownIntervalId) {
    clearInterval(countdownIntervalId)
    countdownIntervalId = null
  }
  if (currentImage.value) {
    URL.revokeObjectURL(currentImage.value)
  }
  
  // 연결 상태 모니터링 정리
  if (connectionCheckInterval) {
    clearInterval(connectionCheckInterval)
    connectionCheckInterval = null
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
  height: calc(100vh - 280px);
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  padding: 0;
  box-sizing: border-box;
}

.streaming-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: #000;
  max-width: 100%;
  max-height: 100%;
  object-position: center;
  border-radius: 0;
  box-shadow: none;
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
  transform: translateY(-80px) !important;
  background: rgba(255, 255, 255, 0.95) !important;
  backdrop-filter: blur(10px) !important;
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