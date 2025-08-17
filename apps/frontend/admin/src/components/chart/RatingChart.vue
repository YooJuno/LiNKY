<template>
  <div class="rating-chart-container">
    <div class="chart-bars">
      <div 
        v-for="(value, index) in data" 
        :key="index"
        class="chart-bar-item"
      >
        <div class="bar-label">{{ categories[index] }}</div>
        <div class="bar-container">
          <div 
            class="bar-fill"
            :style="{ 
              width: `${(value / maxValue) * 100}%`,
              backgroundColor: colors[index] || '#3a57e8'
            }"
          ></div>
          <div class="bar-value">{{ value }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  data: {
    type: Array,
    default: () => []
  },
  categories: {
    type: Array,
    default: () => []
  },
  colors: {
    type: Array,
    default: () => ['#ff6b6b', '#ffa726', '#ffd54f', '#66bb6a', '#42a5f5']
  },
  height: {
    type: [String, Number],
    default: 200
  }
})

const maxValue = computed(() => {
  console.log('RatingChart maxValue computed 실행:', props.data)
  if (props.data.length === 0) return 1
  const max = Math.max(...props.data, 1)
  console.log('RatingChart maxValue 결과:', max)
  return max
})
</script>

<style scoped>
.rating-chart-container {
  width: 100%;
  height: v-bind(height + 'px');
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 10px 0;
  border: 1px solid #3a57e8;
  border-radius: 8px;
  background-color: #222738;
}

.chart-bars {
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100%;
  justify-content: space-between;
}

.chart-bar-item {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 20px;
}

.bar-label {
  min-width: 30px;
  font-size: 12px;
  color: #8a92a6;
  text-align: right;
  font-weight: 500;
}

.bar-container {
  flex: 1;
  height: 16px;
  background-color: #2a2f3e;
  border-radius: 8px;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
}

.bar-fill {
  height: 100%;
  border-radius: 8px;
  transition: width 0.3s ease;
  min-width: 4px;
}

.bar-value {
  position: absolute;
  right: 8px;
  font-size: 10px;
  color: #ffffff;
  font-weight: 600;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}
</style>
