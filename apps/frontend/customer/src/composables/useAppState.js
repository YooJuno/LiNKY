import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { getApiUrl, API_ENDPOINTS } from '../config/api'

// 전역 상태 변수들
const capturedImage = ref('')
const deliveryLocation = ref(null)
const deliveryAddress = ref('')
const orderCode = ref('') // 주문번호 저장

// 새로운 상태 변수들 추가
const robotId = ref('')      // 로봇 ID
const orderId = ref('')      // 주문 ID
const sectionNum = ref('')   // 음식함 번호
const robotPosition = ref({ latitude: 0, longitude: 0 }) // 로봇 현재 위치

// 위치 전용 SSE 관련
const locationEventSource = ref(null) // 위치 전용 SSE 연결

// URL에서 모든 파라미터 파싱하는 함수 (전역 함수)
export const parseUrlParameters = () => {
  const urlParams = new URLSearchParams(window.location.search)
  
  // 각 파라미터 추출
  const code = urlParams.get('code')
  const robotIdParam = urlParams.get('robotId')
  const orderIdParam = urlParams.get('orderId')
  const sectionNumParam = urlParams.get('sectionNum')
  
  // 상태에 저장
  if (code) {
    orderCode.value = code
    console.log('주문번호 저장:', code)
  }
  
  if (robotIdParam) {
    robotId.value = robotIdParam
    console.log('로봇 ID 저장:', robotIdParam)
  }
  
  if (orderIdParam) {
    orderId.value = orderIdParam
    console.log('주문 ID 저장:', orderIdParam)
  }
  
  if (sectionNumParam) {
    sectionNum.value = sectionNumParam
    console.log('음식함 번호 저장:', sectionNumParam)
  }
  
  // 파싱된 정보 반환
  return {
    code: orderCode.value,
    robotId: robotId.value,
    orderId: orderId.value,
    sectionNum: sectionNum.value
  }
}

export const useAppState = () => {
  const router = useRouter()

  // URL 파라미터 파싱
  parseUrlParameters()

  const goToWelcome = () => {
    // URL 파라미터 유지하면서 이동
    const params = []
    if (orderCode.value) params.push(`code=${orderCode.value}`)
    if (robotId.value) params.push(`robotId=${robotId.value}`)
    if (orderId.value) params.push(`orderId=${orderId.value}`)
    if (sectionNum.value) params.push(`sectionNum=${sectionNum.value}`)
    
    const queryString = params.length > 0 ? `?${params.join('&')}` : ''
    router.push(`/customer/welcome${queryString}`)
    console.log('화면 전환: welcome', queryString)
  }

  const goToHowToUse = () => {
    // URL 파라미터 유지하면서 이동
    const params = []
    if (orderCode.value) params.push(`code=${orderCode.value}`)
    if (robotId.value) params.push(`robotId=${robotId.value}`)
    if (orderId.value) params.push(`orderId=${orderId.value}`)
    if (sectionNum.value) params.push(`sectionNum=${sectionNum.value}`)
    
    const queryString = params.length > 0 ? `?${params.join('&')}` : ''
    router.push(`/customer/how-to-use${queryString}`)
    console.log('화면 전환: how-to-use', queryString)
  }

  const goToTermsAgreement = () => {
    // URL 파라미터 유지하면서 이동
    const params = []
    if (orderCode.value) params.push(`code=${orderCode.value}`)
    if (robotId.value) params.push(`robotId=${robotId.value}`)
    if (orderId.value) params.push(`orderId=${orderId.value}`)
    if (sectionNum.value) params.push(`sectionNum=${sectionNum.value}`)
    
    const queryString = params.length > 0 ? `?${params.join('&')}` : ''
    router.push(`/customer/terms-agreement${queryString}`)
    console.log('화면 전환: terms-agreement', queryString)
  }

  const goToPhotoSelection = () => {
    // URL 파라미터 유지하면서 이동
    const params = []
    if (orderCode.value) params.push(`code=${orderCode.value}`)
    if (robotId.value) params.push(`robotId=${robotId.value}`)
    if (orderId.value) params.push(`orderId=${orderId.value}`)
    if (sectionNum.value) params.push(`sectionNum=${sectionNum.value}`)
    
    const queryString = params.length > 0 ? `?${params.join('&')}` : ''
    router.push(`/customer/photo-selection${queryString}`)
    console.log('화면 전환: photo-selection', queryString)
  }

  const goToCameraCapture = () => {
    // URL 파라미터 유지하면서 이동
    const params = []
    if (orderCode.value) params.push(`code=${orderCode.value}`)
    if (robotId.value) params.push(`robotId=${robotId.value}`)
    if (orderId.value) params.push(`orderId=${orderId.value}`)
    if (sectionNum.value) params.push(`sectionNum=${sectionNum.value}`)
    
    const queryString = params.length > 0 ? `?${params.join('&')}` : ''
    router.push(`/customer/camera-capture${queryString}`)
    console.log('화면 전환: camera-capture', queryString)
  }

  const goToLocationSetting = () => {
    router.push('/customer/location-setting')
    console.log('화면 전환: location-setting')
  }

  const goToDeliveryTracking = () => {
    router.push('/customer/delivery-tracking')
    console.log('화면 전환: delivery-tracking')
  }

  const goToFoodCompartment = () => {
    router.push('/customer/food-compartment')
    console.log('화면 전환: food-compartment')
  }

  const goToSurvey = () => {
    router.push('/customer/survey')
    console.log('화면 전환: survey')
  }

  const openFaceRecognitionModal = (imageData) => {
    if (window.openFaceRecognitionModal) {
      window.openFaceRecognitionModal(imageData)
    }
    console.log('얼굴 인식 모달 표시')
  }

  const closeFaceRecognitionModal = () => {
    window.closeFaceRecognitionModal()
    console.log('얼굴 인식 모달 닫기')
  }

  const openFoodCompartment = () => {
    window.openFoodCompartment()
    console.log('음식함 화면 표시')
  }

  const closeFoodCompartment = () => {
    window.closeFoodCompartment()
    console.log('음식함 화면 닫기')
  }

  const openSurveyScreen = () => {
    window.openSurveyScreen()
    console.log('설문조사 화면 표시')
  }

  const closeSurveyScreen = () => {
    window.closeSurveyScreen()
    console.log('설문조사 화면 닫기')
  }

  const openChatbot = () => {
    window.openChatbot()
    console.log('챗봇 표시')
  }

  const closeChatbot = () => {
    window.closeChatbot()
    console.log('챗봇 닫기')
  }

  // 통합 SSE 시작 함수 (위치 + 스트리밍)
  const startLocationSSE = (robotId) => {
    if (!robotId || locationEventSource.value) {
      console.log('📍 useAppState: SSE 시작 조건 불충족 또는 이미 연결됨')
      return
    }

    try {
      // 환경에 따라 SSE URL 설정
      let sseUrl
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        // 로컬 환경: Vite 프록시를 통해 연결
        sseUrl = `/api/v1/streaming/subscribe/${robotId}`
        console.log('🏠 로컬 환경 감지, Vite 프록시로 SSE 연결:', sseUrl)
      } else {
        // 배포 환경: nginx 프록시를 통해 연결
        sseUrl = `/api/v1/streaming/subscribe/${robotId}`
        console.log('🌐 배포 환경 감지, nginx 프록시로 SSE 연결:', sseUrl)
      }
      
      console.log('📍 useAppState: 통합 SSE 연결 시작 (위치 + 스트리밍):', sseUrl)
      
      const es = new EventSource(sseUrl)
      locationEventSource.value = es

      // 연결 상태 모니터링
      let connectionTimeout = setTimeout(() => {
        if (es.readyState === 0) {
          console.error('⏰ SSE 연결 타임아웃 (10초)')
          es.close()
          locationEventSource.value = null
        }
      }, 10000)

      // 1. robotLocation 이벤트 수신 (로봇 위치)
      es.addEventListener('robotLocation', (event) => {
        try {
          console.log('🎯 robotLocation 이벤트 수신됨! (useAppState에서)')
          console.log('🎯 이벤트 데이터:', event.data)
          
          const data = JSON.parse(event.data)
          console.log('🎯 파싱된 위치 데이터:', data)
          console.log('🎯 latitude:', data.latitude, 'longitude:', data.longitude)
          
          if (data.latitude != null && data.longitude != null) {
            // 이전 위치와 비교
            const oldPosition = robotPosition.value
            console.log('🎯 이전 위치:', oldPosition)
            
            robotPosition.value = { latitude: data.latitude, longitude: data.longitude }
            console.log('✅ useAppState robotPosition 업데이트됨:', robotPosition.value)
            console.log('✅ 위치 변경 감지됨:', oldPosition, '→', robotPosition.value)
            
            // 위치 데이터가 실제로 변경되었는지 확인
            if (oldPosition && 
                oldPosition.latitude === data.latitude && 
                oldPosition.longitude === data.longitude) {
              console.log('🔄 위치 데이터가 동일함 (변경 없음)')
            } else {
              console.log('🔄 위치 데이터 변경됨!')
            }
          } else {
            console.warn('⚠️ 위치 데이터에 latitude 또는 longitude가 없음:', data)
          }
        } catch (error) {
          console.error('❌ 위치 데이터 파싱 실패:', error)
          console.error('❌ 원본 데이터:', event.data)
        }
      })

      // 2. robotStreamingImage 이벤트 수신 (스트리밍 영상)
      es.addEventListener('robotStreamingImage', (event) => {
        try {
          console.log('🖼️ robotStreamingImage 이벤트 수신됨! (useAppState에서)')
          console.log('🖼️ 이벤트 데이터 길이:', event.data.length)
          
          // 스트리밍 이미지 데이터를 전역 상태로 저장
          // 다른 컴포넌트에서 사용할 수 있도록
          if (window.globalStreamingImage) {
            window.globalStreamingImage = event.data
          }
          
          // 커스텀 이벤트로 스트리밍 이미지 전파
          window.dispatchEvent(new CustomEvent('streamingImageReceived', {
            detail: { imageData: event.data }
          }))
          
        } catch (error) {
          console.error('❌ 스트리밍 이미지 처리 실패:', error)
        }
      })

      // 3. connect 이벤트 수신 (연결 확인)
      es.addEventListener('connect', (event) => {
        console.log('🔗 SSE connect 이벤트 수신됨:', event.data)
      })

      es.onopen = () => {
        clearTimeout(connectionTimeout)
        console.log('🎉 통합 SSE 연결 성공! (위치 + 스트리밍)')
        console.log('🎉 readyState:', es.readyState)
        console.log('🎉 URL:', es.url)
      }

      es.onerror = (error) => {
        clearTimeout(connectionTimeout)
        console.error('💥 통합 SSE 연결 에러:', error)
        console.error('💥 readyState:', es.readyState)
        console.error('💥 URL:', es.url)
        
        // 연결 실패 시 재시도 로직
        if (es.readyState === 2) { // CLOSED
          console.log('🔄 SSE 연결이 닫힘, 재연결 시도...')
          setTimeout(() => {
            if (robotId) {
              console.log('🔄 3초 후 SSE 재연결 시도...')
              locationEventSource.value = null
              startLocationSSE(robotId)
            }
          }, 3000)
        }
      }
      
      console.log('✅ useAppState: 통합 SSE 연결 설정 완료 (위치 + 스트리밍)')
    } catch (error) {
      console.error('❌ useAppState: 통합 SSE 시작 실패:', error)
    }
  }

  // 위치 전용 SSE 중지 함수
  const stopLocationSSE = () => {
    if (locationEventSource.value) {
      locationEventSource.value.close()
      locationEventSource.value = null
      console.log('📍 useAppState: 위치 전용 SSE 연결 중지됨')
    }
  }

  return {
    capturedImage,
    deliveryLocation,
    deliveryAddress,
    orderCode,
    robotId,
    orderId,
    sectionNum,
    robotPosition,
    locationEventSource,
    parseUrlParameters,
    startLocationSSE,
    stopLocationSSE,
    goToWelcome,
    goToHowToUse,
    goToTermsAgreement,
    goToPhotoSelection,
    goToCameraCapture,
    goToLocationSetting,
    goToDeliveryTracking,
    goToFoodCompartment,
    goToSurvey,
    openFaceRecognitionModal,
    closeFaceRecognitionModal,
    openFoodCompartment,
    closeFoodCompartment,
    openSurveyScreen,
    closeSurveyScreen,
    openChatbot,
    closeChatbot
  }
}
