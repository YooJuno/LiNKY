import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

export const useAppStore = defineStore('app', () => {
  const router = useRouter()
  
  // 챗봇 닫을 때 날아가지 않게 할 상태들만
  const orderCode = ref('')      // 주문번호
  const robotId = ref('')        // 로봇 ID
  const orderId = ref('')        // 주문 ID
  const sectionNum = ref('')     // 음식함 번호

  // 함수들 추가
  const goToHowToUse = () => {
    router.push('/customer/how-to-use')
    console.log('화면 전환: how-to-use')
  }

  const openChatbot = () => {
    console.log('챗봇 열림')
  }

  const closeChatbot = () => {
    console.log('챗봇 닫힘 (상태는 유지됨)')
  }

  // URL에서 파라미터 파싱
  const parseUrlParameters = () => {
    const urlParams = new URLSearchParams(window.location.search)
    
    if (urlParams.get('code')) orderCode.value = urlParams.get('code')
    if (urlParams.get('robotId')) robotId.value = urlParams.get('robotId')
    if (urlParams.get('orderId')) orderId.value = urlParams.get('orderId')
    if (urlParams.get('sectionNum')) sectionNum.value = urlParams.get('sectionNum')
    
    console.log('주문 정보 저장됨:', { orderCode: orderCode.value, robotId: robotId.value })
  }

  return {
    orderCode,
    robotId,
    orderId,
    sectionNum,
    parseUrlParameters,
    goToHowToUse,
    openChatbot,
    closeChatbot
  }
})