import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { getApiUrl, API_ENDPOINTS } from '../config/api'

export const useAppStore = defineStore('app', () => {
  const router = useRouter()
  
  // 상태 변수들
  const capturedImage = ref('')
  const deliveryLocation = ref(null)
  const deliveryAddress = ref('')
  const orderCode = ref('')      // 주문코드
  const robotId = ref('')        // 로봇 ID
  const orderId = ref('')        // 주문 ID
  const sectionNum = ref('')     // 음식함 번호
  const robotPosition = ref({ latitude: 0, longitude: 0 }) // 로봇 현재 위치
  
  // 스토어 초기화 시 URL 파라미터 자동 파싱
  const initializeStore = () => {
    console.log('🚀 useAppStore 초기화 시작')
    parseUrlParameters()
    console.log('✅ useAppStore 초기화 완료')
  }
  
  // 위치 전용 SSE 관련
  let locationEventSource = null
  
  // 통합 SSE 관련 (위치 + 스트리밍)
  let unifiedEventSource = null
  let isUnifiedSSEConnected = ref(false)
  let streamingImageData = ref(null)
  let lastStreamingUpdate = ref(null)
  let isDeliveryComplete = ref(false) // 배달 완료 상태 추가

  // 네비게이션 함수들
  const goToWelcome = () => {
    // 현재 URL의 파라미터를 유지하면서 welcome 화면으로 이동
    const currentParams = window.location.search
    const welcomeUrl = `/customer/welcome${currentParams}`
    router.push(welcomeUrl)
    console.log('화면 전환: welcome (URL 파라미터 유지)', welcomeUrl)
  }

  const goToHowToUse = () => {
    const currentParams = window.location.search
    const url = `/customer/how-to-use${currentParams}`
    router.push(url)
    console.log('화면 전환: how-to-use (URL 파라미터 유지)', url)
  }

  const goToTermsAgreement = () => {
    const currentParams = window.location.search
    const url = `/customer/terms-agreement${currentParams}`
    router.push(url)
    console.log('화면 전환: terms-agreement (URL 파라미터 유지)', url)
  }

  const goToPhotoSelection = () => {
    const currentParams = window.location.search
    const url = `/customer/photo-selection${currentParams}`
    router.push(url)
    console.log('화면 전환: photo-selection (URL 파라미터 유지)', url)
  }

  const goToCameraCapture = () => {
    const currentParams = window.location.search
    const url = `/customer/camera-capture${currentParams}`
    router.push(url)
    console.log('화면 전환: camera-capture (URL 파라미터 유지)', url)
  }

  const goToLocationSetting = () => {
    const currentParams = window.location.search
    const url = `/customer/location-setting${currentParams}`
    router.push(url)
    console.log('화면 전환: location-setting (URL 파라미터 유지)', url)
  }

  const goToDeliveryTracking = () => {
    const currentParams = window.location.search
    const url = `/customer/delivery-tracking${currentParams}`
    router.push(url)
    console.log('화면 전환: delivery-tracking (URL 파라미터 유지)', url)
  }

  const goToFoodCompartment = () => {
    const currentParams = window.location.search
    const url = `/customer/food-compartment${currentParams}`
    router.push(url)
    console.log('화면 전환: food-compartment (URL 파라미터 유지)', url)
  }

  const goToSurvey = () => {
    const currentParams = window.location.search
    const url = `/customer/survey${currentParams}`
    router.push(url)
    console.log('화면 전환: survey (URL 파라미터 유지)', url)
  }

  // 모달 관련 함수들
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

  // URL에서 파라미터 파싱
  const parseUrlParameters = () => {
    try {
      const urlParams = new URLSearchParams(window.location.search)
      
      console.log('🔍 parseUrlParameters 시작 - 현재 URL:', window.location.href)
      console.log('🔍 검색 파라미터:', window.location.search)
      
      const code = urlParams.get('code')
      const robotIdParam = urlParams.get('robotId')
      const orderIdParam = urlParams.get('orderId')
      const sectionNumParam = urlParams.get('sectionNum')
      
      console.log('🔍 파싱된 파라미터:', { code, robotIdParam, orderIdParam, sectionNumParam })
      
      if (code && code.trim() !== '') {
        orderCode.value = code.trim()
        console.log('✅ orderCode 저장됨:', code)
      }
      
      if (robotIdParam && robotIdParam.trim() !== '') {
        robotId.value = robotIdParam.trim()
        console.log('✅ robotId 저장됨:', robotIdParam)
      }
      
      if (orderIdParam && orderIdParam.trim() !== '') {
        orderId.value = orderIdParam.trim()
        console.log('✅ orderId 저장됨:', orderIdParam)
      }
      
      if (sectionNumParam && sectionNumParam.trim() !== '') {
        sectionNum.value = sectionNumParam.trim()
        console.log('✅ sectionNum 저장됨:', sectionNumParam)
      }
      
      console.log('🎯 최종 저장된 상태:', { 
        orderCode: orderCode.value, 
        robotId: robotId.value, 
        orderId: orderId.value, 
        sectionNum: sectionNum.value 
      })
      
      return {
        code: orderCode.value,
        robotId: robotId.value,
        orderId: orderId.value,
        sectionNum: sectionNum.value
      }
    } catch (error) {
      console.error('❌ URL 파라미터 파싱 중 오류 발생:', error)
      return {
        code: orderCode.value,
        robotId: robotId.value,
        orderId: orderId.value,
        sectionNum: sectionNum.value
      }
    }
  }

  // 위치 전용 SSE 시작 함수
  const startLocationSSE = (robotId) => {
    if (!robotId || locationEventSource) {
      console.log('📍 useAppStore: SSE 시작 조건 불충족 또는 이미 연결됨')
      return
    }

    try {
      const url = getApiUrl(`${API_ENDPOINTS.STREAMING}/${robotId}`)
      console.log('📍 useAppStore: 위치 SSE 연결 시작:', url)
      
      const es = new EventSource(url)
      locationEventSource = es

      es.addEventListener('robotLocation', (event) => {
        try {
          console.log('🎯 robotLocation 이벤트 수신됨! (useAppStore에서)')
          const data = JSON.parse(event.data)
          if (data.latitude != null && data.longitude != null) {
            robotPosition.value = { latitude: data.latitude, longitude: data.longitude }
            console.log('✅ useAppStore robotPosition 업데이트됨:', robotPosition.value)
          }
        } catch (error) {
          console.error('❌ 위치 데이터 파싱 실패:', error)
        }
      })

      es.onopen = () => {
        console.log('🎉 위치 SSE 연결 성공! (useAppStore에서)')
      }

      es.onerror = (error) => {
        console.error('💥 위치 SSE 연결 에러:', error)
      }
      
      console.log('✅ useAppStore: 위치 SSE 연결 설정 완료')
    } catch (error) {
      console.error('❌ useAppStore: 위치 SSE 시작 실패:', error)
    }
  }

  // 위치 전용 SSE 중지 함수
  const stopLocationSSE = () => {
    if (locationEventSource) {
      locationEventSource.close()
      locationEventSource = null
      console.log('📍 useAppStore: 위치 전용 SSE 연결 중지됨')
    }
  }

  // 통합 SSE 시작 (위치 + 스트리밍)
  const startUnifiedSSE = (robotId) => {
    console.log('🔍 startUnifiedSSE 호출됨, robotId:', robotId)
    console.log('🔍 현재 unifiedEventSource 상태:', !!unifiedEventSource)
    console.log('🔍 현재 isUnifiedSSEConnected 상태:', isUnifiedSSEConnected.value)
    
    if (unifiedEventSource) {
      console.log('📍 통합 SSE가 이미 연결되어 있음')
      return
    }
    
    if (!robotId) {
      console.error('❌ robotId가 없어서 통합 SSE 시작 불가')
      return
    }
    
    try {
      console.log('🚀 통합 SSE 연결 시작 (위치 + 스트리밍)')
      const sseUrl = getApiUrl(`${API_ENDPOINTS.STREAMING}/${robotId}`)
      console.log('🔗 SSE URL:', sseUrl)
      console.log('🔍 API_ENDPOINTS.STREAMING:', API_ENDPOINTS.STREAMING)
      console.log('🔍 getApiUrl 함수 결과:', sseUrl)
      
      // 연결 타임아웃 설정
      let connectionTimeout = setTimeout(() => {
        if (!isUnifiedSSEConnected.value) {
          console.error('❌ SSE 연결 타임아웃 (10초)')
          console.error('❌ SSE URL:', sseUrl)
          console.error('❌ robotId:', robotId)
          if (unifiedEventSource) {
            unifiedEventSource.close()
            unifiedEventSource = null
          }
        }
      }, 10000)
      
      unifiedEventSource = new EventSource(sseUrl)
      console.log('🔍 EventSource 객체 생성됨:', !!unifiedEventSource)
      console.log('🔍 EventSource URL:', unifiedEventSource.url)
      console.log('🔍 EventSource readyState:', unifiedEventSource.readyState)
      
      // 연결 성공
      unifiedEventSource.onopen = () => {
        clearTimeout(connectionTimeout)
        console.log('✅ 통합 SSE 연결 성공')
        console.log('✅ EventSource readyState:', unifiedEventSource.readyState)
        console.log('✅ EventSource URL:', unifiedEventSource.url)
        isUnifiedSSEConnected.value = true
      }
      
      // 위치 정보 수신
      unifiedEventSource.addEventListener('robotLocation', (event) => {
        try {
          const data = JSON.parse(event.data)
          console.log('📍 통합 SSE에서 위치 정보 수신:', data)
          
          if (data.latitude && data.longitude) {
            robotPosition.value = {
              latitude: data.latitude,
              longitude: data.longitude
            }
            console.log('✅ 로봇 위치 업데이트됨:', robotPosition.value)
          }
        } catch (err) {
          console.error('❌ 위치 정보 파싱 실패:', err)
        }
      })
      
      // 스트리밍 이미지 수신
      unifiedEventSource.addEventListener('robotStreamingImage', (event) => {
        try {
          console.log('🖼️ 통합 SSE에서 스트리밍 이미지 수신')
          
          // Base64 이미지 데이터 처리
          if (event.data.startsWith('image/jpg;base64,') || event.data.startsWith('image/jpeg;base64,')) {
            const base64Data = event.data.replace(/^image\/[^;]+;base64,/, '')
            streamingImageData.value = `data:image/jpeg;base64,${base64Data}`
            lastStreamingUpdate.value = new Date()
            console.log('✅ 스트리밍 이미지 업데이트됨')
          } else if (event.data.startsWith('/9j/') || event.data.length > 1000) {
            streamingImageData.value = `data:image/jpeg;base64,${event.data}`
            lastStreamingUpdate.value = new Date()
            console.log('✅ 스트리밍 이미지 업데이트됨 (직접 Base64)')
          }
        } catch (err) {
          console.error('❌ 스트리밍 이미지 처리 실패:', err)
        }
      })

      // 배달 완료 이벤트 수신
      unifiedEventSource.addEventListener('deliveryComplete', (event) => {
        try {
          const data = JSON.parse(event.data)
          console.log('📦 배달 완료 이벤트 수신:', data)
          isDeliveryComplete.value = data.isComplete
          console.log('✅ 배달 완료 상태 업데이트됨:', isDeliveryComplete.value)
        } catch (err) {
          console.error('❌ 배달 완료 이벤트 파싱 실패:', err)
        }
      })
      
      // 에러 처리
      unifiedEventSource.onerror = (error) => {
        clearTimeout(connectionTimeout)
        console.error('❌ 통합 SSE 연결 에러:', error)
        console.error('❌ EventSource readyState:', unifiedEventSource?.readyState)
        console.error('❌ EventSource URL:', unifiedEventSource?.url)
        console.error('❌ 에러 타입:', error.type)
        console.error('❌ 에러 상세:', error)
        
        // 연결 상태 초기화
        isUnifiedSSEConnected.value = false
        unifiedEventSource = null
        
        // 3초 후 자동 재연결 시도
        setTimeout(() => {
          console.log('🔄 SSE 자동 재연결 시도...')
          startUnifiedSSE(robotId)
        }, 3000)
      }
      
    } catch (err) {
      console.error('❌ 통합 SSE 시작 실패:', err)
      console.error('❌ 에러 상세:', err.message, err.stack)
      isUnifiedSSEConnected.value = false
    }
  }
  
  // 통합 SSE 중지
  const stopUnifiedSSE = () => {
    if (unifiedEventSource) {
      console.log('🔌 통합 SSE 연결 종료')
      unifiedEventSource.close()
      unifiedEventSource = null
      isUnifiedSSEConnected.value = false
      streamingImageData.value = null
    }
  }

  return {
    // 상태
    capturedImage,
    deliveryLocation,
    orderCode,
    robotId,
    orderId,
    sectionNum,
    robotPosition,
    locationEventSource,
    
    // 통합 SSE 상태
    isUnifiedSSEConnected,
    streamingImageData,
    lastStreamingUpdate,
    isDeliveryComplete, // 배달 완료 상태 추가
    
    // 함수들
    parseUrlParameters,
    initializeStore,
    goToWelcome,
    goToHowToUse,
    goToTermsAgreement,
    goToPhotoSelection,
    goToCameraCapture,
    goToLocationSetting,
    goToDeliveryTracking,
    goToFoodCompartment,
    goToSurvey,
    
    // 모달 관련
    openFaceRecognitionModal,
    closeFaceRecognitionModal,
    openFoodCompartment,
    closeFoodCompartment,
    openSurveyScreen,
    closeSurveyScreen,
    
    // SSE 관련
    startLocationSSE,
    stopLocationSSE,
    startUnifiedSSE,
    stopUnifiedSSE
  }
})