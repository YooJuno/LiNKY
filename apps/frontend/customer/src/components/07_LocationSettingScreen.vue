<template>
  <div class="location-setting-container">
    <!-- 헤더 섹션 -->
    <div class="header-section">
      <h1 class="title">
        <span class="highlight">LiNKY</span>를 만날 위치를 설정하세요
      </h1>
      <p class="subtitle">핀 위치를 조정해주세요</p>
    </div>

    <!-- 지도 섹션 -->
    <div class="map-section">
      <div id="map" class="map-container"></div>
    </div>

         <!-- 주소 섹션 -->
     <div class="address-section">
       <div class="address-box">
         <div class="address-text">{{ currentAddress }}</div>
       </div>
       
       <button class="confirm-button" @click="confirmLocation">
         이 위치로 주소 설정
       </button>
     </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { api, setOrderLocation, getStreamingUrl } from '../config/api'

const appStore = useAppStore()
const { 
  goToDeliveryTracking, 
  parseUrlParameters, 
  orderCode, 
  robotId, 
  orderId, 
  sectionNum, 
  capturedImage, 
  deliveryLocation, 
  deliveryAddress, 
  robotPosition, 
  isUnifiedSSEConnected,
  startUnifiedSSE,
  stopUnifiedSSE
} = appStore

// useAppStore에서 저장된 값 사용
console.log('LocationSetting useAppStore 값:', {
  orderCode: appStore.orderCode,
  robotId: appStore.robotId,
  orderId: appStore.orderId,
  sectionNum: appStore.sectionNum
})

const currentLocation = ref(null)
const currentAddress = ref('현재 위치를 가져오는 중...')
const map = ref(null)
const marker = ref(null)
const customOverlay = ref(null)
const capturedFaceImage = ref('') // 촬영된 얼굴 이미지

// SSE 연결 관련
const robotMarker = ref(null) // 로봇 마커
const eventSource = ref(null) // SSE 연결 관리

// URL에서 파라미터 가져오기
const getOrderId = () => {
  // orderId가 없으면 에러
  if (!appStore.orderId) {
    console.error('orderId가 useAppStore에 없습니다')
    throw new Error('orderId가 useAppStore에 없습니다')
  }
  
  return appStore.orderId
}

// 로봇 위치 정보 SSE 연결 시작
const startRobotLocationTracking = () => {
  console.log('🚀 startRobotLocationTracking 함수 시작')
  console.log('🔍 robotId 확인:', appStore.robotId)
  console.log('🔍 robotId 타입:', typeof appStore.robotId)
  
  if (!appStore.robotId || appStore.robotId === '') {
    console.warn('❌ robotId가 없어서 로봇 위치 추적을 시작할 수 없습니다.')
    console.warn('❌ robotId:', appStore.robotId)
    return
  }
  
  // robotId를 숫자로 변환 (백엔드에서 int 요구)
  const robotId = parseInt(appStore.robotId)
  if (isNaN(robotId)) {
    console.error('❌ robotId를 숫자로 변환할 수 없습니다:', appStore.robotId)
    return
  }
  
  try {
    console.log('🚀 로봇 위치 추적 SSE 연결 시작...')
    console.log('📍 변환된 robotId:', robotId)
    console.log('📍 robotId 타입:', typeof robotId)
    
    // getStreamingUrl 함수를 사용하여 SSE URL 생성
    const sseUrl = getStreamingUrl(robotId)
    console.log('🔍 SSE 연결 URL 구성 과정:')
    console.log('  - API_ENDPOINTS.STREAMING:', '/v1/streaming/subscribe')
    console.log('  - robotId:', robotId)
    console.log('  - getStreamingUrl(robotId):', sseUrl)
    console.log('  - 최종 URL:', sseUrl)
    console.log('  - URL 타입:', typeof sseUrl)
    
    // 직접 EventSource 생성 (appStore.startUnifiedSSE 대신)
    console.log('🎯 EventSource 생성 시작...')
    eventSource.value = new EventSource(sseUrl)
    console.log('✅ EventSource 객체 생성 완료:', !!eventSource.value)
    
    // 연결 성공
    eventSource.value.onopen = () => {
      console.log('🎉 SSE 연결 성공!')
      console.log('✅ EventSource URL:', eventSource.value.url)
      console.log('✅ EventSource readyState:', eventSource.value.readyState)
      console.log('✅ 연결된 URL:', eventSource.value.url)
    }
    
    // 위치 정보 수신
    eventSource.value.addEventListener('robotLocation', (event) => {
      try {
        const data = JSON.parse(event.data)
        console.log('📍 SSE에서 위치 정보 수신:', data)
        
        if (data.latitude && data.longitude) {
          appStore.robotPosition = {
            latitude: data.latitude,
            longitude: data.longitude
          }
          console.log('✅ 로봇 위치 업데이트됨:', appStore.robotPosition)
        }
      } catch (err) {
        console.error('❌ 위치 정보 파싱 실패:', err)
      }
    })
    
    // 스트리밍 이미지 수신
    eventSource.value.addEventListener('robotStreamingImage', (event) => {
      console.log('🖼️ SSE에서 스트리밍 이미지 수신:', event.data)
      console.log('📥 받은 데이터 타입:', typeof event.data)
      console.log('📥 받은 데이터 길이:', event.data.length)
    })
    
    // 연결 에러
    eventSource.value.onerror = (error) => {
      console.error('❌ SSE 연결 에러 발생!')
      console.error('❌ 에러 타입:', error.type)
      console.error('❌ 에러 상세:', error)
      console.error('❌ EventSource readyState:', eventSource.value?.readyState)
      console.error('❌ EventSource URL:', eventSource.value?.url)
    }
    
    console.log('✅ SSE 연결 설정 완료')
    console.log('🎯 이제 백엔드에서 데이터를 보내면 수신됩니다!')
    console.log('🚀 SSE 연결 설정 완료 - 커밋 준비 완료!')
    
  } catch (err) {
    console.error('💥 로봇 위치 추적 시작 실패!')
    console.error('❌ 에러 메시지:', err.message)
    console.error('❌ 에러 상세:', err)
    console.error('❌ 에러 스택:', err.stack)
  }
}

// 지도에 로봇 마커 업데이트
const updateRobotMarkerOnMap = () => {
  if (!map.value || !appStore.robotPosition.latitude || !appStore.robotPosition.longitude) {
    return
  }
  
  try {
    const newPosition = new window.kakao.maps.LatLng(
      appStore.robotPosition.latitude, 
      appStore.robotPosition.longitude
    )
    
    // 기존 로봇 마커가 있으면 제거
    if (robotMarker.value) {
      robotMarker.value.setMap(null)
    }
    
    // 새 로봇 마커 생성
    robotMarker.value = new window.kakao.maps.Marker({
      position: newPosition,
      map: map.value,
      title: 'LiNKY 로봇',
      image: new window.kakao.maps.MarkerImage(
        'https://via.placeholder.com/40x40/7C3AED/FFFFFF?text=🤖',
        new window.kakao.maps.Size(40, 40)
      )
    })
    
    console.log('✅ 로봇 마커 업데이트 완료:', appStore.robotPosition)
    
  } catch (error) {
    console.error('❌ 로봇 마커 업데이트 실패:', error)
  }
}

// SSE 연결 중지
const stopRobotLocationTracking = () => {
  // 통합 SSE 중지
  appStore.stopUnifiedSSE()
  
  if (robotMarker.value) {
    robotMarker.value.setMap(null)
    robotMarker.value = null
  }
  
  console.log('📍 로봇 위치 추적 중지됨')
}

const confirmLocation = async () => {
  console.log('위치 설정 완료')
  console.log('현재 위치:', currentLocation.value)
  console.log('현재 주소:', currentAddress.value) 
  
  // useAppStore에 위치 정보 저장
  appStore.deliveryLocation = currentLocation.value
  appStore.deliveryAddress = currentAddress.value
  
  console.log('useAppStore에 저장된 위치:', appStore.deliveryLocation)
  console.log('useAppStore에 저장된 주소:', appStore.deliveryAddress)
  
  // 위치 동의 버튼 클릭 시 로봇 위치 추적 SSE 시작
  console.log('🚀 위치 동의 버튼 클릭, 로봇 위치 추적 SSE 시작')
  console.log('🔍 startRobotLocationTracking 호출 전 robotId:', appStore.robotId)
  console.log('🔍 robotId 타입:', typeof appStore.robotId)
  
  // startRobotLocationTracking()만 호출 (startUnifiedSSE 중복 호출 제거)
  startRobotLocationTracking()
  
  console.log('🔍 startRobotLocationTracking 호출 후 통합 SSE 상태:', appStore.isUnifiedSSEConnected)
  console.log('🔍 useAppStore robotPosition:', appStore.robotPosition)
  
  // 통합 SSE 연결 상태 확인
  if (appStore.isUnifiedSSEConnected) {
    console.log('✅ 통합 SSE 연결 성공!')
  } else {
    console.log('📍 통합 SSE 연결 대기 중...')
  }
  
  // 즉시 다음 화면으로 이동 (백엔드 전송 기다리지 않음)
  console.log('즉시 배송진행 화면으로 이동')
  
  // ❌ 중복 호출 제거 - startRobotLocationTracking()에서 이미 처리됨
  
  goToDeliveryTracking()
  
  // 백그라운드로 위치 정보 전송 (백그라운드에서)
  const currentOrderId = getOrderId() // useAppStore에서 가져온 주문번호
  const currentRobotId = appStore.robotId // useAppStore에서 가져온 로봇 ID
  
  // 필수 파라미터 검증
  if (!currentRobotId) {
    console.error('로봇 ID가 useAppStore에 없습니다')
    return
  }
  
  console.log('백그라운드에서 주문번호:', currentOrderId)
  console.log('백그라운드에서 로봇 ID:', currentRobotId)
  
  // 백엔드 API 스펙에 맞는 정확한 요청 데이터
  const requestData = {
    orderId: parseInt(currentOrderId), // ✅ orderId 추가 (백엔드에서 요구)
    robotId: parseInt(currentRobotId), // 숫자 타입
    customerLatitude: currentLocation.value.latitude,
    customerLongitude: currentLocation.value.longitude
  }
  
  console.log('🔍 백그라운드 위치 정보 전송 요청 데이터:', requestData)
  console.log('🔍 orderId 타입:', typeof currentOrderId, '값:', currentOrderId)
  console.log('🔍 robotId 타입:', typeof requestData.robotId, '값:', requestData.robotId)
  console.log('🔍 위도 타입:', typeof requestData.customerLatitude, '값:', requestData.customerLatitude)
  console.log('🔍 경도 타입:', typeof requestData.customerLongitude, '값:', requestData.customerLongitude)
  
  try {
    // 백엔드 API 스펙에 맞는 정확한 형태로 요청
    console.log('🎯 백엔드 API 스펙에 맞는 요청 전송:', requestData)
    const result = await setOrderLocation(currentOrderId, requestData)
    console.log('✅ 백그라운드 위치 정보 전송 성공:', result.data)
    
  } catch (error) {
    console.error('❌ 위치 정보 전송 실패:', error.message)
    
    // 에러 응답 상세 로깅
    if (error.response) {
      console.error('❌ 에러 응답 상태:', error.response.status)
      console.error('❌ 에러 응답 데이터:', error.response.data)
    } else if (error.request) {
      console.error('❌ 요청은 보냈지만 응답을 받지 못함:', error.request)
    } else {
      console.error('❌ 요청 설정 중 에러:', error.message)
    }
  }
}

const getCurrentLocation = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation이 지원되지 않습니다'))
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        console.log('현재 위치:', latitude, longitude)
        resolve({ latitude, longitude })
      },
      (error) => {
        console.error('위치 가져오기 실패:', error)
        reject(error)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      }
    )
  })
}

const getAddressFromCoords = async (latitude, longitude) => {
  try {
    // 카카오맵 API를 사용해서 좌표를 주소로 변환
    if (window.kakao && window.kakao.maps) {
      const geocoder = new window.kakao.maps.services.Geocoder()
      
      return new Promise((resolve, reject) => {
        geocoder.coord2Address(longitude, latitude, (result, status) => {
          if (status === window.kakao.maps.services.Status.OK) {
            const address = result[0].address.address_name
            console.log('주소 변환 성공:', address)
            resolve(address)
          } else {
            console.error('주소 변환 실패:', status)
            reject(new Error('주소 변환에 실패했습니다'))
          }
        })
      })
    } else {
      // 카카오맵 API가 없으면 좌표만 반환
      return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
    }
  } catch (error) {
    console.error('주소 변환 오류:', error)
    return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
  }
}

const updateLocationAndAddress = async (latitude, longitude) => {
  try {
    // 위치 업데이트
    currentLocation.value = { latitude, longitude }
    
    // 주소 업데이트
    const address = await getAddressFromCoords(latitude, longitude)
    currentAddress.value = address
    
    console.log('위치 및 주소 업데이트 완료:', { latitude, longitude }, address)
  } catch (error) {
    console.error('위치 및 주소 업데이트 실패:', error)
    currentAddress.value = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
  }
}

const updateCustomMarker = (position) => {
  if (!customOverlay.value) return
  
  console.log('updateCustomMarker 호출됨')
  console.log('현재 capturedFaceImage:', capturedFaceImage.value ? '있음' : '없음')
  
  // 얼굴 이미지와 내 위치 텍스트 업데이트
  const faceContent = `
    <div style="position: relative;">
      <div style="
        position: absolute;
        top: 8px;
        left: 50%;
        transform: translateX(-50%);
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        overflow: hidden;
        background: #7C3AED;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1;
      ">
        ${capturedFaceImage.value ? 
          `<img src="${capturedFaceImage.value}" alt="얼굴" style="width: 100%; height: 100%; object-fit: cover;" />` : 
          '<span style="font-size: 16px; color: white;">👤</span>'
        }
      </div>
                          <!-- 내 위치 텍스트 -->
      <div style="
        position: absolute;
        top: 48px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 4px 8px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
        z-index: 3;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
      ">
                              내 위치
      </div>
    </div>
  `
  
  customOverlay.value.setContent(faceContent)
  customOverlay.value.setPosition(position)
}

// 얼굴 이미지가 변경될 때 마커 업데이트
watch(() => appStore.capturedImage, (newImage) => {
  console.log('capturedImage 변경 감지:', newImage ? '있음' : '없음')
  if (newImage) {
    capturedFaceImage.value = newImage
    console.log('얼굴 이미지 업데이트 완료:', newImage ? '있음' : '없음')
    // 현재 마커 위치에서 업데이트
    if (customOverlay.value) {
      const position = customOverlay.value.getPosition()
      updateCustomMarker(position)
    } else {
      console.log('customOverlay가 아직 생성되지 않음')
    }
  }
}, { immediate: true })

onMounted(async () => {
  // URL 파라미터 파싱 및 useAppStore에 저장
  console.log('LocationSetting onMounted - URL 파라미터 파싱 시작')
  const parsedParams = parseUrlParameters()
  console.log('LocationSetting onMounted - 파싱된 파라미터:', parsedParams)
  
  // URL 파라미터 확인
  console.log('LocationSetting onMounted - 현재 URL:', window.location.href)
  console.log('LocationSetting onMounted - 검색 파라미터:', window.location.search)
  console.log('LocationSetting onMounted - useAppStore 값:', { 
    orderCode: appStore.orderCode, 
    robotId: appStore.robotId, 
    orderId: appStore.orderId, 
    sectionNum: appStore.sectionNum 
  })
  
  // 얼굴 이미지 초기화
  console.log('LocationSettingScreen 마운트됨')
  console.log('useAppStore capturedImage:', appStore.capturedImage ? '있음' : '없음')
  
  if (appStore.capturedImage) {
    capturedFaceImage.value = appStore.capturedImage
    console.log('초기 얼굴 이미지 설정 완료:', appStore.capturedImage ? '있음' : '없음')
  }
  
  console.log('최종 capturedFaceImage:', capturedFaceImage.value ? '있음' : '없음')
  
  // 현재 위치 가져오기
  try {
    console.log('현재 위치 가져오기 시작...')
    const location = await getCurrentLocation()
    currentLocation.value = location
    
    // 주소 변환
    const address = await getAddressFromCoords(location.latitude, location.longitude)
    currentAddress.value = address
    
    console.log('현재 위치 및 주소 설정 완료:', location, address)
  } catch (error) {
    console.error('현재 위치 가져오기 실패:', error)
    // 기본값으로 서울 시청 설정
    currentLocation.value = { latitude: 37.5665, longitude: 126.9780 }
    currentAddress.value = '종로구 동슬1길 4'
  }

  // 카카오맵 초기화 (모바일 대응)
  const initMap = () => {
    if (window.kakao && window.kakao.maps) {
      const container = document.getElementById('map')
      if (!container) return
      
      // 현재 위치 또는 기본 위치 사용
      const lat = currentLocation.value?.latitude || 37.5665
      const lng = currentLocation.value?.longitude || 126.9780
      
      const options = {
        center: new window.kakao.maps.LatLng(lat, lng),
        level: 3
      }
      
      try {
        const mapInstance = new window.kakao.maps.Map(container, options)
        map.value = mapInstance
        
        // 드래그 가능한 마커 추가
        const markerPosition = new window.kakao.maps.LatLng(lat, lng)
          
          // 커스텀 마커 HTML 생성 (핀 이미지 + 실제 얼굴 이미지 + LiNKY 텍스트)
          console.log('지도 초기화 시 capturedFaceImage:', capturedFaceImage.value ? '있음' : '없음')
          const markerContent = `
            <div style="position: relative; display: inline-block; cursor: grab; user-select: none;" 
                 onmousedown="this.style.cursor='grabbing'" 
                 onmouseup="this.style.cursor='grab'"
                 onmouseleave="this.style.cursor='grab'">
              <div style="
                width: 40px;
                height: 40px;
                position: relative;
                z-index: 2;
                filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
                             ">
                 <img src="${window.location.origin}/customer/image/pin.png" alt="핀" style="width: 100%; height: 100%; object-fit: contain;" />
               </div>
              <div style="
                position: absolute;
                top: 35px;
                left: 50%;
                transform: translateX(-50%);
                width: 32px;
                height: 32px;
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
                overflow: hidden;
                background: #7C3AED;
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 1;
              ">
                ${capturedFaceImage.value ? 
                  `<img src="${capturedFaceImage.value}" alt="얼굴" style="width: 100%; height: 100%; object-fit: cover;" />` : 
                  '<span style="font-size: 16px; color: white;">👤</span>'
                }
              </div>
                             <!-- 만날 위치 텍스트 -->
               <div style="
                 position: absolute;
                 top: 75px;
                 left: 50%;
                 transform: translateX(-50%);
                 background: rgba(0, 0, 0, 0.8);
                 color: white;
                 padding: 4px 8px;
                 border-radius: 6px;
                 font-size: 12px;
                 font-weight: 600;
                 white-space: nowrap;
                 z-index: 3;
                 box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
               ">
                 만날 위치
               </div>
            </div>
          `
          
                    // 드래그 가능한 마커 생성 (커스텀 이미지 사용)
          const markerInstance = new window.kakao.maps.Marker({
            position: markerPosition,
            draggable: true,
            map: mapInstance,
            image: new window.kakao.maps.MarkerImage(
              `${window.location.origin}/customer/image/pin.png`,
              new window.kakao.maps.Size(40, 40)
            )
          })
          
          marker.value = markerInstance
          
          // 마커 드래그 이벤트 리스너
          window.kakao.maps.event.addListener(markerInstance, 'dragend', function() {
            const position = markerInstance.getPosition()
            const lat = position.getLat()
            const lng = position.getLng()
            
            console.log('마커 드래그 완료:', lat, lng)
            overlayInstance.setPosition(position)
            updateLocationAndAddress(lat, lng)
          })
          
                                                                                       // 커스텀 오버레이로 얼굴 이미지와 내 위치 텍스트 표시
             console.log('커스텀 오버레이 생성 시 capturedFaceImage:', capturedFaceImage.value ? '있음' : '없음')
             const overlayInstance = new window.kakao.maps.CustomOverlay({
               position: markerPosition,
               content: `
                 <div style="position: relative;">
                   <div style="
                     position: absolute;
                     top: 8px;
                     left: 50%;
                     transform: translateX(-50%);
                     width: 32px;
                     height: 32px;
                     border-radius: 50%;
                     border: 3px solid white;
                     box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
                     overflow: hidden;
                     background: #7C3AED;
                     display: flex;
                     align-items: center;
                     justify-content: center;
                     z-index: 1;
                   ">
                     ${capturedFaceImage.value ? 
                       `<img src="${capturedFaceImage.value}" alt="얼굴" style="width: 100%; height: 100%; object-fit: cover;" />` : 
                       '<span style="font-size: 16px; color: white;">👤</span>'
                     }
                   </div>
                   <!-- 내 위치 텍스트 -->
                   <div style="
                     position: absolute;
                     top: 48px;
                     left: 50%;
                     transform: translateX(-50%);
                     background: rgba(0, 0, 0, 0.8);
                     color: white;
                     padding: 4px 8px;
                     border-radius: 6px;
                     font-size: 12px;
                     font-weight: 600;
                     white-space: nowrap;
                     z-index: 3;
                     box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
                   ">
                     내 위치
                   </div>
                 </div>
               `,
               map: mapInstance,
               yAnchor: 0
             })
          
          customOverlay.value = overlayInstance
          
          // 지도 초기화 후 얼굴 이미지 다시 설정
          if (capturedFaceImage.value) {
            console.log('지도 초기화 후 얼굴 이미지 재설정')
            setTimeout(() => {
              const position = overlayInstance.getPosition()
              updateCustomMarker(position)
            }, 100)
          }
         
                   // 지도 클릭 이벤트 리스너 (마커를 클릭한 위치로 이동)
          window.kakao.maps.event.addListener(mapInstance, 'click', function(mouseEvent) {
            const position = mouseEvent.latLng
            const lat = position.getLat()
            const lng = position.getLng()
            
            console.log('지도 클릭:', lat, lng)
            markerInstance.setPosition(position)
            overlayInstance.setPosition(position)
            updateLocationAndAddress(lat, lng)
          })
          

         
         // 지도 로드 완료 후 컨테이너 스타일 조정
         setTimeout(() => {
           container.style.background = 'transparent'
         }, 100)
         
         // 지도 초기화 완료 (SSE는 위치 동의 버튼 클릭 시 시작)
         console.log('🎯 지도 초기화 완료')
        
      } catch (error) {
        console.error('카카오맵 초기화 실패:', error)
        // 폴백: 지도 대신 플레이스홀더 표시
        container.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #666; font-size: 16px;">지도를 불러오는 중...</div>'
      }
    } else {
      console.log('카카오맵 API가 로드되지 않았습니다.')
      // API가 로드되지 않은 경우 폴백
      const container = document.getElementById('map')
      if (container) {
        container.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #666; font-size: 16px;">지도를 불러오는 중...</div>'
      }
    }
  }

  // 즉시 시도
  initMap()
  
  // 약간의 지연 후 다시 시도 (모바일에서 API 로딩이 늦을 수 있음)
  setTimeout(initMap, 1000)
  
  // 추가 지연 시도
  setTimeout(initMap, 3000)
  
  // 카카오맵 API 로드 완료 이벤트 리스너
  window.addEventListener('kakao-maps-loaded', initMap)
  
  // 페이지 포커스 시 다시 시도 (모바일에서 백그라운드에서 포그라운드로 올 때)
  window.addEventListener('focus', () => {
    setTimeout(initMap, 500)
  })
})

// 컴포넌트 언마운트 시 정리
onUnmounted(() => {
  // 08에서 계속 위치를 받아야 하므로 여기서는 SSE를 끊지 않는다.
  console.log('📍 LocationSettingScreen 언마운트, SSE 연결 유지 (08에서 계속 사용)')
  
  // 이벤트 리스너 제거 (익명 함수는 제거할 수 없으므로 주석 처리)
  // window.removeEventListener('kakao-maps-loaded', initMap)
  // window.removeEventListener('focus', () => {
  //   setTimeout(initMap, 500)
  // })
})
</script>

<style scoped>
.location-setting-container {
  width: 100%;
  height: 100vh;
  height: 100dvh; /* Dynamic viewport height for mobile */
  background: #F9FAFB;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
}

/* Header Section */
.header-section {
  padding: 20px 24px;
  background: white;
  border-bottom: 1px solid #E5E7EB;
}

.title {
  font-size: 18px;
  font-weight: 600;
  color: #1F2937;
  margin: 0;
  text-align: center;
}

.highlight {
  color: #7C3AED;
}

.subtitle {
  font-size: 14px;
  color: #6B7280;
  margin: 8px 0 0 0;
  text-align: center;
}

/* Map Section */
.map-section {
  flex: 1;
  position: relative;
  background: #F3F4F6;
  overflow: hidden;
  min-height: 0; /* Prevent flex overflow */
}

.map-container {
  width: 100%;
  height: 100%;
  background: #E5E7EB;
}



/* Address Section */
.address-section {
  background: white;
  padding: 20px 24px;
  border-top: 1px solid #E5E7EB;
  flex-shrink: 0; /* Prevent shrinking */
  position: relative;
  z-index: 1000;
}

.address-box {
  background: #F9FAFB;
  border: 1px solid #E5E7EB;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
}

.address-text {
  font-size: 16px;
  font-weight: 600;
  color: #1F2937;
  margin-bottom: 4px;
  text-align: center;
}

.address-link {
  font-size: 14px;
  color: #7C3AED;
  cursor: pointer;
  text-decoration: underline;
}

.confirm-button {
  width: 100%;
  height: 48px;
  background: #7C3AED;
  border: none;
  border-radius: 12px;
  color: white;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.confirm-button:hover {
  background: #6D28D9;
  transform: translateY(-1px);
}

.confirm-button:active {
  transform: translateY(0);
}

/* Responsive Design */
@media (max-width: 480px) {
  .location-setting-container {
    height: 100vh;
    height: 100dvh;
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }
  
  .header-section {
    padding: 16px 20px;
    flex-shrink: 0;
  }
  
  .title {
    font-size: 16px;
  }
  
  .map-section {
    flex: 1;
    min-height: 0;
  }
  
  .address-section {
    padding: 16px 20px;
    flex-shrink: 0;
    padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  }
  
  .address-box {
    padding: 12px;
  }
  
  .address-text {
    font-size: 15px;
  }
  
  .confirm-button {
    height: 44px;
    font-size: 15px;
  }
}
</style> 