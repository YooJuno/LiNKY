#!/usr/bin/env python3
import os, json, time, math, base64
from dataclasses import dataclass, field
from typing import List, Optional, Dict, Tuple, Callable

import rclpy
from rclpy.node import Node
from rclpy.timer import Timer
from rclpy.qos import QoSProfile, QoSDurabilityPolicy, QoSReliabilityPolicy

from std_msgs.msg import String, Bool, Float32MultiArray
from geometry_msgs.msg import Point

MAX_ORDERS          = 3
ALLOW_OVERWRITE     = True

# ARRIVE_RADIUS_M     = 1.2
# DOOR_OPEN_SEC       = 10.0
ARRIVE_RADIUS_M     = 0.4
DOOR_OPEN_SEC       = 7.0

FACE_CACHE_DIR      = "/tmp/face_cache"
FACE_MAX_BYTES      = 3 * 1024 * 1024
ROBOT_ID            = 1
ARRIVAL_TIMEOUT_SEC = 30.0   # 얼굴 인증이 없는 주문: 도착 후 자동 완료까지 대기(초)

# 복귀 목표(반드시 SLAM 좌표!)
# FINAL_GOAL_X = 4.386
# FINAL_GOAL_Y = 16.246
FINAL_GOAL_X = 8.379
FINAL_GOAL_Y = 10.979

RETURN_TOKEN = "__RETURN__"

def _to_float(x, default=None) -> Optional[float]:
    try:
        if x is None: return default
        return float(x)
    except Exception:
        return default

def _to_int(x, default=None) -> Optional[int]:
    try:
        if x is None: return default
        return int(x)
    except Exception:
        return default

def _extract_pure_b64(s: str) -> str:
    if not isinstance(s, str): return ""
    s = s.strip()
    if not s: return ""
    if ';base64,' in s:
        s = s.split(';base64,', 1)[1]
    return s

def _validate_b64_and_optionally_save(order_id: str, b64: str, max_bytes: int, cache_dir: str) -> Tuple[str, str]:
    try:
        raw = base64.b64decode(b64, validate=False)
    except Exception:
        raise ValueError("invalid base64 data")
    if len(raw) > max_bytes:
        raise ValueError(f"image too large ({len(raw)} > {max_bytes})")
    face_path = ""
    try:
        os.makedirs(cache_dir, exist_ok=True)
        face_path = os.path.join(cache_dir, f"{order_id}.jpg")
        with open(face_path, "wb") as f:
            f.write(raw)
    except Exception:
        face_path = ""
    normalized_b64 = base64.b64encode(raw).decode("ascii")
    return normalized_b64, face_path

@dataclass
class Order:
    orderId: str
    code: str
    tel: str
    customerLatitude: float
    customerLongitude: float
    spaceNum: int
    createdTs: float = field(default_factory=lambda: time.time())
    status: str = "READY_FOR_PICKUP"
    arrival_notified: bool = False
    face_path: str = ""
    face_b64: str = ""
    slam_x: Optional[float] = None
    slam_y: Optional[float] = None

class OrdersStoreNode(Node):
    def __init__(self):
        super().__init__('linky')

        # ---- 내부 타이머/미션 상태
        self._arrival_timers: Dict[str, Timer] = {}
        self._bay_close_timers: Dict[int, Timer] = {}
        self.mission_done: bool = False

        # ---- 런타임 설정
        self.max_orders       = int(MAX_ORDERS)
        self.allow_overwrite  = bool(ALLOW_OVERWRITE)
        self.arrive_radius_m  = float(ARRIVE_RADIUS_M)
        self.door_open_sec    = float(DOOR_OPEN_SEC)
        self.face_cache_dir   = str(FACE_CACHE_DIR)
        self.face_max_bytes   = int(FACE_MAX_BYTES)
        os.makedirs(self.face_cache_dir, exist_ok=True)

        # ---- 상태
        self.orders: List[Order] = []
        self._stored_once = False
        self.robot_x: Optional[float] = None
        self.robot_y: Optional[float] = None

        # 좌표 변환 seq 매핑
        self._seq_counter: int = 1
        self._seq_to_oid: Dict[int, str] = {}
        self._pending_xy: Dict[str, bool] = {}

        # 방문 순서/인덱스 (고객들 + RETURN_TOKEN)
        self.plan_order_ids: List[str] = []
        self.plan_idx: int = 0

        # 복귀
        self.return_goal: Optional[Tuple[float, float]] = (FINAL_GOAL_X, FINAL_GOAL_Y)

        # 로봇 상태 캐시(중복 방지)
        self._last_robot_status: Optional[str] = None

        self._targets_published: bool = False

        # ---- 통신
        self.create_subscription(String, '/server/order_list', self.on_order_list, 10)
        self.create_subscription(String, '/face_match_by_order', self.on_face_match, 10)
        self.create_subscription(Point,  '/pose_xy_out', self.on_xy, 10)          # 변환 응답(seq 포함)
        self.create_subscription(String, '/visit_order', self.on_visit_order, 10)  # 플래너 방문 순서
        self.create_subscription(Float32MultiArray, '/robot_xyyaw', self.pose_cb, 20)

        latched_qos = QoSProfile(
            depth=1,
            durability=QoSDurabilityPolicy.TRANSIENT_LOCAL,
            reliability=QoSReliabilityPolicy.RELIABLE,
        )

        # 퍼블리시
        self.pub_robot_status   = self.create_publisher(String, '/robot/status', 10)
        self.pub_delivery_state = self.create_publisher(String, '/robot/delivery_state', 10)
        self.pub_drive_enable   = self.create_publisher(Bool,   '/drive_enable', 10)
        self.pub_face_register  = self.create_publisher(String, '/face_db/register', 10)
        self.pub_food_bay       = self.create_publisher(String, '/food_bay_cmd', 10)
        self.pub_gps_req        = self.create_publisher(Point,  '/gps_ll_in', 10)
        self.pub_targets_xy     = self.create_publisher(Float32MultiArray, '/targets_xy', latched_qos)
        self.pub_targets_order  = self.create_publisher(String, '/targets_order',  latched_qos)
        # ✅ Pure Pursuit로 현재 목표를 직접 던져줌
        self.pub_goal_xy        = self.create_publisher(Float32MultiArray, '/customer_goal_xy', 10)

        # 초기 상태
        self.set_robot_status("WAITING")
        self.get_logger().info(
            f'OrdersStoreNode 준비 (max_orders={self.max_orders}, arrive_radius={self.arrive_radius_m}m, '
            f'door_open_sec={self.door_open_sec}s, arrival_timeout={ARRIVAL_TIMEOUT_SEC}s, return=({FINAL_GOAL_X},{FINAL_GOAL_Y}))'
        )

        # 초기 모든 베이 OPEN
        for bay_num in range(1, self.max_orders + 1):
            self.publish_food_bay(bay_num, 'OPEN')
            self.get_logger().info(f"[초기화] BAY={bay_num} OPEN")

    # ====== 유틸(타이머) ======
    def _cancel_arrival_timer(self, order_id: str):
        t = self._arrival_timers.pop(order_id, None)
        if t:
            try:
                t.cancel()
            except Exception:
                pass
            self.get_logger().info(f"[TIMER] arrival timer canceled: order={order_id}")

    # ====== 유틸: 현재 타겟/목표 ======
    def _current_target_id(self) -> Optional[str]:
        if 0 <= self.plan_idx < len(self.plan_order_ids):
            return self.plan_order_ids[self.plan_idx]
        return None

    def _current_target(self) -> Optional[Order]:
        cid = self._current_target_id()
        if not cid or cid == RETURN_TOKEN:
            return None
        for o in self.orders:
            if o.orderId == cid:
                return o
        return None

    def _current_target_xy(self) -> Optional[Tuple[float, float]]:
        cid = self._current_target_id()
        if not cid:
            return None
        if cid == RETURN_TOKEN:
            return self.return_goal
        tgt = self._current_target()
        if tgt and tgt.slam_x is not None and tgt.slam_y is not None:
            return (tgt.slam_x, tgt.slam_y)
        return None

    def _current_is_return(self) -> bool:
        return self._current_target_id() == RETURN_TOKEN

    def _publish_current_goal_xy(self):
        xy = self._current_target_xy()
        if not xy:
            return
        msg = Float32MultiArray()
        msg.data = [float(xy[0]), float(xy[1])]
        self.pub_goal_xy.publish(msg)
        self.get_logger().info(f"[GOAL] /customer_goal_xy = ({xy[0]:.2f}, {xy[1]:.2f})")

    # ====== 베이 제어 ======
    def publish_food_bay(self, bay: int, state: str):
        self.pub_food_bay.publish(String(data=f"{bay} {state}"))

    # 닫힘 이후에만 출발시키도록 완료 콜백 지원
    def open_food_bay_then_close(self, bay: int, duration_sec: float, on_done: Optional[Callable[[], None]] = None):
        old = self._bay_close_timers.pop(bay, None)
        if old:
            try: old.cancel()
            except Exception: pass

        self.publish_food_bay(bay, 'OPEN')

        def cb():
            try:
                self.publish_food_bay(bay, 'CLOSE')
                if on_done:
                    on_done()
            finally:
                t = self._bay_close_timers.pop(bay, None)
                if t:
                    try: t.cancel()
                    except Exception: pass

        timer = self.create_timer(duration_sec, cb)
        self._bay_close_timers[bay] = timer

    # ====== 주문 수신 ======
    def on_order_list(self, msg: String):
        if self._stored_once and not self.allow_overwrite:
            self.get_logger().info('[주문 수신] 이미 저장된 주문이 있어 무시')
            return
        try:
            payload = json.loads(msg.data)
            self.get_logger().info(f"[주문 수신 원본]\n{json.dumps(payload, ensure_ascii=False, indent=2)}")
        except Exception as e:
            self.get_logger().error(f'[주문 수신] JSON 파싱 실패: {e}')
            return

        if isinstance(payload, dict) and "orders" in payload:
            arr = payload["orders"]
        elif isinstance(payload, list):
            arr = payload
        elif isinstance(payload, dict):
            arr = [payload]
        else:
            self.get_logger().warning('[주문 수신] 형식 오류')
            return

        # 초기화
        self.orders.clear()
        self._pending_xy.clear()
        self._seq_to_oid.clear()
        self.plan_order_ids.clear()
        self.plan_idx = 0
        for oid in list(self._arrival_timers.keys()):
            self._cancel_arrival_timer(oid)

        # 주문 적재 + 좌표 변환 요청 발행
        for o in arr[: self.max_orders]:
            lat = _to_float(o.get("customerLatitude"))
            lon = _to_float(o.get("customerLongitude"))
            bay = _to_int(o.get("spaceNum"))
            if lat is None or lon is None or bay is None:
                self.get_logger().warning("[주문 수신] 위도/경도/베이번호 누락 → 스킵")
                continue

            ord_obj = Order(
                orderId=str(o.get("orderId", "")),
                code=str(o.get("code", "")),
                tel=str(o.get("tel", "")),
                customerLatitude=lat,
                customerLongitude=lon,
                spaceNum=bay,
            )

            img_b64_raw = _extract_pure_b64(str(o.get("faceImage", "")))
            if img_b64_raw:
                try:
                    normalized_b64, face_path = _validate_b64_and_optionally_save(
                        ord_obj.orderId, img_b64_raw, self.face_max_bytes, self.face_cache_dir
                    )
                    ord_obj.face_b64 = normalized_b64
                    ord_obj.face_path = face_path or ""
                except Exception as e:
                    self.get_logger().warning(f"[주문 수신] 얼굴이미지 오류: {e}")

            # 초기 상태 1회: READY_FOR_PICKUP
            self._publish_order_state_once(ord_obj, "READY_FOR_PICKUP")

            self.orders.append(ord_obj)

            # 좌표 변환 요청: x=lat, y=lon, z=seq
            seq = int(self._seq_counter)
            self._seq_counter = 1 if self._seq_counter >= 1_000_000_000 else self._seq_counter + 1
            self._seq_to_oid[seq] = ord_obj.orderId
            self._pending_xy[ord_obj.orderId] = True

            req = Point()
            req.x = float(lat); req.y = float(lon); req.z = float(seq)
            self.pub_gps_req.publish(req)

            self.get_logger().info(f"[주문 등록] ID={ord_obj.orderId}, BAY={ord_obj.spaceNum}, GPS=({lat},{lon}), SEQ={seq}")

        self._stored_once = True

        if self.orders:
            self.set_robot_status("WORKING")
        else:
            self.set_robot_status("WAITING")
            self.publish_drive_enable(False)

        self._targets_published = False

    # ====== 좌표 변환 응답 ======
    def on_xy(self, msg: Point):
        try:
            seq = int(round(float(msg.z)))
            x = float(msg.x); y = float(msg.y)
        except Exception as e:
            self.get_logger().warning(f"[좌표 변환 응답] 파싱 오류: {e}")
            return

        oid = self._seq_to_oid.pop(seq, None)
        if not oid:
            self.get_logger().warning(f"[좌표 변환 응답] Unknown SEQ={seq}")
            return

        for o in self.orders:
            if o.orderId == oid:
                o.slam_x = x; o.slam_y = y
                self.get_logger().info(f"[좌표 변환 완료] ID={oid}, SLAM=({x:.2f},{y:.2f}) (SEQ={seq})")
                break
        self._pending_xy.pop(oid, None)

        if not self._pending_xy and not self._targets_published and self.orders:
            self._start_mission_once()

    # ====== 출발(1회) : 고객들 + 복귀점 퍼블리시 ======
    def _start_mission_once(self):
        if any(o.slam_x is None or o.slam_y is None for o in self.orders):
            self.get_logger().warning("[플래너 전송] 누락된 SLAM 좌표가 있어 발행 생략")
            return

        if not self.return_goal or not all(map(math.isfinite, self.return_goal)):
            self.get_logger().warning("[플래너 전송] 복귀 목표 SLAM 좌표 미설정 → 발행 생략")
            return

        # 좌표(고객들 + 복귀점)
        flat: List[float] = []
        for o in self.orders:
            flat.extend([o.slam_x, o.slam_y])
        flat.extend([float(self.return_goal[0]), float(self.return_goal[1])])

        xy = Float32MultiArray()
        xy.data = flat
        self.pub_targets_xy.publish(xy)

        # ID 목록(고객들 + RETURN_TOKEN)
        ids = [o.orderId for o in self.orders]
        ids.append(RETURN_TOKEN)
        ids_msg = String()
        ids_msg.data = json.dumps(ids, ensure_ascii=False)
        self.pub_targets_order.publish(ids_msg)

        # 방문 순서 초기화
        self.plan_order_ids = ids[:]
        self.plan_idx = 0

        # 출발과 동시에 "모든 주문"을 DELIVERING 상태로
        for o in self.orders:
            self._mark_state(o.orderId, "DELIVERING")

        # 베이 CLOSE 후 주행 시작
        for bay_num in range(1, self.max_orders + 1):
            self.publish_food_bay(bay_num, 'CLOSE')

        # ✅ 첫 목표를 Pure Pursuit에 전달
        self._publish_current_goal_xy()

        self.publish_drive_enable(True)
        self.set_robot_status("WORKING")

        self._targets_published = True
        self.get_logger().info(f"[플래너 전송] 고객 {len(self.orders)} + 복귀 1개 → 총 {len(self.orders)+1} 점 1회 발행")
        self.mission_done = False

    # ====== 방문 순서 수신 ======
    def on_visit_order(self, msg: String):
        try:
            ids = json.loads(msg.data)
            valid_ids = {o.orderId for o in self.orders}
            valid_ids.add(RETURN_TOKEN)
            ids = [str(x) for x in ids if str(x) in valid_ids]
        except Exception as e:
            self.get_logger().warning(f"[방문 순서] 파싱 오류: {e}")
            return
        if not ids:
            self.get_logger().warning("[방문 순서] 유효한 ID 없음")
            return

        # --- RETURN_TOKEN은 항상 마지막으로 강제 ---
        seen = set()
        body = []
        for i in ids:
            if i == RETURN_TOKEN:
                continue
            if i not in seen:
                seen.add(i)
                body.append(i)
        body.append(RETURN_TOKEN)

        self.plan_order_ids = body
        self.plan_idx = 0

        # 이미 출발했을 수 있으니 상태 보정
        for o in self.orders:
            self._mark_state(o.orderId, "DELIVERING")

        for bay_num in range(1, self.max_orders + 1):
            self.publish_food_bay(bay_num, 'CLOSE')

        # ✅ 새 첫 목표 퍼블리시
        self._publish_current_goal_xy()

        self.publish_drive_enable(True)
        self.set_robot_status("WORKING")

        self.get_logger().info(f"[방문 순서 채택 - return fixed last] {self.plan_order_ids}")

    # ====== 도착 판정 ======
    # ✅ /robot_xyyaw에서 x,y만 사용
    def pose_cb(self, msg: Float32MultiArray):
        try:
            data = list(msg.data or [])
            if len(data) >= 2:
                self.robot_x = float(data[0])
                self.robot_y = float(data[1])
                # yaw = data[2] (필요시 사용 가능)
                self.check_arrival()
        except Exception:
            pass

    def check_arrival(self):
        if self.robot_x is None or self.robot_y is None:
            return

        tgt_xy = self._current_target_xy()
        if not tgt_xy:
            return

        dist = math.hypot(self.robot_x - tgt_xy[0], self.robot_y - tgt_xy[1])
        if dist > self.arrive_radius_m:
            # 주행 중
            return

        # === 도착 ===
        self.publish_drive_enable(False)

        # 복귀점 도착
        if self._current_is_return():
            self.set_robot_status("WAITING")

            # 플랜 종료
            self.plan_idx = len(self.plan_order_ids)
            self.plan_order_ids.clear()

            # 복귀 후 모든 베이 OPEN
            for bay in range(1, self.max_orders + 1):
                self.publish_food_bay(bay, 'OPEN')

            # 남아있는 도착 타이머 모두 정리
            for oid in list(self._arrival_timers.keys()):
                self._cancel_arrival_timer(oid)

            self.get_logger().info("[복귀 완료] 대기 상태 전환 및 플랜 종료 (모든 베이 OPEN)")
            return

        # 고객 도착 처리
        tgt = self._current_target()
        if not tgt:
            return
        if tgt.arrival_notified:
            return

        self.get_logger().info(f"[도착] 주문={tgt.orderId}, BAY={tgt.spaceNum}")

        # 얼굴 DB 등록(있을 때)
        if tgt.face_b64:
            reg = String()
            reg.data = json.dumps({"orderId": tgt.orderId, "image_base64": tgt.face_b64}, ensure_ascii=False)
            self.pub_face_register.publish(reg)
            self.get_logger().info(f"[FACE] 등록 요청 전송: order={tgt.orderId}")
        tgt.arrival_notified = True

        # 얼굴 이미지가 없는 주문이면 타임아웃 후 자동 완료 스케줄
        if not tgt.face_b64 and ARRIVAL_TIMEOUT_SEC > 0.0:
            self._cancel_arrival_timer(tgt.orderId)

            def timeout_cb(order_id=tgt.orderId):
                # 타이머가 주기적으로 돌지 않도록 즉시 해제
                self._cancel_arrival_timer(order_id)
                self._auto_deliver_timeout(order_id)

            self._arrival_timers[tgt.orderId] = self.create_timer(ARRIVAL_TIMEOUT_SEC, timeout_cb)
            self.get_logger().info(f"[ARRIVAL WAIT] order={tgt.orderId} face=NO → wait {ARRIVAL_TIMEOUT_SEC}s then auto-deliver")

    # ====== 얼굴 인증 결과 ======
    def on_face_match(self, msg: String):
        try:
            data = json.loads(msg.data)
            order_id = str(data.get("orderId", ""))
            matched = bool(data.get("matched", False))
        except Exception:
            return

        tgt = self._current_target()
        if not tgt or order_id != tgt.orderId:
            return

        # 매칭 성공 → 타이머 취소 → 베이 열고 DOOR_OPEN_SEC 대기 → 닫힌 뒤에만 출발
        if matched and tgt.status in ("READY_FOR_PICKUP", "DELIVERING"):
            self._cancel_arrival_timer(tgt.orderId)
            self.publish_drive_enable(False)  # 안전하게 대기 유지

            def after_close():
                self._mark_state(tgt.orderId, "DELIVERED")
                self.get_logger().info(f"[FACE OK] order={tgt.orderId} → DOOR CLOSED → DELIVERED → next")

                # 다음 타깃으로 진행
                self.plan_idx += 1
                self._publish_current_goal_xy()
                nxt_xy = self._current_target_xy()
                if nxt_xy:
                    self.set_robot_status("WORKING")
                    self.publish_drive_enable(True)
                else:
                    self.set_robot_status("WAITING")

            self.open_food_bay_then_close(tgt.spaceNum, self.door_open_sec, on_done=after_close)

    # ====== 자동 배송(얼굴 없음) : 도착 후 타임아웃 ======
    def _auto_deliver_timeout(self, order_id: str):
        tgt = next((o for o in self.orders if o.orderId == order_id), None)
        if not tgt:
            return
        if tgt.status not in ("READY_FOR_PICKUP", "DELIVERING"):
            return

        self.get_logger().info(f"[AUTO DELIVER] timeout reached ({ARRIVAL_TIMEOUT_SEC}s) → order={order_id}")
        self.publish_drive_enable(False)  # 대기 유지

        def after_close():
            self._mark_state(order_id, "DELIVERED")
            self.plan_idx += 1
            self._publish_current_goal_xy()
            nxt_xy = self._current_target_xy()
            if nxt_xy:
                self.set_robot_status("WORKING")
                self.publish_drive_enable(True)
            else:
                self.set_robot_status("WAITING")

        self.open_food_bay_then_close(tgt.spaceNum, self.door_open_sec, on_done=after_close)

    # ====== 상태 퍼블리시 ======
    def set_robot_status(self, s: str):
        if s == self._last_robot_status:
            return
        self._last_robot_status = s
        self.pub_robot_status.publish(String(data=s))
        self.get_logger().info(f"[ROBOT] status={s}")

    def _publish_order_state_once(self, ord_obj: Order, state: str):
        # 최초 상태 1회만
        if ord_obj.status == state:
            return
        ord_obj.status = state
        try:
            oid_num = int(ord_obj.orderId)
        except Exception:
            oid_num = ord_obj.orderId
        self.pub_delivery_state.publish(String(data=json.dumps({
            "orderId": oid_num, "robotId": ROBOT_ID, "state": state
        }, ensure_ascii=False)))
        self.get_logger().info(f"[STATE ONCE] order={ord_obj.orderId} → {state}")

    def _mark_state(self, order_id: str, state: str):
        for o in self.orders:
            if o.orderId == order_id:
                if o.status == state:
                    return
                o.status = state
                try:
                    oid_num = int(order_id)
                except Exception:
                    oid_num = order_id
                self.pub_delivery_state.publish(String(data=json.dumps({
                    "orderId": oid_num, "robotId": ROBOT_ID, "state": state
                }, ensure_ascii=False)))
                self.get_logger().info(f"[STATE] order={order_id} → {state}")
                return

    def publish_drive_enable(self, enable: bool):
        self.pub_drive_enable.publish(Bool(data=bool(enable)))
        self.get_logger().info(f"[DRIVE] enable={bool(enable)}")

def main(args=None):
    rclpy.init(args=args)
    node = OrdersStoreNode()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
