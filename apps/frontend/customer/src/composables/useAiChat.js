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
        console.log('🔍 response.data:', response.data)
        console.log('🔍 response.data 타입:', typeof response.data)
        
        // response.data가 객체이고 data 필드가 있는 경우
        if (typeof response.data === 'object' && response.data.data) {
          console.log('✅ AI 응답에서 data 필드 추출:', response.data.data)
          return response.data.data
        }
        
        // response.data가 문자열이고 JSON 형태인 경우
        if (typeof response.data === 'string' && response.data.trim().startsWith('{')) {
          try {
            const parsedData = JSON.parse(response.data)
            if (parsedData.data) {
              console.log('✅ AI 응답 문자열에서 data 필드 추출:', parsedData.data)
              return parsedData.data
            }
          } catch (parseError) {
            console.log('⚠️ JSON 파싱 실패, 원본 응답 사용:', response.data)
          }
        }
        
        // data 필드가 없는 경우 원본 반환
        console.log('📍 data 필드가 없음, 원본 응답 반환:', response.data)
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
