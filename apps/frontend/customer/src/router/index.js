import { createRouter, createWebHistory } from 'vue-router'

// 컴포넌트들을 정적 import로 로드 (MIME 타입 오류 방지)
import WelcomeScreen from '../components/01_WelcomeScreen.vue'
import HowToUseScreen from '../components/02_HowToUseScreen.vue'
import TermsAgreementScreen from '../components/03_TermsAgreementScreen.vue'
import PhotoSelectionScreen from '../components/04_PhotoSelectionScreen.vue'
import CameraCapture from '../components/05_CameraCapture.vue'
import LocationSettingScreen from '../components/07_LocationSettingScreen.vue'
import DeliveryTrackingScreen from '../components/08_DeliveryTrackingScreen.vue'
import FoodCompartmentScreen from '../components/10_FoodCompartmentScreen.vue'
import SurveyScreen from '../components/11_SurveyScreen.vue'

const routes = [
  {
    path: '/customer/',
    redirect: '/customer/welcome'
  },
  {
    path: '/customer/welcome',
    name: 'Welcome',
    component: WelcomeScreen,
    meta: { progress: 0 }
  },
  {
    path: '/customer/how-to-use',
    name: 'HowToUse',
    component: HowToUseScreen,
    meta: { progress: 15 }
  },
  {
    path: '/customer/terms-agreement',
    name: 'TermsAgreement',
    component: TermsAgreementScreen,
    meta: { progress: 30 }
  },
  {
    path: '/customer/photo-selection',
    name: 'PhotoSelection',
    component: PhotoSelectionScreen,
    meta: { progress: 45 }
  },
  {
    path: '/customer/camera-capture',
    name: 'CameraCapture',
    component: CameraCapture,
    meta: { progress: 60 }
  },
  {
    path: '/customer/location-setting',
    name: 'LocationSetting',
    component: LocationSettingScreen,
    meta: { progress: 75 }
  },
  {
    path: '/customer/delivery-tracking',
    name: 'DeliveryTracking',
    component: DeliveryTrackingScreen,
    meta: { progress: 90 }
  },
  {
    path: '/customer/food-compartment',
    name: 'FoodCompartment',
    component: FoodCompartmentScreen,
    meta: { progress: 95 }
  },
  {
    path: '/customer/survey',
    name: 'Survey',
    component: SurveyScreen,
    meta: { progress: 100 },
    props: (route) => ({ orderCode: route.query.code })
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 전역 라우터 가드 - 새로고침 시 Welcome 페이지로 리다이렉트
router.beforeEach((to, from, next) => {
  // 새로고침 감지 (from.name이 없고 to.name이 있는 경우)
  if (!from.name && to.name && to.name !== 'Welcome') {
    console.log('새로고침 감지됨, Welcome 페이지로 리다이렉트')
    next({ name: 'Welcome' })
    return
  }
  
  // 정상적인 네비게이션
  next()
})

export default router
