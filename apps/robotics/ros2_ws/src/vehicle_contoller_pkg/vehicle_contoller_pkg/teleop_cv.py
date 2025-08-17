#!/usr/bin/env python3
import time
import cv2
import numpy as np

import rclpy
from rclpy.node import Node
from std_msgs.msg import Float32MultiArray, Bool


class TeleopCV(Node):
    def __init__(self):
        super().__init__('teleop_cv_node')

        self.pub_ctrl = self.create_publisher(Float32MultiArray, 'vehicle_control', 10)
        self.pub_enable = self.create_publisher(Bool, '/drive_enable', 10)

        # 상태
        self.enabled = False
        self.steer_deg = 0.0          # Controller의 logical_to_servo_angle에 들어갈 "deg"
        self.speed = 0.0              # [-1, 1]

        # 조작 스텝/리미트 (필요하면 여기 숫자만 바꿔)
        self.STEER_STEP_DEG = 10.0
        self.SPEED_STEP = 0.2
        self.STEER_LIMIT_DEG = 60.0   # Controller 기본 angle_limit_deg=90이지만 안전하게 60도로 제한

        # 퍼블리시 주기
        self.pub_hz = 30.0
        self.last_pub = 0.0

        # OpenCV UI
        self.win = 'Teleop (vehicle_control)'
        cv2.namedWindow(self.win, cv2.WINDOW_NORMAL)
        cv2.resizeWindow(self.win, 520, 320)

        self.get_logger().info('teleop_cv_node ready. Keys: A/D or ←/→ steer, W/S or ↑/↓ speed, E enable, Space stop, C center, R reset, Q quit')

    def clamp(self, v, lo, hi):
        return lo if v < lo else hi if v > hi else v

    def toggle_enable(self):
        self.enabled = not self.enabled
        msg = Bool()
        msg.data = self.enabled
        self.pub_enable.publish(msg)
        self.get_logger().info(f'Enable = {self.enabled}')

        # Enable 직후에도 현재 명령 1회 즉시 발행(소프트스타트 시작점 확보)
        self.publish_control(force=True)

    def center_steer(self):
        self.steer_deg = 0.0

    def stop_speed(self):
        self.speed = 0.0

    def reset_all(self):
        if self.enabled:
            self.enabled = False
            m = Bool(); m.data = False
            self.pub_enable.publish(m)
        self.center_steer()
        self.stop_speed()
        self.publish_control(force=True)

    def step(self):
        # 키 입력 처리
        key = cv2.waitKeyEx(10) & 0xFFFFFFFF

        # 화살표 키 코드 (Windows/Linux 공통 처리)
        KEY_LEFT  = 2424832
        KEY_RIGHT = 2555904
        KEY_UP    = 2490368
        KEY_DOWN  = 2621440
        if key != 0xFFFFFFFF:
            if key in (ord('a'), ord('A'), KEY_LEFT):
                self.steer_deg -= self.STEER_STEP_DEG
            elif key in (ord('d'), ord('D'), KEY_RIGHT):
                self.steer_deg += self.STEER_STEP_DEG
            elif key in (ord('w'), ord('W'), KEY_UP):
                self.speed += self.SPEED_STEP
            elif key in (ord('s'), ord('S'), KEY_DOWN):
                self.speed -= self.SPEED_STEP
            elif key in (ord('e'), ord('E')):
                self.toggle_enable()
            elif key == ord('c') or key == ord('C'):
                self.center_steer()
            elif key == ord('r') or key == ord('R'):
                self.reset_all()
            elif key == ord(' '):  # Space
                self.stop_speed()
            elif key in (ord('q'), ord('Q'), 27):  # ESC
                raise KeyboardInterrupt

        # 범위 제한
        self.steer_deg = self.clamp(self.steer_deg, -self.STEER_LIMIT_DEG, self.STEER_LIMIT_DEG)
        self.speed = self.clamp(self.speed, -1.0, 1.0)

        # 주기적 퍼블리시
        self.publish_control()

        # 화면 갱신
        self.draw_panel()

    def publish_control(self, force: bool = False):
        now = time.time()
        if not force and (now - self.last_pub) < (1.0 / self.pub_hz):
            return
        self.last_pub = now

        msg = Float32MultiArray()
        msg.data = [float(self.steer_deg), float(self.speed)]
        self.pub_ctrl.publish(msg)

        # enable 상태는 토글 시에만 보냄(여기선 반복 퍼블리시는 하지 않음)

    def draw_panel(self):
        img = np.zeros((320, 520, 3), dtype=np.uint8)

        def put(line, y):
            cv2.putText(img, line, (16, y), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (200, 200, 200), 1, cv2.LINE_AA)

        put('Teleop for drive_controller_node', 28)
        put(f'Enable: {self.enabled}', 60)
        put(f'Steer(deg): {self.steer_deg:+.1f}   (limit {self.STEER_LIMIT_DEG:.0f})', 88)
        put(f'Speed(norm): {self.speed:+.2f}', 116)
        put('Keys: A/D or ←/→ steer | W/S or ↑/↓ speed | E enable | Space stop', 150)
        put('      C center | R reset | Q quit', 174)

        # 게이지
        cx, cy = 260, 240
        # steer bar (-limit ~ +limit)
        bar_w = 420
        ratio = (self.steer_deg + self.STEER_LIMIT_DEG) / (2 * self.STEER_LIMIT_DEG)
        sx = int(50 + ratio * bar_w)
        cv2.rectangle(img, (50, 200), (470, 220), (70, 70, 70), 2)
        cv2.line(img, (260, 198), (260, 222), (80, 80, 80), 1)
        cv2.circle(img, (sx, 210), 8, (180, 180, 180), -1)
        cv2.putText(img, 'Steer', (10, 214), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (150, 150, 150), 1, cv2.LINE_AA)

        # speed bar (-1 ~ +1)
        ratio = (self.speed + 1.0) / 2.0
        vx = int(50 + ratio * bar_w)
        cv2.rectangle(img, (50, 260), (470, 280), (70, 70, 70), 2)
        cv2.line(img, (260, 258), (260, 282), (80, 80, 80), 1)
        cv2.circle(img, (vx, 270), 8, (180, 180, 180), -1)
        cv2.putText(img, 'Speed', (10, 274), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (150, 150, 150), 1, cv2.LINE_AA)

        cv2.imshow(self.win, img)


def main(args=None):
    rclpy.init(args=args)
    node = TeleopCV()
    try:
        while rclpy.ok():
            rclpy.spin_once(node, timeout_sec=0.0)
            node.step()
    except KeyboardInterrupt:
        pass
    finally:
        # 종료 시 안전정지
        try:
            node.reset_all()
        except Exception:
            pass
        node.destroy_node()
        rclpy.shutdown()
        cv2.destroyAllWindows()


if __name__ == '__main__':
    main()
