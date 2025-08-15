import { ref } from 'vue'
import { api, apiFunctions, sendAiMessage } from '../config/api'

export const useAiChat = () => {
  const isLoading = ref(false)
  const error = ref(null)

  // AI 채팅 함수
  const sendMessage = async (message) => {
    try {
      const response = await apiFunctions.sendAiMessage(message)
      return response.data
    } catch (error) {
      console.error('AI 채팅 오류:', error)
      throw error
    }
  }

  return {
    sendMessage,
    isLoading,
    error
  }
}
