import { createRouter, createWebHistory } from 'vue-router'
import Login from '../components/pages/Login.vue'
import Administrator from '../components/pages/Administrator.vue'
import Log from '../components/pages/Log.vue'
import RobotStatus from '../components/pages/RobotStatus.vue'
import RobotPosition from '../components/pages/RobotPosition.vue'

import Likes from '../components/pages/Likes.vue'
import DashboardDetail from '../components/pages/DashboardDetial.vue'
import TestSSE from '../components/pages/TESTsse.vue'
import NotFound from '../components/pages/NotFound.vue' 
import { isLoggedIn, isSessionExpired } from '../api/sessionUtils.js'

// 환경에 따른 경로 설정
const isDevelopment = import.meta.env.DEV
const prefix = isDevelopment ? '' : '/admin'
const baseUrl = isDevelopment ? '/admin/' : '/admin/'

const routes = [
  {
    path: `${prefix}/Login`,
    name: 'Login',
    component: Login
  },
  {
    path: `${prefix}`,
    name: 'Administrator',
    component: Administrator,
    meta: { requiresAuth: true }
  },
  {
    path: `${prefix}/dashboard-detail`,
    name: 'DashboardDetail',
    component: DashboardDetail,
    meta: { requiresAuth: true }
  },
  {
    path: `${prefix}/log`,
    name: 'Log',
    component: Log,
    meta: { requiresAuth: true }
  },
  {
    path: `${prefix}/robot-status`,
    name: 'RobotStatus',
    component: RobotStatus,
    meta: { requiresAuth: true }
  },
  {
    path: `${prefix}/robot-position`,
    name: 'RobotPosition',
    component: RobotPosition,
    meta: { requiresAuth: true }
  },
  
  {
    path: `${prefix}/likes`,
    name: 'Likes',
    component: Likes,
    meta: { requiresAuth: true }
  },
  {
    path: `${prefix}/test-sse`,
    name: 'TestSSE',
    component: TestSSE,
    meta: { requiresAuth: true }
  },
  // 404 페이지 - 존재하지 않는 모든 경로를 처리
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: NotFound
  }
]

const router = createRouter({
  history: createWebHistory(baseUrl),
  routes
})

// 라우터 가드 설정
router.beforeEach((to, from, next) => {
  console.log('라우터 가드 실행:',{
    to: to.path,
    toName: to.name,
    isLoggedIn: isLoggedIn(),
    isSessionExpired: isSessionExpired(),
  })
  // 404 페이지는 인증 체크 없이 접근 가능
  if (to.name === 'NotFound') {
    next()
    return
  }
  
  // 세션 만료 확인
  if (isSessionExpired()) {
    next({ name : 'Login'})
    return
  }
  
  // 인증이 필요한 페이지인지 확인
  if (to.meta.requiresAuth) {
    // 로그인 상태 확인
    if (!isLoggedIn()) {
      next({name:'Login'})
      return
    }
  }
  
  // 로그인 페이지에서 이미 로그인된 상태라면 메인 페이지로 리다이렉트
  if (to.name === 'Login' && isLoggedIn()) {
    next('/')
    return
  }
  
  next()
})

export default router 