<template>
    <div class="robot-position-page">
     
  
           <!-- 카카오맵과 스트리밍 카드 컨테이너 -->
      <div class="map-streaming-container">
     <!-- 카카오맵 api 넣을부분  -->
      <div class="map-container">
        <div id="map" class="kakao-map"></div>
      </div>

        <!-- 스트리밍 카드 -->
        <div class="streaming-card-container">
          <v-card class="streaming-card">
            <v-card-title class="card-header">
              <div class="card-title">
                <v-icon size="20" color="#3a57e8">mdi-video</v-icon>
                <span>로봇 실시간 스트리밍</span>
              </div>
            </v-card-title>

            <v-card-text class="card-content">
              <!-- 로봇 선택 드롭다운 -->
          <div class="robot-selector">
            <v-select
              v-model="selectedRobotId"
              :items="robotOptions"
              item-title="title"
              item-value="value"
              label="로봇 선택"
              variant="outlined"
              density="compact"
              hide-details
              class="robot-select"
              @update:model-value="onRobotChange"
            ></v-select>
            <v-btn
              @click="refreshStreamingConnections"
              :loading="loading"
              variant="outlined"
              size="small"
              class="refresh-btn"
            >
              <v-icon>mdi-refresh</v-icon>
            </v-btn>
              </div>

              <!-- 연결 상태 -->
              <div class="connection-status">
                <div class="status-chips">
                  <v-chip 
                    :color="isStreamingConnected ? 'success' : 'error'"
                    size="small"
                    class="status-chip"
                  >
                    {{ isStreamingConnected ? '스트리밍 연결됨' : '스트리밍 연결 안됨' }}
                  </v-chip>
                  <v-chip 
                    :color="isLocationTracking ? 'success' : 'error'"
                    size="small"
                    class="status-chip"
                  >
                    {{ isLocationTracking ? '위치 연결됨' : '위치 연결 안됨' }}
                  </v-chip>
                </div>
              </div>

              <!-- 스트리밍 컨트롤 -->
              <div class="streaming-controls">
                <v-btn
                  @click="startStreaming"
                  :disabled="isStreamingConnected || !selectedRobotId"
                  color="success"
                  size="small"
                  class="control-btn"
                >
                  <v-icon>mdi-play</v-icon>
                  스트리밍 시작
                </v-btn>
                <v-btn
                  @click="stopStreaming"
                  :disabled="!isStreamingConnected"
                  color="error"
                  size="small"
                  class="control-btn"
                >
                  <v-icon>mdi-stop</v-icon>
                  스트리밍 중지
                </v-btn>
        </div>

              <!-- 스트리밍 이미지 표시 -->
              <div class="streaming-display">
                <div v-if="currentStreamingImage" class="image-container">
                  <img 
                    :src="currentStreamingImage" 
                    alt="로봇 스트리밍 이미지" 
                    class="streaming-image"
                  />
                  <div class="image-info">
                    <span class="image-timestamp">수신 시간: {{ formatTime(imageTimestamp) }}</span>
             </div>
             </div>
                <div v-else class="no-image">
                  <v-icon size="48" color="#8a92a6">mdi-video-off</v-icon>
                  <p>스트리밍 이미지가 없습니다.</p>
                  <p>스트리밍을 시작해주세요.</p>
           </div>
         </div>

              <!-- 마지막 업데이트 -->
              <div class="last-update">
                <span class="update-label">마지막 업데이트:</span>
                <span class="update-time">{{ streamingLastUpdate }}</span>
        </div>
            </v-card-text>
          </v-card>
      </div>
    </div>
    </div>


  </template>
  
  <script setup>
  import { ref, onMounted, computed, watch, onUnmounted } from 'vue'
import { useSettingsStore } from '../../stores/settingsStore'
  
  // Reactive data
const loading = ref(false)
const selectedRobotId = ref(1) // 기본값을 1로 설정
const map = ref(null)
const robotMarker = ref(null)

// 설정 스토어
const settingsStore = useSettingsStore()

// 로봇 위치 관련
const robotLocation = ref(null)
const isLocationTracking = ref(false)
const locationConnections = ref(new Map()) // 각 로봇별 위치 SSE 연결 관리

// 스트리밍 관련
const streamingConnections = ref(new Map()) // 각 로봇별 스트리밍 SSE 연결 관리
const streamingData = ref(new Map()) // 각 로봇별 스트리밍 데이터 저장
let currentStreamingEventSource = null // 현재 활성화된 스트리밍 EventSource
const isStreamingConnected = ref(false)
const currentStreamingImage = ref(null)
const imageTimestamp = ref(null)
const streamingLastUpdate = ref('없음')
const streamingLogs = ref([])

// 재연결 관련
let reconnectTimeout = null
let reconnectAttempts = 0

  // Computed
  const robotOptions = computed(() => {
    // 기본 로봇 옵션들 (robotId=1,2,3)
    const defaultOptions = [
      { title: 'RB-001', value: 1 },
      { title: 'RB-002', value: 2 },
      { title: 'RB-003', value: 3 }
    ]
    
    // ID 순으로 정렬
    defaultOptions.sort((a, b) => a.value - b.value)
    
    console.log('생성된 옵션:', defaultOptions)
    return defaultOptions
  })

  // Methods

// 로봇 마커 업데이트
const updateRobotMarker = (locationData) => {
  if (!map.value || !locationData) {
      return
    }

    const position = new window.kakao.maps.LatLng(
    locationData.latitude,
    locationData.longitude
    )

    // 기존 마커 제거
    if (robotMarker.value) {
      robotMarker.value.setMap(null)
    }

  // 로봇 모양 마커 이미지 생성 (SVG 기반)
    const markerImage = new window.kakao.maps.MarkerImage(
    'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTE2IDJDNi40OCAyIDIgNi40OCAyIDEyQzIgMTcuNTIgNi40OCAyMiAxNiAyMkMzMC41MiAyMiAzMiAxNy41MiAzMiAxMkMzMiA2LjQ4IDMwLjUyIDIgMTYgMloiIGZpbGw9IiMzYTU3ZTgiLz4KPHBhdGggZD0iTTE2IDZDNi40OCA2IDIgMTAuNDggMiAxNkMyIDIxLjUyIDYuNDggMjYgMTYgMjZDMjYuNTIgMjYgMzIgMjEuNTIgMzIgMTZDMzIgMTAuNDggMjYuNTIgNiAxNiA2WiIgZmlsbD0iIzNhNTdlOCIgZmlsbC1vcGFjaXR5PSIwLjMiLz4KPHBhdGggZD0iTTEyIDEwQzEwLjkgMTAgMTAgMTAuOSAxMCAxMkMxMCAxMy4xIDEwLjkgMTQgMTIgMTRDMTMuMSAxNCAxNCAxMy4xIDE0IDEyQzE0IDEwLjkgMTMuMSAxMCAxMiAxMFoiIGZpbGw9IiNmZmZmZmYiLz4KPHBhdGggZD0iTTIwIDEwQzE4LjkgMTAgMTggMTAuOSAxOCAxMkMxOCAxMy4xIDE4LjkgMTQgMjAgMTRDMjEuMSAxNCAyMiAxMy4xIDIyIDEyQzIyIDEwLjkgMjEuMSAxMCAyMCAxMFoiIGZpbGw9IiNmZmZmZmYiLz4KPHBhdGggZD0iTTE2IDIyQzE0LjkgMjIgMTQgMjEuMSAxNCAyMEgxOEMxOCAyMS4xIDE3LjEgMjIgMTYgMjJaIiBmaWxsPSIjZmZmZmZmIi8+Cjwvc3ZnPgo=',
    new window.kakao.maps.Size(32, 32)
    )

  // 새 마커 생성
    robotMarker.value = new window.kakao.maps.Marker({
      position: position,
      map: map.value,
      image: markerImage
    })

    // 마커 클릭 시 정보창 표시
    const infowindow = new window.kakao.maps.InfoWindow({
      content: `
      <div style="padding: 16px; min-width: 200px; border-radius: 8px; background-color: #222738; color: #ffffff;">
        <h3 style="margin: 0 0 8px 0; color: #3a57e8; font-size: 16px;">로봇 ${locationData.id}</h3>
        <p style="margin: 4px 0; color: #b6bace; font-size: 14px;">위도: ${locationData.latitude}</p>
        <p style="margin: 4px 0; color: #b6bace; font-size: 14px;">경도: ${locationData.longitude}</p>
        <p style="margin: 4px 0; color: #b6bace; font-size: 14px;">업데이트: ${formatLastUpdated(locationData.timestamp)}</p>
        </div>
    `
    })

    window.kakao.maps.event.addListener(robotMarker.value, 'click', function() {
      infowindow.open(map.value, robotMarker.value)
    })

    // 지도 중심을 로봇 위치로 이동
    map.value.setCenter(position)
  }

// 위치 추적 시작 (SSE 기반)
const startLocationTracking = () => {
  if (settingsStore.settings.robotLocationTracking) {
    isLocationTracking.value = true
    console.log(`로봇 위치 추적 시작 (SSE)`)
    
    // 모든 로봇에 대한 위치 SSE 연결 시작
    startAllLocationConnections()
  }
}

// 위치 추적 중지
const stopLocationTracking = () => {
  // 모든 위치 SSE 연결 중지
  stopAllLocationConnections()
  
  isLocationTracking.value = false
  console.log('위치 추적 중지')
}

// 모든 로봇에 대한 위치 SSE 연결 시작
const startAllLocationConnections = () => {
  try {
    console.log('모든 로봇 위치 SSE 연결 시작...')
    
    // 기본 로봇 ID들 (1, 2, 3)
    const robotIds = [1, 2, 3]
    
    robotIds.forEach(robotId => {
      startRobotLocationConnection(robotId)
    })
    
  } catch (error) {
    console.error('로봇 위치 연결 시작 실패:', error)
  }
}

// 특정 로봇에 대한 위치 SSE 연결 시작
const startRobotLocationConnection = (robotId) => {
  try {
    console.log(`로봇 ${robotId} 위치 SSE 연결 시작...`)
    
    // 기존 연결이 있으면 닫기
    if (locationConnections.value.has(robotId)) {
      locationConnections.value.get(robotId).close()
    }
    
    // SSE 연결 생성
    const eventSource = new EventSource(`/api/v1/streaming/location/subscribe/${robotId}`)
    
    // 연결 성공
    eventSource.onopen = (event) => {
      console.log(`로봇 ${robotId} 위치 SSE 연결 성공`)
    }
    
    // robotLocation 이벤트 수신
    eventSource.addEventListener('robotLocation', (event) => {
      handleRobotLocation(event, robotId)
    })

    // robotStreamingImage 이벤트 수신 (위치 연결에서도 스트리밍 데이터 처리)
    eventSource.addEventListener('robotStreamingImage', (event) => {
      handleRobotStreamingImage(event, robotId)
    })

    // 일반 메시지 수신
    eventSource.onmessage = (event) => {
      console.log(`로봇 ${robotId} 위치 일반 메시지 수신:`, event.data)
    }
    
    // 에러 처리
    eventSource.onerror = (event) => {
      console.error(`로봇 ${robotId} 위치 SSE 연결 오류:`, event)
      
      // 자동 재연결 시도
      if (settingsStore.settings.autoReconnect && 
          (settingsStore.settings.maxReconnectAttempts === -1 || reconnectAttempts < settingsStore.settings.maxReconnectAttempts)) {
        reconnectAttempts++
        const maxAttempts = settingsStore.settings.maxReconnectAttempts === -1 ? '무제한' : settingsStore.settings.maxReconnectAttempts
        console.log(`로봇 ${robotId} 위치 재연결 시도 ${reconnectAttempts}/${maxAttempts}`)
        
        reconnectTimeout = setTimeout(() => {
          startRobotLocationConnection(robotId)
        }, 5000) // 5초 후 재연결
      } else {
        console.error(`로봇 ${robotId} 위치 최대 재연결 시도 횟수 초과`)
      }
    }
    
    // 연결 저장
    locationConnections.value.set(robotId, eventSource)
    
  } catch (error) {
    console.error(`로봇 ${robotId} 위치 SSE 연결 시작 실패:`, error)
  }
}

// robotLocation 이벤트 핸들러
const handleRobotLocation = (event, robotId) => {
  try {
    console.log(`로봇 ${robotId} 위치 데이터 수신:`, event.data)
    
    const locationData = JSON.parse(event.data)
    console.log(`로봇 ${robotId} 파싱된 위치 데이터:`, locationData)
    
    // 필수 필드 확인 (robotId 필드명 확인)
    if (locationData.latitude && locationData.longitude && (locationData.id || locationData.robotId)) {
      // robotId 필드명 통일
      const robotIdFromData = locationData.robotId || locationData.id
      console.log(`로봇 ${robotId} 데이터에서 추출된 robotId:`, robotIdFromData, `현재 선택된 로봇:`, selectedRobotId.value)
      
      // 현재 선택된 로봇이면 마커 업데이트
      if (robotIdFromData === selectedRobotId.value) {
        // 데이터 구조 통일
        const normalizedData = {
          id: robotIdFromData,
          latitude: locationData.latitude,
          longitude: locationData.longitude,
          timestamp: locationData.timestamp
        }
        
        robotLocation.value = normalizedData
        updateRobotMarker(normalizedData)
        console.log(`로봇 ${robotIdFromData} 위치 업데이트 완료: ${locationData.latitude}, ${locationData.longitude}`)
      } else {
        console.log(`로봇 ${robotIdFromData} 위치 데이터 수신됨 (현재 선택된 로봇 ${selectedRobotId.value}이 아님)`)
      }
    } else {
      console.warn(`로봇 ${robotId} 위치 데이터 형식 오류:`, locationData)
      console.warn(`필수 필드 확인 - latitude: ${locationData.latitude}, longitude: ${locationData.longitude}, id: ${locationData.id}, robotId: ${locationData.robotId}`)
    }
    
  } catch (error) {
    console.error(`로봇 ${robotId} 위치 데이터 처리 실패:`, error)
    console.error(`원본 데이터:`, event.data)
  }
}

// 모든 로봇 위치 SSE 연결 중지
const stopAllLocationConnections = () => {
  locationConnections.value.forEach((connection, robotId) => {
    connection.close()
    console.log(`로봇 ${robotId} 위치 SSE 연결 중지`)
  })
  locationConnections.value.clear()
  console.log('모든 로봇 위치 SSE 연결 중지')
}

// 모든 로봇에 대한 스트리밍 SSE 연결 시작
const startAllStreamingConnections = () => {
  try {
    console.log('모든 로봇 스트리밍 SSE 연결 시작...')
    loading.value = true
    
    // 기본 로봇 ID들 (1, 2, 3)
    const robotIds = [1, 2, 3]
    
    robotIds.forEach(robotId => {
      startRobotStreamingConnection(robotId)
    })
    
    loading.value = false
  } catch (error) {
    console.error('로봇 스트리밍 연결 시작 실패:', error)
    loading.value = false
  }
}

// 특정 로봇에 대한 스트리밍 SSE 연결 시작
const startRobotStreamingConnection = (robotId) => {
  try {
    console.log(`로봇 ${robotId} 스트리밍 SSE 연결 시작...`)
    
    // 기존 연결이 있으면 닫기
    if (streamingConnections.value.has(robotId)) {
      streamingConnections.value.get(robotId).close()
    }
    
    // SSE 연결 생성
    const eventSource = new EventSource(`/api/v1/streaming/subscribe/${robotId}`)
    
    // 연결 성공
    eventSource.onopen = (event) => {
      console.log(`로봇 ${robotId} 스트리밍 SSE 연결 성공`)
      addStreamingLog('success', `로봇 ${robotId} 스트리밍 연결 성공`)
    }
    
    // robotStreamingImage 이벤트 수신
    eventSource.addEventListener('robotStreamingImage', (event) => {
      handleRobotStreamingImage(event, robotId)
    })

    // robotLocation 이벤트 수신 (스트리밍 연결에서도 위치 데이터 처리)
    eventSource.addEventListener('robotLocation', (event) => {
      handleRobotLocation(event, robotId)
    })

    // 일반 메시지 수신
    eventSource.onmessage = (event) => {
      console.log(`로봇 ${robotId} 일반 메시지 수신:`, event.data)
      addStreamingLog('info', `로봇 ${robotId} 메시지: ${event.data}`)
    }
    
    // 에러 처리
    eventSource.onerror = (event) => {
      console.error(`로봇 ${robotId} 스트리밍 SSE 연결 오류:`, event)
      addStreamingLog('error', `로봇 ${robotId} 스트리밍 연결 오류`)
      
      // 자동 재연결 시도
      if (settingsStore.settings.autoReconnect && 
          (settingsStore.settings.maxReconnectAttempts === -1 || reconnectAttempts < settingsStore.settings.maxReconnectAttempts)) {
        reconnectAttempts++
        const maxAttempts = settingsStore.settings.maxReconnectAttempts === -1 ? '무제한' : settingsStore.settings.maxReconnectAttempts
        addStreamingLog('warning', `로봇 ${robotId} 재연결 시도 ${reconnectAttempts}/${maxAttempts}`)
        
        reconnectTimeout = setTimeout(() => {
          startRobotStreamingConnection(robotId)
        }, 5000) // 5초 후 재연결
      } else {
        addStreamingLog('error', `로봇 ${robotId} 최대 재연결 시도 횟수 초과`)
      }
    }
    
    // 연결 저장
    streamingConnections.value.set(robotId, eventSource)
    
  } catch (error) {
    console.error(`로봇 ${robotId} 스트리밍 SSE 연결 시작 실패:`, error)
    addStreamingLog('error', `로봇 ${robotId} 스트리밍 연결 시작 실패: ${error.message}`)
  }
}

const onRobotChange = (robotId) => {
  if (robotId) {
    console.log(`로봇 ${robotId} 선택됨`)
    addStreamingLog('info', `로봇 ${robotId} 선택됨`)
    
    // 저장된 스트리밍 데이터에서 해당 로봇의 이미지 가져오기
    const robotData = streamingData.value.get(robotId)
    if (robotData && robotData.image) {
      currentStreamingImage.value = robotData.image
      imageTimestamp.value = robotData.timestamp
      addStreamingLog('success', `로봇 ${robotId} 스트리밍 이미지 로드됨`)
    } else {
      // 데이터가 없으면 이미지 초기화
      if (currentStreamingImage.value && currentStreamingImage.value.startsWith('blob:')) {
        URL.revokeObjectURL(currentStreamingImage.value)
      }
      currentStreamingImage.value = null
      imageTimestamp.value = null
      addStreamingLog('info', `로봇 ${robotId} 스트리밍 데이터 없음`)
    }
  }
}

const refreshStreamingConnections = () => {
  // 모든 로봇 스트리밍 SSE 연결 재시작
  stopAllStreamingConnections()
  startAllStreamingConnections()
  
  // 위치 SSE 연결도 재시작
  stopAllLocationConnections()
  startAllLocationConnections()
}

// 모든 로봇 스트리밍 SSE 연결 중지
const stopAllStreamingConnections = () => {
  streamingConnections.value.forEach((connection, robotId) => {
    connection.close()
    console.log(`로봇 ${robotId} 스트리밍 SSE 연결 중지`)
  })
  streamingConnections.value.clear()
  streamingData.value.clear()
  isStreamingConnected.value = false
  console.log('모든 로봇 스트리밍 SSE 연결 중지')
}

// 스트리밍 관련 메서드들

const startStreaming = async () => {
  try {
    addStreamingLog('info', '스트리밍 시작 시도...')
    
    // 기존 연결이 있으면 닫기
    if (currentStreamingEventSource) {
      currentStreamingEventSource.close()
    }

    // 선택된 로봇의 스트리밍 연결 활성화
    const robotId = selectedRobotId.value
    const connection = streamingConnections.value.get(robotId)
    
    if (connection) {
      currentStreamingEventSource = connection
      isStreamingConnected.value = true
      addStreamingLog('success', `로봇 ${robotId} 스트리밍 시작`)
      console.log(`로봇 ${robotId} 스트리밍 시작`)
      updateStreamingLastUpdate()
    } else {
      addStreamingLog('error', `로봇 ${robotId} 스트리밍 연결을 찾을 수 없음`)
    }

  } catch (error) {
    addStreamingLog('error', `스트리밍 시작 실패: ${error.message}`)
  }
}

const stopStreaming = () => {
  if (currentStreamingEventSource) {
    currentStreamingEventSource = null
  }
  
  isStreamingConnected.value = false
  addStreamingLog('info', '스트리밍 중지됨')
}

const handleRobotStreamingImage = (event, robotId) => {
  try {
    let imageUrl = null
    console.log(`로봇 ${robotId} 스트리밍 이미지 데이터 수신:`, event.data.substring(0, 100) + '...')

    if (event.data.startsWith('image/jpg;base64,') || event.data.startsWith('image/jpeg;base64,')) {
      // Base64 → Blob 변환 (MIME 타입 포함)
      const base64Data = event.data.replace(/^image\/[^;]+;base64,/, '')
      const byteCharacters = atob(base64Data)
      const byteArray = Uint8Array.from(byteCharacters, c => c.charCodeAt(0))
      const blob = new Blob([byteArray], { type: 'image/jpeg' })
      imageUrl = URL.createObjectURL(blob)
    } else if (event.data.startsWith('http')) {
      // 이미지 URL 그대로 오는 경우
      imageUrl = event.data
    } else if (event.data.startsWith('/9j/') || event.data.startsWith('iVBORw0KGgo')) {
      // 순수 Base64 데이터 (MIME 타입 없음) - JPEG 또는 PNG
      try {
        const byteCharacters = atob(event.data)
        const byteArray = Uint8Array.from(byteCharacters, c => c.charCodeAt(0))
        // JPEG 시그니처 확인 (/9j/로 시작)
        const isJPEG = event.data.startsWith('/9j/')
        const blob = new Blob([byteArray], { type: isJPEG ? 'image/jpeg' : 'image/png' })
        imageUrl = URL.createObjectURL(blob)
      } catch (e) {
        addStreamingLog('error', `Base64 디코딩 실패: ${e.message}`)
      }
    } else {
      // JSON 포맷 처리
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'image' && data.image) {
          const byteCharacters = atob(data.image)
          const byteArray = Uint8Array.from(byteCharacters, c => c.charCodeAt(0))
          const blob = new Blob([byteArray], { type: 'image/jpeg' })
          imageUrl = URL.createObjectURL(blob)
        }
      } catch (e) {
        addStreamingLog('warning', '이미지 포맷이 아님')
      }
    }

    // 이미지 설정
    if (imageUrl) {
      // 이전 URL 해제
      if (currentStreamingImage.value && currentStreamingImage.value.startsWith('blob:')) {
        URL.revokeObjectURL(currentStreamingImage.value)
      }
      
      // 현재 선택된 로봇이면 화면에 표시
      if (robotId === selectedRobotId.value) {
        currentStreamingImage.value = imageUrl
        imageTimestamp.value = new Date()
      }
      
      // 로봇별 데이터 저장
      streamingData.value.set(robotId, {
        image: imageUrl,
        timestamp: new Date()
      })
      
      addStreamingLog('success', `로봇 ${robotId} 스트리밍 이미지 갱신 완료`)
      console.log(`로봇 ${robotId} 스트리밍 이미지 처리 완료`)
    } else {
      addStreamingLog('warning', `로봇 ${robotId} 이미지 URL 생성 실패`)
    }

  } catch (error) {
    addStreamingLog('error', `이미지 처리 실패: ${error.message}`)
    console.error(`로봇 ${robotId} 이미지 처리 오류:`, error)
  }

  updateStreamingLastUpdate()
}

const clearStreamingData = () => {
  // 이미지 URL 해제
  if (currentStreamingImage.value) {
    URL.revokeObjectURL(currentStreamingImage.value)
    currentStreamingImage.value = null
    imageTimestamp.value = null
  }
  
  // 로그 지우기
  streamingLogs.value = []
  
  addStreamingLog('info', '스트리밍 데이터 지워짐')
}

const addStreamingLog = (type, message) => {
  const log = {
    type,
    message,
    timestamp: new Date()
  }
  
  streamingLogs.value.unshift(log)
  
  // 로그 수 제한 (최대 50개)
  if (streamingLogs.value.length > 50) {
    streamingLogs.value = streamingLogs.value.slice(0, 50)
  }
}

const updateStreamingLastUpdate = () => {
  streamingLastUpdate.value = new Date().toLocaleTimeString('ko-KR')
}

const formatTime = (timestamp) => {
  if (!timestamp) return ''
  return timestamp.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    fractionalSecondDigits: 3
  })
}

const formatLastUpdated = (dateString) => {
  if (!dateString) return '정보 없음'
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / (1000 * 60))
  
  if (diffMins < 1) return '방금 전'
  if (diffMins < 60) return `${diffMins}분 전`
  if (diffMins < 1440) return `${Math.floor(diffMins / 60)}시간 전`
  return date.toLocaleDateString('ko-KR')
}

  // 카카오맵 초기화
const initKakaoMap = () => {
  if (!settingsStore.settings.autoLoadKakaoMap) {
    console.log('카카오맵 자동 로드가 비활성화되어 있습니다.')
    return
  }
  
  if (window.kakao && window.kakao.maps) {
    const container = document.getElementById('map')
    const options = {
      center: new window.kakao.maps.LatLng(37.5565, 126.972), // 서울 시청 근처
      level: 3
    }
    
    map.value = new window.kakao.maps.Map(container, options)
    console.log('카카오맵 초기화 완료')
  }
}

  // 카카오맵 스크립트 로드
  const loadKakaoMapScript = () => {
    const script = document.createElement('script')
    script.src = `//dapi.kakao.com/v2/maps/sdk.js?appkey=da17381f8255309ebdec1286b22aa97f&autoload=false`
    script.onload = () => {
      window.kakao.maps.load(() => {
        initKakaoMap()
      })
    }
    document.head.appendChild(script)
  }

  // 설정 변경 감지
watch(() => settingsStore.settings.robotLocationTracking, (newValue) => {
  if (newValue) {
    startLocationTracking()
  } else {
    stopLocationTracking()
  }
})

watch(() => settingsStore.settings.autoLoadKakaoMap, (newValue) => {
  if (newValue && !map.value) {
    loadKakaoMapScript()
  }
})

watch(() => settingsStore.settings.autoStreaming, (newValue) => {
  if (newValue) {
    startAllStreamingConnections()
  } else {
    stopAllStreamingConnections()
  }
})

// Lifecycle
onMounted(() => {
  if (settingsStore.settings.autoLoadKakaoMap) {
    loadKakaoMapScript()
  }
  if (settingsStore.settings.autoStreaming) {
    startAllStreamingConnections()
  }
  if (settingsStore.settings.robotLocationTracking) {
    startLocationTracking()
  }
})

onUnmounted(() => {
  stopLocationTracking()
  stopAllStreamingConnections()
  stopStreaming()
  
  // 이미지 URL 해제
  if (currentStreamingImage.value) {
    URL.revokeObjectURL(currentStreamingImage.value)
  }
  
  // 재연결 타임아웃 정리
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout)
  }
})
  </script>
  
  <style scoped>
  .robot-position-page {
    padding-top: 20px;
    height: 100%;
    background-color: #081028;
    color: #ffffff;
    display: flex;
    flex-direction: column;
  }
  
  /* 헤더 */
  .page-header {
    margin-bottom: 20px;
  }
  
  .page-title {
    font-size: 24px;
    font-weight: bold;
    margin: 0;
    color: #ffffff;
  }
  
  /* 지도와 스트리밍 카드 컨테이너 */
  .map-streaming-container {
    display: flex;
    gap: 20px;
    align-items: stretch;
    margin-bottom: 20px;
    height: calc(100vh - 120px);
    min-height: 600px;
  }
  
  /* 지도 컨테이너 */
  .map-container {
    flex: 2;
    background-color: #1a1f2e;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid #2a2f3e;
  }

  /* 스트리밍 카드 컨테이너 */
  .streaming-card-container {
    flex: 1;
    min-width: 350px;
    max-width: 500px;
  }

  /* 스트리밍 카드 */
  .streaming-card {
    background-color: #1a1f2e !important;
    border: 1px solid #2a2f3e !important;
    border-radius: 12px !important;
    height: 100% !important;
    display: flex !important;
    flex-direction: column !important;
  }

  .card-header {
    background-color: #222738 !important;
    border-bottom: 1px solid #2a2f3e !important;
    padding: 16px 20px !important;
  }

  .card-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: bold;
    color: #ffffff;
  }

  .card-content {
    padding: 20px !important;
    background-color: #1a1f2e !important;
    flex: 1 !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 16px !important;
  }

  /* 로봇 선택기 */
  .robot-selector {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .robot-select {
    flex: 1;
  }

  .refresh-btn {
    min-width: 40px !important;
    height: 40px !important;
  }

  /* 연결 상태 */
  .connection-status {
    display: flex;
    justify-content: center;
  }

  .status-chips {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: center;
  }

  .status-chip {
    margin: 2px;
  }

  /* 스트리밍 컨트롤 */
  .streaming-controls {
    display: flex;
    gap: 8px;
    justify-content: center;
  }

  .control-btn {
    flex: 1;
  }

  /* 스트리밍 디스플레이 */
  .streaming-display {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 300px;
  }

  .image-container {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background-color: #222738;
    border-radius: 8px;
    overflow: hidden;
  }

  .streaming-image {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }

  .image-info {
    padding: 8px;
    background-color: rgba(0, 0, 0, 0.7);
    color: #ffffff;
    font-size: 12px;
    width: 100%;
    text-align: center;
  }

  .no-image {
    flex: 1;
    display: flex;
      flex-direction: column;
    align-items: center;
    justify-content: center;
    background-color: #222738;
    border-radius: 8px;
    color: #8a92a6;
    text-align: center;
  }

  .no-image p {
    margin: 8px 0;
    font-size: 14px;
  }

  /* 마지막 업데이트 */
  .last-update {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    color: #8a92a6;
  }

  .update-label {
    font-weight: 500;
  }

  .update-time {
    color: #3a57e8;
  }

  /* 카카오맵 */
  .kakao-map {
      width: 100%;
    height: 100%;
  }

  /* 반응형 디자인 */
  @media (max-width: 768px) {
    .map-streaming-container {
      flex-direction: column;
      height: auto;
    }

    .streaming-card-container {
      min-width: auto;
      max-width: none;
    }
  }

  @media (max-width: 480px) {
    .robot-selector {
      flex-direction: column;
    }

    .streaming-controls {
      flex-direction: column;
     }
  }
  </style>