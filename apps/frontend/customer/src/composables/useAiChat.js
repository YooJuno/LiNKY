import { ref } from 'vue'
import { api, sendAiMessage } from '../config/api'

export const useAiChat = () => {
  const isLoading = ref(false)
  const error = ref(null)

  // AI 채팅 함수
  const sendMessage = async (message) => {
    isLoading.value = true
    error.value = null
    
    try {
      const response = await sendAiMessage(message)
      console.log('AI 응답:', response)
      
      // 백엔드 API 응답 구조에 맞게 처리
      if (response && response.data) {
        return response.data
      } else if (response && response.message) {
        return response.message
      } else {
        return 'AI 응답을 처리할 수 없습니다.'
      }
    } catch (err) {
      console.error('AI 채팅 오류:', err)
      error.value = err.message || 'AI 서비스에 연결할 수 없습니다.'
      
      // 에러 응답 구조 확인
      if (err.response) {
        console.error('에러 응답:', err.response.data)
        if (err.response.data && err.response.data.message) {
          return err.response.data.message
        }
      }
      
      throw err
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
