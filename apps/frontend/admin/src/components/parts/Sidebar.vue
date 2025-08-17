<template>
    <div class="sidebar">
      <div class="logo">
        <img src="/링키 1차안.png" alt="Linky" class="logo-img" />
        <span class="logo-text"
        @click="setActiveMenu('main')">Linky</span>
      </div>
      
      <nav class="nav-menu">
        <div 
          class="nav-item" 
          :class="{ active: activeMenu === 'dashboard' }"
          @click="setActiveMenu('dashboard')"
        >
          <v-icon class="nav-icon">mdi-view-dashboard</v-icon>
          <span>Dashboard</span>
        </div>
        <div 
          class="nav-item" 
          :class="{ active: activeMenu === 'robot-status' }"
          @click="setActiveMenu('robot-status')"
        >
          <v-icon class="nav-icon">mdi-robot</v-icon>
          <span>Robot Status</span>
        </div>
        <div 
          class="nav-item" 
          :class="{ active: activeMenu === 'likes' }"
          @click="setActiveMenu('likes')"
        >
          <v-icon class="nav-icon">mdi-heart</v-icon>
          <span>Likes</span>
        </div>
        
        
        <div 
          class="nav-item" 
          :class="{ active: activeMenu === 'system-logs' }"
          @click="setActiveMenu('system-logs')"
        >
          <v-icon class="nav-icon">mdi-file-document</v-icon>
          <span>System Logs</span>
        </div>
        
        <div 
          class="nav-item" 
          :class="{ active: activeMenu === 'robot-position' }"
          @click="setActiveMenu('robot-position')"
        >
          <v-icon class="nav-icon">mdi-map-marker</v-icon>
          <span>Robot Position</span>
        </div>
      </nav>
      
      <div class="sidebar-bottom">
        <div class="nav-item" @click="openSettings">
          <v-icon class="nav-icon">mdi-cog</v-icon>
          <span>Settings</span>
        </div>
                 <div class="nav-item" @click="handleLogout" :class="{ 'logging-out': isLoggingOut }">
           <div class="nav-icon">
             <v-progress-circular
               v-if="isLoggingOut"
               indeterminate
               size="18"
               width="2"
               color="white"
             ></v-progress-circular>
             <v-icon v-else>mdi-power-off</v-icon>
           </div>
           <span>{{ isLoggingOut ? '로그아웃 중...' : 'Power' }}</span>
         </div>
      </div>
      
      <!-- Settings Modal -->
      <SettingsModal 
        v-model="isSettingsOpen"
        @settings-saved="handleSettingsSaved"
      />
    </div>
  </template>
  
  <script setup>
  import { ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { logout } from '@/api/examples.js'
 
  import SettingsModal from './SettingsModal.vue'
  
  const router = useRouter()
const emit = defineEmits(['menu-change', 'open-settings'])

// Settings 모달 상태
const isSettingsOpen = ref(false)
  

// 현재 활성 메뉴
const activeMenu = ref('dashboard')

// 환경에 따른 경로 설정
const isDevelopment = import.meta.env.DEV
const prefix = isDevelopment ? '' : '/admin'

// 라우트 매핑
const routes = {
  'dashboard': `${prefix}/dashboard-detail`,
  'robot-status': `${prefix}/robot-status`,
  'likes': `${prefix}/likes`,
  'system-logs': `${prefix}/log`,
  'robot-position': `${prefix}/robot-position`,
  'main': `${prefix}/`
}

// 메뉴 클릭 핸들러
const setActiveMenu = (menu) => {
  activeMenu.value = menu
  emit('menu-change', menu)
  
  // 라우트 이동
  if (routes[menu]) {
    router.push(routes[menu])
  }
}

// 로그아웃 상태
const isLoggingOut = ref(false)

// 로그아웃 핸들러
const handleLogout = async () => {
  if (isLoggingOut.value) return // 중복 실행 방지
  
  try {
    isLoggingOut.value = true
    console.log('로그아웃 시도 중...')
    
    // 로그아웃 API 호출
    await logout()
    
    console.log('로그아웃 성공')
    
    // 히스토리 교체로 로그인 페이지 이동 (보안상 안전)
    router.replace('Login')
    
  } catch (error) {
    console.error('로그아웃 실패:', error)
    
    // 에러가 발생해도 히스토리 교체로 이동
    router.replace('Login')
  }
  // finally 블록 제거 - 페이지 이동 후에는 로딩 상태를 유지할 필요 없음
}

// Settings 모달 열기
const openSettings = () => {
  isSettingsOpen.value = true
  emit('open-settings')
}

// Settings 저장 핸들러
const handleSettingsSaved = (settings) => {
  console.log('설정이 저장되었습니다:', settings)
  // 여기에 설정 저장 로직을 추가할 수 있습니다
}
</script>
  <style scoped>
  .sidebar {
    width: 250px;
    background-color: #1a1f2e;
    padding: 20px;
    display: flex;
    flex-direction: column;
  }
  
  .logo {
    display: flex;
    align-items: center;
    margin-bottom: 40px;
  }
  
  .logo-img {
    width: 40px;
    height: 40px;
    margin-right: 10px;
  }
  
  .logo-text {
    font-size: 24px;
    font-weight: bold;
    color: #3dade5;
    cursor: pointer;
  }
  
  .nav-menu {
    flex: 1;
  }
  
  .nav-item {
    display: flex;
    align-items: center;
    padding: 12px 16px;
    margin-bottom: 8px;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.3s ease;
  }
  
     .nav-item:hover {
     background-color: #4774b6;
     transform: translateX(5px);
   }
   
   .nav-item.logging-out {
     opacity: 0.7;
     cursor: not-allowed;
     pointer-events: none;
   }
   
   .nav-item.logging-out:hover {
     transform: none;
   }
  

  
  .nav-icon {
    margin-right: 12px;
    font-size: 18px;
    color: inherit;
  }
  
  .sidebar-bottom {
    margin-top: auto;
  }
  
  /* 반응형 디자인 */
  @media (max-width: 768px) {
    .sidebar {
      width: 200px;
      padding: 15px;
    }
    
    .nav-item {
      padding: 10px 12px;
      font-size: 14px;
    }
    
    .nav-icon {
      font-size: 16px;
    }
  }
  
  @media (max-width: 480px) {
    .sidebar {
      width: 100%;
      height: auto;
      padding: 10px;
    }
    
    .nav-menu {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    
    .nav-item {
      flex: 1;
      min-width: 120px;
      margin-bottom: 0;
    }
  }
  </style> 