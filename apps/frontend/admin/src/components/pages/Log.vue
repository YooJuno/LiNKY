<template>
  <div class="log-page">
    <!-- 로그 테이블 -->
    <div class="log-table-container">
             <div class="table-header">
         <div class="header-cell order-cell">
           <v-icon class="header-icon">mdi-clipboard-list</v-icon>
           <span>order</span>
         </div>
         <div class="header-cell date-cell">
           <v-icon class="header-icon">mdi-calendar</v-icon>
           <span>date</span>
         </div>
         <div class="header-cell status-cell">
           <v-icon class="header-icon">mdi-check-circle</v-icon>
           <span>status</span>
         </div>
       </div>

      <div class="table-body">
                 <div 
           class="log-row" 
           v-for="(log, index) in filteredLogData" 
           :key="index"
         >
           <div class="row-cell order-cell">
             <span class="order-number">{{ log.order }}</span>
           </div>
           <div class="row-cell date-cell">
             <span class="date-text">{{ log.date }}</span>
           </div>
           <div class="row-cell status-cell">
             <div class="status-badge" :class="log.status.toLowerCase()">
               <div class="status-dot"></div>
               <span>{{ log.status }}</span>
             </div>
           </div>
         </div>
      </div>
    </div>

    <!-- 페이지네이션 -->
    <div class="pagination">
      <button class="pagination-btn" :disabled="currentPage === 1" @click="changePage(currentPage - 1)">
        <v-icon>mdi-chevron-left</v-icon>
      </button>
      <span class="page-info">Page {{ currentPage }} of {{ totalPages }}</span>
      <button class="pagination-btn" :disabled="currentPage === totalPages" @click="changePage(currentPage + 1)">
        <v-icon>mdi-chevron-right</v-icon>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { getLogs } from '../../api/examples'
import { useSettingsStore } from '../../stores/settingsStore'

// Reactive data
const currentPage = ref(1)
const totalPages = ref(1)
const logData = ref([])
const isLoading = ref(false)
const error = ref(null)

// 설정 스토어
const settingsStore = useSettingsStore()

// 자동 새로고침 인터벌
let logInterval = null

const fetchLogData = async () => {
  try {
    isLoading.value = true
    error.value = null
    
    const result = await getLogs()
    console.log('API 응답:', result)
    console.log('로그 API 요청 - 설정된 interval:', settingsStore.settings.logRefreshInterval || '기본값')
    
    if (result.result === 'success' && result.data) {
      // API 응답 데이터를 logData 형식에 맞게 변환
      logData.value = result.data.map(log => {
        // state에 따라 date 설정
        let dateValue = ''
        if (log.state === 'DELIVERED') {
          dateValue = log.endTime || ''
        } else if (log.state === 'DELIVERING') {
          dateValue = log.startTime || ''
        } else {
          dateValue = log.startTime || log.endTime || ''
        }
        
                 return {
           order: log.orderCode || '',
           date: dateValue,
           status: log.state || '',
           timestamp: dateValue ? new Date(dateValue) : new Date()
         }
      })
      
      // 페이지네이션 정보 업데이트
      if (result.data.totalPages) {
        totalPages.value = result.data.totalPages
      }
      
      console.log('변환된 로그 데이터:', logData.value)
    } else if (result.result === 'error') {
      error.value = result.error?.message || '로그 데이터를 불러올 수 없습니다.'
      console.error('API 에러:', result.error)
    } else {
      error.value = '로그 데이터를 불러올 수 없습니다.'
    }
  } catch (err) {
    console.error('로그 데이터 조회 실패:', err)
    error.value = err.message || '로그 데이터 조회에 실패했습니다.'
  } finally {
    isLoading.value = false
  }
}

// 필터링된 로그 데이터 (최근 순으로 정렬)
const filteredLogData = computed(() => {
  let filtered = [...logData.value]
  
  // 날짜 순으로 정렬 (최근 순)
  filtered.sort((a, b) => b.timestamp - a.timestamp)
  
  return filtered
})





const changePage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    // 페이지 변경 시 새로운 데이터 로드
    fetchLogData()
  }
}

// 자동 새로고침 시작 함수
const startAutoRefresh = () => {
  if (logInterval) {
    clearInterval(logInterval)
  }
  
  if (settingsStore.settings.logAutoRefresh) {
    logInterval = setInterval(() => {
      console.log(`🔄 ${settingsStore.settings.logRefreshInterval / 1000}초마다 로그 데이터 자동 업데이트...`)
      fetchLogData()
    }, settingsStore.settings.logRefreshInterval)
  }
}

// 자동 새로고침 중지 함수
const stopAutoRefresh = () => {
  if (logInterval) {
    clearInterval(logInterval)
    logInterval = null
  }
}

// 설정 변경 감지
watch(() => settingsStore.settings.logAutoRefresh, (newValue) => {
  if (newValue) {
    startAutoRefresh()
  } else {
    stopAutoRefresh()
  }
})

watch(() => settingsStore.settings.logRefreshInterval, (newValue) => {
  if (settingsStore.settings.logAutoRefresh) {
    startAutoRefresh()
  }
})

// 컴포넌트 마운트 시 로그 데이터 조회 및 자동 업데이트 시작
onMounted(() => {
  fetchLogData()
  startAutoRefresh()
})

// 컴포넌트 언마운트 시 인터벌 정리
onUnmounted(() => {
  stopAutoRefresh()
  console.log('🧹 로그 자동 업데이트 인터벌 정리 완료')
})
</script>

<style scoped>
.log-page {
  padding-top: 20px;
  height: 100%;
  background-color: #081028;
  color: #ffffff;
}

/* 테이블 스타일 */
.log-table-container {
  background-color: #222738;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.table-header {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 16px;
  padding: 16px 20px;
  background-color: #1a1f2e;
  border-bottom: 1px solid #2a2f3e;
  font-weight: bold;
  font-size: 14px;
}

.header-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #b6bace;
}

.header-icon {
  font-size: 16px;
  color: #3a57e8;
}



.table-body {
  max-height: 500px;
  overflow-y: auto;
}

.log-row {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 16px;
  padding: 16px 20px;
  border-bottom: 1px solid #2a2f3e;
  transition: all 0.3s ease;
  align-items: center;
}

.log-row:hover {
  background-color: #2a2f3e;
}

.log-row.selected {
  background-color: rgba(58, 87, 232, 0.2);
  border-left: 4px solid #3a57e8;
  transform: translateX(4px);
}

.row-cell {
  display: flex;
  align-items: center;
  font-size: 14px;
}

.order-number {
  font-weight: 500;
  color: #3a57e8;
}

.date-text {
  color: #8a92a6;
}

.status-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  width: fit-content;
}

.status-badge.delivered {
  background-color: #13c572;
  color: white;
}

.status-badge.delivering {
  background-color: #3a57e8;
  color: white;
}

.status-badge.error {
  background-color: #ff4757;
  color: white;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: currentColor;
}



/* 페이지네이션 */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #2a2f3e;
}

.pagination-btn {
  background: none;
  border: 1px solid #2a2f3e;
  color: #b6bace;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pagination-btn:hover:not(:disabled) {
  background-color: #3a57e8;
  color: white;
  border-color: #3a57e8;
}

.pagination-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-info {
  color: #8a92a6;
  font-size: 14px;
}

/* Vuetify 컴포넌트 스타일 오버라이드 */
:deep(.v-select .v-field) {
  background-color: #2a2f3e;
  border-color: #3a3f4e;
}

:deep(.v-select .v-field__input) {
  color: #ffffff;
  font-size: 12px;
}

:deep(.v-select .v-field__append-inner) {
  color: #8a92a6;
}

:deep(.v-select .v-field:hover) {
  border-color: #3a57e8;
}

/* 반응형 디자인 */
@media (max-width: 768px) {
  .table-header, .log-row {
    grid-template-columns: 1fr 1fr 1fr;
    gap: 12px;
    padding: 12px 16px;
  }
  
  .header-cell, .row-cell {
    font-size: 12px;
  }
}

@media (max-width: 480px) {
  .log-page {
    padding: 10px;
  }
  
  .table-header, .log-row {
    grid-template-columns: 1fr 1fr 1fr;
    gap: 8px;
    padding: 8px 12px;
  }
  
  .header-cell, .row-cell {
    font-size: 11px;
  }
}
</style> 