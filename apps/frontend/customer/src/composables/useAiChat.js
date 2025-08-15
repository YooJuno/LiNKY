import { ref } from 'vue'
import { api } from '../config/api'

export const useAiChat = () => {
  const isLoading = ref(false)
  const error = ref(null)

  const sendMessage = async (message) => {
    isLoading.value = true
    error.value = null

    try {
      const response = await api.sendAiMessage(message)
      
      const data = response.data
      
      // API 응답 구조에 따라 조정
      if (data.result === 'success' && data.data) {
        return data.data
      } else {
        throw new Error('AI 응답을 받지 못했습니다.')
      }
    } catch (err) {
      console.error('AI 채팅 API 호출 실패:', err)
      error.value = err.message
      return '죄송합니다. AI 서비스에 일시적인 문제가 발생했습니다. 잠시 후 다시 시도해주세요.'
    } finally {
      isLoading.value = false
    }
  }

  return {
    sendMessage,
    isLoading,
    error
  }
}
