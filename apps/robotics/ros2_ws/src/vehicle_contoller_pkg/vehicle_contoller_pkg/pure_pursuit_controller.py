#!/usr/bin/env python3
import math
from typing import List, Tuple, Optional

import rclpy
from rclpy.node import Node
from rclpy.qos import QoSProfile, QoSDurabilityPolicy, QoSReliabilityPolicy
from std_msgs.msg import Float32MultiArray, Bool

import matplotlib.pyplot as plt

# ===== 제어 파라미터 =====
WHEELBASE         = 0.22
LOOKAHEAD         = 1.5
STEER_LIMIT_DEG   = 30.0
TARGET_SPEED_NORM = 0.65
CTRL_HZ           = 30.0
K_STEER           = 1.0

# ===== 토픽 =====
POSE_TOPIC        = '/robot_xyyaw'         # Float32MultiArray: [x,y,yaw]
WAYPTS_TOPIC      = '/waypoints'           # 수동 경로 모드(있으면 우선)
CTRL_TOPIC        = 'vehicle_control'
DRIVE_EN_TOPIC    = '/drive_enable'
GOAL_XY_TOPIC     = '/customer_goal_xy'    # Float32MultiArray: [x,y]
GOAL_LLH_TOPIC    = '/customer_goal_latlon'# Float32MultiArray: [lat,lon]
VIA_XY_TOPIC      = '/via_xy'              # Float32MultiArray: [x1,y1, x2,y2, ...]

# ===== 직선 경로 생성 옵션 =====
LINE_DS           = 0.10  # 세그먼트 샘플 간격[m]
GOAL_TOL          = 0.30  # 목표 도달 판정 반경[m]

# ===== 위경도 → 로컬 XY 변환 (필요 시) =====
ORIGIN_LAT        = 35.179634   # 지도의 (0,0)에 대응하는 기준 위도
ORIGIN_LON        = 126.801002  # 지도의 (0,0)에 대응하는 기준 경도
MAP_ROT_YAW_RAD   = 0.0         # ENU→map 회전(라디안). 맵이 북/동축과 틀어졌으면 보정

def clamp(v, lo, hi):
    return lo if v < lo else hi if v > hi else v

def ll_to_xy(lat: float, lon: float) -> Tuple[float,float]:
    lat0 = math.radians(ORIGIN_LAT)
    m_per_deg_lat = 111320.0
    m_per_deg_lon = 111320.0 * math.cos(lat0)
    x_enu = (lon - ORIGIN_LON) * m_per_deg_lon
    y_enu = (lat - ORIGIN_LAT) * m_per_deg_lat
    c = math.cos(MAP_ROT_YAW_RAD); s = math.sin(MAP_ROT_YAW_RAD)
    x_map =  c * x_enu + s * y_enu
    y_map = -s * x_enu + c * y_enu
    return (x_map, y_map)

def densify_lines(anchors: List[Tuple[float,float]], ds: float) -> List[Tuple[float,float]]:
    if len(anchors) <= 1: return anchors[:]
    out: List[Tuple[float,float]] = [anchors[0]]
    for i in range(len(anchors)-1):
        ax, ay = anchors[i]; bx, by = anchors[i+1]
        dx, dy = bx - ax, by - ay
        dist = math.hypot(dx, dy)
        if dist <= ds:
            out.append((bx, by)); continue
        n = int(dist // ds)
        inv = 1.0 / max(dist, 1e-9)
        for k in range(1, n+1):
            t = min(1.0, (k * ds) * inv)
            out.append((ax + dx*t, ay + dy*t))
        if out[-1] != (bx, by):
            out.append((bx, by))
    return out

class PurePursuit(Node):
    def __init__(self):
        super().__init__('pure_pursuit_controller_node')

        self.L         = float(WHEELBASE)
        self.Ld        = float(LOOKAHEAD)
        self.steer_lim = float(STEER_LIMIT_DEG)
        self.v_cmd     = float(TARGET_SPEED_NORM)
        self.hz        = float(CTRL_HZ)
        self.k_steer   = float(K_STEER)

        # 상태
        self.path: List[Tuple[float, float]] = []
        self.have_pose = False
        self.drive_enabled = False
        self.manual_path_mode = False     # /waypoints 수신 시 True
        self.goal_xy: Optional[Tuple[float,float]] = None
        self.via_xy: List[Tuple[float,float]] = []

        self.x = 0.0; self.y = 0.0; self.yaw = 0.0
        self.last_near_idx = 0

        # 구독/퍼블리시
        self.create_subscription(Float32MultiArray, POSE_TOPIC, self.pose_cb, 20)

        latched_qos = QoSProfile(depth=1,
                                 durability=QoSDurabilityPolicy.TRANSIENT_LOCAL,
                                 reliability=QoSReliabilityPolicy.RELIABLE)
        self.create_subscription(Float32MultiArray, WAYPTS_TOPIC, self.waypoints_cb, latched_qos)
        self.create_subscription(Bool, DRIVE_EN_TOPIC, self.drive_en_cb, 10)
        self.create_subscription(Float32MultiArray, GOAL_XY_TOPIC, self.goal_xy_cb, 10)
        self.create_subscription(Float32MultiArray, GOAL_LLH_TOPIC, self.goal_llh_cb, 10)
        self.create_subscription(Float32MultiArray, VIA_XY_TOPIC, self.via_xy_cb, 10)

        self.ctrl_pub = self.create_publisher(Float32MultiArray, CTRL_TOPIC, 10)
        self.timer = self.create_timer(1.0 / self.hz, self.on_timer)

        # 뷰어
        plt.ion()
        self.fig, self.ax = plt.subplots(figsize=(7,6))
        self.ax.set_title("Pure Pursuit — Live 2D")
        self.ax.set_xlabel("X [m]"); self.ax.set_ylabel("Y [m]")
        self.ax.grid(True); self.ax.set_aspect('equal', adjustable='box')
        (self.artist_path,)   = self.ax.plot([], [], '-',  label='Path')
        (self.artist_traj,)   = self.ax.plot([], [], '--', label='Trajectory')
        (self.artist_pose,)   = self.ax.plot([], [], 'o',  label='Pose')
        (self.artist_target,) = self.ax.plot([], [], 'x',  label='Target')
        self.artist_via = self.ax.scatter([], [], marker='s', label='Via')
        self.traj_x: List[float] = []; self.traj_y: List[float] = []
        self.ax.legend(loc='best')

        self.get_logger().info("pure_pursuit_controller_node ready (auto straight path to customer goal + live 2D)")

    # ---------- Callbacks ----------
    def drive_en_cb(self, msg: Bool):
        self.drive_enabled = bool(msg.data)

    def waypoints_cb(self, msg: Float32MultiArray):
        data = list(msg.data or [])
        n = (len(data)//2)*2
        if n < 4:
            self.get_logger().warning("/waypoints too short; ignore")
            return
        pts: List[Tuple[float,float]] = []
        for i in range(0, n, 2):
            x = float(data[i]); y = float(data[i+1])
            if math.isfinite(x) and math.isfinite(y):
                pts.append((x, y))
        if len(pts) < 2:
            self.get_logger().warning("/waypoints invalid; ignore")
            return
        self.path = pts
        self.manual_path_mode = True
        self.last_near_idx = 0
        self.get_logger().info(f"[MANUAL] Waypoints applied: {len(self.path)} pts")
        self._viewer_refresh(full=True)

    def goal_xy_cb(self, msg: Float32MultiArray):
        data = list(msg.data or [])
        if len(data) < 2: return
        gx, gy = float(data[0]), float(data[1])
        if not (math.isfinite(gx) and math.isfinite(gy)): return
        self.goal_xy = (gx, gy)
        self.manual_path_mode = False
        self.get_logger().info(f"[AUTO] Customer goal XY set: ({gx:.3f},{gy:.3f})")

    def goal_llh_cb(self, msg: Float32MultiArray):
        data = list(msg.data or [])
        if len(data) < 2: return
        lat, lon = float(data[0]), float(data[1])
        if not (math.isfinite(lat) and math.isfinite(lon)): return
        gx, gy = ll_to_xy(lat, lon)
        self.goal_xy = (gx, gy)
        self.manual_path_mode = False
        self.get_logger().info(f"[AUTO] Customer goal LatLon→XY: ({lat:.6f},{lon:.6f}) → ({gx:.3f},{gy:.3f})")

    def via_xy_cb(self, msg: Float32MultiArray):
        data = list(msg.data or [])
        n = (len(data)//2)*2
        vias: List[Tuple[float,float]] = []
        for i in range(0, n, 2):
            x = float(data[i]); y = float(data[i+1])
            if math.isfinite(x) and math.isfinite(y):
                vias.append((x, y))
        self.via_xy = vias
        if vias:
            self.get_logger().info(f"[AUTO] Via points updated: {len(vias)}")
        self._viewer_refresh(full=True)

    def pose_cb(self, msg: Float32MultiArray):
        data = list(msg.data or [])
        if len(data) < 2: return
        self.x = float(data[0]); self.y = float(data[1])
        if len(data) >= 3 and math.isfinite(float(data[2])):
            self.yaw = float(data[2])
        self.have_pose = True

    # ---------- Core ----------
    def nearest_index(self) -> int:
        if not self.path: return 0
        start = max(0, self.last_near_idx - 50)
        best_i = start; best_d2 = float('inf')
        for i in range(start, len(self.path)):
            px, py = self.path[i]
            d2 = (px - self.x) ** 2 + (py - self.y) ** 2
            if d2 < best_d2:
                best_d2 = d2; best_i = i
            else:
                if i - best_i > 200: break
        self.last_near_idx = best_i
        return best_i

    def target_index(self, near_i: int) -> int:
        if near_i >= len(self.path) - 1:
            return len(self.path) - 1
        acc = 0.0; i = near_i
        while i < len(self.path) - 1 and acc < self.Ld:
            x0, y0 = self.path[i]; x1, y1 = self.path[i + 1]
            acc += math.hypot(x1 - x0, y1 - y0)
            i += 1
        return min(i, len(self.path) - 1)

    def build_auto_path_if_needed(self):
        if self.manual_path_mode:  # 수동 경로가 우선
            return
        if self.goal_xy is None or not self.have_pose:
            return
        anchors: List[Tuple[float,float]] = [(self.x, self.y)]
        anchors += self.via_xy
        anchors += [self.goal_xy]
        self.path = densify_lines(anchors, LINE_DS)
        self.last_near_idx = 0
        self._viewer_refresh(full=True)

    def on_timer(self):
        # 자동 경로 작성(목표/경유 바뀌었거나 초기 상태)
        self.build_auto_path_if_needed()

        if not self.have_pose or len(self.path) < 2:
            self.publish_control(0.0, 0.0)
            self._viewer_refresh()
            return
        if not self.drive_enabled:
            self.publish_control(0.0, 0.0)
            self._viewer_refresh()
            return

        ni = self.nearest_index()
        ti = self.target_index(ni)
        tx, ty = self.path[ti]

        dx = tx - self.x; dy = ty - self.y
        cy = math.cos(self.yaw); sy = math.sin(self.yaw)
        x_b = cy * dx + sy * dy
        y_b = sy * dx - cy * dy

        if x_b < 0.0 and ti < len(self.path) - 1:
            ti = min(ti + 5, len(self.path) - 1)
            tx, ty = self.path[ti]
            dx = tx - self.x; dy = ty - self.y
            x_b = cy * dx + sy * dy
            y_b = sy * dx - cy * dy

        Ld_eff = max(0.2, math.hypot(x_b, y_b))
        kappa = 2.0 * y_b / (Ld_eff * Ld_eff)
        steer_deg = math.degrees(math.atan(self.L * kappa)) * self.k_steer
        steer_deg = clamp(steer_deg, -self.steer_lim, self.steer_lim)

        # 목표 도달 시 속도 0
        end_x, end_y = self.path[-1]
        dist_goal = math.hypot(end_x - self.x, end_y - self.y)
        v_cmd = 0.0 if dist_goal < GOAL_TOL else self.v_cmd

        self.publish_control(steer_deg, v_cmd)

        # 궤적 기록 & 뷰
        self.traj_x.append(self.x); self.traj_y.append(self.y)
        self._viewer_refresh(target=(tx, ty))

    def publish_control(self, steer_deg: float, speed_norm: float):
        m = Float32MultiArray()
        m.data = [float(steer_deg), float(speed_norm)]
        self.ctrl_pub.publish(m)

    # ---------- 2D 뷰어 ----------
    def _viewer_refresh(self, full: bool=False, target: Optional[Tuple[float,float]]=None):
        if full:
            if self.path:
                xs = [p[0] for p in self.path]; ys = [p[1] for p in self.path]
                self.artist_path.set_data(xs, ys)
                # 경유 표시
                if self.via_xy:
                    vx = [v[0] for v in self.via_xy]; vy = [v[1] for v in self.via_xy]
                else:
                    vx, vy = [], []
                self.artist_via.remove()
                self.artist_via = self.ax.scatter(vx, vy, marker='s')

                # 보기 범위 자동 조정
                minx, maxx = min(xs+[self.x]), max(xs+[self.x])
                miny, maxy = min(ys+[self.y]), max(ys+[self.y])
                pad = 1.0
                self.ax.set_xlim(minx - pad, maxx + pad)
                self.ax.set_ylim(miny - pad, maxy + pad)

        self.artist_traj.set_data(self.traj_x, self.traj_y)
        self.artist_pose.set_data([self.x], [self.y])
        if target is not None:
            self.artist_target.set_data([target[0]], [target[1]])
        else:
            self.artist_target.set_data([], [])

        # 헤딩 라인 갱신
        for a in self.ax.lines:
            if getattr(a, '_is_heading', False):
                a.remove()
        hx = self.x + 0.4 * math.cos(self.yaw)
        hy = self.y + 0.4 * math.sin(self.yaw)
        heading_line, = self.ax.plot([self.x, hx], [self.y, hy])
        heading_line._is_heading = True

        plt.pause(0.001)

def main(args=None):
    rclpy.init(args=args)
    node = PurePursuit()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()
        try:
            plt.ioff(); plt.show()
        except Exception:
            pass

if __name__ == '__main__':
    main()
