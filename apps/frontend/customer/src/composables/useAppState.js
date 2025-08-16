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

  const goToWelcome = () => {
    router.push('/customer/welcome')
    console.log('화면 전환: welcome')
  }

  const goToHowToUse = () => {
    router.push('/customer/how-to-use')
    console.log('화면 전환: how-to-use')
  }

  const goToTermsAgreement = () => {
    router.push('/customer/terms-agreement')
    console.log('화면 전환: terms-agreement')
  }

  const goToPhotoSelection = () => {
    router.push('/customer/photo-selection')
    console.log('화면 전환: photo-selection')
  }

  const goToCameraCapture = () => {
    router.push('/customer/camera-capture')
    console.log('화면 전환: camera-capture')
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

  // 위치 전용 SSE 시작 함수
  const startLocationSSE = (robotId) => {
    if (!robotId || locationEventSource.value) {
      console.log('📍 useAppState: SSE 시작 조건 불충족 또는 이미 연결됨')
      return
    }

    try {
      const url = getApiUrl(`${API_ENDPOINTS.STREAMING}/${robotId}`)
      console.log('📍 useAppState: 위치 SSE 연결 시작:', url)
      
      const es = new EventSource(url)
      locationEventSource.value = es

      es.addEventListener('robotLocation', (event) => {
        try {
          console.log('🎯 robotLocation 이벤트 수신됨! (useAppState에서)')
          const data = JSON.parse(event.data)
          if (data.latitude != null && data.longitude != null) {
            robotPosition.value = { latitude: data.latitude, longitude: data.longitude }
            console.log('✅ useAppState robotPosition 업데이트됨:', robotPosition.value)
          }
        } catch (error) {
          console.error('❌ 위치 데이터 파싱 실패:', error)
        }
      })

      es.onopen = () => {
        console.log('🎉 위치 SSE 연결 성공! (useAppState에서)')
      }

      es.onerror = (error) => {
        console.error('💥 위치 SSE 연결 에러:', error)
        // 필요 시 재시도 로직 고려
      }
      
      console.log('✅ useAppState: 위치 SSE 연결 설정 완료')
    } catch (error) {
      console.error('❌ useAppState: 위치 SSE 시작 실패:', error)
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
