<template>
    <header class="header">
      <div class="header-left">
        <h1>{{ title }}</h1>
      </div>
      <div class="header-right">
        <div class="user-profile" @click="handleProfileClick">
          <img :src="userAvatar" alt="Profile" class="profile-img" />
          <div class="user-info">
            <span class="user-name">{{ userName }}</span>
            <span class="user-role">{{ userRole }}</span>
          </div>
        </div>
      </div>
    </header>
  </template>
  
  <script setup>
  import { ref, computed, onMounted, watch } from 'vue'
  import { getUserInfo } from '../../api/sessionUtils.js'
  
  const props = defineProps({
    title: {
      type: String,
      default: 'Administrator'
    }
  })
  
  const emit = defineEmits(['profile-click'])
  
  // 사용자 정보 상태
  const userInfo = ref({
    name: '',
    role: '',
    avatar: ''
  })
  
  // 사용자 정보 계산된 속성
  const userName = computed(() => {
    return userInfo.value.name || '관리자'
  })
  
  const userRole = computed(() => {
    return userInfo.value.role || 'Admin'
  })
  
  const userAvatar = computed(() => {
    return userInfo.value.avatar || '/admin/피카츄.png'
  })
  
  // 사용자 정보 로드
  const loadUserInfo = () => {
    try {
      const userData = getUserInfo()
      userInfo.value = {
        name: userData.name,
        role: userData.role,
        avatar: userData.avatar
      }
      console.log('로드된 사용자 정보:', userInfo.value)
    } catch (error) {
      console.error('사용자 정보 로드 실패:', error)
    }
  }
  
  const handleProfileClick = () => {
    emit('profile-click')
  }
  
  // 컴포넌트 마운트 시 사용자 정보 로드
  onMounted(() => {
    loadUserInfo()
  })
  
  // 사용자 정보 변경 감지 (세션 변경 시)
  watch(() => userInfo.value, (newUserInfo) => {
    console.log('사용자 정보 변경됨:', newUserInfo)
  }, { deep: true })
  
  // 주기적으로 사용자 정보 확인 (선택사항)
  setInterval(() => {
    loadUserInfo()
  }, 30000) // 30초마다 확인
  </script>
  
  <style scoped>
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    padding-bottom: 20px;
    border-bottom: 1px solid #2a2f3e;
  }
  
  .header h1 {
    font-size: 28px;
    font-weight: bold;
    margin: 0;
  }
  
  .header-right {
    display: flex;
    align-items: center;
    gap: 20px;
  }
  
  .user-profile {
    display: flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;
    padding: 8px 12px;
    border-radius: 8px;
    transition: background-color 0.3s ease;
  }
  
  .user-profile:hover {
    background-color: #2a2f3e;
  }
  
  .profile-img {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background-color: #3a57e8;
    transition: transform 0.2s ease;
  }
  
  .user-profile:hover .profile-img {
    transform: scale(1.05);
  }
  
  .user-info {
    display: flex;
    flex-direction: column;
  }
  
  .user-name {
    font-weight: bold;
    font-size: 14px;
  }
  
  .user-role {
    font-size: 12px;
    color: #8a92a6;
  }
  
  /* 반응형 디자인 */
  @media (max-width: 768px) {
    .header h1 {
      font-size: 24px;
    }
    
    .header-right {
      gap: 15px;
    }
    
    .user-profile {
      padding: 6px 8px;
    }
    
    .profile-img {
      width: 35px;
      height: 35px;
    }
    
    .user-name {
      font-size: 13px;
    }
    
    .user-role {
      font-size: 11px;
    }
  }
  
  @media (max-width: 480px) {
    .header {
      flex-direction: column;
      gap: 15px;
      align-items: flex-start;
    }
    
    .header h1 {
      font-size: 20px;
    }
    
    .header-right {
      width: 100%;
      justify-content: space-between;
    }
  }
  </style> 