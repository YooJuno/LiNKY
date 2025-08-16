FROM node:lts-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:stable-alpine

# nginx 설정 파일 복사
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 빌드된 파일들을 customer 디렉토리에 복사
COPY --from=builder /app/dist /usr/share/nginx/html/customer

# nginx 설정 디렉토리 생성 및 권한 설정
RUN mkdir -p /usr/share/nginx/html/customer/assets && \
    chmod -R 755 /usr/share/nginx/html/customer && \
    chown -R nginx:nginx /usr/share/nginx/html/customer

# nginx 설정 테스트
RUN nginx -t

EXPOSE 7081

# nginx 시작
CMD ["nginx", "-g", "daemon off;"]