#!/usr/bin/env python3
import json
import math
from typing import List, Tuple, Optional

import rclpy
from rclpy.node import Node
from rclpy.qos import QoSProfile, QoSDurabilityPolicy, QoSReliabilityPolicy

from std_msgs.msg import Float32MultiArray, String

# ===== 설정 =====
DS_RESAMPLE     = 0.05   # 치밀화 간격 [m]
CORNER_RADIUS   = 1.0    # 코너 필렛 반경 [m] (0이면 비활성화)
ARC_STEP_DEG    = 5.0   # 필렛 원호 샘플 간격(각도) [deg]

POSE_TOPIC      = '/robot_xyyaw'     # Float32MultiArray: [x, y, yaw]
TARGETS_TOPIC   = '/targets_xy'      # Float32MultiArray: [x1,y1, ... , xN,yN] (마지막이 복귀점)
WAYPTS_TOPIC    = '/waypoints'       # Float32MultiArray: [x0,y0,x1,y1,...]

# ---------- 유틸 ----------
def _is_finite_xy(p: Tuple[float, float]) -> bool:
    x, y = p
    return math.isfinite(x) and math.isfinite(y)

def dist(a: Tuple[float, float], b: Tuple[float, float]) -> float:
    dx, dy = a[0] - b[0], a[1] - b[1]
    return math.hypot(dx, dy)

def polyline_length(poly: List[Tuple[float, float]]) -> float:
    return sum(dist(poly[i], poly[i + 1]) for i in range(len(poly) - 1))

def densify(polyline: List[Tuple[float, float]], ds: float) -> List[Tuple[float, float]]:
    ds = max(1e-6, float(ds))
    if len(polyline) < 2:
        return polyline[:]
    out: List[Tuple[float, float]] = []
    for i in range(len(polyline) - 1):
        x0, y0 = polyline[i]
        x1, y1 = polyline[i + 1]
        seg_len = dist((x0, y0), (x1, y1))
        if seg_len < 1e-9:
            continue
        steps = max(1, int(seg_len / ds))
        for k in range(steps):
            t = k / steps
            out.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
    out.append(polyline[-1])
    return out

def nearest_neighbor_seq(start: Tuple[float, float], targets: List[Tuple[float, float]]) -> List[Tuple[float, float]]:
    """고객 순서 초기 해: NN(최근접 이웃). 반환 리스트는 고객들만(출발/복귀 제외)."""
    rem = targets[:]
    cur = start
    seq: List[Tuple[float, float]] = []
    while rem:
        j = min(range(len(rem)), key=lambda k: dist(cur, rem[k]))
        cur = rem.pop(j)
        seq.append(cur)
    return seq

def path_len_start(start: Tuple[float, float], seq: List[Tuple[float, float]], end: Optional[Tuple[float, float]] = None) -> float:
    """경로 길이: start -> seq... -> (optional end)"""
    if not seq:
        return 0.0 if end is None else dist(start, end)
    total = dist(start, seq[0])
    for i in range(len(seq) - 1):
        total += dist(seq[i], seq[i+1])
    if end is not None:
        total += dist(seq[-1], end)
    return total

def two_opt_improve(start: Tuple[float, float], seq: List[Tuple[float, float]], end: Optional[Tuple[float, float]] = None) -> List[Tuple[float, float]]:
    """2-opt로 고객 순서 개선(출발/복귀 고정)"""
    if len(seq) < 3:
        return seq
    best = seq[:]
    improved = True
    while improved:
        improved = False
        best_len = path_len_start(start, best, end)
        for i in range(len(best) - 2):
            for j in range(i + 2, len(best)):
                new_seq = best[:i+1] + best[i+1:j+1][::-1] + best[j+1:]
                new_len = path_len_start(start, new_seq, end)
                if new_len + 1e-6 < best_len:
                    best = new_seq
                    improved = True
                    break
            if improved:
                break
    return best

def _unit(vx, vy):
    n = math.hypot(vx, vy)
    if n < 1e-9: return 0.0, 0.0
    return vx / n, vy / n

def round_corners(poly: List[Tuple[float, float]], r: float, step_deg: float) -> List[Tuple[float, float]]:
    """각 코너를 반경 r로 필렛. 시작/끝점은 그대로. r가 세그 길이보다 크면 자동 축소."""
    if r <= 1e-6 or len(poly) < 3:
        return poly[:]
    out: List[Tuple[float, float]] = [poly[0]]
    for i in range(1, len(poly) - 1):
        p0 = poly[i-1]; p1 = poly[i]; p2 = poly[i+1]
        v1 = (p1[0] - p0[0], p1[1] - p0[1])
        v2 = (p2[0] - p1[0], p2[1] - p1[1])
        L1 = math.hypot(*v1); L2 = math.hypot(*v2)
        if L1 < 1e-6 or L2 < 1e-6:
            out.append(p1); continue
        u1 = _unit(*v1); u2 = _unit(*v2)

        # 코너 각도
        dot = max(-1.0, min(1.0, u1[0]*u2[0] + u1[1]*u2[1]))
        ang = math.acos(dot)
        if ang < 1e-3:  # 거의 일직선
            out.append(p1); continue

        # 양쪽에서 잘라낼 길이 t
        t = r / math.tan(ang / 2.0)
        t = max(0.0, min(t, L1/2.0, L2/2.0))

        # 입/출점
        pin  = (p1[0] - u1[0]*t, p1[1] - u1[1]*t)
        pout = (p1[0] + u2[0]*t, p1[1] + u2[1]*t)

        # 원호 중심/각도 구하기
        # 입/출점에서 각각 법선 방향
        n1 = (-u1[1], u1[0])
        n2 = (-u2[1], u2[0])

        # 원호 중심은 pin/pout에서 코너 내부 쪽으로 r 만큼 이동한 교점
        # 코너 내부 방향(각의 이등분선) 계산
        bis = _unit(u1[0] + u2[0], u1[1] + u2[1])
        if math.hypot(*bis) < 1e-6:
            out.extend([pin, pout])  # 180도 가까움: 직선 연결
            continue
        # center = p1에서 bis 방향으로 r / sin(ang/2)
        off = r / math.sin(ang / 2.0)
        center = (p1[0] - bis[0]*off, p1[1] - bis[1]*off)

        # pin/pout의 극각
        th_in  = math.atan2(pin[1]  - center[1], pin[0]  - center[0])
        th_out = math.atan2(pout[1] - center[1], pout[0] - center[0])

        # 회전 방향 결정(코너 안쪽을 따라 짧은 쪽으로)
        dth = (th_out - th_in)
        while dth >  math.pi: dth -= 2*math.pi
        while dth < -math.pi: dth += 2*math.pi

        # 직전 점에서 pin까지 직선 추가(중복 방지)
        if dist(out[-1], pin) > 1e-6:
            out.append(pin)

        # 원호 샘플링
        step = math.radians(max(1.0, float(step_deg)))
        nseg = max(1, int(abs(dth) / step))
        for k in range(1, nseg):
            th = th_in + dth * (k / nseg)
            out.append((center[0] + r*math.cos(th), center[1] + r*math.sin(th)))

        # pout 추가
        out.append(pout)

    out.append(poly[-1])
    return out

# ---------- 노드 ----------
class PathPlannerNode(Node):
    def __init__(self):
        super().__init__('path_planner_node')

        # 현재 포즈 상태
        self.have_pose = False
        self.odom_xy: Tuple[float, float] = (0.0, 0.0)

        # “한 번만” 계획 상태
        self.start_xy0: Optional[Tuple[float, float]] = None
        self.planned_once: bool = False

        # 타깃
        self.targets_xy: List[Tuple[float, float]] = []
        self.targets_ids: List[str] = []  # [고객…, RETURN_TOKEN]

        # 퍼블리셔 (late-joiner 지원)
        latched_qos = QoSProfile(
            depth=1,
            durability=QoSDurabilityPolicy.TRANSIENT_LOCAL,
            reliability=QoSReliabilityPolicy.RELIABLE,
        )
        self.pub_wp = self.create_publisher(Float32MultiArray, WAYPTS_TOPIC, latched_qos)
        self.pub_visit_order = self.create_publisher(String, '/visit_order', 10)

        # 구독 (라쳇 QoS)
        self.create_subscription(Float32MultiArray, POSE_TOPIC, self.pose_cb, 20)
        self.create_subscription(Float32MultiArray, TARGETS_TOPIC, self.targets_cb, latched_qos)
        self.create_subscription(String, '/targets_order', self.targets_order_cb, latched_qos)

        self.get_logger().info('path_planner_node ready (start locked at targets reception; NN+2opt; rounded corners; pose=/robot_xyyaw)')

    # ---- 콜백 ----
    def pose_cb(self, msg: Float32MultiArray):
        data = list(msg.data or [])
        if len(data) < 2:
            return
        self.odom_xy = (float(data[0]), float(data[1]))
        if not _is_finite_xy(self.odom_xy):
            return
        was_ready = self.have_pose
        self.have_pose = True

        # 웨이포인트가 있고 시작점 잠금이 안됐으면 → 첫 포즈로 잠그고 1회 계획
        if (not was_ready) and (not self.planned_once) and self.start_xy0 is None and self.targets_xy:
            self.start_xy0 = self.odom_xy
            self.plan_once()

    def targets_cb(self, msg: Float32MultiArray):
        # 새 웨이포인트 수신 → 새 미션
        data = list(msg.data or [])
        n = (len(data) // 2) * 2
        if n < 2:
            self.targets_xy = []
            self.get_logger().warning('/targets_xy empty; cleared targets')
        else:
            pts = [(float(data[i]), float(data[i + 1])) for i in range(0, n, 2)]
            # NaN/중복 제거
            uniq: List[Tuple[float, float]] = []
            seen = set()
            for x, y in pts:
                if not (math.isfinite(x) and math.isfinite(y)):
                    continue
                key = (round(x, 4), round(y, 4))
                if key not in seen:
                    seen.add(key)
                    uniq.append((x, y))
            self.targets_xy = uniq
            self.get_logger().info(f'Received {len(self.targets_xy)} target(s) (last is return)')

        self.planned_once = False
        self.start_xy0 = None

        if self.have_pose and self.targets_xy:
            self.start_xy0 = self.odom_xy
            self.plan_once()

    def targets_order_cb(self, msg: String):
        try:
            ids = json.loads(msg.data)
            assert isinstance(ids, list)
            ids = [str(x) for x in ids]
        except Exception as e:
            self.get_logger().warning(f'/targets_order parse error: {e}')
            return
        self.targets_ids = ids
        if self.targets_xy and len(self.targets_xy) != len(self.targets_ids):
            self.get_logger().warning('targets_xy vs targets_ids length mismatch (expect ids: customers + RETURN_TOKEN)')

    # ---- 1회 계획 ----
    def plan_once(self):
        if self.planned_once:
            return
        if self.start_xy0 is None or not _is_finite_xy(self.start_xy0):
            self.get_logger().warning('Locked start pose invalid; skip planning')
            return
        if not self.targets_xy:
            self.get_logger().warning('No targets to plan; skip')
            return

        start = self.start_xy0
        targets = self.targets_xy[:]  # [고객들..., return_pt]

        # --- 복귀점 분리(항상 마지막) ---
        return_pt = None
        customers: List[Tuple[float, float]] = targets[:]
        if len(targets) >= 2:
            return_pt = targets[-1]
            customers = targets[:-1]

        # 1) 고객 순서: NN 초기해 → 2-opt 개선
        seq0 = nearest_neighbor_seq(start, customers)
        seq = two_opt_improve(start, seq0, return_pt)

        # order: [start, c1, c2, ..., (return)]
        order: List[Tuple[float, float]] = [start] + seq + ([return_pt] if return_pt is not None else [])
        if len(order) < 2:
            self.get_logger().warning('Nothing to publish (order too short)')
            return

        # 2) 코너 필렛(둥글게) → 3) 치밀화
        path_geo = round_corners(order, CORNER_RADIUS, ARC_STEP_DEG) if CORNER_RADIUS > 1e-6 else order
        dense = densify(path_geo, DS_RESAMPLE)

        # 4) 퍼블리시 (/waypoints)
        msg = Float32MultiArray()
        flat: List[float] = []
        for x, y in dense:
            flat.extend((float(x), float(y)))
        msg.data = flat
        self.pub_wp.publish(msg)

        self.planned_once = True
        self.get_logger().info(
            f'[PLAN ONCE NN+2opt] /waypoints: {len(dense)} pts | route_len={polyline_length(order):.2f} m '
            f'| start=({start[0]:.3f},{start[1]:.3f}) customers={len(customers)}{" + return" if return_pt else ""}'
        )

        # 5) 방문 ID 순서 퍼블리시: 고객 IDs만 순서대로 + RETURN_TOKEN 마지막
        if self.targets_ids and len(self.targets_ids) == len(self.targets_xy):
            # 고객 좌표 → 인덱스
            def keyxy(p): return (round(p[0], 4), round(p[1], 4))
            idx_map = { keyxy(customers[i]): i for i in range(len(customers)) }

            ids_customers = self.targets_ids[:-1]     # 마지막은 RETURN_TOKEN
            visit_ids: List[str] = []
            # order = [start, c1, c2, ..., (return)]
            end_customer_idx = 1 + len(customers)
            for pt in order[1:end_customer_idx]:
                i = idx_map.get(keyxy(pt), None)
                if i is not None and 0 <= i < len(ids_customers):
                    visit_ids.append(ids_customers[i])

            # 무조건 RETURN_TOKEN 마지막
            visit_ids.append(self.targets_ids[-1])

            m = String()
            m.data = json.dumps(visit_ids, ensure_ascii=False)
            self.pub_visit_order.publish(m)
            self.get_logger().info(f'Published /visit_order (customers then RETURN): {visit_ids}')

def main(args=None):
    rclpy.init(args=args)
    node = PathPlannerNode()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
