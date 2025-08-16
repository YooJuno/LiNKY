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
  }

  return {
    orderCode,
    robotId,
    orderId,
    sectionNum,
    parseUrlParameters
  }
})