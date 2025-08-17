#!/usr/bin/env python3
import rclpy
from rclpy.node import Node
from std_msgs.msg import String
import base64
import json

def encode_image_to_base64(path):
    try:
        with open(path, "rb") as f:
            b = f.read()
        return "data:image/jpeg;base64," + base64.b64encode(b).decode("ascii")
    except Exception as e:
        print(f"[WARN] 이미지 읽기 실패: {path} - {e}")
        return ""

def main():
    rclpy.init()
    node = Node("dummy_order_sender")
    pub = node.create_publisher(String, "/server/order_list", 10)

    # 이미지 경로
    img1 = encode_image_to_base64("/home/c102/S13P11C102/apps/robotics/media/face1.jpg")
    img2 = encode_image_to_base64("/home/c102/S13P11C102/apps/robotics/media/face2.jpg")


#     [[12.624, -1.274], [35.17960, 126.80108]],
#     [[12.781, -5.062], [35.17958, 126.80108]],
#     [[ 8.279, -4.786], [35.17958, 126.80104]],


    # 더미 주문 데이터
    orders = [
        {
            "orderId": "101",
            "code": "A001",
            "tel": "010-1111-2222",
            "customerLatitude": 35.179499,
            "customerLongitude": 126.800970,
            "spaceNum": 1,
            "faceImage": img1
        },
        {
            "orderId": "102",
            "code": "A002",
            "tel": "010-3333-4444",
            "customerLatitude": 35.179484,
            "customerLongitude": 126.800950,
            "spaceNum": 2,
            "faceImage": img2
        }
    ]

    msg = String()
    msg.data = json.dumps({"orders": orders}, ensure_ascii=False)

    # 발행
    node.get_logger().info(f"더미 주문 발행:\n{msg.data}")
    pub.publish(msg)

    rclpy.shutdown()

if __name__ == "__main__":
    main()
