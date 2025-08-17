<template>
  <v-dialog v-model="isOpen" max-width="600px" persistent>
    <v-card class="settings-modal" dark>
      <v-card-title class="settings-header">
        <v-icon class="settings-icon">mdi-cog</v-icon>
        <span class="settings-title">설정</span>
        <v-spacer></v-spacer>
        <v-btn icon @click="closeModal" class="close-btn">
          <v-icon>mdi-close</v-icon>
        </v-btn>
      </v-card-title>

      <v-card-text class="settings-content">
        <v-tabs v-model="activeTab" color="#3dade5" class="settings-tabs">
          <v-tab value="autoRefresh">
            <v-icon left>mdi-refresh</v-icon>
            자동 새로고침
          </v-tab>
          <v-tab value="streaming">
            <v-icon left>mdi-video</v-icon>
            스트리밍
          </v-tab>
          <v-tab value="location">
            <v-icon left>mdi-map-marker</v-icon>
            위치 추적
          </v-tab>
          <v-tab value="system">
            <v-icon left>mdi-cog-outline</v-icon>
            시스템
          </v-tab>
        </v-tabs>

        <v-window v-model="activeTab" class="settings-window">
          <!-- 자동 새로고침 설정 -->
          <v-window-item value="autoRefresh">
            <div class="tab-content">
              <h3 class="section-title">자동 새로고침 설정</h3>
              
              <v-list class="settings-list">
                <v-list-item>
                  <v-list-item-content>
                    <v-list-item-title>로그 자동 새로고침</v-list-item-title>
                    <v-list-item-subtitle>Log.vue와 Administrator.vue의 로그 데이터 자동 갱신</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-switch
                      v-model="settings.logAutoRefresh"
                      color="#3dade5"
                      hide-details
                      @change="handleLogAutoRefreshChange"
                    ></v-switch>
                  </v-list-item-action>
                </v-list-item>

                <v-list-item v-if="settings.logAutoRefresh">
                  <v-list-item-content>
                    <v-list-item-title>로그 새로고침 간격</v-list-item-title>
                    <v-list-item-subtitle>로그 데이터 자동 갱신 주기</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-select
                      v-model="settings.logRefreshInterval"
                      :items="logRefreshIntervalOptions"
                      variant="outlined"
                      density="compact"
                      hide-details
                      @update:model-value="handleLogRefreshIntervalChange"
                    ></v-select>
                  </v-list-item-action>
                </v-list-item>

                <v-list-item>
                  <v-list-item-content>
                    <v-list-item-title>로봇 상태 자동 새로고침</v-list-item-title>
                    <v-list-item-subtitle>RobotStatus.vue의 로봇 목록 자동 갱신</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-switch
                      v-model="settings.robotStatusAutoRefresh"
                      color="#3dade5"
                      hide-details
                      @change="handleRobotStatusAutoRefreshChange"
                    ></v-switch>
                  </v-list-item-action>
                </v-list-item>

                <v-list-item v-if="settings.robotStatusAutoRefresh">
                  <v-list-item-content>
                    <v-list-item-title>로봇 상태 새로고침 간격</v-list-item-title>
                    <v-list-item-subtitle>로봇 상태 데이터 자동 갱신 주기</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-select
                      v-model="settings.robotStatusRefreshInterval"
                      :items="robotStatusRefreshIntervalOptions"
                      variant="outlined"
                      density="compact"
                      hide-details
                      @update:model-value="handleRobotStatusRefreshIntervalChange"
                    ></v-select>
                  </v-list-item-action>
                </v-list-item>
              </v-list>
            </div>
          </v-window-item>

          <!-- 스트리밍 설정 -->
          <v-window-item value="streaming">
            <div class="tab-content">
              <h3 class="section-title">스트리밍 설정</h3>
              
              <v-list class="settings-list">
                <v-list-item>
                  <v-list-item-content>
                    <v-list-item-title>스트리밍 자동 연결</v-list-item-title>
                    <v-list-item-subtitle>RobotPosition.vue 페이지 로드 시 스트리밍 자동 연결</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-switch
                      v-model="settings.autoStreaming"
                      color="#3dade5"
                      hide-details
                      @change="handleAutoStreamingChange"
                    ></v-switch>
                  </v-list-item-action>
                </v-list-item>

                <v-list-item>
                  <v-list-item-content>
                    <v-list-item-title>연결 상태 표시</v-list-item-title>
                    <v-list-item-subtitle>SSE 연결 상태 실시간 표시</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-switch
                      v-model="settings.showConnectionStatus"
                      color="#3dade5"
                      hide-details
                      @change="handleConnectionStatusChange"
                    ></v-switch>
                  </v-list-item-action>
                </v-list-item>

                <v-list-item>
                  <v-list-item-content>
                    <v-list-item-title>자동 재연결</v-list-item-title>
                    <v-list-item-subtitle>SSE 연결 끊김 시 자동 재연결</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-switch
                      v-model="settings.autoReconnect"
                      color="#3dade5"
                      hide-details
                      @change="handleAutoReconnectChange"
                    ></v-switch>
                  </v-list-item-action>
                </v-list-item>

                <v-list-item v-if="settings.autoReconnect">
                  <v-list-item-content>
                    <v-list-item-title>재연결 시도 횟수</v-list-item-title>
                    <v-list-item-subtitle>최대 재연결 시도 횟수</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-select
                      v-model="settings.maxReconnectAttempts"
                      :items="reconnectAttemptsOptions"
                      variant="outlined"
                      density="compact"
                      hide-details
                      @update:model-value="handleReconnectAttemptsChange"
                    ></v-select>
                  </v-list-item-action>
                </v-list-item>
              </v-list>
            </div>
          </v-window-item>

          <!-- 위치 추적 설정 -->
          <v-window-item value="location">
            <div class="tab-content">
              <h3 class="section-title">위치 추적 설정</h3>
              
              <v-list class="settings-list">
                <v-list-item>
                  <v-list-item-content>
                    <v-list-item-title>로봇 위치 자동 추적</v-list-item-title>
                    <v-list-item-subtitle>RobotPosition.vue의 로봇 위치 자동 업데이트</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-switch
                      v-model="settings.robotLocationTracking"
                      color="#3dade5"
                      hide-details
                      @change="handleRobotLocationTrackingChange"
                    ></v-switch>
                  </v-list-item-action>
                </v-list-item>

                <v-list-item v-if="settings.robotLocationTracking">
                  <v-list-item-content>
                    <v-list-item-title>위치 업데이트 주기</v-list-item-title>
                    <v-list-item-subtitle>로봇 위치 갱신 간격</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-select
                      v-model="settings.locationUpdateInterval"
                      :items="locationIntervalOptions"
                      variant="outlined"
                      density="compact"
                      hide-details
                      @update:model-value="handleLocationIntervalChange"
                    ></v-select>
                  </v-list-item-action>
                </v-list-item>

                <v-list-item>
                  <v-list-item-content>
                    <v-list-item-title>카카오맵 자동 로드</v-list-item-title>
                    <v-list-item-subtitle>RobotPosition.vue 페이지 로드 시 카카오맵 자동 초기화</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-switch
                      v-model="settings.autoLoadKakaoMap"
                      color="#3dade5"
                      hide-details
                      @change="handleAutoLoadKakaoMapChange"
                    ></v-switch>
                  </v-list-item-action>
                </v-list-item>
              </v-list>
            </div>
          </v-window-item>

          <!-- 시스템 설정 -->
          <v-window-item value="system">
            <div class="tab-content">
              <h3 class="section-title">시스템 설정</h3>
              
              <v-list class="settings-list">
                <v-list-item>
                  <v-list-item-content>
                    <v-list-item-title>에러 로깅</v-list-item-title>
                    <v-list-item-subtitle>상세한 에러 정보 콘솔 출력</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-switch
                      v-model="settings.detailedErrorLogging"
                      color="#3dade5"
                      hide-details
                      @change="handleErrorLoggingChange"
                    ></v-switch>
                  </v-list-item-action>
                </v-list-item>

                <v-list-item>
                  <v-list-item-content>
                    <v-list-item-title>API 재시도</v-list-item-title>
                    <v-list-item-subtitle>API 요청 실패 시 자동 재시도</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-switch
                      v-model="settings.apiAutoRetry"
                      color="#3dade5"
                      hide-details
                      @change="handleApiAutoRetryChange"
                    ></v-switch>
                  </v-list-item-action>
                </v-list-item>

                <v-list-item v-if="settings.apiAutoRetry">
                  <v-list-item-content>
                    <v-list-item-title>API 재시도 횟수</v-list-item-title>
                    <v-list-item-subtitle>최대 API 재시도 횟수</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-select
                      v-model="settings.maxApiRetryCount"
                      :items="apiRetryCountOptions"
                      variant="outlined"
                      density="compact"
                      hide-details
                      @update:model-value="handleApiRetryCountChange"
                    ></v-select>
                  </v-list-item-action>
                </v-list-item>

                <v-list-item>
                  <v-list-item-content>
                    <v-list-item-title>세션 타임아웃</v-list-item-title>
                    <v-list-item-subtitle>자동 로그아웃 시간 설정</v-list-item-subtitle>
                  </v-list-item-content>
                  <v-list-item-action>
                    <v-select
                      v-model="settings.sessionTimeout"
                      :items="sessionTimeoutOptions"
                      variant="outlined"
                      density="compact"
                      hide-details
                      @update:model-value="handleSessionTimeoutChange"
                    ></v-select>
                  </v-list-item-action>
                </v-list-item>
              </v-list>
            </div>
          </v-window-item>
        </v-window>
      </v-card-text>

      <v-card-actions class="settings-actions">
        <v-spacer></v-spacer>
        <v-btn
          color="grey"
          variant="text"
          @click="resetSettings"
          class="reset-btn"
        >
          초기화
        </v-btn>
        <v-btn
          color="grey"
          variant="text"
          @click="closeModal"
          class="cancel-btn"
        >
          취소
        </v-btn>
        <v-btn
          color="#3dade5"
          @click="saveSettings"
          class="save-btn"
        >
          저장
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { useSettingsStore } from '../../stores/settingsStore'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'settings-saved'])

const isOpen = ref(false)
const activeTab = ref('autoRefresh')
const settingsStore = useSettingsStore()

// 설정 옵션들 - 실제 컴포넌트에서 사용하는 값들
const logRefreshIntervalOptions = [
  { title: '5초', value: 5000 },
  { title: '10초', value: 10000 },
  { title: '30초', value: 30000 },
  { title: '1분', value: 60000 }
]

const robotStatusRefreshIntervalOptions = [
  { title: '5초', value: 5000 },
  { title: '10초', value: 10000 },
  { title: '30초', value: 30000 },
  { title: '1분', value: 60000 }
]

const locationIntervalOptions = [
  { title: '3초', value: 3000 },
  { title: '5초', value: 5000 },
  { title: '10초', value: 10000 },
  { title: '30초', value: 30000 }
]

const reconnectAttemptsOptions = [
  { title: '3회', value: 3 },
  { title: '5회', value: 5 },
  { title: '10회', value: 10 },
  { title: '무제한', value: -1 }
]

const apiRetryCountOptions = [
  { title: '1회', value: 1 },
  { title: '3회', value: 3 },
  { title: '5회', value: 5 },
  { title: '10회', value: 10 }
]

const sessionTimeoutOptions = [
  { title: '15분', value: 15 },
  { title: '30분', value: 30 },
  { title: '1시간', value: 60 },
  { title: '4시간', value: 240 },
  { title: '무제한', value: 0 }
]

// 설정 데이터 - 스토어의 현재 값을 반영
const settings = reactive({
  // 자동 새로고침 (Log.vue, Administrator.vue)
  logAutoRefresh: settingsStore.settings.logAutoRefresh,
  logRefreshInterval: settingsStore.settings.logRefreshInterval,
  robotStatusAutoRefresh: settingsStore.settings.robotStatusAutoRefresh,
  robotStatusRefreshInterval: settingsStore.settings.robotStatusRefreshInterval,
  
  // 스트리밍 (RobotPosition.vue)
  autoStreaming: settingsStore.settings.autoStreaming,
  showConnectionStatus: settingsStore.settings.showConnectionStatus,
  autoReconnect: settingsStore.settings.autoReconnect,
  maxReconnectAttempts: settingsStore.settings.maxReconnectAttempts,
  
  // 위치 추적 (RobotPosition.vue)
  robotLocationTracking: settingsStore.settings.robotLocationTracking,
  locationUpdateInterval: settingsStore.settings.locationUpdateInterval,
  autoLoadKakaoMap: settingsStore.settings.autoLoadKakaoMap,
  
  // 시스템
  detailedErrorLogging: settingsStore.settings.detailedErrorLogging,
  apiAutoRetry: settingsStore.settings.apiAutoRetry,
  maxApiRetryCount: settingsStore.settings.maxApiRetryCount,
  sessionTimeout: settingsStore.settings.sessionTimeout
})

// 모달 열기/닫기
watch(() => props.modelValue, (newVal) => {
  isOpen.value = newVal
})

watch(isOpen, (newVal) => {
  emit('update:modelValue', newVal)
})

// 스토어 값 변경 시 로컬 설정 동기화
watch(() => settingsStore.settings, (newSettings) => {
  Object.assign(settings, newSettings)
}, { deep: true })

// 설정 변경 핸들러들 - 실제 컴포넌트와 연동
const handleLogAutoRefreshChange = (value) => {
  console.log('로그 자동 새로고침 설정 변경:', value)
  emit('settings-saved', { 
    type: 'logAutoRefresh', 
    enabled: value, 
    interval: settings.logRefreshInterval,
    target: ['Log.vue', 'Administrator.vue']
  })
}

const handleLogRefreshIntervalChange = (value) => {
  console.log('로그 새로고침 간격 변경:', value)
  emit('settings-saved', { 
    type: 'logRefreshInterval', 
    value,
    target: ['Log.vue', 'Administrator.vue']
  })
}

const handleRobotStatusAutoRefreshChange = (value) => {
  console.log('로봇 상태 자동 새로고침 설정 변경:', value)
  emit('settings-saved', { 
    type: 'robotStatusAutoRefresh', 
    enabled: value, 
    interval: settings.robotStatusRefreshInterval,
    target: ['RobotStatus.vue', 'Administrator.vue']
  })
}

const handleRobotStatusRefreshIntervalChange = (value) => {
  console.log('로봇 상태 새로고침 간격 변경:', value)
  emit('settings-saved', { 
    type: 'robotStatusRefreshInterval', 
    value,
    target: ['RobotStatus.vue', 'Administrator.vue']
  })
}

const handleAutoStreamingChange = (value) => {
  console.log('스트리밍 자동 연결 설정 변경:', value)
  emit('settings-saved', { 
    type: 'autoStreaming', 
    value,
    target: ['RobotPosition.vue']
  })
}

const handleConnectionStatusChange = (value) => {
  console.log('연결 상태 표시 설정 변경:', value)
  emit('settings-saved', { 
    type: 'showConnectionStatus', 
    value,
    target: ['RobotPosition.vue']
  })
}

const handleAutoReconnectChange = (value) => {
  console.log('자동 재연결 설정 변경:', value)
  emit('settings-saved', { 
    type: 'autoReconnect', 
    enabled: value, 
    maxAttempts: settings.maxReconnectAttempts,
    target: ['RobotPosition.vue']
  })
}

const handleReconnectAttemptsChange = (value) => {
  console.log('재연결 시도 횟수 변경:', value)
  emit('settings-saved', { 
    type: 'maxReconnectAttempts', 
    value,
    target: ['RobotPosition.vue']
  })
}

const handleRobotLocationTrackingChange = (value) => {
  console.log('로봇 위치 추적 설정 변경:', value)
  emit('settings-saved', { 
    type: 'robotLocationTracking', 
    enabled: value, 
    interval: settings.locationUpdateInterval,
    target: ['RobotPosition.vue']
  })
}

const handleLocationIntervalChange = (value) => {
  console.log('위치 업데이트 간격 변경:', value)
  emit('settings-saved', { 
    type: 'locationUpdateInterval', 
    value,
    target: ['RobotPosition.vue']
  })
}

const handleAutoLoadKakaoMapChange = (value) => {
  console.log('카카오맵 자동 로드 설정 변경:', value)
  emit('settings-saved', { 
    type: 'autoLoadKakaoMap', 
    value,
    target: ['RobotPosition.vue']
  })
}

const handleErrorLoggingChange = (value) => {
  console.log('에러 로깅 설정 변경:', value)
  emit('settings-saved', { 
    type: 'detailedErrorLogging', 
    value,
    target: ['global']
  })
}

const handleApiAutoRetryChange = (value) => {
  console.log('API 재시도 설정 변경:', value)
  emit('settings-saved', { 
    type: 'apiAutoRetry', 
    enabled: value, 
    maxCount: settings.maxApiRetryCount,
    target: ['global']
  })
}

const handleApiRetryCountChange = (value) => {
  console.log('API 재시도 횟수 변경:', value)
  emit('settings-saved', { 
    type: 'maxApiRetryCount', 
    value,
    target: ['global']
  })
}

const handleSessionTimeoutChange = (value) => {
  console.log('세션 타임아웃 변경:', value)
  emit('settings-saved', { 
    type: 'sessionTimeout', 
    value,
    target: ['global']
  })
}

const closeModal = () => {
  isOpen.value = false
}

const saveSettings = () => {
  // 모든 설정을 한번에 저장
  console.log('설정 저장:', settings)
  emit('settings-saved', { 
    type: 'all', 
    settings: { ...settings },
    target: ['all']
  })
  closeModal()
}

const resetSettings = () => {
  // 기본값으로 초기화 - 실제 컴포넌트들의 현재 동작을 반영
  Object.assign(settings, {
    logAutoRefresh: true,
    logRefreshInterval: 10000,
    robotStatusAutoRefresh: true,
    robotStatusRefreshInterval: 10000,
    autoStreaming: true,
    showConnectionStatus: true,
    autoReconnect: true,
    maxReconnectAttempts: 5,
    robotLocationTracking: true,
    locationUpdateInterval: 5000,
    autoLoadKakaoMap: true,
    detailedErrorLogging: false,
    apiAutoRetry: true,
    maxApiRetryCount: 3,
    sessionTimeout: 30
  })
  
  console.log('설정 초기화됨')
  emit('settings-saved', { 
    type: 'reset', 
    settings: { ...settings },
    target: ['all']
  })
}
</script>

<style scoped>
.settings-modal {
  background-color: #1a1f2e !important;
  color: #ffffff !important;
}

.settings-header {
  background-color: #2a2f3e;
  border-bottom: 1px solid #3a3f4e;
  padding: 20px 24px;
  position: relative;
}

.settings-icon {
  color: #3dade5;
  margin-right: 12px;
  font-size: 24px;
}

.settings-title {
  font-size: 20px;
  font-weight: 600;
  color: #ffffff;
}

.close-btn {
  color: #8a92a6;
  position: absolute;
  top: 20px;
  right: 24px;
}

.close-btn:hover {
  color: #ffffff;
}

.settings-content {
  padding: 0;
}

.settings-tabs {
  background-color: #2a2f3e;
  border-bottom: 1px solid #3a3f4e;
}

.settings-window {
  min-height: 400px;
}

.tab-content {
  padding: 24px;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #ffffff;
  margin-bottom: 20px;
  padding-bottom: 8px;
  border-bottom: 2px solid #3dade5;
}

.settings-list {
  background-color: transparent;
}

.settings-list .v-list-item {
  border-bottom: 1px solid #3a3f4e;
  padding: 16px 0;
}

.settings-list .v-list-item:last-child {
  border-bottom: none;
}

.settings-list .v-list-item-title {
  color: #ffffff;
  font-weight: 500;
}

.settings-list .v-list-item-subtitle {
  color: #8a92a6;
  font-size: 12px;
}

.settings-actions {
  background-color: #2a2f3e;
  border-top: 1px solid #3a3f4e;
  padding: 16px 24px;
}

.reset-btn {
  color: #ff6b6b;
}

.cancel-btn {
  color: #8a92a6;
}

.save-btn {
  background-color: #3dade5;
  color: #ffffff;
  font-weight: 500;
}

.save-btn:hover {
  background-color: #2b8bc7;
}

/* Vuetify 컴포넌트 스타일 오버라이드 */
:deep(.v-tab) {
  color: #8a92a6;
  font-weight: 500;
}

:deep(.v-tab--selected) {
  color: #3dade5;
}

:deep(.v-tabs__bar) {
  background-color: #2a2f3e;
}

:deep(.v-tabs__slider) {
  background-color: #3dade5;
}

:deep(.v-select .v-field) {
  background-color: #2a2f3e;
  border-color: #3a3f4e;
}

:deep(.v-select .v-field__input) {
  color: #ffffff;
}

:deep(.v-switch .v-selection-control) {
  color: #3dade5;
}

:deep(.v-list) {
  background-color: transparent;
}

:deep(.v-list-item) {
  background-color: transparent;
}

:deep(.v-list-item:hover) {
  background-color: #2a2f3e;
}

/* 버튼 텍스트 가시성 개선 */
:deep(.v-btn__content) {
  color: #ffffff !important;
}
</style>
