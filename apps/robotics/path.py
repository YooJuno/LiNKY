import matplotlib.pyplot as plt

# SLAM 좌표
# slam_points = [
#     [-0.589,  0.043],
#     [ 7.008,  2.999],
#     [12.585,  2.460],
#     [12.624, -1.274],
#     [12.781, -5.062],
#     [ 8.279, -4.786],
#     [ 4.296, -4.813],
#     [ 0.491, -4.774],
# ]

# GPS 좌표 (위도, 경도)
# gps_points = [
#     [35.17964, 126.80097], 
#     [35.179660399999996, 126.80102440000002], 
#     [35.17965614999999, 126.80106690000001], 
#     [35.179628949999994, 126.80106690000001], 
#     [35.179602749999995, 126.80106790000001],
#     [35.1796043, 126.80103800000002], 
#     [35.1796043, 126.80100825000001], 
#     [35.1796043, 126.80097850000001]]

slam_points = [
    [-0.090, 0.004],
    [5.559, 0.436],
    [5.057, 7.843],
    # [5.608, 11.958],
    [4.208, 15.958],
    [-4.538, 15.413],
    [-3.482, 7.500],
    [-3.312, 0.004]
]

gps_points = [
    [35.179600, 126.800995], 
    [35.179600, 126.800935], 
    [35.179535, 126.800935], 
    [35.179470, 126.800935], 
    [35.179470, 126.801017], 
    [35.179535, 126.801017], 
    [35.179600, 126.801017]
]


# SLAM x,y 분리
slam_x = [p[0] for p in slam_points]
slam_y = [p[1] for p in slam_points]

# GPS lat, lon 분리
gps_lat = [p[0] for p in gps_points]
gps_lon = [p[1] for p in gps_points]

plt.figure(figsize=(10, 5))

# SLAM 경로
plt.subplot(1, 2, 1)
plt.plot(slam_x, slam_y, 'o-', color='blue')
for i, (x, y) in enumerate(zip(slam_x, slam_y)):
    plt.text(x, y, str(i+1), fontsize=9, ha='right')
plt.title("SLAM Path")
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
