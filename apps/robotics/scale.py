gps_start = (35.179640, 126.800970)  # 고정 시작점 (lat, lon)

gps_points = [
    [35.179627, 126.801020],
    [35.179651, 126.801084],
    [35.179646, 126.801134],
    [35.179614, 126.801134],
    [35.179584, 126.801134],
    [35.179585, 126.801100],
    [35.179585, 126.801065],
    [35.179585, 126.801030],
]

# 1) 첫 점을 시작점으로 translation
first_lat, first_lon = gps_points[0]
t_lat = gps_start[0] - first_lat
t_lon = gps_start[1] - first_lon

translated = [[lat + t_lat, lon + t_lon] for lat, lon in gps_points]

# 2) 시작점 기준으로 스케일링 (시작점은 고정)
scale = 0.85  # 예: 80% 축소
scaled = []
for lat, lon in translated:
    d_lat = lat - gps_start[0]
    d_lon = lon - gps_start[1]
    new_lat = gps_start[0] + d_lat * scale
    new_lon = gps_start[1] + d_lon * scale
    scaled.append([new_lat, new_lon])

# === 최종 결과 2차원 배열 ===
print(scaled)
