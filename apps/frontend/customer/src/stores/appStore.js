import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
  // 챗봇 닫을 때 날아가지 않게 할 상태들만
  const orderCode = ref('')      // 주문번호
  const robotId = ref('')        // 로봇 ID
  const orderId = ref('')        // 주문 ID
  const sectionNum = ref('')     // 음식함 번호

  // URL에서 파라미터 파싱
  const parseUrlParameters = () => {
    const urlParams = new URLSearchParams(window.location.search)
    
    if (urlParams.get('code')) orderCode.value = urlParams.get('code')
    if (urlParams.get('robotId')) robotId.value = urlParams.get('robotId')
    if (urlParams.get('orderId')) orderId.value = urlParams.get('orderId')
    if (urlParams.get('sectionNum')) sectionNum.value = urlParams.get('sectionNum')
    
    console.log('주문 정보 저장됨:', { orderCode: orderCode.value, robotId: robotId.value })
    
    // 파싱된 정보 반환
    return {
      orderCode: orderCode.value,
      robotId: robotId.value,
      orderId: orderId.value,
      sectionNum: sectionNum.value
    }
  }

  // 챗봇 닫기 - Welcome 페이지로 이동하면서 상태 유지
  const closeChatbot = () => {
    console.log('🔍 closeChatbot 호출됨')
    console.log('🔍 현재 저장된 값들:', {
      orderCode: orderCode.value,
      robotId: robotId.value,
      orderId: orderId.value,
      sectionNum: sectionNum.value
    })
    
    // 현재 URL 파라미터를 유지하면서 Welcome 페이지로 이동
    const params = []
    
    if (orderCode.value) params.push(`code=${orderCode.value}`)
    if (robotId.value) params.push(`robotId=${robotId.value}`)
    if (orderId.value) params.push(`orderId=${orderId.value}`)
    if (sectionNum.value) params.push(`sectionNum=${sectionNum.value}`)
    
    const queryString = params.length > 0 ? `?${params.join('&')}` : ''
    console.log('🔍 생성된 쿼리 스트링:', queryString)
    
    // Vue Router를 사용하여 이동 (페이지 새로고침 없이)
    if (typeof window !== 'undefined' && window.location) {
      // 현재 페이지가 이미 welcome 페이지인 경우 새로고침
      if (window.location.pathname === '/customer/welcome') {
        console.log('🔍 현재 welcome 페이지에서 새로고침:', `/customer/welcome${queryString}`)
        window.location.href = `/customer/welcome${queryString}`
      } else {
        // 다른 페이지에서 welcome으로 이동하는 경우
        console.log('🔍 다른 페이지에서 welcome으로 이동:', `/customer/welcome${queryString}`)
        window.location.href = `/customer/welcome${queryString}`
      }
    }
  }

  return {
    orderCode,
    robotId,
    orderId,
    sectionNum,
    parseUrlParameters,
    closeChatbot
  }
})