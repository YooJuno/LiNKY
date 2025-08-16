<template>
  <div class="not-found-container">
    <div class="not-found-card">
      <div class="card-header">
        <h1 class="error-title">404</h1>
        <p class="error-subtitle">페이지를 찾을 수 없습니다</p>
      </div>
      
      <div class="card-content">
        <div class="error-content">
          <div class="error-icon">
            <v-icon class="icon">mdi-alert-circle-outline</v-icon>
          </div>
          
          <div class="error-message">
            <h2>요청하신 페이지가 존재하지 않습니다</h2>
            <p>URL을 다시 확인하거나 아래 버튼을 클릭하여 메인 페이지로 이동하세요.</p>
          </div>
          
          <div class="error-actions">
            <button class="action-btn primary-btn" @click="goToMain">
              <v-icon class="btn-icon">mdi-home</v-icon>
              메인으로 이동
            </button>
            <button class="action-btn secondary-btn" @click="goBack">
              <v-icon class="btn-icon">mdi-arrow-left</v-icon>
              이전 페이지
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'NotFound',
  methods: {
    goToMain() {
      // 환경에 따른 경로 설정
      const isDevelopment = import.meta.env.DEV
      const prefix = isDevelopment ? '' : '/admin'
      this.$router.push(`${prefix}`)
    },
    goBack() {
      this.$router.go(-1)
    }
  }
}
</script>

<style scoped>
.not-found-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #1a1f2e 0%, #2a2f3e 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.not-found-card {
  background-color: #222738;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  max-width: 600px;
  width: 100%;
  overflow: hidden;
}

.card-header {
  background: linear-gradient(135deg, #3a57e8 0%, #5c7cfa 100%);
  padding: 40px 30px;
  text-align: center;
  color: white;
}

.error-title {
  font-size: 6rem;
  font-weight: bold;
  margin: 0;
  text-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
  line-height: 1;
}

.error-subtitle {
  font-size: 1.5rem;
  margin: 10px 0 0 0;
  opacity: 0.9;
  font-weight: 300;
}

.card-content {
  padding: 40px 30px;
}

.error-content {
  text-align: center;
}

.error-icon {
  margin-bottom: 30px;
}

.error-icon .icon {
  font-size: 4rem;
  color: #ff6b6b;
}

.error-message h2 {
  color: #b6bace;
  font-size: 1.8rem;
  margin: 0 0 15px 0;
  font-weight: 600;
}

.error-message p {
  color: #8a92a6;
  font-size: 1.1rem;
  line-height: 1.6;
  margin: 0 0 40px 0;
}

.error-actions {
  display: flex;
  gap: 16px;
  justify-content: center;
  flex-wrap: wrap;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  text-decoration: none;
}

.primary-btn {
  background: linear-gradient(135deg, #3a57e8 0%, #5c7cfa 100%);
  color: white;
}

.primary-btn:hover {
  background: linear-gradient(135deg, #2a47d8 0%, #4c6cea 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(58, 87, 232, 0.4);
}

.secondary-btn {
  background-color: #2a2f3e;
  color: #b6bace;
  border: 2px solid #3a57e8;
}

.secondary-btn:hover {
  background-color: #3a57e8;
  color: white;
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(58, 87, 232, 0.3);
}

.btn-icon {
  font-size: 1.2rem;
}

/* 반응형 디자인 */
@media (max-width: 768px) {
  .not-found-container {
    padding: 16px;
  }
  
  .card-header {
    padding: 30px 20px;
  }
  
  .error-title {
    font-size: 4rem;
  }
  
  .error-subtitle {
    font-size: 1.2rem;
  }
  
  .card-content {
    padding: 30px 20px;
  }
  
  .error-message h2 {
    font-size: 1.5rem;
  }
  
  .error-message p {
    font-size: 1rem;
  }
  
  .error-actions {
    flex-direction: column;
    align-items: center;
  }
  
  .action-btn {
    width: 100%;
    max-width: 250px;
    justify-content: center;
  }
}

@media (max-width: 480px) {
  .error-title {
    font-size: 3rem;
  }
  
  .error-subtitle {
    font-size: 1rem;
  }
  
  .error-icon .icon {
    font-size: 3rem;
  }
  
  .error-message h2 {
    font-size: 1.3rem;
  }
  
  .error-message p {
    font-size: 0.9rem;
  }
}
</style>
