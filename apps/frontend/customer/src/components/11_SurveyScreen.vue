<template>
  <div class="survey-container">
    <!-- 질문 -->
    <div class="question">어떤 점이 만족스러웠나요?</div>
    
    <!-- 별점 평가 -->
    <div class="star-rating">
      <div 
        v-for="star in 5" 
        :key="star"
        class="star"
        :class="{ 'filled': star <= selectedRating }"
        @click="selectedRating = star"
      >
        ★
      </div>
    </div>
    
    <!-- 만족스러운 점 선택 옵션들 -->
    <div class="feedback-options">
      <div class="option-row">
        <button 
          v-for="option in row1Options" 
          :key="option"
          class="option-button"
          :class="{ 'selected': selectedOptions.includes(option) }"
          @click="toggleOption(option)"
        >
          {{ option }}
        </button>
      </div>
      <div class="option-row">
        <button 
          v-for="option in row2Options" 
          :key="option"
          class="option-button"
          :class="{ 'selected': selectedOptions.includes(option) }"
          @click="toggleOption(option)"
        >
          {{ option }}
        </button>
      </div>
    </div>
    
    <!-- 추가 피드백 입력 -->
    <div class="feedback-input-section">
      <textarea 
        v-model="additionalFeedback"
        class="feedback-textarea"
        placeholder="의견을 자유롭게 남겨주세요."
      ></textarea>
    </div>
    
    <!-- 평가 보내기 버튼 -->
    <button class="submit-button" @click="submitSurvey">
      평가 보내기
    </button>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useAppStore } from '../stores/appStore'
import { submitReview } from '../config/api'

const appStore = useAppStore()
const selectedRating = ref(5)
const selectedOptions = ref([])
const additionalFeedback = ref('')

// 별점에 따른 옵션들
const row1Options = computed(() => {
  if (selectedRating.value <= 1) {
    return ['위치가 부정확함', '얼굴 인식이 안됨']
  } else if (selectedRating.value === 2) {
    return ['위치가 부정확함', '얼굴 인식이 느림']
  } else if (selectedRating.value === 3) {
    return ['위치가 보통임', '얼굴 인식이 보통임']
  } else if (selectedRating.value === 4) {
    return ['위치가 정확함', '얼굴 인식이 좋음']
  } else {
    return ['위치가 매우 정확함', '얼굴 인식이 완벽함']
  }
})

const row2Options = computed(() => {
  if (selectedRating.value <= 1) {
    return ['내 위치가 안보임', '속도가 매우 느림']
  } else if (selectedRating.value === 2) {
    return ['내 위치가 흐릿함', '속도가 느림']
  } else if (selectedRating.value === 3) {
    return ['내 위치가 보통임', '속도가 보통임']
  } else if (selectedRating.value === 4) {
    return ['내 위치가 잘보임', '속도가 빠름']
  } else {
    return ['내 위치가 완벽하게 보임', '속도가 매우 빠름']
  }
})

// 별점에 따른 질문 텍스트 변경
const questionText = computed(() => {
  if (selectedRating.value <= 1) {
    return '어떤 점이 불편하셨나요?'
  } else if (selectedRating.value === 2) {
    return '어떤 점을 개선하면 좋을까요?'
  } else if (selectedRating.value === 4) {
    return '어떤 점이 만족스러웠나요?'
  } else if (selectedRating.value === 5) {
    return '어떤 점이 만족스러웠나요?'
  } else {
    return '어떤 점을 개선하면 좋을까요?'
  }
})

const toggleOption = (option) => {
  const index = selectedOptions.value.indexOf(option)
  if (index > -1) {
    selectedOptions.value.splice(index, 1)
    // 텍스트 영역에서 해당 옵션 제거
    additionalFeedback.value = additionalFeedback.value.replace(option + '\n', '')
    additionalFeedback.value = additionalFeedback.value.replace(option, '')
  } else {
    selectedOptions.value.push(option)
    // 텍스트 영역에 해당 옵션 추가
    if (additionalFeedback.value.trim() === '') {
      additionalFeedback.value = option
    } else {
      additionalFeedback.value += '\n' + option
    }
  }
}

// URL에서 주문번호 가져오기
const getOrderCode = () => {
  console.log('🔍 getOrderCode() 호출됨')
  console.log('🔍 스토어의 orderCode:', appStore.orderCode)
  console.log('🔍 전체 URL:', window.location.href)
  console.log('🔍 URL 검색 파라미터:', window.location.search)
  
  // 1. 스토어에서 orderCode 확인
  if (appStore.orderCode && appStore.orderCode.trim() !== '') {
    console.log('✅ 스토어에서 orderCode 가져옴:', appStore.orderCode)
    return appStore.orderCode.trim()
  }
  
  // 2. URL 파라미터에서 다양한 키로 주문번호 찾기
  const urlParams = new URLSearchParams(window.location.search)
  console.log('🔍 URL 파라미터 전체:', Object.fromEntries(urlParams.entries()))
  
  // 가능한 키들로 주문번호 찾기
  const possibleKeys = ['code', 'orderCode', 'orderId', 'order_id', 'id']
  for (const key of possibleKeys) {
    const value = urlParams.get(key)
    if (value && value.trim() !== '') {
      console.log(`✅ URL 파라미터 '${key}'에서 주문번호 가져옴:`, value)
      return value.trim()
    }
  }
  
  // 3. 스토어의 다른 필드들 확인
  console.log('🔍 스토어 전체 상태:', {
    orderCode: appStore.orderCode,
    orderId: appStore.orderId,
    robotId: appStore.robotId,
    sectionNum: appStore.sectionNum
  })
  
  // 4. orderId가 있으면 그것을 사용 (백엔드에서 code로 변환 가능)
  if (appStore.orderId && appStore.orderId.toString().trim() !== '') {
    console.log('✅ 스토어의 orderId를 orderCode로 사용:', appStore.orderId)
    return appStore.orderId.toString().trim()
  }
  
  console.error('❌ 주문번호를 찾을 수 없음')
  console.error('❌ 사용 가능한 데이터:', {
    storeOrderCode: appStore.orderCode,
    storeOrderId: appStore.orderId,
    urlParams: Object.fromEntries(urlParams.entries())
  })
  
  return null
}

// 리뷰 제출 함수
const submitSurvey = async () => {
  try {
    const orderCode = getOrderCode()
    
    // orderCode 검증
    if (!orderCode || orderCode === '') {
      console.error('❌ 주문번호 검증 실패')
      console.error('❌ orderCode 값:', orderCode)
      console.error('❌ 현재 URL:', window.location.href)
      console.error('❌ 스토어 상태:', {
        orderCode: appStore.orderCode,
        orderId: appStore.orderId,
        robotId: appStore.robotId
      })
      throw new Error('주문번호가 없습니다. URL을 확인해주세요.')
    }
    
    console.log('📝 설문조사 제출 시작')
    console.log('🔍 orderCode:', orderCode)
    console.log('🔍 rating:', selectedRating.value)
    console.log('🔍 content:', additionalFeedback.value)
    
    const reviewData = {
      orderCode: orderCode,
      rating: selectedRating.value,
      content: additionalFeedback.value || null
    }
    
    console.log('📤 전송할 데이터:', reviewData)
    
    const response = await submitReview(reviewData)
    console.log('✅ 리뷰 제출 성공:', response)
    
    // 백엔드 응답 구조에 맞게 처리
    if (response && response.data) {
      const apiResponse = response.data
      console.log('📥 백엔드 응답:', apiResponse)
      
      if (apiResponse.result === 'ok' || apiResponse.result === 'success') {
        alert('평가가 성공적으로 제출되었습니다!')
        window.close()
      } else {
        throw new Error(apiResponse.msg || '리뷰 제출에 실패했습니다.')
      }
    } else {
      throw new Error('백엔드 응답을 받을 수 없습니다.')
    }
    
  } catch (error) {
    console.error('❌ 리뷰 제출 실패:', error)
    console.error('❌ 오류 상세:', error.message)
    
    // 사용자에게 더 명확한 오류 메시지 표시
    let errorMessage = '평가 제출 중 오류가 발생했습니다.'
    
    if (error.message.includes('주문번호가 없습니다')) {
      errorMessage = '주문번호를 찾을 수 없습니다. URL을 확인해주세요.'
    } else if (error.message.includes('네트워크')) {
      errorMessage = '네트워크 연결을 확인해주세요.'
    } else if (error.response && error.response.status === 400) {
      errorMessage = '잘못된 요청입니다. 입력 데이터를 확인해주세요.'
    } else if (error.response && error.response.status === 500) {
      errorMessage = '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.'
    }
    
    alert(errorMessage)
  }
}
</script>

<style scoped>
.survey-container {
  width: 100%;
  height: 100vh;
  height: 100dvh;
  background: white;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  overflow-y: auto;
  z-index: 9999;
  padding: 60px 20px 40px 20px;
}

.question {
  font-size: 24px;
  font-weight: 700;
  color: #1F2937;
  margin-bottom: 40px;
  text-align: center;
  line-height: 1.3;
  margin-top: 0;
}

/* 별점 평가 */
.star-rating {
  display: flex;
  gap: 12px;
  margin-bottom: 40px;
  justify-content: center;
}

.star {
  font-size: 32px;
  color: #ddd;
  cursor: pointer;
  transition: color 0.2s ease;
}

.star.filled {
  color: #7C3AED;
}

/* 만족스러운 점 선택 옵션들 */
.feedback-options {
  width: 100%;
  max-width: 500px;
  margin-bottom: 40px;
}

.option-row {
  display: flex;
  gap: 10px;
  margin-bottom: 12px;
}

.option-button {
  flex: 1;
  padding: 14px 12px;
  background: white;
  border: 1px solid #E5E7EB;
  border-radius: 25px;
  font-size: 14px;
  color: #6B7280;
  cursor: pointer;
  transition: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 500;
}

.option-button.selected {
  background: #7C3AED !important;
  color: white !important;
  border-color: #7C3AED !important;
}

.option-button:hover:not(.selected) {
  background: #F3F4F6;
  border-color: #7C3AED;
  transition: background-color 0.1s ease;
}



/* 피드백 입력 섹션 */
.feedback-input-section {
  width: 100%;
  max-width: 500px;
  margin-bottom: 30px;
}

.feedback-textarea {
  width: 100%;
  height: 150px;
  padding: 20px;
  border: 1px solid #E5E7EB;
  border-radius: 12px;
  font-size: 14px;
  resize: none;
  font-family: inherit;
  background: white;
}

.feedback-textarea::placeholder {
  color: #ccc;
  opacity: 0.7;
}

.feedback-textarea:focus {
  outline: none;
  border-color: #7C3AED;
}

/* 제출 버튼 */
.submit-button {
  width: 100%;
  max-width: 500px;
  padding: 18px;
  background: #7C3AED;
  border: none;
  border-radius: 25px;
  font-size: 16px;
  font-weight: 600;
  color: white;
  cursor: pointer;
  transition: none;
  box-shadow: 0 4px 12px rgba(124, 58, 237, 0.3);
}

.submit-button:hover {
  background: #6D28D9;
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(124, 58, 237, 0.4);
  transition: background-color 0.1s ease;
}

.submit-button:active {
  transform: translateY(0);
  box-shadow: 0 2px 8px rgba(124, 58, 237, 0.3);
}

/* 반응형 디자인 */
@media (max-width: 480px) {
  .survey-container {
    padding: 50px 20px 30px 20px;
  }
  
  .question {
    font-size: 22px;
    margin-bottom: 35px;
    margin-top: 0;
  }
  
  .star {
    font-size: 28px;
  }
  
  .option-button {
    padding: 12px 10px;
    font-size: 13px;
  }
  
  .feedback-textarea {
    height: 180px;
  }
}
</style> 