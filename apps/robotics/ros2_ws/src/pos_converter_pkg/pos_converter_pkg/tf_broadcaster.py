#!/usr/bin/env python3
import math
import rclpy
from rclpy.node import Node
from std_msgs.msg import Float32MultiArray
from tf2_ros import Buffer, TransformListener

class TFBroadcasterNode(Node):
    def __init__(self):
        super().__init__('tf_broadcaster_node')   # ← 여기 이름 변경
        self.map_frame = 'map'
        self.base_frame = 'camera_link'  # 필요 시 'base_link'
        self.rate_hz = 30.0

        self.buf = Buffer()
        self.listener = TransformListener(self.buf, self)

        self.pub_xyyaw = self.create_publisher(Float32MultiArray, '/robot_xyyaw', 10)  # 옵션
        self.create_timer(1.0 / self.rate_hz, self.tick)

    @staticmethod
    def yaw_from_quat(x, y, z, w):
        return math.atan2(2.0 * (w * z + x * y), 1.0 - 2.0 * (y * y + z * z))

    def tick(self):
        try:
            t = self.buf.lookup_transform(self.map_frame, self.base_frame, rclpy.time.Time())
        except Exception:
            return

        tx = t.transform.translation.x
        ty = t.transform.translation.y
        tz = t.transform.translation.z
        q = t.transform.rotation
        yaw = self.yaw_from_quat(q.x, q.y, q.z, q.w)

        m = Float32MultiArray()
        m.data = [float(tx), float(ty), float(yaw)]
        self.pub_xyyaw.publish(m)

def main():
    rclpy.init()
    node = TFBroadcasterNode()
    rclpy.spin(node)
    node.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()
