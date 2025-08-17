#!/usr/bin/env python3
import numpy as np
import rclpy
from rclpy.node import Node
from std_msgs.msg import Float32MultiArray
from geometry_msgs.msg import Point

# --------- 캘리브레이션 대응점 (SLAM <-> GPS 평면) ----------
# [ [SLAM_X, SLAM_Y], [GPS_LAT, GPS_LON] ]
# PAIRS = [
#     [[0.0,   0.0],   [0.0,   0.0]],
#     [[10.0, 10.10],  [10.0, 10.10]],
#     [[20.0, 10.0],   [20.0, 10.0]],
#     [[34.0, 15.0],   [34.0, 15.0]],
# ]

# 스마트폰 GPS로 측정한 데이터
# # [ [SLAM_X, SLAM_Y], [GPS_LAT, GPS_LON] ]
# PAIRS = [
#     [[-0.589,  0.043], [35.17963, 126.80104]],
#     [[12.585,  2.460], [35.17963, 126.80109]],
#     [[12.624, -1.274], [35.17960, 126.80108]],
#     [[12.781, -5.062], [35.17958, 126.80108]],
#     [[ 8.279, -4.786], [35.17958, 126.80104]],
#     [[ 4.296, -4.813], [35.17958, 126.80102]],
#     [[ 0.491, -4.774], [35.17958, 126.80097]],
# ]



# 구글 지도로 획득한 데이터
# # [ [SLAM_X, SLAM_Y], [GPS_LAT, GPS_LON] ]
# PAIRS = [
#     [[-0.589,  0.043], [35.179629, 126.800996]],
#     [[12.585,  2.460], [35.179660, 126.801128]],
#     [[12.624, -1.274], [35.179631, 126.801128]],
#     [[12.781, -5.062], [35.179608, 126.801128]],
#     [[ 8.279, -4.786], [35.179608, 126.801114]],
#     [[ 4.296, -4.813], [35.179608, 126.801018]],
#     [[ 0.491, -4.774], [35.179610, 126.800995]],
# ]

flag = False

# PAIRS = [
#     [[-0.589,  0.043], [35.17964, 126.80097]],
#     [[ 7.008,  2.999], [35.179660399999996, 126.80102440000002]],
#     [[12.585,  2.460], [35.17965614999999, 126.80106690000001]],
#     [[12.624, -1.274], [35.179628949999994, 126.80106690000001]],
#     [[12.781, -5.062], [35.179602749999995, 126.80106790000001]],
#     [[ 8.279, -4.786], [35.1796043, 126.80103800000002]],
#     [[ 4.296, -4.813], [35.1796043, 126.80100825000001]],
#     [[ 0.491, -4.774], [35.1796043, 126.80097850000001]],
# ]

PAIRS = [
    [[ 0.037, -0.103], [35.179600, 126.800995]],
    [[ 5.603,  0.340], [35.179600, 126.800935]],
    [[ 5.102,  8.196], [35.179535, 126.800935]],
    [[ 4.386, 16.246], [35.179470, 126.800935]],
    [[ 4.386, 16.246], [35.179470, 126.801017]],
    [[-3.500,  7.467], [35.179535, 126.801017]],
    [[-2.956, -0.148], [35.179600, 126.801017]],
]



class PosConverter(Node):
    def __init__(self):
        super().__init__('pos_converter_node')

        # --------- 파라미터 ---------
        self.publish_hz = 1.0
        self.publish_period_ns = int(1e9 / max(self.publish_hz, 1e-6))
        self._last_pub = self.get_clock().now()

        # --------- 유사변환 파라미터 ---------
        self.calibrated = False
        self.s = 1.0
        self.R = np.eye(2)
        self.t = np.zeros(2)
        self.Rt = np.eye(2)

        # --------- 캘리브레이션 ---------
        self._calibrate_from_pairs()

        # --------- Pub/Sub ---------
        self.pub_gps = self.create_publisher(Point, '/gps_ll_out', 10)   # x=lat, y=lon (평면)
        self.pub_xy  = self.create_publisher(Point, '/pose_xy_out', 10)  # x,y in SLAM

        # 입력을 /robot_xyyaw(Float32MultiArray: [x,y,yaw])로 변경
        self.create_subscription(Float32MultiArray, '/robot_xyyaw', self.on_xyyaw, 10)
        self.create_subscription(Point, '/gps_ll_in', self.on_gps, 10)

        self.get_logger().info('pos_converter_node ready (SLAM <-> GPS planar)')

    # ---------- Calibration ----------
    def _calibrate_from_pairs(self):
        try:
            if len(PAIRS) < 2:
                self.get_logger().error('Need at least 2 point pairs for similarity fit.')
                return
            X = np.array([slam for slam, _ in PAIRS], dtype=float)  # SLAM
            Y = np.array([gps  for _, gps in PAIRS], dtype=float)   # GPS-like

            if np.linalg.matrix_rank(X - X.mean(0)) < 2 or np.linalg.matrix_rank(Y - Y.mean(0)) < 2:
                self.get_logger().error('Degenerate PAIRS (rank<2). Provide non-collinear points.')
                return

            self.s, self.R, self.t = self._fit_similarity(X, Y)
            self.Rt = self.R.T
            self.calibrated = True
            self.get_logger().info(f'Calibrated: s={self.s:.6f}, R=\n{self.R}\n t={self.t}')
        except Exception as e:
            self.get_logger().error(f'Calibration failed: {e}')

    @staticmethod
    def _fit_similarity(X: np.ndarray, Y: np.ndarray):
        mu_x = X.mean(axis=0); mu_y = Y.mean(axis=0)
        Xc = X - mu_x; Yc = Y - mu_y
        H = (Xc.T @ Yc) / X.shape[0]
        U, S, Vt = np.linalg.svd(H)
        R = Vt.T @ U.T
        if np.linalg.det(R) < 0:
            Vt[1, :] *= -1.0
            R = Vt.T @ U.T
        var_x = np.mean(np.sum(Xc**2, axis=1))
        s = S.sum() / max(var_x, 1e-12)
        t = mu_y - s * (R @ mu_x)
        return float(s), R, t

    # ---------- Callbacks ----------
    def on_xyyaw(self, msg: Float32MultiArray):
        """SLAM (x,y) -> GPS 평면 (lat,lon) : /robot_xyyaw([x,y,yaw]) 사용"""
        if not self.calibrated:
            return

        data = list(msg.data or [])
        if len(data) < 2:
            return

        now = self.get_clock().now()
        if (now - self._last_pub).nanoseconds < self.publish_period_ns:
            return

        px = float(data[0])
        py = float(data[1])
        p = np.array([px, py], dtype=float)

        g = self.s * (self.R @ p) + self.t  # -> GPS 평면

        out = Point()
        # 실제 변환값을 내고 싶으면 아래 주석 해제
        out.x = float(g[0])  # lat-like
        out.y = float(g[1])  # lon-like

        # 현재 테스트 고정값 유지 중이면 아래 라인 사용
        # global flag
        # if flag == True:
        #     out.x = 35.17963
        #     out.y = 126.80104
        #     flag = False
        # else:
        #     out.x = 35.18122
        #     out.y = 126.80045
        #     flag = True

        out.z = 0.0
        self.pub_gps.publish(out)

        self._last_pub = now

    def on_gps(self, msg: Point):
        """GPS 평면 (lat,lon) -> SLAM (x,y)"""
        if not self.calibrated:
            return

        g = np.array([float(msg.x), float(msg.y)], dtype=float)
        p = self.Rt @ ((g - self.t) / max(self.s, 1e-12))  # -> SLAM

        out = Point()
        # 실제 변환값을 내고 싶으면 아래 주석 해제
        out.x = float(p[0])
        out.y = float(p[1])

        # 현재 테스트 고정값 유지 중이면 아래 라인 사용
        # out.x = 100.0
        # out.y = 100.0

        out.z = msg.z
        self.pub_xy.publish(out)

def main(args=None):
    rclpy.init(args=args)
    node = PosConverter()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
