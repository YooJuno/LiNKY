import matplotlib.pyplot as plt

# SLAM 좌표
slam_points = [
    [ 0.037, -0.103],
    [ 5.603,  0.340],
    [ 5.102,  8.196],
    [ 4.386, 16.246],
    [-3.001, 16.013],
    [-3.500,  7.467],
    [-2.956, -0.148]
]

# GPS 좌표 (위도, 경도)
gps_points = [
    [35.179600, 126.800995],
    [35.179600, 126.800935],
    [35.179535, 126.800935],
    [35.179470, 126.800935],
    [35.179470, 126.801017],
    [35.179535, 126.801017],
    [35.179600, 126.801017]
]

# 시계 방향 180도 회전: (x, y) -> (-x, -y)
rotated_slam_points = [[-x, -y] for x, y in slam_points]

# SLAM x,y 분리
slam_x = [p[0] for p in rotated_slam_points]
slam_y = [p[1] for p in rotated_slam_points]

# GPS lat, lon 분리
gps_lat = [p[0] for p in gps_points]
gps_lon = [p[1] for p in gps_points]

plt.figure(figsize=(10, 5))

# SLAM 경로 (회전 적용)
plt.subplot(1, 2, 1)
plt.plot(slam_x, slam_y, 'o-', color='blue')
for i, (x, y) in enumerate(zip(slam_x, slam_y)):
    plt.text(x, y, str(i+1), fontsize=9, ha='right')
plt.title("SLAM Path (Rotated 180° CW)")
plt.xlabel("X")
plt.ylabel("Y")
plt.axis("equal")
plt.grid(True)

# GPS 경로
plt.subplot(1, 2, 2)
plt.plot(gps_lon, gps_lat, 'o-', color='green')
for i, (lat, lon) in enumerate(zip(gps_lat, gps_lon)):
    plt.text(lon, lat, str(i+1), fontsize=9, ha='right')
plt.title("GPS Path")
plt.xlabel("Longitude")
plt.ylabel("Latitude")
plt.axis("equal")
plt.grid(True)

plt.tight_layout()
plt.show()
